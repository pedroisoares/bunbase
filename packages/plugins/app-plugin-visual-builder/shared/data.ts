/**
 * The records of the builder's tables and who may use them. Access to the data is separate from building: each builder
 * table is a record of the `visualBuilder.table` resource type, with four actions a role grants on one table or on
 * every table (`*`), including the tables created later. No permission set holds any of them by default; an
 * unrestricted identity (root) always does. «Visual builder · Use» and «Manage tables» grant nothing on the data.
 */
import { OWNER_COLUMN, type FieldView, type TableView } from './tables.js';

/** The authorization resource type of the builder's tables. */
export const TABLE_RESOURCE_TYPE = 'visualBuilder.table';

/**
 * What a role may do with a table's records, in the order the role editor lists them. `read`, `update` and `delete`
 * reach every record; `readOwn`, `updateOwn` and `deleteOwn` only the records the person created. A role holding both
 * levels of an action reaches every record.
 */
export const TABLE_ACTIONS = [
  'read',
  'create',
  'update',
  'delete',
  'readOwn',
  'updateOwn',
  'deleteOwn',
] as const;

export type TableDataAction = (typeof TABLE_ACTIONS)[number];

/** The actions that reach every record, each with the action that reaches only the person's own. */
export const OWN_ACTIONS = {
  read: 'readOwn',
  update: 'updateOwn',
  delete: 'deleteOwn',
} as const;

/** The actions a request asks for: the own level is found from the action that reaches every record. */
export type RecordAction = 'read' | 'create' | 'update' | 'delete';

/** Which records an action reaches for the caller: every record, or only those they created. */
export type RecordReach = 'all' | 'own';

/**
 * The authorization resource type of the restricted fields of the builder's tables: a restricted field is read only by
 * those holding `read`, and changed only by those holding `update`, on `{table}.{field}`. Other fields follow the table.
 */
export const FIELD_RESOURCE_TYPE = 'visualBuilder.field';

export const FIELD_ACTIONS = ['read', 'update'] as const;

export type FieldDataAction = (typeof FIELD_ACTIONS)[number];

/** The check for one action on one restricted field. */
export function fieldAccess(
  table: string,
  field: string,
  action: FieldDataAction,
): {
  readonly resource: {
    readonly type: typeof FIELD_RESOURCE_TYPE;
    readonly id: string;
  };
  readonly action: FieldDataAction;
} {
  return {
    resource: { type: FIELD_RESOURCE_TYPE, id: `${table}.${field}` },
    action,
  };
}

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

/**
 * A record of a builder table: its id, the instants the database keeps, and a value for each field. It also holds
 * `createdById`, the user who created it, or null when a rule, the system or an import before the builder kept it did.
 */
export interface BuilderRecord {
  readonly id: number;
  readonly createdAt: string | null;
  readonly updatedAt: string | null;
  readonly [field: string]: RecordValue;
}

/** The values a person sends for a record, by field name. */
export type RecordValues = Readonly<Record<string, RecordValue>>;

/**
 * What the caller may do with a table's records beyond reading them. `update` and `delete` are true when the caller may
 * change some records; `reach` says whether those are every record or only the caller's own, as `user` names them.
 */
export interface TableDataPermissions {
  readonly create: boolean;
  readonly update: boolean;
  readonly delete: boolean;
  readonly reach?: {
    readonly read: RecordReach;
    readonly update: RecordReach;
    readonly delete: RecordReach;
  };
  /** The caller's user id, which `createdById` names for the records they created. */
  readonly user?: string;
}

/** Whether the caller may `action` the record, by the permissions of its table. */
export function mayChange(
  permissions: TableDataPermissions,
  action: 'update' | 'delete',
  record: Readonly<Record<string, RecordValue>>,
): boolean {
  if (!permissions[action]) return false;
  if ((permissions.reach?.[action] ?? 'all') === 'all') return true;
  return !!permissions.user && record[OWNER_COLUMN] === permissions.user;
}

/** What one change to a record did to one field: its value before, after, or both. */
export interface FieldChange {
  readonly field: string;
  readonly from?: RecordValue;
  readonly to?: RecordValue;
}

/** What a change in a record's history did: `restored` brings a deleted record back from the trash. */
export type RecordEvent = 'created' | 'updated' | 'deleted' | 'restored';

/** One change in a record's history, as `GET /api/visualBuilder/data/{table}/records/{id}/changes` lists it. */
export interface RecordChangeView {
  readonly id: number;
  readonly event: RecordEvent;
  readonly at: string;
  /** The person who made it, by user id and name; absent when a rule or the system made it. */
  readonly actor?: { readonly id: string; readonly name: string };
  /** The rule that made it. */
  readonly rule?: string;
  /** The fields it changed that the caller may read. */
  readonly changes: readonly FieldChange[];
}

/**
 * A deleted record in the trash, as `GET /api/visualBuilder/data/{table}/trash` lists it: its values when it was
 * deleted, from its history, without the fields the caller may not read.
 */
export interface TrashEntry {
  /** The id the record had. */
  readonly recordId: number;
  readonly deletedAt: string;
  /** Who deleted it; absent when a rule or the system did. */
  readonly actor?: { readonly id: string; readonly name: string };
  readonly rule?: string;
  readonly values: Readonly<Record<string, RecordValue>>;
}

