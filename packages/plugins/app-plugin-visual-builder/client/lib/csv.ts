import type { ApiClient } from '@nocobase/app-client';

import { VISUAL_BUILDER_NAMESPACE } from '../../shared/access.js';
import {
  isValueField,
  type DataTableView,
  type RecordQuery,
} from '../../shared/data.js';

/** A file's text: UTF-8, or the Windows encoding spreadsheets in Portuguese and other Western languages save CSV in. */
export function decodeCsv(bytes: ArrayBuffer): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
}

/** A CSV file with the table's field titles as its header, separated by `;` as spreadsheets in Portuguese expect. */
export function templateOf(table: DataTableView): string {
  const quote = (text: string) =>
    /[;"\n]/u.test(text) ? `"${text.replace(/"/gu, '""')}"` : text;
  return `\uFEFF${table.fields
    .filter((field) => field.kind !== 'system' && isValueField(field))
    .map((field) => quote(field.title))
    .join(';')}\r\n`;
}

export function saveTemplate(table: DataTableView): void {
  saveCsv(templateOf(table), `${table.name}.csv`);
}

/** Hands `text` to the browser as the CSV file `name`. */
function saveCsv(text: string, name: string): void {
  const url = URL.createObjectURL(
    new Blob([text], { type: 'text/csv;charset=utf-8' }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** The query parameters of `GET /api/visualBuilder/data/{table}/records/export` for `query` and the columns `fields`. */
export function exportParams(
  query: RecordQuery,
  fields: readonly string[] | undefined,
  language: string,
  timeZoneOffset: number,
): Record<string, string> {
  const search = query.search?.trim();
  return {
    ...(query.conditions?.length
      ? { filter: JSON.stringify(query.conditions) }
      : {}),
    ...(search ? { search } : {}),
    ...(query.sort
      ? {
          sort: `${query.sort.direction === 'desc' ? '-' : ''}${query.sort.field}`,
        }
      : {}),
    ...(fields?.length ? { fields: fields.join(',') } : {}),
    language,
    timeZoneOffset: String(timeZoneOffset),
  };
}

/**
 * Downloads, as a CSV file, the records of `table` that meet `query`, as the server writes them for the signed-in
 * person: only the fields they may read, at most `MAX_EXPORT_ROWS` records.
 */
export async function exportRecords(
  api: ApiClient,
  table: string,
  query: RecordQuery,
  fields: readonly string[] | undefined,
  language: string,
): Promise<void> {
  const text = await api.request<string>({
    path: `${VISUAL_BUILDER_NAMESPACE}/data/${encodeURIComponent(table)}/records/export`,
    query: exportParams(
      query,
      fields,
      language,
      new Date().getTimezoneOffset(),
    ),
  });
  // Reading the answer as text drops its byte order mark, which spreadsheets need to read the file as UTF-8.
  const body = String(text);
  saveCsv(body.startsWith('\uFEFF') ? body : `\uFEFF${body}`, `${table}.csv`);
}
