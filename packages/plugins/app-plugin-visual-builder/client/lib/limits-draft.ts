import {
  LIMIT_KINDS,
  LIMIT_TODAY,
  limitsProblem,
  type FieldLimits,
} from '../../shared/limits.js';
import type { FieldView } from '../../shared/tables.js';

/** The limits of a field as its edit dialog holds them: each end as typed, or a date's end set to today. */
export interface LimitsDraft {
  readonly min: string;
  readonly max: string;
  readonly minToday: boolean;
  readonly maxToday: boolean;
}

/** Whether `field` may have limits. */
export function mayLimit(field: FieldView): boolean {
  return field.kind !== 'system' && LIMIT_KINDS.includes(field.kind);
}

/** The draft of `field`'s saved limits. */
export function limitsDraftOf(field: FieldView): LimitsDraft {
  const end = (value: number | string | undefined) =>
    value === undefined || value === LIMIT_TODAY ? '' : String(value);
  return {
    min: end(field.limits?.min),
    max: end(field.limits?.max),
    minToday: field.limits?.min === LIMIT_TODAY,
    maxToday: field.limits?.max === LIMIT_TODAY,
  };
}

/**
 * The limits `draft` gives `field`: null when it names none, undefined when an end does not read as one or the ends
 * do not fit together.
 */
export function limitsOf(
  field: FieldView,
  draft: LimitsDraft,
): FieldLimits | null | undefined {
  const isDate = field.kind === 'date';
  const end = (text: string, today: boolean): number | string | undefined => {
    if (isDate && today) return LIMIT_TODAY;
    const trimmed = text.trim();
    if (trimmed === '') return undefined;
    if (isDate) return trimmed;
    const number = Number(trimmed.replace(',', '.'));
    return Number.isNaN(number) ? Number.NaN : number;
  };
  const min = end(draft.min, draft.minToday);
  const max = end(draft.max, draft.maxToday);
  if (min === undefined && max === undefined) return null;
  const uses = min === LIMIT_TODAY || max === LIMIT_TODAY;
  const limits: FieldLimits = {
    ...(min === undefined ? {} : { min }),
    ...(max === undefined ? {} : { max }),
    ...(uses
      ? { timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone }
      : {}),
  };
  return field.kind === 'system' || limitsProblem(field.kind, limits)
    ? undefined
    : limits;
}

/** Whether two limits are the same, so that saving the field leaves them alone; a time zone alone is no change. */
export function sameLimits(
  a: FieldLimits | null | undefined,
  b: FieldLimits | null | undefined,
): boolean {
  if (!a || !b) return !a && !b;
  return a.min === b.min && a.max === b.max;
}
