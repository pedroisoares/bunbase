/**
 * External tables: tables of a database another system owns, which the visual builder reads through a connection the
 * application's operator declared. The builder infers each table's fields and rules from its physical schema, keeps
 * the result beside its own tables, and shows its records. It never changes the external database's structure.
 *
 * A connection is offered only when it is configured with `schemaManagement: external` and is listed in
 * `visualBuilder.externalConnections`, so an external database another plugin reads is never exposed by accident.
 * Writing records is opt-in three times over: the connection is also listed in `visualBuilder.externalWrites`, a
 * manager allows writing on the table, and a role is granted `create`, `update` or `delete` on it. Every write is
 * confirmed by the person making it, changes one record, and is kept in the table's history.
 */
import type { TextFormat } from './formats.js';

/** The collection that keeps the registered external tables, on the application's default connection. */
export const EXTERNAL_TABLES_COLLECTION = 'visualBuilderExternalTables';

/** The authorization resource type of the external tables' records: a grant names one table, or `*` for all. */
export const EXTERNAL_TABLE_RESOURCE_TYPE = 'visualBuilder.externalTable';

/** The collection that keeps the history of the writes to external tables, on the application's default connection. */
export const EXTERNAL_CHANGES_COLLECTION = 'visualBuilderExternalChanges';

/**
 * What a role may do with an external table's records. `readOwn`, `updateOwn` and `deleteOwn` reach only the records
 * whose owner column names the person, on a table a manager gave an owner column.
 */
export const EXTERNAL_TABLE_ACTIONS = [
  'read',
  'create',
  'update',
  'delete',
  'readOwn',
  'updateOwn',
  'deleteOwn',
] as const;

export type ExternalTableAction = (typeof EXTERNAL_TABLE_ACTIONS)[number];

/** The action that reaches only the person's own records, for each action that reaches every record. */
export const EXTERNAL_OWN_ACTIONS = {
  read: 'readOwn',
  update: 'updateOwn',
  delete: 'deleteOwn',
} as const;

/** What an owner column holds of the person a record belongs to. */
export const EXTERNAL_OWNER_KEYS = ['id', 'username', 'email'] as const;

export type ExternalOwnerKey = (typeof EXTERNAL_OWNER_KEYS)[number];

/** The column of an external table naming whom each record belongs to, and how: by user id, user name or email. */
export interface ExternalOwner {
  readonly column: string;
  readonly by: ExternalOwnerKey;
}

/** The actions that write to the external database. */
export const EXTERNAL_WRITE_ACTIONS = ['create', 'update', 'delete'] as const;

export type ExternalWriteAction = (typeof EXTERNAL_WRITE_ACTIONS)[number];

/** The authorization resource type of the restricted columns of the external tables, `{table}.{field}`. */
export const EXTERNAL_FIELD_RESOURCE_TYPE = 'visualBuilder.externalField';

export const EXTERNAL_FIELD_ACTIONS = ['read'] as const;

export type ExternalFieldAction = (typeof EXTERNAL_FIELD_ACTIONS)[number];

/** The check for reading, or writing with `action`, one external table's records. */
export function externalTableAccess(
  table: string,
  action: ExternalTableAction = 'read',
): {
  readonly resource: {
    readonly type: typeof EXTERNAL_TABLE_RESOURCE_TYPE;
    readonly id: string;
  };
  readonly action: ExternalTableAction;
} {
  return {
    resource: { type: EXTERNAL_TABLE_RESOURCE_TYPE, id: table },
    action,
  };
}

/** The check for reading one restricted column of an external table. */
export function externalFieldAccess(
  table: string,
  field: string,
): {
  readonly resource: {
    readonly type: typeof EXTERNAL_FIELD_RESOURCE_TYPE;
    readonly id: string;
  };
  readonly action: ExternalFieldAction;
} {
  return {
    resource: { type: EXTERNAL_FIELD_RESOURCE_TYPE, id: `${table}.${field}` },
    action: 'read',
  };
}

/** The most tables one request registers. */
export const MAX_REGISTER_TABLES = 50;

/** The most records one page of an external table lists. */
export const MAX_EXTERNAL_PAGE_SIZE = 100;

export const DEFAULT_EXTERNAL_PAGE_SIZE = 20;

/** The most conditions one list applies. */
export const MAX_EXTERNAL_CONDITIONS = 10;

/** The most physical tables a connection lists for choosing; a larger database answers `truncated`. */
export const MAX_PHYSICAL_TABLES = 5000;

/** The most history entries one page lists. */
export const MAX_EXTERNAL_CHANGES_PAGE_SIZE = 100;

/** How long one read or write of an external database may take before it is cancelled, in milliseconds. */
export const EXTERNAL_QUERY_TIMEOUT = 15_000;