/** The most deleted records one page of the trash lists. */
export const MAX_TRASH_PAGE_SIZE = 50;

/** The most records one batch update changes: a page of records. */
export const MAX_BATCH_UPDATE = 100;

/** A record a batch update did not change, and why: the reason and message its own update would have answered. */
export interface BatchUpdateFailure {
  readonly id: number;
  readonly reason: string;
  readonly message: string;
  /** The fields whose values the record refused, when the values did not fit it. */
  readonly fields?: readonly string[];
}

/** What a batch update did: the records it changed and those it did not. */
export interface BatchUpdateResult {
  readonly updated: readonly number[];
  readonly failed: readonly BatchUpdateFailure[];
}

/** How many of a table's latest deletions the trash looks through. */
export const MAX_TRASH_ENTRIES = 5000;

/** The most changes one page of a record's history lists. */
export const MAX_CHANGES_PAGE_SIZE = 50;

/** `GET /api/visualBuilder/data/{table}`: the table as its records need it, and what the caller may do. */
export interface DataTableView extends TableView {
  readonly permissions: TableDataPermissions;
}

/** The largest page of records one request lists. */
export const MAX_RECORDS_PAGE_SIZE = 100;

/** The most records one CSV export writes; a larger export is refused, so a file never leaves records out unseen. */
export const MAX_EXPORT_ROWS = 50_000;

/**
 * The longest long text a record may hold: as much as MySQL's `MEDIUMTEXT`, so that the long texts of a MySQL database
 * (e-mails kept as HTML, with their styles and pictures) can be imported whole.
 */
export const MAX_LONG_TEXT_LENGTH = 16_777_215;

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

/** A person a user field may hold, as `GET /api/visualBuilder/data/{table}/people` lists them. */
export interface PersonOption {
  readonly id: string;
  /** The person's name. */
  readonly label: string;
  /** Their user name or e-mail, which tells people of the same name apart. */
  readonly detail?: string;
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
    case 'user':
      return ['eq', 'ne', 'empty', 'notEmpty'];
    case 'attachment':
      return [];
  }
}

/** Whether a list may be ordered by `field`: every field but long text and files. */
export function isSortable(field: Pick<FieldView, 'kind'>): boolean {
  return (
    field.kind !== 'longText' &&
    field.kind !== 'attachment' &&
    field.kind !== 'user'
  );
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
 * | Code                 | The cell                                                             |
 * | -------------------- | -------------------------------------------------------------------- |
 * | `missingColumn`      | (row 1) a required field has no column                               |
 * | `columnNameMismatch` | (row 1) a column names no field but is close to one no column fills  |
 * | `required`           | is empty and the field is required                                   |
 * | `invalid`            | does not read as the field's kind (a number, a date, yes or no…)     |
 * | `tooLong`            | is longer than the field holds                                       |
 * | `unknownChoice`      | is none of the choice field's choices                                |
 * | `format`             | is not written in the text field's format, such as an e-mail address |
 * | `limit`              | is outside the field's limits, such as too short or after today     |
 * | `linkNotFound`       | names no record of the linked table, by label or `#id`               |
 * | `linkAmbiguous`      | names more than one record of the linked table                       |
 * | `userNotFound`       | names no user, by user name (or e-mail) or by name                   |
 * | `userAmbiguous`      | names more than one user by name; use the user name or e-mail        |
 * | `repeatedInFile`     | repeats the value of another row in a unique field                   |
 * | `alreadyExists`      | holds the value of a record already in the table, in a unique field  |
 */
export const IMPORT_PROBLEM_CODES = [
  'missingColumn',
  'columnNameMismatch',
  'required',
  'invalid',
  'tooLong',
  'unknownChoice',
  'format',
  'limit',
  'linkNotFound',
  'linkAmbiguous',
  'userNotFound',
  'userAmbiguous',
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
  /**
   * Empties the table first, in the same transaction, so that the file replaces its records and their ids start at 1
   * again. Needs «Manage tables», and `confirm` repeating the table's name unless it is a dry run.
   */
  readonly replace?: boolean;
  /** With `replace`, the table's name, repeated to confirm that its records are deleted. */
  readonly confirm?: string;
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
  /** With `replace`: the records the table held, deleted before the import; 0 on a dry run or when there are problems. */
  readonly deleted?: number;
}

/** Records of another table that link to a table's records, which keep the table from being emptied. */
export interface LinkedRecords {
  readonly table: string;
  readonly tableTitle: string;
  readonly field: string;
  readonly fieldTitle: string;
  /** How many of its records link to one. */
  readonly count: number;
}

/** `GET /api/visualBuilder/tables/{table}/emptyPreview`: what emptying the table would delete, and what keeps it from it. */
export interface EmptyTablePreview {
  /** The records that would be deleted. */
  readonly records: number;
  /** The records of other tables that link to this one's; while there are any, the table cannot be emptied. */
  readonly linked: readonly LinkedRecords[];
  /** Whether the next record gets id 1 again on this database. */
  readonly restartsIds: boolean;
}

/** `POST /api/visualBuilder/tables/{table}/empty`. */
export interface EmptyTableResult {
  /** The records deleted. */
  readonly deleted: number;
  /** Whether the next record gets id 1 again: true on SQLite and PostgreSQL. */
  readonly idsRestarted: boolean;
}
