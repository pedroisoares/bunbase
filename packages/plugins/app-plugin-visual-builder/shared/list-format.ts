/**
 * How a table block presents its records beyond their columns: totals under the columns, worked out by the database
 * over every record the list holds; and row colours, a colour for the rows whose record meets conditions, such as a
 * ticket past its deadline in red. Grouping a table block by a choice field reuses `PageBlock.groupBy`.
 */
import type { RecordCondition, RecordValue } from './data.js';
import type { BadgeColor, DateBucket } from './pages.js';
import { USER_ME, type FieldView } from './tables.js';

/** What a total works out: the sum, the average, the lowest, the highest, or how many records hold a value. */
export const TOTAL_KINDS = ['sum', 'avg', 'min', 'max', 'count'] as const;

export type TotalKind = (typeof TOTAL_KINDS)[number];

/** The totals of a table block, by field: one total under each column that has one. */
export type BlockTotals = Readonly<Record<string, TotalKind>>;

/** The totals a field can have: numbers all of them, dates their range, any other value field how many hold one. */
export function totalKindsOf(
  field: Pick<FieldView, 'kind' | 'name'>,
): readonly TotalKind[] {
  switch (field.kind) {
    case 'integer':
    case 'decimal':
      return TOTAL_KINDS;
    case 'date':
    case 'datetime':
      return ['min', 'max', 'count'];
    case 'system':
      return field.name === 'id' ? ['count'] : ['min', 'max', 'count'];
    case 'attachment':
    case 'longText':
      return [];
    default:
      return ['count'];
  }
}

/** The key of one total in a summary: `sum.amount`. */
export function totalKey(field: string, kind: TotalKind): string {
  return `${kind}.${field}`;
}

/** A value of a condition of a row colour that stands for the day the list is looked at, for dates and times. */
export const TODAY = '@today';

/** The comparisons `TODAY` takes. */
export const TODAY_OPERATORS: readonly RecordCondition['op'][] = [
  'eq',
  'ne',
  'gt',
  'gte',
  'lt',
  'lte',
];

/** A row colour: the rows whose record meets every condition take the colour. */
export interface RowColor {
  readonly when: readonly RecordCondition[];
  readonly color: BadgeColor;
}

/** The most row colours a block has, and the most conditions one has. */
export const MAX_ROW_COLORS = 5;
export const MAX_ROW_COLOR_CONDITIONS = 5;

/** What a record is compared with: the day it is, in the viewer's time zone, and who they are. */
export interface RowContext {
  /** `YYYY-MM-DD`. */
  readonly today: string;
  /** The viewer's user id, for `@me`. */
  readonly user?: string;
}

/** A day in the viewer's time zone as `YYYY-MM-DD`. */
export function localDay(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${String(date.getFullYear())}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

const empty = (value: RecordValue | undefined) =>
  value === undefined || value === null || value === '';

/** Orders two values of a kind: negative, zero or positive. */
function compare(a: string | number, b: string | number): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/**
 * Whether `value`, of `field`, meets `condition`, as the records API compares it: texts ignoring case, `ne` and
 * `notContains` also met without a value, a date as `YYYY-MM-DD` and a date and time as an instant, or by its day in
 * the viewer's time zone when compared with `TODAY`.
 */
export function meetsRecordCondition(
  field: Pick<FieldView, 'kind' | 'name'>,
  value: RecordValue | undefined,
  condition: RecordCondition,
  context: RowContext,
): boolean {
  const { op } = condition;
  if (op === 'empty') return empty(value);
  if (op === 'notEmpty') return !empty(value);
  let wanted = condition.value;
  if (wanted === USER_ME) wanted = context.user ?? null;
  if (empty(value)) return op === 'ne' || op === 'notContains';
  if (op === 'contains' || op === 'notContains') {
    const found = String(value)
      .toLowerCase()
      .includes(String(wanted ?? '').toLowerCase());
    return op === 'contains' ? found : !found;
  }
  let left: string | number;
  let right: string | number;
  const instant =
    field.kind === 'datetime' ||
    (field.kind === 'system' && field.name !== 'id');
  if (wanted === TODAY) {
    left = instant
      ? localDay(new Date(String(value)))
      : String(value).slice(0, 10);
    right = context.today;
  } else if (instant) {
    left = Date.parse(String(value));
    right = Date.parse(String(wanted));
  } else if (typeof value === 'number') {
    left = value;
    right = Number(wanted);
  } else if (typeof value === 'boolean') {
    left = value ? 1 : 0;
    right = wanted === true ? 1 : 0;
  } else {
    left = String(value);
    right = String(wanted ?? '');
  }
  const order = compare(left, right);
  switch (op) {
    case 'eq':
      return order === 0;
    case 'ne':
      return order !== 0;
    case 'gt':
      return order > 0;
    case 'gte':
      return order >= 0;
    case 'lt':
      return order < 0;
    case 'lte':
      return order <= 0;
    default:
      return false;
  }
}

/** The colour of the first row colour whose conditions `record` meets, or undefined. */
export function rowColorOf(
  fields: readonly Pick<FieldView, 'kind' | 'name'>[],
  colors: readonly RowColor[] | undefined,
  record: Readonly<Record<string, RecordValue | undefined>>,
  context: RowContext,
): BadgeColor | undefined {
  const byName = new Map(fields.map((field) => [field.name, field]));
  return colors?.find(
    (rule) =>
      rule.when.length > 0 &&
      rule.when.every((condition) => {
        const field = byName.get(condition.field);
        return (
          field !== undefined &&
          meetsRecordCondition(
            field,
            record[condition.field],
            condition,
            context,
          )
        );
      }),
  )?.color;
}

/** The totals of the records a list holds, as `GET /api/visualBuilder/data/{table}/records/totals` answers them. */
export interface RecordTotals {
  /** How many records the list holds. */
  readonly count: number;
  /** By `totalKey`: the total, or null when no record holds a value. */
  readonly totals: Readonly<Record<string, number | string | null>>;
  /**
   * With `groupBy`, the same for each value of the field, records without one as `null`: a choice, `true` or `false`,
   * or the key of the period of a date (`2026-12`); with `seriesBy` too, for each value of both.
   */
  readonly groups?: readonly {
    readonly value: string | null;
    /** With `seriesBy`, its value, records without one as `null`. */
    readonly series?: string | null;
    readonly count: number;
    readonly totals: Readonly<Record<string, number | string | null>>;
  }[];
  /** For groups of linked records or users, the name of each, by the group's value. */
  readonly labels?: Readonly<Record<string, string>>;
}

/** How the totals of a list are split: the field of each group and, for a date, its period; and a second field. */
export interface TotalsGrouping {
  /** For a date or a date and time `groupBy`: the period of each group; without it, the month. */
  readonly bucket?: DateBucket;
  /** A choice or yes or no field that splits each group. */
  readonly seriesBy?: string;
  /** The IANA time zone the periods of a date and time are counted in; without it, UTC. */
  readonly timeZone?: string;
}