/**
 * How the builder shows a column. `other` is a column it cannot show as a value (binary data, a type of the database
 * it does not know), listed so nobody wonders where it went, but never read.
 */
export const EXTERNAL_FIELD_KINDS = [
  'text',
  'longText',
  'integer',
  'decimal',
  'boolean',
  'date',
  'datetime',
  'choice',
  'json',
  'other',
] as const;

export type ExternalFieldKind = (typeof EXTERNAL_FIELD_KINDS)[number];

/** Something the schema suggests but does not guarantee; the person reviewing the table accepts or ignores it. */
export type ExternalSuggestion =
  | { readonly kind: 'format'; readonly format: TextFormat }
  | { readonly kind: 'boolean' }
  | { readonly kind: 'restricted' };

/** Where a foreign key points. `table` names the registered external table it reaches, when there is one. */
export interface ExternalLink {
  readonly schema: string;
  readonly tableName: string;
  readonly column: string;
  readonly table?: string;
}

/** A value a column takes when a record is created without one. */
export interface ExternalDefault {
  /** The value, when the database declares a literal. */
  readonly value?: string | number | boolean;
  /** The expression the database computes, such as `now()`, when it is not a literal. */
  readonly expression?: string;
}

/** The limits a column's type or its checks put on its values. */
export interface ExternalLimits {
  /** The most characters of a text. */
  readonly maxLength?: number;
  /** The most bytes of a text, in UTF-8, for a column measured in bytes such as Oracle's `VARCHAR2(n BYTE)`. */
  readonly maxBytes?: number;
  readonly min?: number;
  readonly max?: number;
}

/** One column of an external table, with the rules inferred from the schema and what the reviewer chose. */
export interface ExternalFieldView {
  /** The physical column name, which is also the field's name. */
  readonly name: string;
  readonly title: string;
  readonly description?: string;
  readonly kind: ExternalFieldKind;
  /** The column's type as the database names it, such as `varchar(120)`. */
  readonly nativeType: string;
  /** A record must hold a value when it is created: the column takes no empty value and has no default. */
  readonly required: boolean;
  /** The column may hold no value. */
  readonly nullable: boolean;
  readonly unique: boolean;
  /** Part of the primary key. */
  readonly primaryKey: boolean;
  /** The database fills it: an auto-increment, identity or generated column. */
  readonly generated: boolean;
  /** An index starts with it, so filtering and ordering by it stay fast. */
  readonly indexed: boolean;
  readonly defaultValue?: ExternalDefault;
  readonly limits?: ExternalLimits;
  /** The values a choice may take. */
  readonly choices?: readonly string[];
  /** A choice holds several values (MySQL `SET`). */
  readonly multiple?: boolean;
  readonly format?: TextFormat;
  readonly link?: ExternalLink;
  /** Only roles granted `read` on the column see it. */
  readonly restricted: boolean;
  /** Left out of every screen and every read. */
  readonly hidden: boolean;
  /** What the schema suggests that was not applied. */
  readonly suggestions: readonly ExternalSuggestion[];
}

/** An aspect of the schema the database could not report completely, so its rules may be missing. */
export type ExternalInspectionGap =
  | 'primaryKey'
  | 'uniqueConstraints'
  | 'indexes'
  | 'foreignKeys'
  | 'checkConstraints'
  | 'comments';

/** Why a table can only ever be read: a view, or a table whose records cannot be told apart. */
export type ExternalReadOnlyReason = 'view' | 'noPrimaryKey';

/** A table as the inspection describes it, before or after it is registered. */
export interface ExternalTableDraft {
  readonly connection: string;
  readonly schema: string;
  readonly tableName: string;
  readonly kind: 'table' | 'view';
  readonly title: string;
  readonly description?: string;
  readonly primaryKey: readonly string[];
  readonly readOnlyReason?: ExternalReadOnlyReason;
  readonly fields: readonly ExternalFieldView[];
  readonly gaps: readonly ExternalInspectionGap[];
  /** A digest of the physical schema the fields were inferred from. */
  readonly fingerprint: string;
}

/** A registered external table. */
export interface ExternalTableView extends ExternalTableDraft {
  /** Its name in the builder, which permissions and addresses use. */
  readonly name: string;
  /**
   * A manager allowed writing its records. Writing also needs its connection listed in `visualBuilder.externalWrites`
   * and a role granted the action; a table with a `readOnlyReason` is never writable.
   */
  readonly writable: boolean;
  /** The column naming whom each record belongs to, which the own level of a grant reads. */
  readonly owner?: ExternalOwner;
  readonly createdAt: string;
  readonly updatedAt: string;
}

