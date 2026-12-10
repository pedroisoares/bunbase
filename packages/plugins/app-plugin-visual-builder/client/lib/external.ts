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
