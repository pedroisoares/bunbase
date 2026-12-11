/**
 * The builder's external tables: which tables of which external connections it shows, kept in
 * `visualBuilderExternalTables` on the application's default connection, and their records, read from the external
 * database itself.
 *
 * Reading goes through the connection's own client with the physical names the schema inspector reported, never with
 * a name from a request: a request names a registered table and its fields, and both are checked against what was
 * registered before anything reaches the database. Values are always bound as parameters. Every read is bounded (a page
 * of at most 100 records, a timeout) and pages by key rather than by offset, so a table of millions of records costs
 * the same on its last page as on its first.
 *
 * Writing changes one record at a time, in a transaction that is rolled back unless exactly that record changed, only
 * on a table a manager made writable, of a connection listed in `visualBuilder.externalWrites`. Every value is checked
 * against the rules inferred from the schema before the database sees it, and every write is kept in
 * `visualBuilderExternalChanges` with who made it and the values before and after.
 */
import { createHash } from 'node:crypto';

import { ApiError } from '@nocobase/app-server/router';
import type {
  ConnectionConfig,
  DatabaseConnection,
  FilterBuilder,
  PhysicalCollectionSchema,
} from '@nocobase/db';

import { VISUAL_BUILDER_NAMESPACE } from '../../shared/access.js';
import {
  DEFAULT_EXTERNAL_PAGE_SIZE,
  EXTERNAL_CHANGES_COLLECTION,
  EXTERNAL_QUERY_TIMEOUT,
  EXTERNAL_TABLES_COLLECTION,
  MAX_EXTERNAL_CHANGES_PAGE_SIZE,
  MAX_EXTERNAL_PAGE_SIZE,
  MAX_PHYSICAL_TABLES,
  creatable,
  filterable,
  recordKey,
  sortable,
  updatable,
  type ExternalChangeView,
  type ExternalCondition,
  type ExternalConnectionView,
  type ExternalFieldView,
  type ExternalRecord,
  type ExternalRecordPage,
  type ExternalRecordQuery,
  type ExternalTableCheck,
  type ExternalTableChoice,
  type ExternalTableDraft,
  type ExternalTablePatch,
  type ExternalTableView,
  type ExternalValue,
  type ExternalWriteAction,
  type PhysicalTableOption,
} from '../../shared/external.js';
import { formatProblem, meetsFormat } from '../../shared/formats.js';
import type { ExternalSourceSnapshot } from './sources.js';
import {
  applyChoices,
  choiceProblems,
  inferTable,
  mergeChoices,
  typeNameOf,
  type ChoiceProblem,
  type EnumTypes,
} from './infer.js';

const domain = VISUAL_BUILDER_NAMESPACE;

/** The configuration the external tables read: the application's connections, and which of them the builder may use. */
export interface ExternalTablesConfig {
  readonly connections: Readonly<Record<string, ConnectionConfig>>;
  /** `visualBuilder.externalConnections`: the external connections the builder may read. */
  readonly allowed: readonly string[];
  /** `visualBuilder.externalWrites`: those of them whose records may also be written. */
  readonly writable?: readonly string[];
  /** The connections registered on screen, as last read. */
  readonly sources?: readonly ExternalSourceSnapshot[];
}

/**
 * The part of a Knex query builder this module uses. The connection's client is Knex for every dialect; naming only
 * what is used keeps the escape hatch narrow, and keeps Knex out of this package's published declarations.
 */
interface QueryBuilder extends PromiseLike<Record<string, unknown>[]> {
  withSchema(schema: string): QueryBuilder;
  select(columns: readonly string[]): QueryBuilder;
  where(column: string, operator: string, value: unknown): QueryBuilder;
  where(callback: (builder: QueryBuilder) => void): QueryBuilder;
  orWhere(callback: (builder: QueryBuilder) => void): QueryBuilder;
  andWhere(column: string, operator: string, value: unknown): QueryBuilder;
  whereNull(column: string): QueryBuilder;
  whereNotNull(column: string): QueryBuilder;
  whereIn(column: string, values: readonly unknown[]): QueryBuilder;
  whereRaw(sql: string, bindings: readonly unknown[]): QueryBuilder;
  orderBy(column: string, direction: 'asc' | 'desc'): QueryBuilder;
  limit(count: number): QueryBuilder;
  offset(count: number): QueryBuilder;
  timeout(milliseconds: number, options?: { cancel?: boolean }): QueryBuilder;
  forUpdate(): QueryBuilder;
  insert(values: Record<string, unknown>): WriteBuilder;
  update(values: Record<string, unknown>): WriteBuilder;
  delete(): WriteBuilder;
}

/** A write: it answers the rows it changed, or the inserted row's key, as each dialect does. */
interface WriteBuilder extends PromiseLike<unknown> {
  returning(columns: readonly string[]): WriteBuilder;
  timeout(milliseconds: number, options?: { cancel?: boolean }): WriteBuilder;
}

type Client = ((table: string) => QueryBuilder) & {
  raw<T>(sql: string, bindings: readonly unknown[]): PromiseLike<T>;
};

/** A native type holding a UUID, which compares only with a well-formed one. */
const UUID_TYPE = /^(uuid|uniqueidentifier)$/i;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The dialects whose Knex client can cancel a query that runs past its timeout. */
const CANCELLABLE = new Set(['mysql', 'postgres']);

/** The character escaping `%` and `_` in a `startsWith` pattern; `[` too, which SQL Server treats as a wildcard. */
const LIKE_ESCAPE = '!';

function externalTableNotFound(name: string): ApiError {
  return new ApiError({
    status: 'NOT_FOUND',
    reason: 'EXTERNAL_TABLE_NOT_FOUND',
    domain,
    message: `The builder has no external table "${name}".`,
  });
}

/** The version of a record as a reader sees it: a digest of the values of `fields`, in order. */
export function versionOf(
  fields: readonly ExternalFieldView[],
  values: Readonly<Record<string, ExternalValue>>,
): string {
  return createHash('sha256')
    .update(
      JSON.stringify(
        fields.map((field) => [field.name, values[field.name] ?? null]),
      ),
    )
    .digest('base64url')
    .slice(0, 22);
}

function recordChanged(name: string, key: string): ApiError {
  return new ApiError({
    status: 'ABORTED',
    reason: 'EXTERNAL_RECORD_CHANGED',
    domain,
    message: `The record ${key} of the external table "${name}" changed since it was read; read it again before writing.`,
  });
}

function recordNotFound(name: string, key: string): ApiError {
  return new ApiError({
    status: 'NOT_FOUND',
    reason: 'RECORD_NOT_FOUND',
    domain,
    message: `The external table "${name}" has no record ${key}.`,
  });
}

function invalid(problems: readonly ChoiceProblem[]): ApiError {
  return new ApiError({
    status: 'INVALID_ARGUMENT',
    reason: 'INVALID_INPUT',
    domain,
    message: problems[0]?.description ?? 'The request is not valid.',
    fieldViolations: problems.map(({ field, description }) => ({
      field,
      description,
    })),
  });
}

function unavailable(connection: string, cause: unknown): ApiError {
  const timedOut =
    cause instanceof Error &&
    (cause.name === 'KnexTimeoutError' || /timeout/i.test(cause.message));
  return new ApiError(
    timedOut
      ? {
          status: 'DEADLINE_EXCEEDED',
          reason: 'EXTERNAL_QUERY_TIMEOUT',
          domain,
          message: `The database of "${connection}" took longer than ${String(EXTERNAL_QUERY_TIMEOUT / 1000)} seconds to answer.`,
        }
      : {
          status: 'UNAVAILABLE',
          reason: 'EXTERNAL_UNAVAILABLE',
          domain,
          message: `The database of "${connection}" could not be read.`,
        },
  );
}

function instant(value: unknown): string {
  return value instanceof Date
    ? value.toISOString()
    : new Date(String(value)).toISOString();
}

function json<T>(value: unknown): T {
  return (typeof value === 'string' ? JSON.parse(value) : value) as T;
}

