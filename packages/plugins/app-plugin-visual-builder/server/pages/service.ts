/**
 * The builder's pages, stored in `visualBuilderPages`. A page is checked against its table as it is when the page is
 * saved: the table exists, every block names fields the table has (a form only fields a person fills), and a form
 * offers every required field, so a record it sends can be accepted. The table may change later; a page then shows
 * the fields that still exist, and the form block is refused by the records API until the page is fixed.
 */
import { ApiError } from '@nocobase/app-server/router';
import type { DatabaseConnection } from '@nocobase/db';

import { VISUAL_BUILDER_NAMESPACE } from '../../shared/access.js';
import {
  chartHasGroups,
  SERIES_CHART_TYPES,
  SINGLE_CHART_TYPES,
  BUTTON_FIELD_KINDS,
  COLOR_KINDS,
  FILTER_KINDS,
  CALENDAR_FIELD_KINDS,
  LIST_KINDS,
  COLUMN_KINDS,
  showsSystemField,
  type PageBlock,
  type PageInput,
  type PagePatch,
  type PageView,
} from '../../shared/pages.js';
import {
  TODAY,
  TODAY_OPERATORS,
  totalKindsOf,
} from '../../shared/list-format.js';
import {
  chartFitsTotal,
  resolveChartGroup,
  isChartSeries,
  isTimeField,
} from '../../shared/charts.js';
import { filterable, type ExternalTableView } from '../../shared/external.js';
import type { TableView } from '../../shared/tables.js';
import { conditionViolations, sortProblem } from '../tables/records.js';
import type { VisualBuilderTables } from '../tables/service.js';

const domain = VISUAL_BUILDER_NAMESPACE;

/** The collection the pages are stored in. */
export const PAGES_COLLECTION = 'visualBuilderPages';

interface Violation {
  readonly field: string;
  readonly description: string;
}

function pageNotFound(name: string): ApiError {
  return new ApiError({
    status: 'NOT_FOUND',
    reason: 'PAGE_NOT_FOUND',
    domain,
    message: `The builder has no page "${name}".`,
  });
}

function pageExists(name: string): ApiError {
  return new ApiError({
    status: 'ALREADY_EXISTS',
    reason: 'PAGE_EXISTS',
    domain,
    message: `The builder already has a page "${name}".`,
  });
}

function invalidPage(violations: readonly Violation[]): ApiError {
  return new ApiError({
    status: 'INVALID_ARGUMENT',
    reason: 'INVALID_INPUT',
    domain,
    message: 'The page does not fit its table.',
    fieldViolations: violations.map(({ field, description }) => ({
      field,
      description,
    })),
  });
}

function instant(value: unknown): string {
  return value instanceof Date
    ? value.toISOString()
    : new Date(String(value)).toISOString();
}

function blocksOf(value: unknown): PageBlock[] {
  const parsed: unknown = typeof value === 'string' ? JSON.parse(value) : value;
  return Array.isArray(parsed) ? (parsed as PageBlock[]) : [];
}

/** What an external block may hold besides its fields, heading, width and tab. */
const EXTERNAL_BLOCK_KEYS = new Set([
  'kind',
  'title',
  'fields',
  'table',
  'via',
  'match',
  'width',
  'tab',
]);

/**
 * Every reason external block `block` does not fit: its external table must be registered, its fields must be columns
 * a reader may be shown, and a `via` column must be one the database can look records up by, equal to a field of
 * `table`, the page's table, on the record the page shows.
 */
