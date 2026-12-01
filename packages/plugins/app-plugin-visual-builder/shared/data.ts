/**
 * The records of the builder's tables and who may use them. Access to the data is separate from building: each builder
 * table is a record of the `visualBuilder.table` resource type, with four actions a role grants on one table or on
 * every table (`*`), including the tables created later. No permission set holds any of them by default; an
 * unrestricted identity (root) always does. «Visual builder · Use» and «Manage tables» grant nothing on the data.
 */
import type { FieldView, TableView } from './tables.js';

/** The authorization resource type of the builder's tables. */
export const TABLE_RESOURCE_TYPE = 'visualBuilder.table';

/** What a role may do with a table's records, in the order the role editor lists them. */
export const TABLE_ACTIONS = ['read', 'create', 'update', 'delete'] as const;

export type TableDataAction = (typeof TABLE_ACTIONS)[number];

/** The grant id that covers every builder table, those created later included. */
export const EVERY_TABLE = '*';

export interface TableDataAccess<A extends TableDataAction = TableDataAction> {
  readonly resource: {
    readonly type: typeof TABLE_RESOURCE_TYPE;
    readonly id: string;
  };
  readonly action: A;
}

/** The check for one action on one table's records. */
export function tableAccess<A extends TableDataAction>(
  table: string,
  action: A,
): TableDataAccess<A> {
  return { resource: { type: TABLE_RESOURCE_TYPE, id: table }, action };
}

/** A stored value: text, a number (a link holds the linked record's id, an attachment field how many files it holds), yes or no, a date (`YYYY-MM-DD`), an instant (ISO 8601) or nothing. */
export type RecordValue = string | number | boolean | null;

/** A record of a builder table: its id, the instants the database keeps, and a value for each field. */
export interface BuilderRecord {
  readonly id: number;
  readonly createdAt: string | null;
  readonly updatedAt: string | null;
  readonly [field: string]: RecordValue;
}

/** The values a person sends for a record, by field name. */
export type RecordValues = Readonly<Record<string, RecordValue>>;

/** What the caller may do with a table's records beyond reading them. */
export interface TableDataPermissions {
  readonly create: boolean;
  readonly update: boolean;
  readonly delete: boolean;
}

/** `GET /api/visualBuilder/data/{table}`: the table as its records need it, and what the caller may do. */
export interface DataTableView extends TableView {
  readonly permissions: TableDataPermissions;
}

/** The largest page of records one request lists. */
export const MAX_RECORDS_PAGE_SIZE = 100;

/** The longest long text a record may hold. */
export const MAX_LONG_TEXT_LENGTH = 100_000;

/** The largest absolute value of a decimal field, which keeps 12 digits before the point. */
export const MAX_DECIMAL = 999_999_999_999.99;

/**
 * How the records of a response name the records they link to, by link field and then by id: `{ place: { 3: 'Sala 2' } }`.
 * A record the caller may not read, or that has no label, is left out, and shows as its number.
 */
export type RecordLabels = Readonly<
  Record<string, Readonly<Record<string, string>>>
>;

/** A record a link field may link to, by its label, as `GET /api/visualBuilder/data/{table}/options` lists it. */
export interface LinkOption {
  readonly id: number;
  readonly label: string;
}

/** The most records `options` lists. */
export const MAX_LINK_OPTIONS = 20;

/** How a condition compares a field with its value; `empty` and `notEmpty` take no value. */
export const CONDITION_OPERATORS = [
  'eq',
  'ne',
  'contains',
  'notContains',
  'gt',
  'gte',
  'lt',
  'lte',
  'empty',
  'notEmpty',
] as const;

export type ConditionOperator = (typeof CONDITION_OPERATORS)[number];

/**
 * One condition a listed record meets: `{ field: 'status', op: 'eq', value: 'Open' }`. A date is `YYYY-MM-DD`, an
 * instant ISO 8601, a link the linked record's id. `ne` and `notContains` also match records without a value.
 */
export interface RecordCondition {
  readonly field: string;
  readonly op: ConditionOperator;
  readonly value?: RecordValue;
  /** How the value reads, such as the name of the linked record; shown only, never compared. */
  readonly label?: string;
}

/** The most conditions one list of records takes. */
export const MAX_CONDITIONS = 10;

/** The longest text a search looks for. */
export const MAX_SEARCH_LENGTH = 100;

/** The order of a list of records: by one field, then newest first. */
export interface RecordSort {
  readonly field: string;
  readonly direction: 'asc' | 'desc';
}

/** What narrows and orders a list of records; every condition must hold, and the search matches any text field. */
export interface RecordQuery {
  readonly conditions?: readonly RecordCondition[];
  readonly search?: string;
  readonly sort?: RecordSort;
}

const NO_VALUE: readonly ConditionOperator[] = ['empty', 'notEmpty'];

