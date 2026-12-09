import type {
  FieldCondition,
  FieldTransitions,
  FieldView,
  TableView,
} from '../../shared/tables.js';
import { DEFAULT_KINDS, type FieldDefault } from '../../shared/defaults.js';
import {
  FORMULA_KINDS,
  checkFormula,
  formulaTypeOf,
  type FieldFormula,
  type FormulaCheck,
} from '../../shared/formulas.js';
import { meetsFormat } from '../../shared/formats.js';
import {
  MAX_SEQUENCE_DIGITS,
  MAX_SEQUENCE_PREFIX,
  MIN_SEQUENCE_DIGITS,
  SEQUENCE_PREFIX_PATTERN,
  type FieldSequence,
} from '../../shared/sequences.js';
import { inputOf, valueOf, type InputValue } from './record-values.js';
import { conditionFields } from './rule-draft.js';

/** A field's conditional requirement as its editor holds it. */
export interface RequiredWhenDraft {
  readonly on: boolean;
  readonly field: string;
  readonly input: InputValue;
}

/** Whether a field can be required under a condition: one that holds a value and is not always required. */
export function mayRequireWhen(field: FieldView): boolean {
  return (
    field.kind !== 'system' && field.kind !== 'attachment' && !field.required
  );
}

/** The editor's starting point for `field` of `table`. */
export function requiredWhenDraftOf(
  table: TableView,
  field: FieldView,
): RequiredWhenDraft {
  const condition = field.requiredWhen;
  const source = condition
    ? table.fields.find(({ name }) => name === condition.field)
    : undefined;
  return {
    on: !!condition,
    field: condition?.field ?? '',
    input: condition && source ? inputOf(source, condition.equals) : '',
  };
}

/**
 * The condition the draft describes: `null` when it is off, `undefined` while it is on but does not name a field and
 * a value yet.
 */
export function requiredWhenOf(
  table: TableView,
  draft: RequiredWhenDraft,
): FieldCondition | null | undefined {
  if (!draft.on) return null;
  const source = conditionFields(table).find(
    ({ name }) => name === draft.field,
  );
  if (!source) return undefined;
  const equals = valueOf(source, draft.input);
  return equals === undefined || equals === null
    ? undefined
    : { field: source.name, equals };
}

/** The states the editor holds for the field's choices as they will be, without choices since removed. */
export function transitionsOf(
  transitions: FieldTransitions | undefined,
  choices: readonly string[],
): FieldTransitions | null {
  if (!transitions) return null;
  return Object.fromEntries(
    choices.map((from) => [
      from,
      (transitions[from] ?? []).filter((to) => choices.includes(to)),
    ]),
  );
}

/** A field's default value as its editor holds it. */
export interface DefaultDraft {
  readonly on: boolean;
  readonly mode: 'value' | 'today' | 'now';
  readonly input: InputValue;
}

/** Whether a field can have a default value: one of a kind that takes it, and not unique. */
export function mayHaveDefault(field: FieldView): boolean {
  return (
    field.kind !== 'system' &&
    DEFAULT_KINDS.includes(field.kind) &&
    !field.unique
  );
}

/** The editor's starting point for `field`'s default. */
export function defaultDraftOf(field: FieldView): DefaultDraft {
  const current = field.defaultValue;
  if (!current)
    return {
      on: false,
      mode:
        field.kind === 'date'
          ? 'today'
          : field.kind === 'datetime'
            ? 'now'
            : 'value',
      input: field.kind === 'boolean' ? false : '',
    };
  return current.kind === 'value'
    ? { on: true, mode: 'value', input: inputOf(field, current.value) }
    : { on: true, mode: current.kind, input: '' };
}

/**
 * The default the draft describes: `null` when it is off, `undefined` while it is on but holds no valid value. A
 * default of the day keeps the time zone of the browser it is chosen in.
 */
export function defaultOf(
  field: FieldView,
  draft: DefaultDraft,
): FieldDefault | null | undefined {
  if (!draft.on) return null;
  if (draft.mode === 'today')
    return {
      kind: 'today',
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    };
  if (draft.mode === 'now') return { kind: 'now' };
  const value = valueOf(field, draft.input);
  if (value === undefined || value === null) return undefined;
  if (
    field.format &&
    typeof value === 'string' &&
    !meetsFormat(field.format, value)
  )
    return undefined;
  return { kind: 'value', value };
}