function externalBlockViolations(
  table: TableView,
  block: PageBlock,
  index: number,
  externals: ReadonlyMap<string, ExternalTableView>,
): Violation[] {
  const violations: Violation[] = [];
  for (const key of Object.keys(block))
    if (!EXTERNAL_BLOCK_KEYS.has(key))
      violations.push({
        field: `blocks.${index}.${key}`,
        description: `An external block has no "${key}": it lists the records as they are, read only.`,
      });
  const external =
    block.table === undefined ? undefined : externals.get(block.table);
  if (!external)
    return [
      ...violations,
      {
        field: `blocks.${index}.table`,
        description: `The builder has no external table "${block.table ?? ''}".`,
      },
    ];
  const columns = new Map(external.fields.map((field) => [field.name, field]));
  for (const name of block.fields) {
    const field = columns.get(name);
    if (!field || field.hidden || field.kind === 'other')
      violations.push({
        field: `blocks.${index}.fields`,
        description: `The external table "${external.name}" shows no column "${name}".`,
      });
  }
  if (block.via === undefined) {
    if (block.match !== undefined)
      violations.push({
        field: `blocks.${index}.via`,
        description:
          'Name the column of the external table that equals `match`.',
      });
    return violations;
  }
  const via = columns.get(block.via);
  if (!via || !filterable(via))
    violations.push({
      field: `blocks.${index}.via`,
      description: `The external table "${external.name}" cannot be looked up by "${block.via}": only by its primary key or a column an index starts with.`,
    });
  const match = table.fields.find((field) => field.name === block.match);
  if (!match || match.kind === 'attachment' || match.kind === 'longText')
    violations.push({
      field: `blocks.${index}.match`,
      description: `The table "${table.name}" has no field "${block.match ?? ''}" to match "${block.via}" with.`,
    });
  return violations;
}

/**
 * Every reason the blocks do not fit `table`. A `related` block's fields are checked against its own table, found in
 * `others` by name, whose `via` field must link to `table`.
 */