/** Whether `op` compares with a value. */
export function takesValue(op: ConditionOperator): boolean {
  return !NO_VALUE.includes(op);
}

/** The operators a condition on `field` may use; `id` compares as a number and the instants as instants. */
export function operatorsOf(
  field: Pick<FieldView, 'name' | 'kind'>,
): readonly ConditionOperator[] {
  const kind =
    field.kind === 'system'
      ? field.name === 'id'
        ? 'integer'
        : 'datetime'
      : field.kind;
  switch (kind) {
    case 'text':
      return ['contains', 'notContains', 'eq', 'ne', 'empty', 'notEmpty'];
    case 'longText':
      return ['contains', 'notContains', 'empty', 'notEmpty'];
    case 'integer':
    case 'decimal':
    case 'date':
      return ['eq', 'ne', 'gt', 'gte', 'lt', 'lte', 'empty', 'notEmpty'];
    case 'datetime':
      return ['gte', 'lt', 'empty', 'notEmpty'];
    case 'boolean':
      return ['eq', 'empty', 'notEmpty'];
    case 'choice':
    case 'link':
      return ['eq', 'ne', 'empty', 'notEmpty'];
    case 'attachment':
      return [];
  }
}

/** Whether a list may be ordered by `field`: every field but long text and files. */
export function isSortable(field: Pick<FieldView, 'kind'>): boolean {
  return field.kind !== 'longText' && field.kind !== 'attachment';
}

/** Whether a record's values hold `field` as something a person types or chooses: every field but files. */
export function isValueField(field: Pick<FieldView, 'kind'>): boolean {
  return field.kind !== 'attachment';
}

/** A file of a record's attachment field, as `GET /api/visualBuilder/data/{table}/records/{id}/files` lists it. */
export interface RecordFile {
  readonly id: string;
  /** The attachment field the file belongs to. */
  readonly field: string;
  readonly filename: string;
  readonly mimeType: string;
  readonly size: number;
  readonly createdAt: string;
  /** Whether the browser may show it in place: a raster image. */
  readonly previewable: boolean;
}

/** The most rows one CSV import adds, and the largest file it reads. */
export const MAX_IMPORT_ROWS = 50_000;
export const MAX_IMPORT_BYTES: number = 20 * 1024 * 1024;

/** The most problems an import lists; the rest are only counted. */
export const MAX_IMPORT_PROBLEMS = 100;

/**
 * Why a cell of an imported file cannot be imported:
 *
 * | Code              | The cell                                                                  |
 * | ----------------- | ------------------------------------------------------------------------- |
 * | `missingColumn`   | (row 1) a required field has no column                                    |
 * | `required`        | is empty and the field is required                                        |
 * | `invalid`         | does not read as the field's kind (a number, a date, yes or no…)          |
 * | `tooLong`         | is longer than the field holds                                            |
 * | `unknownChoice`   | is none of the choice field's choices                                     |
 * | `linkNotFound`    | names no record of the linked table, by label or `#id`                    |
 * | `linkAmbiguous`   | names more than one record of the linked table                            |
 * | `repeatedInFile`  | repeats the value of another row in a unique field                        |
 * | `alreadyExists`   | holds the value of a record already in the table, in a unique field       |
 */
export const IMPORT_PROBLEM_CODES = [
  'missingColumn',
  'required',
  'invalid',
  'tooLong',
  'unknownChoice',
  'linkNotFound',
  'linkAmbiguous',
  'repeatedInFile',
  'alreadyExists',
] as const;

export type ImportProblemCode = (typeof IMPORT_PROBLEM_CODES)[number];

/** One cell that cannot be imported, by its line in the file (the header is line 1). */
export interface ImportProblem {
  readonly row: number;
  readonly field: string;
  readonly code: ImportProblemCode;
  readonly value?: string;
}

/** `POST /api/visualBuilder/data/{table}/records/import`. */
export interface ImportRequest {
  /** The file's text, CSV with a header row; the separator (`,`, `;` or tab) is found from the header. */
  readonly csv: string;
  /** Checks every row and adds none. */
  readonly dryRun?: boolean;
  /** The importer's time zone, as minutes behind UTC (`Date#getTimezoneOffset`), for dates and times without one. */
  readonly timeZoneOffset?: number;
}

/** What an import did, or would do: every row is added, or none when any cell has a problem. */
export interface ImportResult {
  /** The data rows the file holds. */
  readonly rows: number;
  /** The records added; 0 on a dry run or when there are problems. */
  readonly created: number;
  /** Each column of the file, with the field it fills, or null when it fills none and is ignored. */
  readonly columns: readonly {
    readonly column: string;
    readonly field: string | null;
  }[];
  readonly problems: readonly ImportProblem[];
  /** All the problems, including those `problems` leaves out. */
  readonly problemCount: number;
}
