import { ApiClientError } from '@nocobase/app-client';

import type {
  ExternalFieldView,
  ExternalTableView,
  ExternalValue,
} from '../../shared/external.js';
import type { PageBlock } from '../../shared/pages.js';
import { errorKey } from './names.js';

const EXTERNAL_REASONS = new Set([
  'EXTERNAL_CONNECTION_NOT_FOUND',
  'EXTERNAL_TABLE_NOT_FOUND',
  'EXTERNAL_TABLE_EXISTS',
  'PHYSICAL_TABLE_NOT_FOUND',
  'EXTERNAL_UNAVAILABLE',
  'EXTERNAL_QUERY_TIMEOUT',
  'EXTERNAL_SCHEMA_CHANGED',
  'INVALID_CURSOR',
  'EXTERNAL_WRITES_DISABLED',
  'EXTERNAL_TABLE_READ_ONLY',
  'EXTERNAL_DUPLICATE',
  'EXTERNAL_REFERENCE',
  'EXTERNAL_WRITE_REJECTED',
  'EXTERNAL_WRITE_ABORTED',
  'EXTERNAL_RECORD_CHANGED',
  'EXTERNAL_SOURCES_DISABLED',
  'EXTERNAL_HOST_NOT_ALLOWED',
  'EXTERNAL_SOURCE_EXISTS',
  'EXTERNAL_SOURCE_NOT_FOUND',
  'EXTERNAL_SOURCE_LIMIT',
  'EXTERNAL_SOURCE_UNREACHABLE',
  'EXTERNAL_SOURCE_IN_USE',
]);

/** The translation key of the message for a failed request about an external table. */
export function externalErrorKey(error: unknown): string {
  const reason = error instanceof ApiClientError ? error.reason : undefined;
  return reason && EXTERNAL_REASONS.has(reason)
    ? `external.errors.${reason}`
    : errorKey(error);
}

/** A value as a cell shows it: a linked record by its name, yes or no in words, a date and time in the reader's zone. */
export function externalCell(
  field: ExternalFieldView,
  value: ExternalValue | undefined,
  labels: Readonly<Record<string, string>> | undefined,
  words: { readonly yes: string; readonly no: string },
  locale?: string,
): string {
  if (value === null || value === undefined || value === '') return '';
  if (field.link && labels?.[String(value)])
    return labels[String(value)] ?? String(value);
  if (field.kind === 'boolean') return value === true ? words.yes : words.no;
  if (field.kind === 'datetime' && typeof value === 'string') {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : date.toLocaleString(locale);
  }
  return String(value);
}

/** The columns of an external table a block may show: those its readers may be shown. */
export function externalBlockColumns(
  table: Pick<ExternalTableView, 'fields'>,
): ExternalFieldView[] {
  return table.fields.filter(
    (field) => !field.hidden && field.kind !== 'other',
  );
}

/** A new external block that lists `table`: its first eight columns. */
export function newExternalBlock(table: ExternalTableView): PageBlock {
  return {
    kind: 'external',
    table: table.name,
    fields: externalBlockColumns(table)
      .slice(0, 8)
      .map((field) => field.name),
  };
}

/** The problems a refused write named, by field name: `fieldViolations` on `values.{field}`, as the server answers them. */
export function writeViolations(error: unknown): Record<string, string> {
  if (!(error instanceof ApiClientError)) return {};
  const body = error.payload as
    | {
        error?: {
          fieldViolations?: readonly {
            field?: unknown;
            description?: unknown;
          }[];
        };
      }
    | undefined;
  const result: Record<string, string> = {};
  for (const { field, description } of body?.error?.fieldViolations ?? [])
    if (typeof field === 'string' && field.startsWith('values.'))
      result[field.slice('values.'.length)] =
        typeof description === 'string' ? description : '';
  return result;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** A value as a form's input holds it: a local date and time for an instant, `true` or `false` for yes or no. */
export function formText(
  field: ExternalFieldView,
  value: ExternalValue | undefined,
): string {
  if (value === null || value === undefined) return '';
  if (field.kind === 'datetime' && typeof value === 'string') {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return `${String(date.getFullYear())}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }
  return String(value);
}

/** What a form's input holds, as the value the write sends: nothing for an empty input. */
export function formValue(
  field: ExternalFieldView,
  text: string,
): ExternalValue {
  if (text === '')
    // A text that may not be empty is written as an empty text, which the database takes.
    return (field.kind === 'text' || field.kind === 'longText') &&
      !field.nullable
      ? ''
      : null;
  switch (field.kind) {
    case 'boolean':
      return text === 'true';
    case 'integer': {
      const number = Number(text);
      return /^-?\d+$/.test(text.trim()) && Number.isSafeInteger(number)
        ? number
        : text.trim();
    }
    case 'decimal':
      // Kept as text, so no digit is lost on its way to the database.
      return text.trim().replace(',', '.');
    case 'datetime': {
      const date = new Date(text);
      return Number.isNaN(date.getTime()) ? text : date.toISOString();
    }
    default:
      return text;
  }
}

/** The translation key and values of what is wrong with a form's input for `field`, by its inferred rules. */
export function formProblem(
  field: ExternalFieldView,
  text: string,
):
  | { readonly key: string; readonly values?: Record<string, unknown> }
  | undefined {
  if (text === '')
    return field.required ||
      (!field.nullable && field.kind !== 'text' && field.kind !== 'longText')
      ? { key: 'external.write.problems.required' }
      : undefined;
  const { min, max, maxLength, maxBytes } = field.limits ?? {};
  if (field.kind === 'integer' || field.kind === 'decimal') {
    const pattern = field.kind === 'integer' ? /^-?\d+$/ : /^-?\d+([.,]\d+)?$/;
    if (!pattern.test(text.trim()))
      return {
        key:
          field.kind === 'integer'
            ? 'external.write.problems.integer'
            : 'external.write.problems.decimal',
      };
    const number = Number(text.trim().replace(',', '.'));
    if (min !== undefined && number < min)
      return { key: 'external.write.problems.min', values: { value: min } };
    if (max !== undefined && number > max)
      return { key: 'external.write.problems.max', values: { value: max } };
  }
  if (
    (field.kind === 'text' || field.kind === 'longText') &&
    maxLength !== undefined &&
    [...text].length > maxLength
  )
    return {
      key: 'external.write.problems.maxLength',
      values: { count: maxLength },
    };
  if (
    (field.kind === 'text' || field.kind === 'longText') &&
    maxBytes !== undefined &&
    new TextEncoder().encode(text).length > maxBytes
  )
    return {
      key: 'external.write.problems.maxBytes',
      values: { count: maxBytes },
    };
  if (field.kind === 'json')
    try {
      JSON.parse(text);
    } catch {
      return { key: 'external.write.problems.json' };
    }
  return undefined;
}
