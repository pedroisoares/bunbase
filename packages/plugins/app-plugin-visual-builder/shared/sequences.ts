import { dayIn } from './defaults.js';

/**
 * The numbering of a unique text field, such as a ticket's protocol: each record created gets the next number, written
 * after `prefix` with at least `digits` digits and, when `yearly`, after the year the record is created in `timeZone`
 * (`CH-2026-000123`), the numbering starting again at 1 each year. The value is given by the builder, never by a
 * person: a form shows it without letting it change, and the records API refuses a value for it. A number already
 * held, such as one imported from an earlier system, is skipped, and a number once given is never given again, even
 * after its record is deleted.
 */
export interface FieldSequence {
  readonly prefix: string;
  readonly digits: number;
  readonly yearly: boolean;
  readonly timeZone: string;
}

/** The longest prefix, and the fewest and most digits a number is written with. */
export const MAX_SEQUENCE_PREFIX = 20;
export const MIN_SEQUENCE_DIGITS = 1;
export const MAX_SEQUENCE_DIGITS = 10;

/** The characters a prefix is written with: letters, digits, spaces and `-`, `/`, `.`, `_` and `#`. */
export const SEQUENCE_PREFIX_PATTERN: RegExp = /^[\p{L}\p{N} ./_#-]*$/u;

/** The period a number is counted in: the year for a yearly numbering, or `''` for one that never starts again. */
export function sequencePeriod(sequence: FieldSequence, at: Date): string {
  return sequence.yearly ? dayIn(at, sequence.timeZone).slice(0, 4) : '';
}

/** The value of number `number` of `period`, as the field holds it. */
export function sequenceValue(
  sequence: FieldSequence,
  period: string,
  number: number,
): string {
  const digits = String(number).padStart(sequence.digits, '0');
  return period
    ? `${sequence.prefix}${period}-${digits}`
    : `${sequence.prefix}${digits}`;
}
