/**
 * The periods of a chart grouped by a date: the key of the period a date falls in, in the viewer's time zone for a date
 * and time, and the periods between two keys, so a line over the months has a point for a month without records.
 */
import type { TotalKind } from './list-format.js';
import {
  CHART_GROUP_KINDS,
  CHART_SERIES_KINDS,
  type ChartType,
  type DateBucket,
} from './pages.js';
import type { FieldView, TableView } from './tables.js';

/** The points of a scatter chart: the two values of each record, the most recent first, and how many records hold both. */
export interface ChartPoints {
  readonly total: number;
  readonly points: readonly (readonly [number, number])[];
}

/** The longest run of periods a chart fills between its first and last group. */
export const MAX_BUCKET_RUN = 1000;

/** The parts of the day an instant falls on in `timeZone`; `null` for a time zone the runtime does not know. */
function dayIn(
  instant: Date,
  timeZone: string,
): { year: number; month: number; day: number } | null {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(instant);
    const part = (type: string) =>
      Number(parts.find((item) => item.type === type)?.value);
    return { year: part('year'), month: part('month'), day: part('day') };
  } catch {
    return null;
  }
}

/** Whether the runtime knows the IANA time zone `timeZone`. */
export function isTimeZone(timeZone: string): boolean {
  return dayIn(new Date(0), timeZone) !== null;
}

const pad = (value: number, length = 2) => String(value).padStart(length, '0');

/** The key of a period: `2026-12-10`, `2026-12`, `2026-Q4` or `2026`. */
function keyOf(
  bucket: DateBucket,
  year: number,
  month: number,
  day: number,
): string {
  switch (bucket) {
    case 'day':
      return `${pad(year, 4)}-${pad(month)}-${pad(day)}`;
    case 'month':
      return `${pad(year, 4)}-${pad(month)}`;
    case 'quarter':
      return `${pad(year, 4)}-Q${String(Math.ceil(month / 3))}`;
    case 'year':
      return pad(year, 4);
  }
}

/**
 * The key of the period `value` falls in: a date (`YYYY-MM-DD`) by its own day, an instant by its day in `timeZone`;
 * `null` for no value or one that is not a date.
 */
export function bucketKey(
  value: unknown,
  bucket: DateBucket,
  instant: boolean,
  timeZone = 'UTC',
): string | null {
  if (value === null || value === undefined || value === '') return null;
  if (!instant) {
    const text =
      value instanceof Date
        ? value.toISOString().slice(0, 10)
        : typeof value === 'string'
          ? value
          : '';
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(text);
    if (!match) return null;
    return keyOf(bucket, Number(match[1]), Number(match[2]), Number(match[3]));
  }
  const time =
    value instanceof Date
      ? value
      : typeof value === 'string' || typeof value === 'number'
        ? new Date(value)
        : new Date(Number.NaN);
  if (Number.isNaN(time.getTime())) return null;
  const day = dayIn(time, timeZone) ?? dayIn(time, 'UTC');
  return day ? keyOf(bucket, day.year, day.month, day.day) : null;
}

/** The period after the one of `key`, or `null` for a key that is not one of `bucket`. */
function nextKey(key: string, bucket: DateBucket): string | null {
  switch (bucket) {
    case 'day': {
      const time = new Date(`${key}T00:00:00Z`);
      if (Number.isNaN(time.getTime())) return null;
      time.setUTCDate(time.getUTCDate() + 1);
      return time.toISOString().slice(0, 10);
    }
    case 'month': {
      const match = /^(\d{4})-(\d{2})$/.exec(key);
      if (!match) return null;
      const month = Number(match[2]);
      return month === 12
        ? `${pad(Number(match[1]) + 1, 4)}-01`
        : `${match[1]}-${pad(month + 1)}`;
    }
    case 'quarter': {
      const match = /^(\d{4})-Q([1-4])$/.exec(key);
      if (!match) return null;
      const quarter = Number(match[2]);
      return quarter === 4
        ? `${pad(Number(match[1]) + 1, 4)}-Q1`
        : `${match[1]}-Q${String(quarter + 1)}`;
    }
    case 'year':
      return /^\d{4}$/.test(key) ? pad(Number(key) + 1, 4) : null;
  }
}

/**
 * Every period from the first of `keys` to the last, in order, so the periods without records show as gaps of zero;
 * the keys themselves, sorted, when the run would be longer than `MAX_BUCKET_RUN` or a key is not one of `bucket`.
 */
export function bucketRun(
  keys: readonly string[],
  bucket: DateBucket,
): string[] {
  const sorted = [...new Set(keys)].sort();
  const first = sorted[0];
  const last = sorted.at(-1);
  if (first === undefined || last === undefined) return [];
  const run: string[] = [first];
  let key: string | null = first;
  while (key !== last) {
    key = nextKey(key, bucket);
    if (key === null || key > last || run.length >= MAX_BUCKET_RUN)
      return sorted;
    run.push(key);
  }
  return run;
}

