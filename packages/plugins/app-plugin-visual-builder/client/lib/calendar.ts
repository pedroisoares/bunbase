import type {
  RecordCondition,
  RecordQuery,
  RecordValue,
} from '../../shared/data.js';
import { localDay } from '../../shared/list-format.js';
import type { FieldView } from '../../shared/tables.js';

/** A month: its year and its month, 0 for January. */
export interface Month {
  readonly year: number;
  readonly month: number;
}

/** The month holding `date`. */
export function monthOf(date: Date): Month {
  return { year: date.getFullYear(), month: date.getMonth() };
}

/** The month `by` months after `month` (before it when negative). */
export function shiftMonth(month: Month, by: number): Month {
  return monthOf(new Date(month.year, month.month + by, 1));
}

/**
 * The days a month calendar shows, `YYYY-MM-DD` in the viewer's time zone: whole weeks from Sunday, from the week the
 * month starts in to the week it ends in.
 */
export function monthDays(month: Month): string[] {
  const first = new Date(month.year, month.month, 1);
  const start = new Date(month.year, month.month, 1 - first.getDay());
  const last = new Date(month.year, month.month + 1, 0);
  const end = new Date(month.year, month.month + 1, 6 - last.getDay());
  const days: string[] = [];
  for (
    let day = start;
    day <= end;
    day = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1)
  )
    days.push(localDay(day));
  return days;
}

/** Midnight of `day` (`YYYY-MM-DD`) in the viewer's time zone. */
function midnight(day: string): Date {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year ?? 1970, (month ?? 1) - 1, date ?? 1);
}

/**
 * The conditions that list the records whose `field` falls on one of `days`: a date between the first and the last, or
 * an instant from midnight of the first to before midnight after the last, in the viewer's time zone.
 */
export function rangeConditions(
  field: Pick<FieldView, 'name' | 'kind'>,
  days: readonly string[],
): RecordCondition[] {
  const first = days[0] ?? '';
  const last = days[days.length - 1] ?? first;
  if (field.kind === 'date')
    return [
      { field: field.name, op: 'gte', value: first },
      { field: field.name, op: 'lte', value: last },
    ];
  const after = midnight(last);
  after.setDate(after.getDate() + 1);
  return [
    { field: field.name, op: 'gte', value: midnight(first).toISOString() },
    { field: field.name, op: 'lt', value: after.toISOString() },
  ];
}

/** The query of a calendar's records: the block's fixed conditions and the days shown, by date. */
export function calendarQuery(
  field: Pick<FieldView, 'name' | 'kind'>,
  days: readonly string[],
  fixed: readonly RecordCondition[],
): RecordQuery {
  return {
    conditions: [...fixed, ...rangeConditions(field, days)],
    sort: { field: field.name, direction: 'asc' },
  };
}

/** The day a record's `value` of a date or date and time field falls on, in the viewer's time zone. */
export function dayOf(
  field: Pick<FieldView, 'kind'>,
  value: RecordValue | undefined,
): string | undefined {
  if (typeof value !== 'string' || value === '') return undefined;
  if (field.kind === 'date') return value.slice(0, 10);
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : localDay(date);
}

/** The time of day of an instant, `HH:MM` in the viewer's time zone. */
export function timeOf(value: RecordValue | undefined): string | undefined {
  if (typeof value !== 'string') return undefined;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return undefined;
  const pad = (number: number) => String(number).padStart(2, '0');
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/**
 * The value that moves a record to `day`: the day itself for a date, and for a date and time the same time of day on
 * `day`, or nine in the morning when it had none.
 */
export function valueOnDay(
  field: Pick<FieldView, 'kind'>,
  day: string,
  current?: RecordValue,
): string {
  if (field.kind === 'date') return day;
  const at = midnight(day);
  const before =
    typeof current === 'string' && current ? new Date(current) : undefined;
  if (before && !Number.isNaN(before.getTime()))
    at.setHours(before.getHours(), before.getMinutes(), before.getSeconds());
  else at.setHours(9, 0, 0);
  return at.toISOString();
}