export function blockViolations(
  table: TableView,
  blocks: readonly PageBlock[],
  others: ReadonlyMap<string, TableView> = new Map(),
  externals: ReadonlyMap<string, ExternalTableView> = new Map(),
): Violation[] {
  const violations: Violation[] = [];
  blocks.forEach((block, index) => {
    if (block.kind === 'external') {
      violations.push(
        ...externalBlockViolations(table, block, index, externals),
      );
      return;
    }
    if (block.match !== undefined)
      violations.push({
        field: `blocks.${index}.match`,
        description: 'Only an external block matches a field of the record.',
      });
    const at = `blocks.${index}.fields`;
    let shown = table;
    if (block.kind === 'related') {
      const other =
        block.table === undefined ? undefined : others.get(block.table);
      if (!other) {
        violations.push({
          field: `blocks.${index}.table`,
          description: `The builder has no table "${block.table ?? ''}".`,
        });
        return;
      }
      const via = other.fields.find((field) => field.name === block.via);
      if (via?.kind !== 'link' || via.target !== table.name) {
        violations.push({
          field: `blocks.${index}.via`,
          description: `The table "${other.name}" has no field "${block.via ?? ''}" that links to "${table.name}".`,
        });
        return;
      }
      shown = other;
    } else if (block.table !== undefined || block.via !== undefined)
      violations.push({
        field: `blocks.${index}.table`,
        description: 'Only a related block lists another table.',
      });
    const fields = new Map(shown.fields.map((field) => [field.name, field]));
    for (const name of block.fields) {
      const field = fields.get(name);
      if (!field)
        violations.push({
          field: at,
          description: `The table has no field "${name}".`,
        });
      else if (field.kind === 'system' && !showsSystemField(block.kind, name))
        violations.push({
          field: at,
          description: `A form cannot fill "${name}", which is filled automatically.`,
        });
    }
    if (block.views !== undefined && block.kind !== 'table')
      violations.push({
        field: `blocks.${index}.views`,
        description: 'Only a table block has saved views.',
      });
    else
      for (const [number, view] of (block.views ?? []).entries()) {
        for (const violation of conditionViolations(table, view.conditions))
          violations.push({
            field: `blocks.${index}.views.${number}.conditions.${violation.field}`,
            description: violation.description,
          });
        const problem = view.sort && sortProblem(table, view.sort);
        if (problem)
          violations.push({
            field: `blocks.${index}.views.${number}.sort`,
            description: problem,
          });
      }
    if (block.filter !== undefined && !FILTER_KINDS.includes(block.kind))
      violations.push({
        field: `blocks.${index}.filter`,
        description:
          'Only a table, kanban, calendar or chart block lists its records by conditions.',
      });
    else
      for (const violation of conditionViolations(table, block.filter ?? []))
        violations.push({
          field: `blocks.${index}.filter.${violation.field}`,
          description: violation.description,
        });
    for (const name of Object.keys(block.spans ?? {}))
      if (!COLUMN_KINDS.includes(block.kind))
        violations.push({
          field: `blocks.${index}.spans`,
          description:
            'Only a form or details block lays its fields out in columns.',
        });
      else if (!block.fields.includes(name))
        violations.push({
          field: `blocks.${index}.spans`,
          description: `The block does not show "${name}".`,
        });
    for (const [name, colors] of Object.entries(block.colors ?? {})) {
      const field = shown.fields.find((item) => item.name === name);
      if (!COLOR_KINDS.includes(block.kind))
        violations.push({
          field: `blocks.${index}.colors`,
          description: 'A form shows no badges.',
        });
      else if (field?.kind !== 'choice')
        violations.push({
          field: `blocks.${index}.colors`,
          description: `The table has no choice field "${name}".`,
        });
      else
        for (const value of Object.keys(colors))
          if (!(field.choices ?? []).includes(value))
            violations.push({
              field: `blocks.${index}.colors.${name}`,
              description: `"${name}" offers no choice "${value}".`,
            });
    }
    if (block.counts !== undefined && block.kind !== 'table')
      violations.push({
        field: `blocks.${index}.counts`,
        description:
          'Only a table block counts the records of its saved views.',
      });
    if (block.opens !== undefined && !LIST_KINDS.includes(block.kind))
      violations.push({
        field: `blocks.${index}.opens`,
        description:
          'Only a table, kanban or calendar block opens a page on a record.',
      });
    if (block.kind === 'kanban') {
      const group = table.fields.find((field) => field.name === block.groupBy);
      if (group?.kind !== 'choice')
        violations.push({
          field: `blocks.${index}.groupBy`,
          description: `A kanban block groups its cards by a choice field; the table has no choice field "${block.groupBy ?? ''}".`,
        });
    } else if (block.kind === 'chart') {
      violations.push(...chartViolations(table, block, index, others));
    } else if (block.groupBy !== undefined) {
      const group = table.fields.find((field) => field.name === block.groupBy);
      if (block.kind !== 'table')
        violations.push({
          field: `blocks.${index}.groupBy`,
          description: 'Only a table or kanban block groups its records.',
        });
      else if (group?.kind !== 'choice')
        violations.push({
          field: `blocks.${index}.groupBy`,
          description: `A table block groups its records by a choice field; the table has no choice field "${block.groupBy}".`,
        });
    }
    if (block.chart !== undefined && block.kind !== 'chart')
      violations.push({
        field: `blocks.${index}.chart`,
        description: 'Only a chart block shows a chart.',
      });
    if (block.kind === 'calendar') {
      const date = table.fields.find((field) => field.name === block.dateField);
      if (
        !date ||
        !(CALENDAR_FIELD_KINDS as readonly string[]).includes(date.kind)
      )
        violations.push({
          field: `blocks.${index}.dateField`,
          description: `A calendar block places its records by a date or date and time field; the table has no such field "${block.dateField ?? ''}".`,
        });
    } else if (block.dateField !== undefined)
      violations.push({
        field: `blocks.${index}.dateField`,
        description: 'Only a calendar block places its records by a date.',
      });
    violations.push(...listFormatViolations(table, block, index));
    violations.push(...detailsViolations(table, block, index));
    if (block.columns !== undefined && !COLUMN_KINDS.includes(block.kind))
      violations.push({
        field: `blocks.${index}.columns`,
        description:
          'Only a form or details block lays its fields out in columns.',
      });
    if (block.kind === 'form')
      for (const field of table.fields)
        if (
          field.kind !== 'system' &&
          field.required &&
          !field.defaultValue &&
          !field.sequence &&
          !block.fields.includes(field.name)
        )
          violations.push({
            field: at,
            description: `A form must offer the required field "${field.name}".`,
          });
  });
  return violations;
}

