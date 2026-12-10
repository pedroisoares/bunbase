import {
  isChartGroup,
  isChartSeries,
  isTimeField,
} from '../../shared/charts.js';
import { totalKindsOf, type TotalKind } from '../../shared/list-format.js';
import {
  SERIES_CHART_TYPES,
  SINGLE_CHART_TYPES,
  chartHasGroups,
  showsSystemField,
  type BlockChart,
  type BlockKind,
  type ChartType,
  type PageBlock,
} from '../../shared/pages.js';
import type { FieldView, TableView } from '../../shared/tables.js';
import { chartFitsTotal } from './chart.js';

/** The search parameter that opens a page in its editing mode: `/pages/{name}?design=1`. */
export const DESIGN_PARAM = 'design';

/** The fields a block of `kind` may show: a form only the fields a person fills, the others every field. */
export function blockFieldOptions(
  kind: BlockKind,
  table: TableView,
): FieldView[] {
  return table.fields.filter(
    (field) => field.kind !== 'system' || showsSystemField(kind, field.name),
  );
}

/** The choice fields of `table` a kanban block may group its cards by. */
export function groupFields(table: TableView): FieldView[] {
  return table.fields.filter((field) => field.kind === 'choice');
}

/**
 * The fields of `table` a chart may group its records by: its choice fields first, then yes or no, then dates, then
 * its links, by the linked record, and its users.
 */
export function chartGroupFields(table: TableView): FieldView[] {
  const rank = (field: FieldView) =>
    field.kind === 'choice'
      ? 0
      : field.kind === 'boolean'
        ? 1
        : field.kind === 'link' || field.kind === 'user'
          ? 3
          : 2;
  return table.fields
    .filter(
      (field) =>
        isChartGroup(field) ||
        field.kind === 'user' ||
        (field.kind === 'link' && field.target !== undefined),
    )
    .sort((a, b) => rank(a) - rank(b));
}

/** A way a chart may group its records: by a field of its table, or through a link by a field of the linked table. */
export interface ChartGroupOption {
  /** The block's `groupBy`: `status`, or `place.city`. */
  readonly value: string;
  readonly field: FieldView;
  readonly link?: FieldView;
}

/**
 * Every way a chart of `table` may group its records: its own fields (`chartGroupFields`), then, for each link field
 * whose table is among `linked`, each choice, yes or no, or date field of that table.
 */
export function chartGroupOptions(
  table: TableView,
  linked: readonly TableView[] = [],
): ChartGroupOption[] {
  return [
    ...chartGroupFields(table).map((field) => ({ value: field.name, field })),
    ...table.fields.flatMap((link) => {
      const target =
        link.kind === 'link'
          ? linked.find((item) => item.name === link.target)
          : undefined;
      return (target?.fields ?? [])
        .filter(isChartGroup)
        .map((field) => ({ value: `${link.name}.${field.name}`, field, link }));
    }),
  ];
}

/** The fields of `table` a chart may split its groups by, other than `groupBy`. */
export function chartSeriesFields(
  table: TableView,
  groupBy: string | undefined,
): FieldView[] {
  const own = groupBy?.split('.')[0];
  return table.fields.filter(
    (field) => isChartSeries(field) && field.name !== own,
  );
}

/** The number fields of `table`, which a scatter chart places its records by. */
export function chartNumberFields(table: TableView): FieldView[] {
  return table.fields.filter(
    (field) => field.kind === 'integer' || field.kind === 'decimal',
  );
}

/** The totals a chart of `type` may show: how many records there are first, then each field's that fits it. */
export function chartMeasures(
  table: TableView,
  type: ChartType,
): { readonly field: FieldView; readonly total: TotalKind }[] {
  return table.fields
    .filter((field) => field.name === 'id' || field.kind !== 'system')
    .flatMap((field) =>
      totalKindsOf(field)
        .filter((total) => chartFitsTotal(type, field, total))
        .map((total) => ({ field, total })),
    );
}

/** Whether `table` has the fields a chart of `type` needs. */
export function canChart(table: TableView, type: ChartType): boolean {
  if (type === 'scatter') return chartNumberFields(table).length >= 2;
  if (!chartHasGroups(type)) return true;
  const groups = chartGroupOptions(table);
  if (type === 'heatmap')
    return groups.some(
      (group) => chartSeriesFields(table, group.value).length > 0,
    );
  return groups.length > 0;
}

/** The goal a new gauge starts with, which the person then sets. */
export const DEFAULT_GOAL = 100;

/**
 * `block`, a chart block, shown as a chart of `type`: it keeps its total, groups, periods, second field and goal where
 * the new type takes them and they still fit, and otherwise takes the first that fits, so the block is always one the
 * server accepts.
 */