/** A registered table with whether its physical schema still matches the one it was registered with. */
export interface ExternalTableCheck extends ExternalTableView {
  /** `changed` when the schema differs, `missing` when the table is gone, `unreachable` when the database is. */
  readonly schemaState: 'current' | 'changed' | 'missing' | 'unreachable';
}

/** What a reader sees of an external table: its fields, those they may not see left out, and what they may write. */
export interface ExternalDataTableView extends Pick<
  ExternalTableView,
  'name' | 'title' | 'description' | 'primaryKey' | 'readOnlyReason' | 'fields'
> {
  /** The writes the reader may make now: the table and its connection allow writing, and their role grants these. */
  readonly actions: readonly ExternalWriteAction[];
  /** The owner column, when the reader reaches only their own records and it is filled for them on a new one. */
  readonly ownColumn?: string;
}

/** A connection the builder may read. Only what helps choosing it: never its host, account or password. */
export interface ExternalConnectionView {
  readonly name: string;
  readonly dialect: string;
  readonly databaseName?: string;
  /**
   * Its tables' records may be written once a manager allows it: listed in `visualBuilder.externalWrites`, or, for a
   * connection registered on screen, with writing allowed there.
   */
  readonly writable: boolean;
  /** Where it is declared: in the configuration file, or registered on screen. */
  readonly origin: ExternalSourceOrigin;
}

export type ExternalSourceOrigin = 'config' | 'screen';

/** A table or view of an external connection, offered for registering. */
export interface PhysicalTableOption {
  readonly schema: string;
  readonly tableName: string;
  readonly kind: 'table' | 'view';
  readonly comment?: string;
  /** The external table that already shows it. */
  readonly registered?: string;
}

/** What the reviewer changed on one column before registering. */
export interface ExternalFieldChoice {
  readonly title?: string;
  readonly description?: string;
  readonly restricted?: boolean;
  readonly hidden?: boolean;
  /** Suggestions accepted: `format` applies the suggested format, `boolean` shows the column as yes or no. */
  readonly accept?: readonly ('format' | 'boolean')[];
}

export interface ExternalTableChoice {
  readonly schema: string;
  readonly tableName: string;
  readonly title?: string;
  readonly description?: string;
  readonly fields?: Readonly<Record<string, ExternalFieldChoice>>;
}

export interface RegisterExternalTables {
  readonly connection: string;
  readonly tables: readonly ExternalTableChoice[];
}

/** A change to a registered table: its title, description, whether it is writable, and its columns' titles and visibility. */
export interface ExternalTablePatch {
  readonly title?: string;
  readonly description?: string;
  /** Allows writing its records; refused for a view, a table without a primary key, or a connection not writable. */
  readonly writable?: boolean;
  /** The owner column; `null` takes it away, and the own level of a grant then reaches no record. */
  readonly owner?: ExternalOwner | null;
  readonly fields?: Readonly<Record<string, ExternalFieldChoice>>;
}

/** A value read from an external table: text, a number, yes or no, a date, an instant or nothing. */
export type ExternalValue = string | number | boolean | null;

/** A record of an external table: its key, which encodes its primary key, and its values by field name. */
export interface ExternalRecord {
  readonly key: string;
  readonly values: Readonly<Record<string, ExternalValue>>;
  /**
   * A digest of the values the reader saw. A write sends it back, and is refused when the record changed since, in
   * the external system or by someone else, so nobody overwrites a change they never saw. Absent without a primary key.
   */
  readonly version?: string;
}

export const EXTERNAL_OPERATORS = [
  'eq',
  'ne',
  'lt',
  'lte',
  'gt',
  'gte',
  'startsWith',
  'empty',
  'notEmpty',
] as const;

export type ExternalOperator = (typeof EXTERNAL_OPERATORS)[number];

export interface ExternalCondition {
  readonly field: string;
  readonly operator: ExternalOperator;
  readonly value?: string | number | boolean;
}

export interface ExternalRecordQuery {
  readonly pageSize?: number;
  /** Where the page starts: the `nextCursor` of the page before. */
  readonly cursor?: string;
  readonly sort?: string;
  readonly direction?: 'asc' | 'desc';
  readonly conditions?: readonly ExternalCondition[];
}

export interface ExternalRecordPage {
  readonly records: readonly ExternalRecord[];
  readonly nextCursor?: string;
  /** The names linked records go by, per link field and linked key, for the links the reader may read. */
  readonly labels: Readonly<Record<string, Readonly<Record<string, string>>>>;
}

/**
 * Whether a field may filter and order a list. On a table of millions of records a condition on a column no index
 * starts with reads the whole table, so only the primary key and indexed columns may; ordering also needs a column
 * that is never empty, so the next page starts exactly where the last one ended.
 */