/** Why the chart of `block`, a chart block at `index`, does not fit `table`. */
function chartViolations(
  table: TableView,
  block: PageBlock,
  index: number,
  others: ReadonlyMap<string, TableView>,
): Violation[] {
  const violations: Violation[] = [];
  const at = `blocks.${index}`;
  const chart = block.chart;
  if (!chart)
    return [
      { field: `${at}.chart`, description: 'A chart block needs a chart.' },
    ];
  const find = (name: string | undefined) =>
    table.fields.find((item) => item.name === name);
  if (chart.type === 'scatter') {
    const numbers = block.fields.map(find);
    if (
      numbers.length !== 2 ||
      numbers.some(
        (field) => field?.kind !== 'integer' && field?.kind !== 'decimal',
      )
    )
      violations.push({
        field: `${at}.fields`,
        description:
          'A scatter chart places each record by two number fields of the table.',
      });
    if (chart.total !== 'count')
      violations.push({
        field: `${at}.chart.total`,
        description: 'A scatter chart shows no total; it takes count.',
      });
  } else {
    const [name, ...more] = block.fields;
    const field = find(name);
    if (more.length)
      violations.push({
        field: `${at}.fields`,
        description: 'A chart block works out the total of one field.',
      });
    else if (field && !totalKindsOf(field).includes(chart.total))
      violations.push({
        field: `${at}.chart.total`,
        description: `"${field.name}" has no ${chart.total} total.`,
      });
    else if (field && !chartFitsTotal(chart.type, field, chart.total))
      violations.push({
        field: `${at}.chart.total`,
        description: `A chart of ${chart.type} cannot show the ${chart.total} of "${field.name}": its parts add up to a whole, so it takes a sum or a count, and only a KPI card or a table shows a date.`,
      });
  }
  const group =
    block.groupBy === undefined
      ? undefined
      : resolveChartGroup(table, block.groupBy, (name) => others.get(name));
  if (chartHasGroups(chart.type)) {
    if (typeof group !== 'object')
      violations.push({
        field: `${at}.groupBy`,
        description:
          group ??
          `A chart of ${chart.type} groups its records by a choice, yes or no, date, link or user field, or by a field of a linked table.`,
      });
    else if (chart.bucket !== undefined && !isTimeField(group.field))
      violations.push({
        field: `${at}.chart.bucket`,
        description:
          'Only a chart grouped by a date puts its groups in periods.',
      });
  } else {
    if (block.groupBy !== undefined)
      violations.push({
        field: `${at}.groupBy`,
        description: `A chart of ${chart.type} has no groups.`,
      });
    if (chart.bucket !== undefined)
      violations.push({
        field: `${at}.chart.bucket`,
        description:
          'Only a chart grouped by a date puts its groups in periods.',
      });
  }
  if (chart.seriesBy !== undefined) {
    const series = find(chart.seriesBy);
    if (!SERIES_CHART_TYPES.includes(chart.type))
      violations.push({
        field: `${at}.chart.seriesBy`,
        description: `A chart of ${chart.type} does not split its groups.`,
      });
    else if (
      !series ||
      !isChartSeries(series) ||
      series.name === block.groupBy?.split('.')[0]
    )
      violations.push({
        field: `${at}.chart.seriesBy`,
        description: `A chart splits its groups by a choice or yes or no field other than its groups'; the table has no such field "${chart.seriesBy}".`,
      });
  } else if (chart.type === 'heatmap')
    violations.push({
      field: `${at}.chart.seriesBy`,
      description: 'A heatmap needs a choice or yes or no field for its rows.',
    });
  if (chart.goal !== undefined && !SINGLE_CHART_TYPES.includes(chart.type))
    violations.push({
      field: `${at}.chart.goal`,
      description: `A chart of ${chart.type} has no goal.`,
    });
  else if (chart.goal === undefined && chart.type === 'gauge')
    violations.push({
      field: `${at}.chart.goal`,
      description: 'A gauge needs a goal, the end of its dial.',
    });
  return violations;
}

