/**
 * Records as a CSV file, for `GET /data/{table}/records/export`: the same records the list shows the caller, with the
 * columns the caller may read, written the way the CSV import reads them back, so a file exported, edited in a
 * spreadsheet and imported again keeps its values.
 */
import { ApiError } from '@nocobase/app-server/router';

import {
  isValueField,
  type BuilderRecord,
  type RecordLabels,
  type RecordValue,
} from '../../shared/data.js';
import { VISUAL_BUILDER_NAMESPACE as domain } from '../../shared/access.js';
import type { FieldView, TableView } from '../../shared/tables.js';

/** How the values of an export are written. */
export interface CsvOptions {
  /** The reader's time zone, as minutes behind UTC (`Date#getTimezoneOffset`), for dates and times. */
  readonly timeZoneOffset: number;
  /** The reader's language, for the words of yes or no fields. */
  readonly language?: string;
}

/** The separator and line end spreadsheets in Portuguese and other Western languages expect. */
const SEPARATOR = ';';
const LINE_END = '\r\n';

/**
 * The first characters with which a spreadsheet takes a cell for a formula. A text starting with one is written after
 * a `'`, so opening the file never runs what a record holds (CSV injection).
 */
const FORMULA_START = /^[=+\-@\t\r]/u;

/**
 * The columns of an export: the fields `names` lists, in that order, or by default `id`, the fields of the table and
 * then `createdAt` and `updatedAt`. `table` is the table as the caller sees it, without the fields they may not read;
 * a name it does not hold is refused, the same for a field that does not exist and one the caller may not read.
 * Attachment fields have no value to write and are left out.
 */
export function csvColumns(
  table: TableView,
  names?: readonly string[],
): FieldView[] {
  if (names === undefined) {
    const system = (name: string) =>
      table.fields.filter(
        (field) => field.kind === 'system' && field.name === name,
      );
    return [
      ...system('id'),
      ...table.fields.filter(
        (field) => field.kind !== 'system' && isValueField(field),
      ),
      ...system('createdAt'),
      ...system('updatedAt'),
    ];
  }
  const byName = new Map(table.fields.map((field) => [field.name, field]));
  const unknown = names.filter((name) => !byName.has(name));
  if (unknown.length)
    throw new ApiError({
      status: 'INVALID_ARGUMENT',
      reason: 'INVALID_INPUT',
      domain,
      message: 'The export names fields the table does not have.',
      fieldViolations: unknown.map((name) => ({
        field: 'fields',
        description: `The table has no field "${name}".`,
      })),
    });
  return [...new Set(names)]
    .map((name) => byName.get(name)!)
    .filter(isValueField);
}

/** A cell, quoted when it holds the separator, a quote or a line break. */
function quoted(text: string): string {
  return /[;"\r\n]/u.test(text) ? `"${text.replace(/"/gu, '""')}"` : text;
}

/** Text a person wrote, made safe to open in a spreadsheet. */
function safeText(text: string): string {
  return FORMULA_START.test(text) ? `'${text}` : text;
}

const pad = (value: number) => String(value).padStart(2, '0');

/** An instant as `YYYY-MM-DD HH:MM:SS` in the reader's time zone, as the import reads it back. */
function localTime(value: string, offset: number): string {
  const time = Date.parse(value);
  if (Number.isNaN(time)) return '';
  const local = new Date(time - offset * 60_000);
  return `${String(local.getUTCFullYear())}-${pad(local.getUTCMonth() + 1)}-${pad(local.getUTCDate())} ${pad(local.getUTCHours())}:${pad(local.getUTCMinutes())}:${pad(local.getUTCSeconds())}`;
}

/** The words of yes and no in `language`, among those the import reads. */
function yesNo(language?: string): readonly [string, string] {
  return language?.toLowerCase().startsWith('pt')
    ? ['Sim', 'Não']
    : ['Yes', 'No'];
}

/** One value as a cell: a link by its record's name (`#id` when the caller may not read it), a person by name. */
export function csvCell(
  field: FieldView,
  value: RecordValue | undefined,
  labels: RecordLabels,
  options: CsvOptions,
): string {
  if (value === null || value === undefined || value === '') return '';
  switch (field.kind) {
    case 'system':
      return field.name === 'id'
        ? String(value)
        : localTime(String(value), options.timeZoneOffset);
    case 'integer':
      return String(value);
    case 'decimal':
      // A comma, as the `;` separated files of these spreadsheets write decimals; the import reads either.
      return String(value).replace('.', ',');
    case 'boolean': {
      const [yes, no] = yesNo(options.language);
      return value === true ? yes : no;
    }
    case 'date':
      return String(value).slice(0, 10);
    case 'datetime':
      return localTime(String(value), options.timeZoneOffset);
    case 'link':
      return quoted(
        safeText(labels[field.name]?.[String(value)] ?? `#${String(value)}`),
      );
    case 'user':
      return quoted(
        safeText(labels[field.name]?.[String(value)] ?? String(value)),
      );
    default:
      return quoted(safeText(String(value)));
  }
}

/** The header line: each column's title. */
export function csvHeader(columns: readonly FieldView[]): string {
  return `${columns.map((field) => quoted(safeText(field.title))).join(SEPARATOR)}${LINE_END}`;
}

/** The lines of `records`. */
export function csvLines(
  columns: readonly FieldView[],
  records: readonly BuilderRecord[],
  labels: RecordLabels,
  options: CsvOptions,
): string {
  return records
    .map(
      (record) =>
        `${columns.map((field) => csvCell(field, record[field.name], labels, options)).join(SEPARATOR)}${LINE_END}`,
    )
    .join('');
}

/** A file name for the export of `table`, of letters and digits only so no header can be forged with it. */
export function csvFileName(table: string): string {
  return `${table.replace(/[^a-zA-Z0-9]/gu, '')}.csv`;
}
