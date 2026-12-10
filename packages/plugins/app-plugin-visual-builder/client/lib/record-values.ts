import type { BuilderRecord, RecordValue } from '../../shared/data.js';
import { defaultValueAt } from '../../shared/defaults.js';
import {
  choicesFrom,
  meetsCondition,
  writtenByBuilder,
  type FieldView,
  type TableView,
} from '../../shared/tables.js';

/** What a form control holds for a field: text for most kinds, a flag for yes or no. */
export type InputValue = string | boolean;

/** The fields a person fills in: every field but the ones the server keeps. */
export function editableFields(fields: readonly FieldView[]): FieldView[] {
  return fields.filter((field) => field.kind !== 'system');
}

/** The fields a form sends as values: every field a person fills in but the attachment fields, whose files are uploaded. */
export function valueFields(fields: readonly FieldView[]): FieldView[] {
  return editableFields(fields).filter((field) => field.kind !== 'attachment');
}

const pad = (value: number) => String(value).padStart(2, '0');

/** An instant as a `datetime-local` control shows it, in the browser's time zone. */
function localDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** A stored value as its form control holds it. */
export function inputOf(
  field: FieldView,
  value: RecordValue | undefined,
): InputValue {
  if (field.kind === 'boolean') return value === true;
  if (value === null || value === undefined) return '';
  if (field.kind === 'datetime') return localDateTime(String(value));
  return String(value);
}

/**
 * What a form control holds as the API takes it: `null` for an empty control, `undefined` when the text cannot be a
 * value of the field's kind (such as `1,5` for a whole number), which the form shows as invalid.
 */
export function valueOf(
  field: FieldView,
  input: InputValue,
): RecordValue | undefined {
  if (field.kind === 'boolean') return input === true;
  const text = typeof input === 'string' ? input.trim() : '';
  if (text === '') return null;
  switch (field.kind) {
    case 'integer':
    case 'link': {
      const number = Number(text);
      return Number.isSafeInteger(number) ? number : undefined;
    }
    case 'decimal': {
      const number = Number(text.replace(',', '.'));
      return Number.isFinite(number) ? number : undefined;
    }
    case 'datetime': {
      const date = new Date(text);
      return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
    }
    default:
      // A value of a format is checked without the spaces around it, which a paste often brings.
      if (field.format) return text;
      return typeof input === 'string' ? input : undefined;
  }
}

/** The values of a filled form, or the fields whose text is not a value of their kind or that need one. */
export function recordValuesOf(
  fields: readonly FieldView[],
  inputs: Readonly<Record<string, InputValue>>,
): {
  readonly values: Record<string, RecordValue>;
  readonly invalid: string[];
} {
  const values: Record<string, RecordValue> = {};
  const invalid: string[] = [];
  for (const field of valueFields(fields)) {
    const value = valueOf(
      field,
      inputs[field.name] ?? inputOf(field, undefined),
    );
    if (
      value === undefined ||
      (field.required && (value === null || value === ''))
    )
      invalid.push(field.name);
    else values[field.name] = value;
  }
  return { values, invalid };
}

/** The form's starting values: the record's, or for a new record `initial`'s and each other field's default. */
export function inputsOf(
  fields: readonly FieldView[],
  record?: BuilderRecord,
  initial?: Readonly<Record<string, RecordValue>>,
): Record<string, InputValue> {
  // A new record starts with each field's default, so the person sees and may change it before saving.
  const now = new Date();
  return Object.fromEntries(
    valueFields(fields).map((field) => [
      field.name,
      inputOf(
        field,
        record
          ? record[field.name]
          : initial && field.name in initial
            ? initial[field.name]
            : field.defaultValue
              ? defaultValueAt(field.defaultValue, now)
              : undefined,
      ),
    ]),
  );
}

/** The table's fields a person fills, or only `names` in that order when given. */
export function chosenFields(
  table: TableView,
  names?: readonly string[],
): FieldView[] {
  const fields = editableFields(table.fields);
  if (!names) return fields;
  const byName = new Map(fields.map((field) => [field.name, field]));
  return names.flatMap((name) => byName.get(name) ?? []);
}

/**
 * The fields as a form offers them while it is being filled: a choice field of a saved record offers only the
 * changes its states allow, and a field required under a condition is required while the record, as filled in and as
 * saved for the fields the form does not show, meets it.
 */
export function fieldsNow(
  fields: readonly FieldView[],
  inputs: Readonly<Record<string, InputValue>>,
  record?: BuilderRecord,
): FieldView[] {
  if (!fields.some((field) => field.transitions || field.requiredWhen))
    return [...fields];
  const current: Record<string, RecordValue> = { ...record };
  for (const field of valueFields(fields)) {
    const input = inputs[field.name];
    const value = input === undefined ? undefined : valueOf(field, input);
    if (value !== undefined) current[field.name] = value;
  }
  return fields.map((field) => ({
    ...field,
    ...(field.transitions && record
      ? { choices: choicesFrom(field, record[field.name]) }
      : {}),
    ...(field.requiredWhen && meetsCondition(current, field.requiredWhen)
      ? { required: true }
      : {}),
  }));
}

/**
 * The fields a batch edit may give several records at once: those the person may change, but not the ones the
 * builder writes (numbered and calculated), files, or, for more than one record, a unique field, which only one record
 * could hold.
 */
export function batchFields(
  fields: readonly FieldView[],
  count: number,
): FieldView[] {
  return valueFields(fields).filter(
    (field) =>
      !field.readOnly &&
      !writtenByBuilder(field) &&
      !(count > 1 && field.unique),
  );
}