export function retypeChart(
  block: PageBlock,
  table: TableView,
  type: ChartType,
  linked: readonly TableView[] = [],
): PageBlock {
  const { groupBy: _groupBy, chart: before, ...rest } = block;
  const find = (name: string | undefined) =>
    table.fields.find((field) => field.name === name);
  if (type === 'scatter') {
    const numbers = chartNumberFields(table);
    const kept = block.fields.filter((name) =>
      numbers.some((field) => field.name === name),
    );
    const fields = [...kept, ...numbers.map((field) => field.name)]
      .filter((name, index, all) => all.indexOf(name) === index)
      .slice(0, 2);
    return { ...rest, fields, chart: { type, total: 'count' } };
  }
  const field = before?.type === 'scatter' ? undefined : find(block.fields[0]);
  const fits =
    !!before &&
    !!field &&
    chartMeasures(table, type).some(
      (measure) => measure.field === field && measure.total === before.total,
    );
  const fields = fits ? [field.name] : ['id'];
  const total: TotalKind = fits ? before.total : 'count';
  if (SINGLE_CHART_TYPES.includes(type)) {
    const goal = before?.goal ?? (type === 'gauge' ? DEFAULT_GOAL : undefined);
    return {
      ...rest,
      fields,
      chart: { type, total, ...(goal === undefined ? {} : { goal }) },
    };
  }
  const groups = chartGroupOptions(table, linked);
  const usable = (name: string | undefined) =>
    type !== 'heatmap' || chartSeriesFields(table, name).length > 0;
  const group =
    groups.find((item) => item.value === block.groupBy && usable(item.value)) ??
    groups.find((item) => usable(item.value));
  const chart: BlockChart = { type, total };
  const bucket =
    group && isTimeField(group.field) ? (before?.bucket ?? 'month') : undefined;
  let seriesBy: string | undefined;
  if (SERIES_CHART_TYPES.includes(type)) {
    const options = chartSeriesFields(table, group?.value);
    seriesBy = options.find((item) => item.name === before?.seriesBy)?.name;
    if (seriesBy === undefined && type === 'heatmap')
      seriesBy = options[0]?.name;
  }
  return {
    ...rest,
    fields,
    ...(group ? { groupBy: group.value } : {}),
    chart: {
      ...chart,
      ...(bucket ? { bucket } : {}),
      ...(seriesBy ? { seriesBy } : {}),
    },
  };
}

/** The date, and date and time, fields of `table` a calendar block may place its records by. */
export function dateFields(table: TableView): FieldView[] {
  return table.fields.filter(
    (field) => field.kind === 'date' || field.kind === 'datetime',
  );
}

/**
 * A new block of `kind` on `table`: every field it may show but the id and creation time. A kanban block groups by the
 * table's first choice field and shows on its cards the first three other fields; a calendar block places its records
 * by the table's first date field and names each by the first other field.
 */
/** A new chart block that starts as a chart of `type`, for when the person picks the kind of chart as they add it. */
export function newChart(table: TableView, type: ChartType): PageBlock {
  return retypeChart(newBlock('chart', table), table, type);
}

export function newBlock(kind: BlockKind, table: TableView): PageBlock {
  // A chart starts by counting the records, in a bar per choice of the first choice field when the table has one.
  if (kind === 'chart') {
    const [group] = groupFields(table);
    return {
      kind,
      fields: ['id'],
      chart: { type: group ? 'bars' : 'number', total: 'count' },
      ...(group ? { groupBy: group.name } : {}),
    };
  }
  if (kind === 'calendar') {
    const [date] = dateFields(table);
    return {
      kind,
      ...(date ? { dateField: date.name } : {}),
      fields: blockFieldOptions(kind, table)
        .filter((field) => field.kind !== 'system' && field.name !== date?.name)
        .slice(0, 1)
        .map((field) => field.name),
    };
  }
  if (kind === 'kanban') {
    const [group] = groupFields(table);
    return {
      kind,
      ...(group ? { groupBy: group.name } : {}),
      fields: blockFieldOptions(kind, table)
        .filter(
          (field) => field.kind !== 'system' && field.name !== group?.name,
        )
        .slice(0, 3)
        .map((field) => field.name),
    };
  }
  return {
    kind,
    fields: blockFieldOptions(kind, table)
      .filter((field) => field.name !== 'id' && field.name !== 'createdAt')
      .map((field) => field.name),
  };
}

/** A link of another table to the page's table, which a related block lists by. */
export interface IncomingLink {
  readonly table: TableView;
  readonly via: FieldView;
}