/** Whether two defaults are the same, so that saving the field leaves it alone. */
export function sameDefault(
  a: FieldDefault | null | undefined,
  b: FieldDefault | null | undefined,
): boolean {
  if (!a || !b) return !a && !b;
  if (a.kind !== b.kind) return false;
  if (a.kind === 'value' && b.kind === 'value') return a.value === b.value;
  return true;
}

/** A field's numbering as its editor holds it. */
export interface SequenceDraft {
  readonly on: boolean;
  readonly prefix: string;
  readonly digits: string;
  readonly yearly: boolean;
}

/** Whether a field can be numbered: a unique text field. */
export function mayNumber(field: FieldView): boolean {
  return field.kind === 'text' && !!field.unique;
}

/** The editor's starting point for `field`'s numbering. */
export function sequenceDraftOf(field: FieldView): SequenceDraft {
  const current = field.sequence;
  return current
    ? {
        on: true,
        prefix: current.prefix,
        digits: String(current.digits),
        yearly: current.yearly,
      }
    : { on: false, prefix: '', digits: '6', yearly: true };
}

/**
 * The numbering the draft describes: `null` when it is off, `undefined` while its prefix or digits are not valid. A
 * yearly numbering keeps the time zone of the browser it is chosen in, or the one it had.
 */
export function sequenceOf(
  field: FieldView,
  draft: SequenceDraft,
): FieldSequence | null | undefined {
  if (!draft.on) return null;
  const digits = Number(draft.digits);
  if (
    !Number.isInteger(digits) ||
    digits < MIN_SEQUENCE_DIGITS ||
    digits > MAX_SEQUENCE_DIGITS ||
    draft.prefix.length > MAX_SEQUENCE_PREFIX ||
    !SEQUENCE_PREFIX_PATTERN.test(draft.prefix)
  )
    return undefined;
  return {
    prefix: draft.prefix,
    digits,
    yearly: draft.yearly,
    timeZone:
      field.sequence?.timeZone ??
      Intl.DateTimeFormat().resolvedOptions().timeZone,
  };
}

/** Whether two numberings are the same, so that saving the field leaves it alone. */
export function sameSequence(
  a: FieldSequence | null | undefined,
  b: FieldSequence | null | undefined,
): boolean {
  if (!a || !b) return !a && !b;
  return (
    a.prefix === b.prefix &&
    a.digits === b.digits &&
    a.yearly === b.yearly &&
    a.timeZone === b.timeZone
  );
}

/** What the formula editor holds: whether the field is calculated, and the expression as typed. */
export interface FormulaDraft {
  readonly on: boolean;
  readonly expression: string;
}

/** Whether `field` may be calculated: a text, number, yes or no or date field that is neither required nor unique. */
export function mayCalculate(field: FieldView): boolean {
  return (
    field.kind !== 'system' &&
    FORMULA_KINDS.includes(field.kind) &&
    !field.required &&
    !field.unique
  );
}

/** The editor's starting point for `field`'s formula. */
export function formulaDraftOf(field: FieldView): FormulaDraft {
  return {
    on: !!field.formula,
    expression: field.formula?.expression ?? '',
  };
}

/**
 * The formula `draft` gives `field` of `table`: `null` when it is not calculated, or undefined while the expression
 * cannot be used, with the reason in `check`.
 */
export function formulaOf(
  table: TableView,
  field: FieldView,
  draft: FormulaDraft,
): {
  readonly formula: FieldFormula | null | undefined;
  readonly check?: FormulaCheck;
} {
  if (!draft.on) return { formula: null };
  const expression = draft.expression.trim();
  if (!expression) return { formula: undefined };
  const result =
    field.kind === 'system' ? undefined : formulaTypeOf(field.kind);
  const check = checkFormula(expression, table.fields, result);
  if (!check.ok) return { formula: undefined, check };
  if (check.fields.includes(field.name))
    return {
      formula: undefined,
      check: {
        ok: false,
        message: 'A formula cannot read its own field.',
        at: 0,
      },
    };
  return { formula: { expression }, check };
}