/** Why the in-place editing, read-only fields and buttons of `block`, the block at `index`, do not fit `table`. */
function detailsViolations(
  table: TableView,
  block: PageBlock,
  index: number,
): Violation[] {
  const violations: Violation[] = [];
  const details = block.kind === 'details';
  for (const key of ['editInPlace', 'readOnly', 'buttons'] as const)
    if (block[key] !== undefined && !details)
      violations.push({
        field: `blocks.${index}.${key}`,
        description: 'Only a details block changes the record it shows.',
      });
  if (!details) return violations;
  for (const name of block.readOnly ?? [])
    if (!block.fields.includes(name))
      violations.push({
        field: `blocks.${index}.readOnly`,
        description: `The block does not show "${name}".`,
      });
  for (const [number, button] of (block.buttons ?? []).entries())
    for (const [name, value] of Object.entries(button.set)) {
      const at = `blocks.${index}.buttons.${number}.set.${name}`;
      const field = table.fields.find((item) => item.name === name);
      if (
        !field ||
        !(BUTTON_FIELD_KINDS as readonly string[]).includes(field.kind)
      )
        violations.push({
          field: at,
          description: `The table has no choice or yes or no field "${name}".`,
        });
      else if (
        field.kind === 'boolean'
          ? typeof value !== 'boolean'
          : value !== null &&
            !(
              typeof value === 'string' && (field.choices ?? []).includes(value)
            )
      )
        violations.push({
          field: at,
          description:
            field.kind === 'boolean'
              ? `"${name}" is set to true or false.`
              : `"${name}" offers no choice "${String(value)}".`,
        });
    }
  return violations;
}

export class VisualBuilderPages {
  public constructor(
    private readonly tables: VisualBuilderTables,
    private readonly connection: () => DatabaseConnection,
    /** The external tables, which an external block shows. */
    private readonly externals: () => Promise<
      readonly ExternalTableView[]
    > = () => Promise.resolve([]),
  ) {}

  /** Every page, by title. */
  public async list(): Promise<PageView[]> {
    const rows = await this.repository().findMany({});
    return rows
      .map((row) => this.view(row))
      .sort((a, b) => a.title.localeCompare(b.title));
  }

  public async get(name: string): Promise<PageView> {
    const row = await this.find(name);
    if (!row) throw pageNotFound(name);
    return this.view(row);
  }

  public async create(input: PageInput): Promise<PageView> {
    if (await this.find(input.name)) throw pageExists(input.name);
    await this.check(input.table, input.blocks, input.name);
    const now = new Date();
    const { record } = await this.repository().createOne({
      values: {
        name: input.name,
        title: input.title,
        description: input.description ?? null,
        builderTable: input.table,
        blocks: input.blocks,
        wide: input.wide ?? null,
        createdAt: now,
        updatedAt: now,
      } as never,
    });
    return this.view(record);
  }

  /** Changes what `patch` names; the blocks are checked against the table the page will show. */
  public async update(name: string, patch: PagePatch): Promise<PageView> {
    const current = await this.get(name);
    const table = patch.table ?? current.table;
    const blocks = patch.blocks ?? current.blocks;
    if (patch.table !== undefined || patch.blocks !== undefined)
      await this.check(table, blocks, name);
    const values: Record<string, unknown> = { updatedAt: new Date() };
    if (patch.title !== undefined) values.title = patch.title;
    if (patch.description !== undefined)
      values.description = patch.description || null;
    if (patch.table !== undefined) values.builderTable = patch.table;
    if (patch.blocks !== undefined) values.blocks = patch.blocks;
    if (patch.wide !== undefined) values.wide = patch.wide;
    const { record } = await this.repository().updateOne({
      filter: { name } as never,
      values: values as never,
    });
    return this.view(record);
  }

  public async delete(name: string): Promise<void> {
    await this.get(name);
    await this.repository().deleteOne({ filter: { name } as never });
  }