/** The link fields of `tables` that link to `target`. */
export function incomingLinks(
  target: string,
  tables: readonly TableView[],
): IncomingLink[] {
  return tables.flatMap((table) =>
    table.fields
      .filter((field) => field.kind === 'link' && field.target === target)
      .map((via) => ({ table, via })),
  );
}

/** A new related block that lists `link.table` by `link.via`: its fields but the link, the id and creation time. */
export function newRelatedBlock(link: IncomingLink): PageBlock {
  return {
    kind: 'related',
    table: link.table.name,
    via: link.via.name,
    fields: newBlock('related', link.table).fields.filter(
      (name) => name !== link.via.name,
    ),
  };
}

/**
 * Related block `block` made to list `link.table` by `link.via` instead, with that table's fields; where the block
 * shows on the page (its heading, width and tab) stays as it was.
 */
export function relinkedBlock(block: PageBlock, link: IncomingLink): PageBlock {
  return {
    ...newRelatedBlock(link),
    ...(block.title !== undefined ? { title: block.title } : {}),
    ...(block.width !== undefined ? { width: block.width } : {}),
    ...(block.tab !== undefined ? { tab: block.tab } : {}),
  };
}

/** The blocks a new page starts with: the records as a table, and a form that adds one. */
export function defaultBlocks(table: TableView): PageBlock[] {
  return [newBlock('table', table), newBlock('form', table)];
}

/** The table a block shows its fields from: its own `table` for a related block, the page's for the others. */
export function blockTable(
  block: PageBlock,
  table: TableView,
  others: readonly TableView[],
): TableView | undefined {
  return block.kind === 'related'
    ? others.find((other) => other.name === block.table)
    : table;
}

/**
 * `fields` with `name` shown or hidden. A field keeps its place while it stays shown, and a field turned on joins the
 * end, so the order the builder chose for the block survives; `table` only drops names it no longer has.
 */
export function toggledField(
  table: Pick<TableView, 'fields'>,
  fields: readonly string[],
  name: string,
  on: boolean,
): string[] {
  const known = new Set(table.fields.map((field) => field.name));
  const kept = fields.filter((field) => field !== name && known.has(field));
  return on && known.has(name) ? [...kept, name] : kept;
}

/** `blocks` with the block at `index` moved by `by` places, or unchanged at either end. */
export function moved<T>(blocks: readonly T[], index: number, by: -1 | 1): T[] {
  const target = index + by;
  const next = [...blocks];
  if (target < 0 || target >= next.length) return next;
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

/**
 * `items` with tab `from` moved to where tab `to` is, `tabOf` naming an item's tab. A page orders its tabs by their
 * first block, so the blocks without a tab come first, then each tab's blocks in the new order of the tabs, each tab
 * keeping its blocks' order. Unchanged when either tab has no blocks.
 */
export function movedTab<T>(
  items: readonly T[],
  tabOf: (item: T) => string | undefined,
  from: string,
  to: string,
): T[] {
  const tabs: string[] = [];
  for (const item of items) {
    const tab = tabOf(item);
    if (tab !== undefined && !tabs.includes(tab)) tabs.push(tab);
  }
  const at = tabs.indexOf(from);
  const target = tabs.indexOf(to);
  if (at < 0 || target < 0 || at === target) return [...items];
  tabs.splice(at, 1);
  tabs.splice(target, 0, from);
  return [
    ...items.filter((item) => tabOf(item) === undefined),
    ...tabs.flatMap((tab) => items.filter((item) => tabOf(item) === tab)),
  ];
}

/**
 * The blocks that cannot be saved on `table`, by index: each shows a field, a form offers every required field, and
 * every button has a title.
 */
export function blockProblems(
  table: TableView,
  blocks: readonly PageBlock[],
): number[] {
  return blocks.flatMap((block, index) =>
    block.fields.length === 0 ||
    (block.kind === 'external' &&
      (block.table === undefined ||
        (block.via !== undefined && block.match === undefined))) ||
    (block.buttons ?? []).some((button) => !button.title.trim()) ||
    (block.kind === 'form' &&
      table.fields.some(
        (field) =>
          field.kind !== 'system' &&
          field.required &&
          !field.defaultValue &&
          !field.sequence &&
          !block.fields.includes(field.name),
      ))
      ? [index]
      : [],
  );
}

/** A key for each block that stays the same while the page shows it: its kind and fields, counted when repeated. */
export function blockKeys(blocks: readonly PageBlock[]): string[] {
  const seen = new Map<string, number>();
  return blocks.map((block) => {
    const base = `${block.kind}:${block.table ?? ''}.${block.via ?? ''}:${block.fields.join(',')}`;
    const count = (seen.get(base) ?? 0) + 1;
    seen.set(base, count);
    return `${base}#${String(count)}`;
  });
}
