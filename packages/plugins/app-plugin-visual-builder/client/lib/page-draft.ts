import {
  showsSystemField,
  type BlockKind,
  type PageBlock,
} from '../../shared/pages.js';
import type { FieldView, TableView } from '../../shared/tables.js';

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