/** Whether a chart, or a table block, may group records by `field`: a choice, a yes or no, or a date. */
export function isChartGroup(field: Pick<FieldView, 'kind' | 'name'>): boolean {
  return (
    (CHART_GROUP_KINDS as readonly string[]).includes(field.kind) ||
    isTimeField(field)
  );
}

/** Whether a chart may split its groups by `field`: a choice or a yes or no. */
export function isChartSeries(
  field: Pick<FieldView, 'kind' | 'name'>,
): boolean {
  return (CHART_SERIES_KINDS as readonly string[]).includes(field.kind);
}

/** Whether `field` holds a date or an instant, the builder's own times included. */
export function isTimeField(field: Pick<FieldView, 'kind' | 'name'>): boolean {
  return field.kind === 'date' || isInstantField(field);
}

/** Whether `field` holds an instant: a date and time, or when a record was created or last changed. */
export function isInstantField(
  field: Pick<FieldView, 'kind' | 'name'>,
): boolean {
  return (
    field.kind === 'datetime' ||
    (field.kind === 'system' && field.name !== 'id')
  );
}

/** The chart types whose marks add up to a whole, so they take only a sum or a count. */
export const ADDITIVE_CHART_TYPES: readonly ChartType[] = [
  'pie',
  'donut',
  'funnel',
  'treemap',
  'waterfall',
];

/** The chart types that show a total as text, so a date's lowest or highest fits them. */
export const TEXT_CHART_TYPES: readonly ChartType[] = ['number', 'table'];

/** Whether a total of `kind` adds up over groups: a count or a sum. */
export function isAdditive(kind: TotalKind): boolean {
  return kind === 'count' || kind === 'sum';
}

/** Whether a chart of `type` can show the total `kind` of `field`. */
export function chartFitsTotal(
  type: ChartType,
  field: Pick<FieldView, 'kind' | 'name'>,
  kind: TotalKind,
): boolean {
  if (ADDITIVE_CHART_TYPES.includes(type) && !isAdditive(kind)) return false;
  // A date's lowest or highest is a day, which reads as text and draws no mark.
  if (
    !TEXT_CHART_TYPES.includes(type) &&
    isTimeField(field) &&
    kind !== 'count'
  )
    return false;
  return true;
}

/** The field kinds of the page's own table a chart groups by beside `CHART_GROUP_KINDS`: a link, by the linked record, and a user. */
export const CHART_RECORD_GROUP_KINDS = ['link', 'user'] as const;

/**
 * What a chart groups its records by: a field of its own table, or, through a link field (`link`), a field of the
 * linked table, written `link.field`, so a chart of tickets shows them by the city of their place.
 */
export interface ChartGroup {
  /** The link field of the chart's own table the group reads through. */
  readonly link?: Pick<FieldView, 'kind' | 'name' | 'target'>;
  /** The field the records are grouped by: of the chart's table, or of the linked table. */
  readonly field: FieldView;
}

/**
 * The group `groupBy` names on `table`: a choice, yes or no, date, link or user field of its own, or `link.field`, a
 * choice, yes or no, or date field of the table a link field links to, which `targetOf` gives when the reader may read
 * it; a sentence saying why when it names none.
 */
export function resolveChartGroup(
  table: Pick<TableView, 'fields'>,
  groupBy: string,
  targetOf: (table: string) => Pick<TableView, 'fields' | 'title'> | undefined,
): ChartGroup | string {
  const [own, inner, ...more] = groupBy.split('.');
  const field = table.fields.find((item) => item.name === own);
  if (inner === undefined) {
    if (
      field &&
      (isChartGroup(field) ||
        (CHART_RECORD_GROUP_KINDS as readonly string[]).includes(field.kind))
    )
      return { field };
    return `The table has no choice, yes or no, date, link or user field "${groupBy}".`;
  }
  if (more.length || field?.kind !== 'link' || !field.target)
    return `The table has no link field "${own ?? ''}" to group by a field of the table it links to.`;
  const target = targetOf(field.target);
  if (!target) return `The linked table "${field.target}" cannot be read.`;
  const linked = target.fields.find((item) => item.name === inner);
  if (!linked || !isChartGroup(linked))
    return `The linked table "${field.target}" has no choice, yes or no, or date field "${inner}".`;
  return { link: field, field: linked };
}

/** Whether the groups of `group` have no order of their own, so a chart ranks them by their totals. */
export function isRankedGroup(group: ChartGroup): boolean {
  return (
    group.link === undefined &&
    (CHART_RECORD_GROUP_KINDS as readonly string[]).includes(group.field.kind)
  );
}

/** The value of a group of linked records the reader may not read: they are counted together, unnamed. */
export const UNREADABLE_GROUP = '@unreadable';
