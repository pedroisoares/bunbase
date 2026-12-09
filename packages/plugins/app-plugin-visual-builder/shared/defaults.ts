import type { FieldKind } from './tables.js';

/**
 * The value a new record starts with in a field it is not given:
 *
 * | Kind    | The field                                                                                    |
 * | ------- | -------------------------------------------------------------------------------------------- |
 * | `value` | holds `value`, a value of the field's kind (text, a number, yes or no, a date, a choice…)     |
 * | `today` | a date field holds the day the record is created, in the IANA time zone `timeZone`           |
 * | `now`   | a date and time field holds the instant the record is created                                |
 *
 * A default fills a field only when a record is created without it: through a form, which shows it already filled
 * in, the records API, the CSV import (an empty cell or a missing column) or a rule's action. It never changes a
 * saved record. Link, attachment and unique fields take no default, because the same value would repeat.
 */
export type FieldDefault =
  | { readonly kind: 'value'; readonly value: string | number | boolean }
  | { readonly kind: 'today'; readonly timeZone: string }
  | { readonly kind: 'now' };

/** The longest text a default value holds, such as a template for a long text field. */
export const MAX_DEFAULT_TEXT = 2000;

/** The field kinds that may have a default value. */
export const DEFAULT_KINDS: readonly FieldKind[] = [
  'text',
  'longText',
  'integer',
  'decimal',
  'boolean',
  'date',
  'datetime',
  'choice',
];

/** Whether `timeZone` names an IANA time zone this runtime knows. */
export function isTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat('en', { timeZone });
    return true;
  } catch {
    return false;
  }
}

/** The day `at` falls on in `timeZone`, as `YYYY-MM-DD`. */
export function dayIn(at: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(at);
  const part = (type: string) =>
    parts.find((item) => item.type === type)?.value ?? '';
  return `${part('year')}-${part('month')}-${part('day')}`;
}

/** The value `fieldDefault` gives a record created at `at`, as the records API takes it. */
export function defaultValueAt(
  fieldDefault: FieldDefault,
  at: Date,
): string | number | boolean {
  switch (fieldDefault.kind) {
    case 'value':
      return fieldDefault.value;
    case 'today':
      return dayIn(at, fieldDefault.timeZone);
    case 'now':
      return at.toISOString();
  }
}
