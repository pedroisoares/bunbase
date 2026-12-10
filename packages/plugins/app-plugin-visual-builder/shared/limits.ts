import { dayIn, isTimeZone } from './defaults.js';
import type { FieldKind } from './tables.js';

/**
 * The range a field's values must stay in, checked by the records API, the CSV import and the forms when the field is
 * written:
 *
 * | Kind                | `min` and `max`                                                                       |
 * | ------------------- | ------------------------------------------------------------------------------------- |
 * | `text`, `longText`  | the fewest and the most characters, whole numbers from 1 (a text holds at most 255)   |
 * | `integer`, `decimal`| the smallest and the largest value                                                    |
 * | `date`              | the first and the last day, `YYYY-MM-DD`, or `today`: the day the value is written in the IANA time zone `timeZone` |
 *
 * Either end may be left out, and both ends are allowed. An empty value is not checked: whether a field must hold a
 * value is its requirement's business. Records saved before the limits were chosen keep their values until a change
 * writes the field again.
 */
export interface FieldLimits {
  readonly min?: number | string;
  readonly max?: number | string;
  /** The time zone `today` is read in, for a date field. */
  readonly timeZone?: string;
}

/** The limit a date field takes to mean the day the value is written. */
export const LIMIT_TODAY = 'today';

/** The field kinds that may have limits. */
export const LIMIT_KINDS: readonly FieldKind[] = [
  'text',
  'longText',
  'integer',
  'decimal',
  'date',
];

/** The most characters a limit of a long text may name. */
export const MAX_LONG_TEXT_LIMIT = 1_000_000;

const DAY = /^\d{4}-\d{2}-\d{2}$/u;

function isDay(value: string): boolean {
  if (!DAY.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return (
    !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}

/** Whether `kind` counts characters rather than comparing values. */
function countsLength(kind: FieldKind): boolean {
  return kind === 'text' || kind === 'longText';
}

/** Why `limits` cannot be the limits of a field of `kind`, or undefined when they can. */
export function limitsProblem(
  kind: FieldKind | 'system',
  limits: FieldLimits,
): string | undefined {
  if (kind === 'system' || !LIMIT_KINDS.includes(kind))
    return 'Only a text, long text, number or date field takes limits.';
  const { min, max } = limits;
  if (min === undefined && max === undefined)
    return 'Limits need a minimum, a maximum or both.';
  if (countsLength(kind)) {
    const most = kind === 'text' ? 255 : MAX_LONG_TEXT_LIMIT;
    for (const end of [min, max])
      if (
        end !== undefined &&
        (typeof end !== 'number' ||
          !Number.isInteger(end) ||
          end < 1 ||
          end > most)
      )
        return `A text's limits are whole numbers of characters from 1 to ${most}.`;
  } else if (kind === 'integer' || kind === 'decimal') {
    for (const end of [min, max])
      if (
        end !== undefined &&
        (typeof end !== 'number' || !Number.isFinite(end))
      )
        return "A number's limits are numbers.";
  } else {
    for (const end of [min, max])
      if (
        end !== undefined &&
        (typeof end !== 'string' || (end !== LIMIT_TODAY && !isDay(end)))
      )
        return `A date's limits are days written YYYY-MM-DD, or "${LIMIT_TODAY}".`;
    if (
      (min === LIMIT_TODAY || max === LIMIT_TODAY) &&
      !(limits.timeZone && isTimeZone(limits.timeZone))
    )
      return 'A limit of today needs the time zone it is read in.';
  }
  if (
    min !== undefined &&
    max !== undefined &&
    min !== LIMIT_TODAY &&
    max !== LIMIT_TODAY &&
    min > max
  )
    return 'The minimum is greater than the maximum.';
  return undefined;
}

/** A limit as the value it compares with when a value is written at `at`. */
function endAt(end: number | string, limits: FieldLimits, at: Date) {
  return end === LIMIT_TODAY ? dayIn(at, limits.timeZone ?? 'UTC') : end;
}

/** How a value breaks a field's limits, and the end it breaks. */
export interface LimitBreach {
  readonly code:
    'tooShort' | 'tooLong' | 'below' | 'above' | 'before' | 'after';
  readonly bound: number | string;
}

/**
 * How `value`, written at `at`, is outside `limits` of a field of `kind`; or undefined when it is inside them, empty,
 * or not a value of the kind.
 */
export function limitBreach(
  kind: FieldKind | 'system',
  limits: FieldLimits,
  value: unknown,
  at: Date = new Date(),
): LimitBreach | undefined {
  if (value === null || value === undefined || value === '') return undefined;
  const min =
    limits.min === undefined ? undefined : endAt(limits.min, limits, at);
  const max =
    limits.max === undefined ? undefined : endAt(limits.max, limits, at);
  if (kind === 'text' || kind === 'longText') {
    if (typeof value !== 'string') return undefined;
    const length = [...value].length;
    if (typeof min === 'number' && length < min)
      return { code: 'tooShort', bound: min };
    if (typeof max === 'number' && length > max)
      return { code: 'tooLong', bound: max };
    return undefined;
  }
  if (kind === 'integer' || kind === 'decimal') {
    if (typeof value !== 'number') return undefined;
    if (typeof min === 'number' && value < min)
      return { code: 'below', bound: min };
    if (typeof max === 'number' && value > max)
      return { code: 'above', bound: max };
    return undefined;
  }
  if (kind === 'date') {
    if (typeof value !== 'string') return undefined;
    const day = value.slice(0, 10);
    if (typeof min === 'string' && day < min)
      return { code: 'before', bound: min };
    if (typeof max === 'string' && day > max)
      return { code: 'after', bound: max };
  }
  return undefined;
}

/**
 * Why `value`, written at `at`, is outside `limits` of a field of `kind`, in English as the records API answers it; or
 * undefined when it is inside them, empty, or not a value of the kind.
 */
export function limitProblem(
  kind: FieldKind | 'system',
  limits: FieldLimits,
  value: unknown,
  at: Date = new Date(),
): string | undefined {
  const breach = limitBreach(kind, limits, value, at);
  if (!breach) return undefined;
  const { bound } = breach;
  switch (breach.code) {
    case 'tooShort':
      return `Expected at least ${bound} characters.`;
    case 'tooLong':
      return `Expected at most ${bound} characters.`;
    case 'below':
      return `Expected ${bound} or more.`;
    case 'above':
      return `Expected ${bound} or less.`;
    case 'before':
      return `Expected ${bound} or later.`;
    case 'after':
      return `Expected ${bound} or earlier.`;
  }
}