  /** Checks `blocks` against `tableName`, for the page `name`, which a table block may open on its own records. */
  private async check(
    tableName: string,
    blocks: readonly PageBlock[],
    name: string,
  ): Promise<void> {
    const table = await this.tables.get(tableName).catch((error: unknown) => {
      if (error instanceof ApiError && error.reason === 'TABLE_NOT_FOUND')
        throw invalidPage([
          {
            field: 'table',
            description: `The builder has no table "${tableName}".`,
          },
        ]);
      throw error;
    });
    const others = new Map<string, TableView>();
    // A chart grouped by a field of a linked table is checked against that table.
    const wanted = blocks.flatMap((block) => {
      if (block.kind === 'related' && block.table) return [block.table];
      const [link, inner] = block.groupBy?.split('.') ?? [];
      const target =
        block.kind === 'chart' && inner !== undefined
          ? table.fields.find((field) => field.name === link)?.target
          : undefined;
      return target ? [target] : [];
    });
    for (const other of wanted)
      if (!others.has(other))
        try {
          others.set(other, await this.tables.get(other));
        } catch (error) {
          if (!(
            error instanceof ApiError && error.reason === 'TABLE_NOT_FOUND'
          ))
            throw error;
        }
    const externals = blocks.some((block) => block.kind === 'external')
      ? new Map((await this.externals()).map((item) => [item.name, item]))
      : new Map<string, ExternalTableView>();
    const violations = blockViolations(table, blocks, others, externals);
    for (const [index, block] of blocks.entries()) {
      if (block.opens === undefined || block.opens === name) continue;
      const opened = await this.find(block.opens);
      if (!opened || opened.builderTable !== tableName)
        violations.push({
          field: `blocks.${index}.opens`,
          description: `The builder has no page "${block.opens}" of the table "${tableName}".`,
        });
    }
    if (violations.length) throw invalidPage(violations);
  }

  private async find(
    name: string,
  ): Promise<Record<string, unknown> | undefined> {
    return (
      (await this.repository().findOne({ filter: { name } as never })) ??
      undefined
    );
  }

  private repository() {
    return this.connection().repository(PAGES_COLLECTION);
  }

  private view(row: Record<string, unknown>): PageView {
    const description = row.description;
    return {
      name: String(row.name),
      title: String(row.title),
      ...(typeof description === 'string' && description
        ? { description }
        : {}),
      table: String(row.builderTable),
      blocks: blocksOf(row.blocks),
      ...(row.wide === true || row.wide === 1 ? { wide: true } : {}),
      createdAt: instant(row.createdAt),
      updatedAt: instant(row.updatedAt),
    };
  }
}

/** Why the totals and row colours of `block` do not fit `table`, if they do not. */
function listFormatViolations(
  table: TableView,
  block: PageBlock,
  index: number,
): Violation[] {
  const violations: Violation[] = [];
  if (block.totals !== undefined || block.rowColors !== undefined)
    if (block.kind !== 'table')
      return [
        {
          field: `blocks.${index}.${block.totals !== undefined ? 'totals' : 'rowColors'}`,
          description: 'Only a table block has totals and row colours.',
        },
      ];
  for (const [name, kind] of Object.entries(block.totals ?? {})) {
    const field = table.fields.find((item) => item.name === name);
    if (!block.fields.includes(name))
      violations.push({
        field: `blocks.${index}.totals.${name}`,
        description: `The block does not show "${name}".`,
      });
    else if (!field || !totalKindsOf(field).includes(kind))
      violations.push({
        field: `blocks.${index}.totals.${name}`,
        description: `"${name}" has no ${kind} total.`,
      });
  }
  for (const [number, color] of (block.rowColors ?? []).entries()) {
    const at = `blocks.${index}.rowColors.${number}.when`;
    // `TODAY` stands for a day, which it is checked as; only a date or a date and time compares with it.
    const today = new Date().toISOString();
    const conditions = color.when.map((condition) => {
      if (condition.value !== TODAY) return condition;
      const field = table.fields.find((item) => item.name === condition.field);
      return field?.kind === 'date'
        ? { ...condition, value: today.slice(0, 10) }
        : field?.kind === 'datetime' ||
            (field?.kind === 'system' && field.name !== 'id')
          ? { ...condition, value: today }
          : condition;
    });
    for (const [position, condition] of color.when.entries())
      if (condition.value === TODAY && !TODAY_OPERATORS.includes(condition.op))
        violations.push({
          field: `${at}.${position}`,
          description: `"${condition.op}" does not compare with today.`,
        });
    for (const violation of conditionViolations(table, conditions))
      violations.push({
        field: `${at}.${violation.field}`,
        description: violation.description,
      });
  }
  return violations;
}