export function filterable(field: ExternalFieldView): boolean {
  return (
    !field.hidden &&
    (field.primaryKey || field.indexed) &&
    field.kind !== 'json' &&
    field.kind !== 'other' &&
    // A long text is compared slowly, unless it is the primary key, as an unbounded `text` key is in PostgreSQL and SQLite.
    (field.kind !== 'longText' || field.primaryKey)
  );
}

export function sortable(field: ExternalFieldView): boolean {
  return filterable(field) && (field.primaryKey || !field.nullable);
}

/** The key of a record: its primary key values, in order, as JSON. */
export function recordKey(values: readonly ExternalValue[]): string {
  return JSON.stringify(values);
}

/**
 * Whether a field takes a value when a record is created: it is shown, it is a value the builder knows, and the
 * database does not fill it itself.
 */
export function creatable(field: ExternalFieldView): boolean {
  return !field.hidden && field.kind !== 'other' && !field.generated;
}

/** Whether a field may change on a record that exists: never its primary key, which is how the record is found. */
export function updatable(field: ExternalFieldView): boolean {
  return creatable(field) && !field.primaryKey;
}

/**
 * A write to an external table's record. `confirmed` says the person making it acknowledged that it changes another
 * system's database directly; without it the write is refused.
 */
export interface ExternalRecordWrite {
  readonly values: Readonly<Record<string, ExternalValue>>;
  readonly confirmed?: boolean;
  /** The `version` of the record as the writer saw it, for a change: refused when the record changed since. */
  readonly version?: string;
}

/** One write to an external table, as its history keeps it. */
export interface ExternalChangeView {
  readonly id: number;
  readonly table: string;
  readonly action: ExternalWriteAction;
  /** The record's key, its primary key values as JSON. */
  readonly key: string;
  /** The values before the write, of the fields written or of the whole record deleted. */
  readonly before?: Readonly<Record<string, ExternalValue>>;
  /** The values written. */
  readonly after?: Readonly<Record<string, ExternalValue>>;
  /** The user who wrote it. */
  readonly actor?: string;
  readonly at: string;
}

/** The collection that keeps the external connections registered on screen, on the application's default connection. */
export const EXTERNAL_SOURCES_COLLECTION = 'visualBuilderExternalSources';

/** The databases a connection registered on screen may use. */
export const EXTERNAL_SOURCE_DIALECTS = [
  'mysql',
  'postgres',
  'mssql',
  'oracle',
] as const;

export type ExternalSourceDialect = (typeof EXTERNAL_SOURCE_DIALECTS)[number];

/** The most connections the screen registers. */
export const MAX_EXTERNAL_SOURCES = 50;

/** How long testing a connection may take, in milliseconds. */
export const EXTERNAL_SOURCE_TEST_TIMEOUT = 10_000;

/** A connection to register on screen, or a change to one: the password only when it is set or changed. */
export interface ExternalSourceInput {
  readonly name: string;
  readonly title?: string;
  readonly dialect: ExternalSourceDialect;
  readonly host: string;
  readonly port?: number;
  readonly database: string;
  readonly username: string;
  /** Kept encrypted and never answered. Left out of a change, the one saved stays. */
  readonly password?: string;
  /** MySQL and PostgreSQL: connect over TLS. */
  readonly ssl?: boolean;
  /** SQL Server: encrypt the connection. */
  readonly encrypt?: boolean;
  /** SQL Server: accept the server's certificate without checking it. */
  readonly trustServerCertificate?: boolean;
  /** Its tables' records may be written, once a manager allows it on each table. */
  readonly writable?: boolean;
}

/**
 * An external connection as the screen lists it: one registered on screen with everything but its password, or one of
 * the configuration file with only its name, dialect and database.
 */
export interface ExternalSourceView {
  readonly name: string;
  readonly origin: ExternalSourceOrigin;
  readonly title?: string;
  readonly dialect: string;
  readonly host?: string;
  readonly port?: number;
  readonly database?: string;
  readonly username?: string;
  readonly ssl?: boolean;
  readonly encrypt?: boolean;
  readonly trustServerCertificate?: boolean;
  readonly writable: boolean;
  readonly createdBy?: string;
  readonly updatedBy?: string;
  readonly createdAt?: string;
  readonly updatedAt?: string;
}

/**
 * Whether connections may be registered on screen: the configuration lists the servers they may reach in
 * `visualBuilder.externalHosts`, and the application can encrypt their passwords.
 */
export interface ExternalSourcesState {
  readonly enabled: boolean;
  readonly reason?: 'noHosts' | 'noSecrets';
  /** The servers a connection may reach, as `visualBuilder.externalHosts` lists them. */
  readonly hosts: readonly string[];
}