/** A local calendar day of a driver's `Date`, which drivers build at local midnight for a `DATE` column. */
function day(value: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${String(value.getFullYear())}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`;
}

/** A scalar as text; anything else as JSON, so no value turns into "[object Object]". */
function textOf(value: unknown): string {
  switch (typeof value) {
    case 'string':
      return value;
    case 'number':
    case 'bigint':
    case 'boolean':
      return String(value);
    default:
      return JSON.stringify(value) ?? '';
  }
}

/** A value read from the external database, as the builder shows it. */
export function normalizeValue(
  field: ExternalFieldView,
  raw: unknown,
): ExternalValue {
  if (raw === null || raw === undefined) return null;
  // A MySQL zero date, such as 0000-00-00 00:00:00, reaches us as an invalid Date: it names no day, so it shows empty.
  if (raw instanceof Date && Number.isNaN(raw.getTime())) return null;
  switch (field.kind) {
    case 'boolean':
      if (typeof raw === 'boolean') return raw;
      if (raw instanceof Uint8Array) return raw[0] === 1;
      return Number(raw) === 1 || raw === 't' || raw === 'true';
    case 'integer': {
      if (typeof raw === 'number') return raw;
      const text = textOf(raw);
      const number = Number(text);
      return Number.isSafeInteger(number) ? number : text;
    }
    case 'decimal':
      return typeof raw === 'number' ? raw : textOf(raw);
    case 'date':
      return raw instanceof Date ? day(raw) : textOf(raw).slice(0, 10);
    case 'datetime':
      if (raw instanceof Date) return raw.toISOString();
      return textOf(raw);
    case 'json':
      return typeof raw === 'string' ? raw : JSON.stringify(raw);
    default:
      if (raw instanceof Uint8Array) return null;
      if (raw instanceof Date) return raw.toISOString();
      return typeof raw === 'object'
        ? JSON.stringify(raw)
        : (raw as ExternalValue);
  }
}

/** A value from a request or a cursor, as the database compares it with `field`. */
function bindValue(field: ExternalFieldView, value: unknown): unknown {
  if (value === null || value === undefined) return null;
  switch (field.kind) {
    case 'integer':
    case 'decimal': {
      const number = typeof value === 'number' ? value : Number(value);
      if (!Number.isFinite(number))
        throw invalid([
          {
            field: field.name,
            description: `"${field.title}" holds numbers.`,
          },
        ]);
      // A big integer stays text, so no digit is lost on its way to the database.
      return typeof value === 'string' && !Number.isSafeInteger(number)
        ? value
        : number;
    }
    case 'boolean':
      return value === true || value === 'true' || value === 1 || value === '1'
        ? 1
        : 0;
    case 'datetime': {
      const date = new Date(textOf(value));
      if (Number.isNaN(date.getTime()))
        throw invalid([
          {
            field: field.name,
            description: `"${field.title}" holds dates and times.`,
          },
        ]);
      return date;
    }
    case 'date':
      if (!/^\d{4}-\d{2}-\d{2}$/.test(textOf(value)))
        throw invalid([
          {
            field: field.name,
            description: `"${field.title}" holds dates as YYYY-MM-DD.`,
          },
        ]);
      return textOf(value);
    default: {
      const text = textOf(value);
      if (UUID_TYPE.test(field.nativeType) && !UUID.test(text))
        throw invalid([
          {
            field: field.name,
            description: `"${field.title}" holds UUIDs such as 123e4567-e89b-12d3-a456-426614174000.`,
          },
        ]);
      return text;
    }
  }
}

/** A whole number, as a number or as the text of one too large for a number. */
const INTEGER = /^-?\d+$/;
const DECIMAL = /^-?\d+(\.\d+)?$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** What is wrong with `value` for `field`, by the rules inferred from its schema; undefined when nothing is. */
export function valueProblem(
  field: ExternalFieldView,
  value: ExternalValue,
): string | undefined {
  if (value === null)
    return field.nullable ? undefined : `"${field.title}" needs a value.`;
  const { min, max, maxLength, maxBytes } = field.limits ?? {};
  const range = (number: number): string | undefined =>
    min !== undefined && number < min
      ? `"${field.title}" is at least ${String(min)}.`
      : max !== undefined && number > max
        ? `"${field.title}" is at most ${String(max)}.`
        : undefined;
  switch (field.kind) {
    case 'integer':
      if (
        !(typeof value === 'number' && Number.isSafeInteger(value)) &&
        !(typeof value === 'string' && INTEGER.test(value))
      )
        return `"${field.title}" holds whole numbers.`;
      return range(Number(value));
    case 'decimal':
      if (
        !(typeof value === 'number' && Number.isFinite(value)) &&
        !(typeof value === 'string' && DECIMAL.test(value))
      )
        return `"${field.title}" holds numbers.`;
      return range(Number(value));
    case 'boolean':
      return typeof value === 'boolean'
        ? undefined
        : `"${field.title}" holds yes or no.`;
    case 'date':
      return typeof value === 'string' &&
        DAY.test(value) &&
        !Number.isNaN(new Date(`${value}T00:00:00Z`).getTime())
        ? undefined
        : `"${field.title}" holds dates as YYYY-MM-DD.`;
    case 'datetime':
      return typeof value === 'string' &&
        !Number.isNaN(new Date(value).getTime())
        ? undefined
        : `"${field.title}" holds dates and times.`;
    case 'json':
      if (typeof value !== 'string') return `"${field.title}" holds JSON.`;
      try {
        JSON.parse(value);
        return undefined;
      } catch {
        return `"${field.title}" holds JSON.`;
      }
    case 'choice': {
      if (typeof value !== 'string')
        return `"${field.title}" holds one of its choices.`;
      const picked = field.multiple ? value.split(',') : [value];
      const choices = field.choices ?? [];
      return choices.length && picked.some((item) => !choices.includes(item))
        ? `"${field.title}" holds ${field.multiple ? 'some' : 'one'} of: ${choices.join(', ')}.`
        : undefined;
    }
    case 'text':
    case 'longText': {
      if (typeof value !== 'string') return `"${field.title}" holds text.`;
      if (maxLength !== undefined && [...value].length > maxLength)
        return `"${field.title}" holds at most ${String(maxLength)} characters.`;
      if (
        maxBytes !== undefined &&
        new TextEncoder().encode(value).length > maxBytes
      )
        return `"${field.title}" holds at most ${String(maxBytes)} bytes; an accented letter takes two.`;
      if (UUID_TYPE.test(field.nativeType) && !UUID.test(value))
        return `"${field.title}" holds UUIDs such as 123e4567-e89b-12d3-a456-426614174000.`;
      if (field.format && value !== '' && !meetsFormat(field.format, value))
        return `"${field.title}": ${formatProblem(field.format)}`;
      return undefined;
    }
    default:
      return `"${field.title}" cannot be written.`;
  }
}

/** A checked value as the database of `dialect` stores it in `field`. */
function storedValue(
  field: ExternalFieldView,
  value: ExternalValue,
  dialect: string,
): unknown {
  if (value === null) return null;
  switch (field.kind) {
    case 'boolean':
      // Only a PostgreSQL boolean takes true and false; a bit or tinyint(1) column, and SQLite, take 1 and 0.
      return dialect === 'postgres' && /^bool/i.test(field.nativeType)
        ? value
        : value
          ? 1
          : 0;
    case 'datetime':
      // SQLite has no date type: an instant is kept as the text the builder reads back.
      return dialect === 'sqlite'
        ? new Date(String(value)).toISOString()
        : new Date(String(value));
    default:
      return value;
  }
}

/** How the database refused a write, from the error its driver raised: undefined when it did not refuse it. */
/** The Oracle errors that mean a value broke a rule of the table: null, check, length, precision, number, date. */
const ORACLE_RULES = new Set([
  '01400',
  '01407',
  '02290',
  '12899',
  '01438',
  '01722',
  '01830',
  '01840',
  '01841',
  '01843',
  '01847',
  '01858',
  '01861',
  '40441',
]);

function refusal(
  error: unknown,
): 'duplicate' | 'reference' | 'rule' | undefined {
  if (!(error instanceof Error)) return undefined;
  const code: unknown = Reflect.get(error, 'code');
  const number: unknown = Reflect.get(error, 'number');
  const text = typeof code === 'string' ? code : '';
  // node-oracledb names the error by its number in the message: `ORA-00001: unique constraint … violated`.
  const oracle = /\bORA-(\d{5})\b/.exec(error.message)?.[1];
  if (oracle) {
    if (oracle === '00001') return 'duplicate';
    if (oracle === '02291' || oracle === '02292') return 'reference';
    return ORACLE_RULES.has(oracle) ? 'rule' : undefined;
  }
  if (
    text === '23505' ||
    text === 'ER_DUP_ENTRY' ||
    text === 'SQLITE_CONSTRAINT_UNIQUE' ||
    text === 'SQLITE_CONSTRAINT_PRIMARYKEY' ||
    number === 2627 ||
    number === 2601
  )
    return 'duplicate';
  if (
    text === '23503' ||
    text.startsWith('ER_NO_REFERENCED_ROW') ||
    text.startsWith('ER_ROW_IS_REFERENCED') ||
    text === 'SQLITE_CONSTRAINT_FOREIGNKEY' ||
    (number === 547 && /FOREIGN KEY|REFERENCE/i.test(error.message))
  )
    return 'reference';
  if (
    /^2[23]/.test(text) ||
    text.startsWith('SQLITE_CONSTRAINT') ||
    /^(ER_BAD_NULL|ER_CHECK_CONSTRAINT|ER_DATA_TOO_LONG|ER_TRUNCATED|WARN_DATA_TRUNCATED|ER_WARN_DATA_OUT_OF_RANGE|ER_NO_DEFAULT_FOR_FIELD|ER_WRONG_VALUE|ER_INVALID_JSON)/.test(
      text,
    ) ||
    (typeof number === 'number' &&
      [515, 547, 2628, 8152, 245, 8114, 241, 242, 220, 8115].includes(number))
  )
    return 'rule';
  return undefined;
}

function writeRefused(
  table: ExternalTableView,
  kind: 'duplicate' | 'reference' | 'rule',
  error: Error,
): ApiError {
  switch (kind) {
    case 'duplicate':
      return new ApiError({
        status: 'ALREADY_EXISTS',
        reason: 'EXTERNAL_DUPLICATE',
        domain,
        message: `Another record of "${table.title}" already holds one of these values.`,
      });
    case 'reference':
      return new ApiError({
        status: 'FAILED_PRECONDITION',
        reason: 'EXTERNAL_REFERENCE',
        domain,
        message: `The record of "${table.title}" links to a record that does not exist, or other records link to it.`,
      });
    default:
      return new ApiError({
        status: 'INVALID_ARGUMENT',
        reason: 'EXTERNAL_WRITE_REJECTED',
        domain,
        message: `The database refused the record of "${table.title}": ${error.message.slice(0, 500)}`,
      });
  }
}

/** The values of a record kept in the history, by field name. */
type Values = Record<string, ExternalValue>;

interface StoredChange {
  readonly id: unknown;
  readonly externalTable: string;
  readonly action: string;
  readonly recordKey: string;
  readonly valuesBefore: unknown;
  readonly valuesAfter: unknown;
  readonly actor: string | null;
  readonly at: unknown;
}

interface CursorState {
  readonly sort: string;
  readonly direction: 'asc' | 'desc';
  /** The last record's values of the sort field and the primary key, or the offset of a table without one. */
  readonly after?: readonly unknown[];
  readonly offset?: number;
}

function encodeCursor(state: CursorState): string {
  return Buffer.from(JSON.stringify(state)).toString('base64url');
}

function decodeCursor(cursor: string): CursorState {
  try {
    const state = JSON.parse(
      Buffer.from(cursor, 'base64url').toString('utf8'),
    ) as CursorState;
    if (
      typeof state.sort === 'string' &&
      (state.direction === 'asc' || state.direction === 'desc') &&
      (Array.isArray(state.after) || Number.isSafeInteger(state.offset))
    )
      return state;
  } catch {
    // Reported below.
  }
  throw new ApiError({
    status: 'INVALID_ARGUMENT',
    reason: 'INVALID_CURSOR',
    domain,
    message: 'The page cursor is not one this list gave.',
  });
}

/** What a reader may see of a table: the fields left out for them. */
export interface ExternalReadAccess {
  readonly hidden: ReadonlySet<string>;
  /**
   * Reaches only the records whose owner column holds this value, the caller's id, user name or email as the table's
   * owner says; on a table without an owner column, or with an empty value, it reaches none. Absent, it reaches all.
   */
  readonly owner?: string;
  /** The caller's value for the owner column, which a record they create gets when they send none. */
  readonly self?: string;
}

/** The column and value the own level of a grant compares, or undefined when it reaches no record. */
function ownerMatch(
  table: ExternalTableView,
  owner: string,
): { readonly column: string; readonly value: unknown } | undefined {
  if (!table.owner || owner === '') return undefined;
  const field = table.fields.find(
    (candidate) => candidate.name === table.owner?.column,
  );
  if (!field) return undefined;
  if (field.kind === 'integer') {
    if (!/^-?\d+$/.test(owner)) return undefined;
    const number = Number(owner);
    return {
      column: field.name,
      value: Number.isSafeInteger(number) ? number : owner,
    };
  }
  return { column: field.name, value: owner };
}

/** The kinds a column naming a person may have. */
const OWNER_KINDS: ReadonlySet<string> = new Set([
  'text',
  'longText',
  'integer',
  'choice',
]);

function notOwned(table: ExternalTableView, column: string): ApiError {
  return invalid([
    {
      field: column,
      description: `Only someone who may read every record of "${table.title}" gives one to another person.`,
    },
  ]);
}

interface StoredRow {
  readonly name: string;
  readonly connection: string;
  readonly physicalSchema: string;
  readonly physicalTable: string;
  readonly definition: unknown;
  readonly choices: unknown;
  readonly fingerprint: string;
  readonly createdAt: unknown;
  readonly updatedAt: unknown;
}

/** A camel-case name for a table: `erp` and `NF_Itens` make `erpNfItens`. */
export function externalNameOf(connection: string, tableName: string): string {
  const words = `${connection} ${tableName}`
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/([a-z\d])([A-Z])/g, '$1 $2')
    .split(/[^A-Za-z\d]+/)
    .filter(Boolean)
    .map((word) => word.toLowerCase());
  const camel = words
    .map((word, index) =>
      index === 0 ? word : word.charAt(0).toUpperCase() + word.slice(1),
    )
    .join('');
  const name = /^[a-z]/.test(camel) ? camel : `t${camel}`;
  return name.slice(0, 56);
}

export class VisualBuilderExternalTables {
  public constructor(
    private readonly main: () => DatabaseConnection,
    private readonly external: (name: string) => DatabaseConnection,
    private readonly config: () => ExternalTablesConfig,
    private readonly now: () => Date = () => new Date(),
    /** Reads the connections registered on screen again, before they are used. */
    private readonly prepare?: () => Promise<void>,
  ) {}

  /** Brings the connections registered on screen up to date; every read of the tables does it first. */
  public async ready(): Promise<void> {
    await this.prepare?.();
  }

  /**
   * The connections the builder may read: external and listed in `visualBuilder.externalConnections`, and those
   * registered on screen, as last read (`ready` reads them again).
   */
  public connections(): ExternalConnectionView[] {
    const { connections, allowed, writable = [], sources = [] } = this.config();
    const configured = [...new Set(allowed)]
      .filter(
        (name) =>
          Object.hasOwn(connections, name) &&
          connections[name]?.schemaManagement === 'external',
      )
      .sort()
      .map((name) => {
        const config = connections[name];
        const database: unknown = Reflect.get(
          config,
          config.dialect === 'oracle' ? 'serviceName' : 'database',
        );
        return {
          name,
          dialect: config.dialect,
          ...(config.dialect !== 'sqlite' && typeof database === 'string'
            ? { databaseName: database }
            : {}),
          writable: writable.includes(name),
          origin: 'config' as const,
        };
      });
    const taken = new Set(Object.keys(connections));
    return [
      ...configured,
      ...sources
        .filter((source) => !taken.has(source.name))
        .map((source) => ({
          name: source.name,
          dialect: source.dialect,
          databaseName: source.database,
          writable: source.writable,
          origin: 'screen' as const,
        })),
    ].sort((a, b) => a.name.localeCompare(b.name));
  }

  /** The tables and views of `connection`, at most `MAX_PHYSICAL_TABLES`, each with the external table showing it. */
  public async physicalTables(connection: string): Promise<{
    readonly tables: PhysicalTableOption[];
    readonly truncated: boolean;
  }> {
    await this.ready();
    const source = this.source(connection);
    const registered = new Map(
      (await this.list())
        .filter((table) => table.connection === connection)
        .map((table) => [`${table.schema}.${table.tableName}`, table.name]),
    );
    const tables: PhysicalTableOption[] = [];
    let cursor: string | undefined;
    let truncated = false;
    try {
      do {
        const page = await source.schemaInspector.listPhysicalCollections({
          limit: 500,
          kinds: ['table', 'partitionedTable', 'view', 'materializedView'],
          ...(cursor === undefined ? {} : { cursor }),
        });
        for (const item of page.items) {
          if (tables.length >= MAX_PHYSICAL_TABLES) {
            truncated = true;
            break;
          }
          const registeredAs = registered.get(
            `${item.schema}.${item.tableName}`,
          );
          tables.push({
            schema: item.schema,
            tableName: item.tableName,
            kind:
              item.kind === 'view' || item.kind === 'materializedView'
                ? 'view'
                : 'table',
            ...(item.comment ? { comment: item.comment } : {}),
            ...(registeredAs ? { registered: registeredAs } : {}),
          });
        }
        cursor = truncated ? undefined : page.nextCursor;
      } while (cursor !== undefined);
    } catch (error) {
      throw unavailable(connection, error);
    }
    return { tables, truncated };
  }

  /** What the builder infers of one physical table, before it is registered. */
  public async inspect(
    connection: string,
    schema: string,
    tableName: string,
  ): Promise<ExternalTableDraft> {
    await this.ready();
    const physical = await this.physical(connection, schema, tableName);
    if (!physical)
      throw new ApiError({
        status: 'NOT_FOUND',
        reason: 'PHYSICAL_TABLE_NOT_FOUND',
        domain,
        message: `The database of "${connection}" has no table "${tableName}".`,
      });
    return this.linked(
      inferTable(
        connection,
        physical,
        await this.enumTypes(connection, physical),
      ),
      await this.list(),
    );
  }

  /** Every registered table, by title. */
  public async list(): Promise<ExternalTableView[]> {
    await this.ready();
    const rows = (await this.rows().findMany({})) as unknown as StoredRow[];
    return rows
      .map((row) => this.view(row))
      .sort((a, b) => a.title.localeCompare(b.title));
  }

  public async get(name: string): Promise<ExternalTableView> {
    const row = await this.row(name);
    if (!row) throw externalTableNotFound(name);
    return this.linked(this.view(row), await this.list());
  }

  /** The table, with whether its physical schema still matches the one its fields were inferred from. */
  public async check(name: string): Promise<ExternalTableCheck> {
    const table = await this.get(name);
    let schemaState: ExternalTableCheck['schemaState'];
    try {
      const physical = await this.physical(
        table.connection,
        table.schema,
        table.tableName,
      );
      schemaState = !physical
        ? 'missing'
        : inferTable(table.connection, physical).fingerprint ===
            table.fingerprint
          ? 'current'
          : 'changed';
    } catch {
      schemaState = 'unreachable';
    }
    return { ...table, schemaState };
  }

  /**
   * Registers tables of one connection with what the reviewer chose for each. Every table is inspected again here, so
   * the fields come from the database, never from the request; a table already registered is refused.
   */
  public async register(
    connection: string,
    choices: readonly ExternalTableChoice[],
  ): Promise<ExternalTableView[]> {
    const existing = await this.list();
    const taken = new Set(existing.map((table) => table.name));
    const shown = new Map(
      existing.map((table) => [
        `${table.connection}.${table.schema}.${table.tableName}`,
        table.name,
      ]),
    );
    const drafts: {
      name: string;
      choice: ExternalTablePatch;
      draft: ExternalTableDraft;
    }[] = [];
    for (const [index, choice] of choices.entries()) {
      const already = shown.get(
        `${connection}.${choice.schema}.${choice.tableName}`,
      );
      if (already)
        throw new ApiError({
          status: 'ALREADY_EXISTS',
          reason: 'EXTERNAL_TABLE_EXISTS',
          domain,
          message: `"${choice.tableName}" is already shown as the external table "${already}".`,
        });
      const draft = await this.inspect(
        connection,
        choice.schema,
        choice.tableName,
      );
      const problems = choiceProblems(draft, choice.fields);
      if (problems.length)
        throw invalid(
          problems.map((problem) => ({
            ...problem,
            field: `tables.${String(index)}.${problem.field}`,
          })),
        );
      const base = externalNameOf(connection, choice.tableName);
      let name = base;
      for (let n = 2; taken.has(name); n += 1) name = `${base}${String(n)}`;
      taken.add(name);
      shown.set(`${connection}.${choice.schema}.${choice.tableName}`, name);
      const kept = mergeChoices(
        {},
        {
          ...(choice.title !== undefined ? { title: choice.title } : {}),
          ...(choice.description !== undefined
            ? { description: choice.description }
            : {}),
          ...(choice.fields ? { fields: choice.fields } : {}),
        },
      );
      drafts.push({ name, choice: kept, draft: applyChoices(draft, kept) });
    }
    const at = this.now();
    for (const { name, choice, draft } of drafts)
      await this.rows().createOne({
        values: {
          name,
          connection,
          physicalSchema: draft.schema,
          physicalTable: draft.tableName,
          title: draft.title,
          definition: draft,
          choices: choice,
          fingerprint: draft.fingerprint,
          createdAt: at,
          updatedAt: at,
        } as never,
      });
    return Promise.all(drafts.map(({ name }) => this.get(name)));
  }

  /** Changes a table's title, description or its columns' titles and visibility. */
  public async update(
    name: string,
    patch: ExternalTablePatch,
  ): Promise<ExternalTableView> {
    const row = await this.row(name);
    if (!row) throw externalTableNotFound(name);
    const table = this.view(row);
    const problems = choiceProblems(table, patch.fields);
    if (patch.owner) {
      const column = table.fields.find(
        (field) => field.name === patch.owner?.column,
      );
      if (!column || !OWNER_KINDS.has(column.kind))
        problems.push({
          field: 'owner.column',
          description: column
            ? `"${column.title}" cannot name a person: choose a text or whole number column.`
            : `"${table.title}" has no column "${patch.owner.column}".`,
        });
    }
    if (problems.length) throw invalid(problems);
    if (patch.writable === true) {
      if (table.readOnlyReason)
        throw new ApiError({
          status: 'FAILED_PRECONDITION',
          reason: 'EXTERNAL_TABLE_READ_ONLY',
          domain,
          message: `"${table.title}" can only be read: it is ${table.readOnlyReason === 'view' ? 'a view' : 'a table without a primary key'}.`,
        });
      if (!this.connectionWritable(table.connection))
        throw new ApiError({
          status: 'FAILED_PRECONDITION',
          reason: 'EXTERNAL_WRITES_DISABLED',
          domain,
          message: `The records of "${table.connection}" cannot be written; list it in visualBuilder.externalWrites.`,
        });
    }
    const kept = mergeChoices(json<ExternalTablePatch>(row.choices), patch);
    const draft = applyChoices(json<ExternalTableDraft>(row.definition), patch);
    await this.save(name, draft, kept);
    return this.get(name);
  }

  /**
   * Infers the table again from its current schema, keeping what the reviewer chose for the columns it still has.
   * The answer says which columns came and went.
   */
  public async refresh(name: string): Promise<{
    readonly table: ExternalTableView;
    readonly added: readonly string[];
    readonly removed: readonly string[];
  }> {
    const row = await this.row(name);
    if (!row) throw externalTableNotFound(name);
    const before = this.view(row);
    const physical = await this.physical(
      before.connection,
      before.schema,
      before.tableName,
    );
    if (!physical)
      throw new ApiError({
        status: 'FAILED_PRECONDITION',
        reason: 'PHYSICAL_TABLE_NOT_FOUND',
        domain,
        message: `The database of "${before.connection}" no longer has the table "${before.tableName}".`,
      });
    const inferred = inferTable(
      before.connection,
      physical,
      await this.enumTypes(before.connection, physical),
    );
    const names = new Set(inferred.fields.map((field) => field.name));
    const kept = json<ExternalTablePatch>(row.choices);
    const choices: ExternalTablePatch = {
      ...kept,
      fields: Object.fromEntries(
        Object.entries(kept.fields ?? {}).filter(([field]) => names.has(field)),
      ),
    };
    // A suggestion the new schema no longer makes cannot stay accepted.
    const valid = Object.fromEntries(
      Object.entries(choices.fields ?? {}).map(([field, choice]) => {
        const suggestions = inferred.fields.find(
          (candidate) => candidate.name === field,
        )?.suggestions;
        return [
          field,
          {
            ...choice,
            ...(choice.accept
              ? {
                  accept: choice.accept.filter((kind) =>
                    suggestions?.some((suggestion) => suggestion.kind === kind),
                  ),
                }
              : {}),
          },
        ];
      }),
    );
    const next = { ...choices, fields: valid };
    const draft = applyChoices(inferred, next);
    await this.save(name, draft, next);
    const old = new Set(before.fields.map((field) => field.name));
    return {
      table: await this.get(name),
      added: [...names].filter((field) => !old.has(field)),
      removed: [...old].filter((field) => !names.has(field)),
    };
  }

  /** Stops showing a table. The external database is not touched. */
  public async remove(name: string): Promise<void> {
    if (!(await this.row(name))) throw externalTableNotFound(name);
    await this.rows().deleteOne({ filter: { name } as never });
  }

  /** The fields of `table` a reader sees, in order. */
  public readable(
    table: ExternalTableView,
    access: ExternalReadAccess,
  ): ExternalFieldView[] {
    return table.fields.filter(
      (field) =>
        !field.hidden &&
        field.kind !== 'other' &&
        !access.hidden.has(field.name),
    );
  }

  /** One page of a table's records, read only. */
  public async records(
    name: string,
    query: ExternalRecordQuery,
    access: ExternalReadAccess,
    labelsFor?: (
      table: ExternalTableView,
    ) => Promise<ExternalReadAccess | undefined>,
  ): Promise<ExternalRecordPage> {
    const table = await this.get(name);
    const fields = this.readable(table, access);
    const byName = new Map(fields.map((field) => [field.name, field]));
    const keyed = table.primaryKey.length > 0;
    const sortName =
      query.sort ?? (keyed ? (table.primaryKey[0] ?? '') : undefined);
    const direction = query.direction ?? (query.sort ? 'asc' : 'desc');
    const sortField = sortName === undefined ? undefined : byName.get(sortName);
    if (sortName !== undefined && (!sortField || !sortable(sortField)))
      throw invalid([
        {
          field: 'sort',
          description: `The list cannot be ordered by "${sortName}": only by a field that is never empty and an index starts with.`,
        },
      ]);
    const pageSize = Math.min(
      Math.max(query.pageSize ?? DEFAULT_EXTERNAL_PAGE_SIZE, 1),
      MAX_EXTERNAL_PAGE_SIZE,
    );
    const cursor =
      query.cursor === undefined ? undefined : decodeCursor(query.cursor);
    if (
      cursor &&
      (cursor.sort !== (sortName ?? '') || cursor.direction !== direction)
    )
      throw new ApiError({
        status: 'INVALID_ARGUMENT',
        reason: 'INVALID_CURSOR',
        domain,
        message: 'The page cursor belongs to a list in another order.',
      });
    const all = new Map(table.fields.map((field) => [field.name, field]));
    const order: ExternalFieldView[] = [];
    if (sortField) order.push(sortField);
    for (const column of table.primaryKey) {
      const field = all.get(column);
      if (field && !order.includes(field)) order.push(field);
    }
    const selected = [
      ...new Set([
        ...fields.map((field) => field.name),
        ...order.map((field) => field.name),
      ]),
    ];
    const client = await this.client(table.connection);
    const dialect = this.external(table.connection).dialect;
    let builder = this.from(client, table).select(selected);
    builder = this.where(builder, query.conditions ?? [], byName, dialect);
    if (access.owner !== undefined) {
      const match = ownerMatch(table, access.owner);
      // The own level of a grant on a table without an owner column reaches no record.
      if (!match) return { records: [], labels: {} };
      builder = builder.where(match.column, '=', match.value);
    }
    if (keyed && cursor?.after) {
      const after = cursor.after;
      if (after.length !== order.length)
        throw new ApiError({
          status: 'INVALID_ARGUMENT',
          reason: 'INVALID_CURSOR',
          domain,
          message: 'The page cursor belongs to another list.',
        });
      const values = order.map((field, index) =>
        bindValue(field, after[index]),
      );
      const comparison = direction === 'asc' ? '>' : '<';
      // (a > x) OR (a = x AND (b > y OR (b = y AND …))): the rows after the last one, in the list's order.
      const after_ = (builder_: QueryBuilder, index: number): void => {
        const field = order[index];
        builder_.where(field.name, comparison, values[index]);
        if (index + 1 < order.length)
          builder_.orWhere((nested) => {
            nested.where(field.name, '=', values[index]);
            nested.where((deeper) => after_(deeper, index + 1));
          });
      };
      builder = builder.where((nested) => after_(nested, 0));
    }
    for (const field of order) builder = builder.orderBy(field.name, direction);
    if (!keyed && cursor?.offset) builder = builder.offset(cursor.offset);
    builder = builder
      .limit(pageSize + 1)
      .timeout(EXTERNAL_QUERY_TIMEOUT, { cancel: CANCELLABLE.has(dialect) });
    let rows: Record<string, unknown>[];
    try {
      rows = await builder;
    } catch (error) {
      throw await this.failure(table, error);
    }
    const more = rows.length > pageSize;
    const page = rows.slice(0, pageSize);
    const records = page.map((row) => this.toRecord(table, fields, row));
    const last = page.at(-1);
    const nextCursor = !more
      ? undefined
      : encodeCursor(
          keyed && last
            ? {
                sort: sortName ?? '',
                direction,
                after: order.map((field) =>
                  normalizeValue(field, last[field.name]),
                ),
              }
            : {
                sort: sortName ?? '',
                direction,
                offset: (cursor?.offset ?? 0) + pageSize,
              },
        );
    const labels = labelsFor
      ? await this.labels(table, fields, records, labelsFor)
      : {};
    return { records, ...(nextCursor ? { nextCursor } : {}), labels };
  }

  /** A row as the builder shows it: its key, and the values of the fields the reader sees. */
  private toRecord(
    table: ExternalTableView,
    fields: readonly ExternalFieldView[],
    row: Record<string, unknown>,
  ): ExternalRecord {
    const all = new Map(table.fields.map((field) => [field.name, field]));
    const values: Record<string, ExternalValue> = {};
    for (const field of fields)
      values[field.name] = normalizeValue(field, row[field.name]);
    return {
      key:
        table.primaryKey.length > 0
          ? recordKey(
              table.primaryKey.map((column) => {
                const field = all.get(column);
                return field ? normalizeValue(field, row[column]) : null;
              }),
            )
          : '',
      values,
      ...(table.primaryKey.length > 0
        ? { version: versionOf(fields, values) }
        : {}),
    };
  }

  /** One record, by its key: its primary key values as a JSON array. */
  public async record(
    name: string,
    key: string,
    access: ExternalReadAccess,
  ): Promise<ExternalRecord> {
    const table = await this.get(name);
    const parts = this.keyParts(table, key);
    if (!parts) throw recordNotFound(name, key);
    const fields = this.readable(table, access);
    const client = await this.client(table.connection);
    const dialect = this.external(table.connection).dialect;
    let builder = this.whereKey(
      this.from(client, table).select([
        ...new Set([...fields.map((field) => field.name), ...table.primaryKey]),
      ]),
      table,
      parts,
    );
    if (access.owner !== undefined) {
      const match = ownerMatch(table, access.owner);
      if (!match) throw recordNotFound(name, key);
      builder = builder.where(match.column, '=', match.value);
    }
    builder = builder
      .limit(1)
      .timeout(EXTERNAL_QUERY_TIMEOUT, { cancel: CANCELLABLE.has(dialect) });
    let rows: Record<string, unknown>[];
    try {
      rows = await builder;
    } catch (error) {
      throw await this.failure(table, error);
    }
    const row = rows[0];
    if (!row) throw recordNotFound(name, key);
    return this.toRecord(table, fields, row);
  }

  /** Whether the records of `table` may be written: a manager allowed it, and its connection may be written. */
  public writable(table: ExternalTableView): boolean {
    return (
      table.writable &&
      !table.readOnlyReason &&
      this.connectionWritable(table.connection)
    );
  }

  /**
   * Creates one record with `values`, after checking each against the rules inferred from the schema, and answers it
   * as the database keeps it, with the values it filled. Only fields the writer may read and the database does not
   * fill may be written.
   */
  public async create(
    name: string,
    values: Readonly<Record<string, ExternalValue>>,
    access: ExternalReadAccess,
    actor?: string,
  ): Promise<ExternalRecord> {
    const table = await this.writableTable(name);
    const fields = this.readable(table, access);
    const checked = this.checked(
      table,
      fields,
      this.owned(table, values, access, 'create'),
      'create',
    );
    const dialect = this.external(table.connection).dialect;
    const stored = this.stored(table, checked, dialect);
    const generated = table.primaryKey.filter(
      (column) => !Object.hasOwn(checked, column),
    );
    const all = new Map(table.fields.map((field) => [field.name, field]));
    const key = await this.inTransaction(table, async (client) => {
      let insert = this.from(client, table).insert(stored);
      // MySQL answers an inserted row's auto-increment, every other dialect the columns it is asked for.
      if (generated.length && dialect !== 'mysql')
        insert = insert.returning(table.primaryKey);
      const answer = await insert.timeout(EXTERNAL_QUERY_TIMEOUT, {
        cancel: CANCELLABLE.has(dialect),
      });
      const first: unknown = Array.isArray(answer) ? answer[0] : undefined;
      const parts = table.primaryKey.map((column): ExternalValue => {
        const field = all.get(column) as ExternalFieldView;
        if (Object.hasOwn(checked, column)) return checked[column] ?? null;
        const raw: unknown =
          first !== null && typeof first === 'object'
            ? Reflect.get(first, column)
            : generated.length === 1
              ? first
              : undefined;
        return normalizeValue(field, raw);
      });
      return parts.some((part) => part === null) ? undefined : recordKey(parts);
    });
    await this.remember(table, 'create', key ?? '', undefined, checked, actor);
    if (key === undefined) return { key: '', values: checked };
    try {
      return await this.record(name, key, access);
    } catch {
      return { key, values: checked };
    }
  }

  /**
   * The values a write sends, with the owner column filled with the creator's own value when a new record names no
   * one. A writer who reaches only their own records keeps every record theirs: they may not name someone else.
   */
  private owned(
    table: ExternalTableView,
    values: Readonly<Record<string, ExternalValue>>,
    access: ExternalReadAccess,
    action: 'create' | 'update',
  ): Readonly<Record<string, ExternalValue>> {
    const column = table.owner?.column;
    if (!column) return values;
    const sent = values[column];
    const sentText = sent === undefined || sent === null ? '' : String(sent);
    if (
      access.owner !== undefined &&
      Object.hasOwn(values, column) &&
      sentText !== access.owner
    )
      throw notOwned(table, column);
    if (action === 'create' && sentText === '' && !access.self) {
      // A record nobody owns is one a writer at the own level could never see again.
      if (access.owner !== undefined) throw notOwned(table, column);
      return values;
    }
    if (action === 'create' && sentText === '' && access.self) {
      const field = table.fields.find((candidate) => candidate.name === column);
      const value: ExternalValue =
        field?.kind === 'integer' && /^-?\d+$/.test(access.self)
          ? Number.isSafeInteger(Number(access.self))
            ? Number(access.self)
            : access.self
          : access.self;
      return { ...values, [column]: value };
    }
    return values;
  }

  /** Changes the fields `values` names on one record, the primary key excepted, checked as `create` checks them. */
  public async change(
    name: string,
    key: string,
    values: Readonly<Record<string, ExternalValue>>,
    access: ExternalReadAccess,
    actor?: string,
    version?: string,
  ): Promise<ExternalRecord> {
    const table = await this.writableTable(name);
    const parts = this.keyParts(table, key);
    if (!parts) throw recordNotFound(name, key);
    const fields = this.readable(table, access);
    const checked = this.checked(
      table,
      fields,
      this.owned(table, values, access, 'update'),
      'update',
    );
    const dialect = this.external(table.connection).dialect;
    const stored = this.stored(table, checked, dialect);
    const written = table.fields.filter((field) =>
      Object.hasOwn(checked, field.name),
    );
    const before = await this.inTransaction(table, async (client) => {
      const row = await this.current(
        client,
        table,
        parts,
        fields,
        name,
        key,
        version,
        access.owner,
      );
      const changed = await this.whereKey(
        this.from(client, table),
        table,
        parts,
      )
        .update(stored)
        .timeout(EXTERNAL_QUERY_TIMEOUT, { cancel: CANCELLABLE.has(dialect) });
      this.exactlyOne(table, changed, name, key);
      return Object.fromEntries(
        written.map((field) => [
          field.name,
          normalizeValue(field, row[field.name]),
        ]),
      );
    });
    await this.remember(table, 'update', key, before, checked, actor);
    return this.record(name, key, access);
  }

  /** Deletes one record. The history keeps the values the writer could read of it. */
  public async destroy(
    name: string,
    key: string,
    access: ExternalReadAccess,
    actor?: string,
    version?: string,
  ): Promise<void> {
    const table = await this.writableTable(name);
    const parts = this.keyParts(table, key);
    if (!parts) throw recordNotFound(name, key);
    const fields = this.readable(table, access);
    const dialect = this.external(table.connection).dialect;
    const before = await this.inTransaction(table, async (client) => {
      const row = await this.current(
        client,
        table,
        parts,
        fields,
        name,
        key,
        version,
        access.owner,
      );
      const changed = await this.whereKey(
        this.from(client, table),
        table,
        parts,
      )
        .delete()
        .timeout(EXTERNAL_QUERY_TIMEOUT, { cancel: CANCELLABLE.has(dialect) });
      this.exactlyOne(table, changed, name, key);
      return Object.fromEntries(
        fields.map((field) => [
          field.name,
          normalizeValue(field, row[field.name]),
        ]),
      );
    });
    await this.remember(table, 'delete', key, before, undefined, actor);
  }

  /**
   * The record a write is about to change, locked until the transaction ends where the database can lock one row, and
   * refused when its values are no longer those of `version`: someone changed it since the writer read it.
   */
  private async current(
    client: Client,
    table: ExternalTableView,
    parts: readonly unknown[],
    fields: readonly ExternalFieldView[],
    name: string,
    key: string,
    version: string | undefined,
    owner?: string,
  ): Promise<Record<string, unknown>> {
    const dialect = this.external(table.connection).dialect;
    let builder = this.whereKey(
      this.from(client, table).select([
        ...new Set([...fields.map((field) => field.name), ...table.primaryKey]),
      ]),
      table,
      parts,
    );
    // At the own level, a record that belongs to someone else is one the writer cannot see.
    if (owner !== undefined) {
      const match = ownerMatch(table, owner);
      if (!match) throw recordNotFound(name, key);
      builder = builder.where(match.column, '=', match.value);
    }
    // The key finds one row at most. Oracle refuses to lock the subquery a limit becomes (ORA-02014).
    if (dialect !== 'oracle') builder = builder.limit(1);
    // SQLite locks the whole database for a write transaction, and has no row lock to ask for.
    if (dialect !== 'sqlite') builder = builder.forUpdate();
    const rows = await builder.timeout(EXTERNAL_QUERY_TIMEOUT, {
      cancel: CANCELLABLE.has(dialect),
    });
    const row = rows[0];
    if (!row) throw recordNotFound(name, key);
    if (version !== undefined) {
      const values = Object.fromEntries(
        fields.map((field) => [
          field.name,
          normalizeValue(field, row[field.name]),
        ]),
      );
      if (versionOf(fields, values) !== version) throw recordChanged(name, key);
    }
    return row;
  }

  /** The writes to `name`, newest first, a page at a time: the next page starts before the last id listed. */
  public async changes(
    name: string,
    query: { readonly pageSize?: number; readonly before?: number } = {},
  ): Promise<{
    readonly changes: ExternalChangeView[];
    readonly next?: number;
  }> {
    if (!(await this.row(name))) throw externalTableNotFound(name);
    const pageSize = Math.min(
      Math.max(query.pageSize ?? DEFAULT_EXTERNAL_PAGE_SIZE, 1),
      MAX_EXTERNAL_CHANGES_PAGE_SIZE,
    );
    const before = query.before;
    const rows = (await this.changeRows().findMany({
      filter: (builder: FilterBuilder) =>
        before === undefined
          ? builder.string('externalTable').eq(name)
          : builder.and([
              builder.string('externalTable').eq(name),
              builder.number('id').lt(before),
            ]),
      sort: (builder) => [builder.field('id').desc()],
      limit: pageSize + 1,
    })) as unknown as StoredChange[];
    const changes = rows.slice(0, pageSize).map((row): ExternalChangeView => {
      const before = json<Values | null>(row.valuesBefore);
      const after = json<Values | null>(row.valuesAfter);
      return {
        id: Number(row.id),
        table: row.externalTable,
        action: row.action as ExternalWriteAction,
        key: row.recordKey,
        ...(before ? { before } : {}),
        ...(after ? { after } : {}),
        ...(row.actor ? { actor: row.actor } : {}),
        at: instant(row.at),
      };
    });
    const last = changes.at(-1);
    return {
      changes,
      ...(rows.length > pageSize && last ? { next: last.id } : {}),
    };
  }

  /** The table `name`, when its records may be written. */
  private async writableTable(name: string): Promise<ExternalTableView> {
    const table = await this.get(name);
    if (!this.writable(table))
      throw new ApiError({
        status: 'FAILED_PRECONDITION',
        reason: 'EXTERNAL_WRITES_DISABLED',
        domain,
        message: `The records of the external table "${name}" cannot be written.`,
      });
    return table;
  }

  private connectionWritable(connection: string): boolean {
    return this.connections().some(
      (candidate) => candidate.name === connection && candidate.writable,
    );
  }

  /**
   * The values of a write, each checked against its field's rules. A field the writer may not read is answered as
   * one the table does not have, so a write tells nothing of what it hides.
   */
  private checked(
    table: ExternalTableView,
    fields: readonly ExternalFieldView[],
    values: Readonly<Record<string, ExternalValue>>,
    mode: 'create' | 'update',
  ): Values {
    const byName = new Map(fields.map((field) => [field.name, field]));
    const problems: ChoiceProblem[] = [];
    const checked: Values = {};
    for (const [name, value] of Object.entries(values)) {
      const field = byName.get(name);
      const path = `values.${name}`;
      if (!field) {
        problems.push({
          field: path,
          description: `"${table.title}" has no field "${name}".`,
        });
        continue;
      }
      if (!creatable(field)) {
        problems.push({
          field: path,
          description: `"${field.title}" is filled by the database.`,
        });
        continue;
      }
      if (mode === 'update' && !updatable(field)) {
        problems.push({
          field: path,
          description: `"${field.title}" identifies the record and cannot change.`,
        });
        continue;
      }
      const problem = valueProblem(field, value);
      if (problem) problems.push({ field: path, description: problem });
      else checked[name] = value;
    }
    if (mode === 'create')
      for (const field of fields)
        if (
          field.required &&
          creatable(field) &&
          !Object.hasOwn(values, field.name)
        )
          problems.push({
            field: `values.${field.name}`,
            description: `"${field.title}" needs a value.`,
          });
    if (!problems.length && !Object.keys(checked).length && mode === 'update')
      problems.push({ field: 'values', description: 'Nothing to change.' });
    if (problems.length) throw invalid(problems);
    return checked;
  }

  private stored(
    table: ExternalTableView,
    values: Values,
    dialect: string,
  ): Record<string, unknown> {
    const all = new Map(table.fields.map((field) => [field.name, field]));
    return Object.fromEntries(
      Object.entries(values).map(([name, value]) => [
        name,
        storedValue(all.get(name) as ExternalFieldView, value, dialect),
      ]),
    );
  }

  /** Runs one write in a transaction of the table's connection, explaining how the database refused it. */
  private async inTransaction<T>(
    table: ExternalTableView,
    write: (client: Client) => Promise<T>,
  ): Promise<T> {
    const source = this.source(table.connection);
    try {
      return await source.transaction(async (transaction) =>
        write(await transaction.client<Client>()),
      );
    } catch (error) {
      if (error instanceof ApiError) throw error;
      const kind = refusal(error);
      if (kind && error instanceof Error)
        throw writeRefused(table, kind, error);
      throw await this.failure(table, error);
    }
  }

  /** Refuses, rolling the write back, unless it changed exactly the one record. */
  private exactlyOne(
    table: ExternalTableView,
    changed: unknown,
    name: string,
    key: string,
  ): void {
    const count = Array.isArray(changed) ? changed.length : Number(changed);
    if (count === 0) throw recordNotFound(name, key);
    if (count !== 1)
      throw new ApiError({
        status: 'ABORTED',
        reason: 'EXTERNAL_WRITE_ABORTED',
        domain,
        message: `The write would have changed ${String(count)} records of "${table.title}"; nothing was changed.`,
      });
  }

  /** Keeps a write in the history. It is already made: a failure here is logged, never answered. */
  private async remember(
    table: ExternalTableView,
    action: ExternalWriteAction,
    key: string,
    before: Values | undefined,
    after: Values | undefined,
    actor: string | undefined,
  ): Promise<void> {
    try {
      await this.changeRows().createOne({
        values: {
          externalTable: table.name,
          action,
          recordKey: key,
          valuesBefore: before ?? null,
          valuesAfter: after ?? null,
          actor: actor ?? null,
          at: this.now(),
        } as never,
      });
    } catch (error) {
      console.error(
        `The write to the external table "${table.name}" could not be kept in its history.`,
        error,
      );
    }
  }

  /** The primary key values `key` names, bound as the database compares them; undefined when it names no record. */
  private keyParts(
    table: ExternalTableView,
    key: string,
  ): unknown[] | undefined {
    if (table.primaryKey.length === 0) return undefined;
    let parts: unknown;
    try {
      parts = JSON.parse(key);
    } catch {
      return undefined;
    }
    if (!Array.isArray(parts) || parts.length !== table.primaryKey.length)
      return undefined;
    const all = new Map(table.fields.map((field) => [field.name, field]));
    return table.primaryKey.map((column, index) =>
      bindValue(
        all.get(column) as ExternalFieldView,
        (parts as unknown[])[index],
      ),
    );
  }

  private whereKey(
    builder: QueryBuilder,
    table: ExternalTableView,
    parts: readonly unknown[],
  ): QueryBuilder {
    let next = builder;
    for (const [index, column] of table.primaryKey.entries())
      next = next.where(column, '=', parts[index]);
    return next;
  }

  /**
   * The names the linked records of a page go by: for each link to a registered table of the same connection the
   * reader may read, its first readable text field, otherwise nothing (the list shows the bare value).
   */
  private async labels(
    table: ExternalTableView,
    fields: readonly ExternalFieldView[],
    records: readonly ExternalRecord[],
    labelsFor: (
      target: ExternalTableView,
    ) => Promise<ExternalReadAccess | undefined>,
  ): Promise<Record<string, Record<string, string>>> {
    const result: Record<string, Record<string, string>> = {};
    for (const field of fields) {
      if (!field.link?.table) continue;
      const values = [
        ...new Set(
          records
            .map((record) => record.values[field.name])
            .filter((value) => value !== null && value !== undefined),
        ),
      ];
      if (!values.length) continue;
      let target: ExternalTableView;
      try {
        target = await this.get(field.link.table);
      } catch {
        continue;
      }
      if (target.connection !== table.connection) continue;
      const access = await labelsFor(target);
      if (!access) continue;
      const readable = this.readable(target, access);
      const key = target.fields.find(
        (candidate) => candidate.name === field.link?.column,
      );
      const title = readable.find(
        (candidate) =>
          (candidate.kind === 'text' || candidate.kind === 'choice') &&
          !candidate.primaryKey,
      );
      if (!key || !title) continue;
      try {
        const client = await this.client(target.connection);
        const dialect = this.external(target.connection).dialect;
        const rows = await this.from(client, target)
          .select([key.name, title.name])
          .whereIn(
            key.name,
            values.map((value) => bindValue(key, value)),
          )
          .limit(MAX_EXTERNAL_PAGE_SIZE)
          .timeout(EXTERNAL_QUERY_TIMEOUT, {
            cancel: CANCELLABLE.has(dialect),
          });
        const names: Record<string, string> = {};
        for (const row of rows) {
          const id = normalizeValue(key, row[key.name]);
          const label = normalizeValue(title, row[title.name]);
          if (id !== null && label !== null) names[String(id)] = String(label);
        }
        result[field.name] = names;
      } catch {
        // A label is a nicety: the list shows the bare value instead.
      }
    }
    return result;
  }

  private where(
    builder: QueryBuilder,
    conditions: readonly ExternalCondition[],
    fields: ReadonlyMap<string, ExternalFieldView>,
    dialect: string,
  ): QueryBuilder {
    let next = builder;
    for (const [index, condition] of conditions.entries()) {
      const field = fields.get(condition.field);
      if (!field || !filterable(field))
        throw invalid([
          {
            field: `conditions.${String(index)}.field`,
            description: `The list cannot be filtered by "${condition.field}": only by the primary key or a field an index starts with.`,
          },
        ]);
      const column = field.name;
      switch (condition.operator) {
        case 'empty':
          next = next.whereNull(column);
          break;
        case 'notEmpty':
          next = next.whereNotNull(column);
          break;
        case 'startsWith': {
          if (
            field.kind !== 'text' &&
            field.kind !== 'choice' &&
            field.kind !== 'longText'
          )
            throw invalid([
              {
                field: `conditions.${String(index)}.operator`,
                description: `"${field.title}" is not a text.`,
              },
            ]);
          const text = String(condition.value ?? '');
          const pattern = `${text.replace(/[!%_[]/g, (char) => `${LIKE_ESCAPE}${char}`)}%`;
          // PostgreSQL compares a UUID or an enumerated type with a pattern only once it is text.
          const subject = dialect === 'postgres' ? 'CAST(?? AS text)' : '??';
          next = next.whereRaw(`${subject} LIKE ? ESCAPE '${LIKE_ESCAPE}'`, [
            column,
            pattern,
          ]);
          break;
        }
        default: {
          const operator = {
            eq: '=',
            ne: '<>',
            lt: '<',
            lte: '<=',
            gt: '>',
            gte: '>=',
          }[condition.operator];
          if (condition.value === undefined)
            throw invalid([
              {
                field: `conditions.${String(index)}.value`,
                description: `The condition on "${field.title}" needs a value.`,
              },
            ]);
          next = next.where(
            column,
            operator,
            bindValue(field, condition.value),
          );
        }
      }
    }
    return next;
  }

  /** Why a read failed: the table's schema changed since it was registered, or the database could not answer. */
  private async failure(
    table: ExternalTableView,
    error: unknown,
  ): Promise<ApiError> {
    if (error instanceof ApiError) return error;
    try {
      const physical = await this.physical(
        table.connection,
        table.schema,
        table.tableName,
      );
      if (
        !physical ||
        inferTable(table.connection, physical).fingerprint !== table.fingerprint
      )
        return new ApiError({
          status: 'FAILED_PRECONDITION',
          reason: 'EXTERNAL_SCHEMA_CHANGED',
          domain,
          message: `The table "${table.tableName}" changed in its database since it was added; update it in the visual builder.`,
        });
    } catch {
      // The database is unreachable: reported below.
    }
    return unavailable(table.connection, error);
  }

  private from(client: Client, table: ExternalTableView): QueryBuilder {
    const builder = client(table.tableName);
    // SQLite names its one schema `main`; every other dialect qualifies the table with the schema it was found in.
    return this.external(table.connection).dialect === 'sqlite'
      ? builder
      : builder.withSchema(table.schema);
  }

  private async client(connection: string): Promise<Client> {
    try {
      return await this.source(connection).client<Client>();
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw unavailable(connection, error);
    }
  }

  /** The external connection `name`, when the builder may read it. */
  private source(name: string): DatabaseConnection {
    if (!this.connections().some((connection) => connection.name === name))
      throw new ApiError({
        status: 'NOT_FOUND',
        reason: 'EXTERNAL_CONNECTION_NOT_FOUND',
        domain,
        message: `"${name}" is not an external connection the visual builder may read; list it in visualBuilder.externalConnections.`,
      });
    try {
      return this.external(name);
    } catch (error) {
      throw unavailable(name, error);
    }
  }

  /**
   * The labels of the PostgreSQL enumerated types the columns of `physical` use; the schema inspector reports such a
   * column by its type's name only. Every other database writes an enumeration into the column's type, or has none.
   */
  private async enumTypes(
    connection: string,
    physical: PhysicalCollectionSchema,
  ): Promise<EnumTypes> {
    if (this.external(connection).dialect !== 'postgres') return new Map();
    const names = [
      ...new Set(
        physical.columns
          .filter((column) => column.dataType === 'native')
          .map((column) => typeNameOf(column.nativeType)),
      ),
    ];
    if (!names.length) return new Map();
    const client = await this.client(connection);
    try {
      const answer = await client.raw<{
        rows: { schema: string; name: string; label: string }[];
      }>(
        `SELECT n.nspname AS schema, t.typname AS name, e.enumlabel AS label FROM pg_catalog.pg_type t JOIN pg_catalog.pg_namespace n ON n.oid = t.typnamespace JOIN pg_catalog.pg_enum e ON e.enumtypid = t.oid WHERE t.typname = ANY(?) ORDER BY n.nspname, t.typname, e.enumsortorder`,
        [names],
      );
      // A type of the table's own schema wins over a same-named type of another schema.
      const bySchema = new Map<string, Map<string, string[]>>();
      for (const row of answer.rows) {
        const types = bySchema.get(row.name) ?? new Map<string, string[]>();
        types.set(row.schema, [...(types.get(row.schema) ?? []), row.label]);
        bySchema.set(row.name, types);
      }
      const types = new Map<string, readonly string[]>();
      for (const [name, schemas] of bySchema) {
        const labels = schemas.get(physical.schema) ?? [...schemas.values()][0];
        if (labels) types.set(name, labels);
      }
      return types;
    } catch (error) {
      throw unavailable(connection, error);
    }
  }

  private async physical(
    connection: string,
    schema: string,
    tableName: string,
  ): Promise<PhysicalCollectionSchema | undefined> {
    const source = this.source(connection);
    try {
      return await source.schemaInspector.getPhysicalCollection({
        schema,
        tableName,
      });
    } catch (error) {
      throw unavailable(connection, error);
    }
  }

  /** The table with each link naming the registered table it reaches, when there is one. */
  private linked<T extends ExternalTableDraft>(
    table: T,
    registered: readonly ExternalTableView[],
  ): T {
    const byPhysical = new Map(
      registered
        .filter((candidate) => candidate.connection === table.connection)
        .map((candidate) => [
          `${candidate.schema}.${candidate.tableName}`,
          candidate.name,
        ]),
    );
    return {
      ...table,
      fields: table.fields.map((field) => {
        if (!field.link) return field;
        const { table: _old, ...link } = field.link;
        void _old;
        const target = byPhysical.get(`${link.schema}.${link.tableName}`);
        return { ...field, link: target ? { ...link, table: target } : link };
      }),
    };
  }

  private async save(
    name: string,
    draft: ExternalTableDraft,
    choices: ExternalTablePatch,
  ): Promise<void> {
    await this.rows().updateOne({
      filter: { name } as never,
      values: {
        title: draft.title,
        definition: draft,
        choices,
        fingerprint: draft.fingerprint,
        updatedAt: this.now(),
      } as never,
    });
  }

  private view(row: StoredRow): ExternalTableView {
    const draft = json<ExternalTableDraft>(row.definition);
    const choices = json<ExternalTablePatch | null>(row.choices);
    return {
      ...draft,
      name: row.name,
      writable: choices?.writable === true && !draft.readOnlyReason,
      ...(choices?.owner &&
      draft.fields.some((field) => field.name === choices.owner?.column)
        ? { owner: choices.owner }
        : {}),
      createdAt: instant(row.createdAt),
      updatedAt: instant(row.updatedAt),
    };
  }

  private async row(name: string): Promise<StoredRow | undefined> {
    return (await this.rows().findOne({
      filter: { name } as never,
    })) as unknown as StoredRow | undefined;
  }

  private rows() {
    return this.main().repository(EXTERNAL_TABLES_COLLECTION);
  }

  private changeRows() {
    return this.main().repository(EXTERNAL_CHANGES_COLLECTION);
  }
}
