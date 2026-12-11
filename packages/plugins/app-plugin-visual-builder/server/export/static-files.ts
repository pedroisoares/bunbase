/**
 * The files every export carries as they are, whatever was built: the records service, the authorization provider
 * and the routes on the server, and the API hooks, blocks and page on the client. They read what was built from the
 * `config.ts` the generator writes beside them. Each is written for an application made from the default template.
 */

/** The server files, by name, under `server/{module}/`. */
export const SERVER_FILES: Readonly<Record<string, string>> = {
  'records.ts': `/**
 * The records of the exported tables. Every value a person sends is checked against the table's fields before it
 * reaches the database, and \`id\`, \`createdAt\` and \`updatedAt\` are filled here and never accepted. Each method asks
 * the authorization plugin for the table's business action first (\`view\`, \`create\`, \`edit\` or \`delete\`) and reads
 * and writes only through the policy that action grants, so a role sees and changes exactly what it was given.
 *
 * Exported from the visual builder; the application owns this file from now on.
 */
import type { AuthorizationContext } from '@nocobase/app-plugin-authorization/server';
import { ApiError } from '@nocobase/app-server/router';
import type { DatabaseConnection, RepositoryPolicy } from '@nocobase/db';

import {
  MODULE,
  TABLES,
  type TableAction,
  type TableConfig,
  type TableField,
} from './config.js';

/**
 * A stored value: text, a number (a link holds the id of the record it links to), yes or no, a date (YYYY-MM-DD), an
 * instant (ISO 8601) or nothing.
 */
export type RecordValue = string | number | boolean | null;

/** A record as the API answers it: its id, the instants the server keeps, and a value for each field. */
export interface TableRecord {
  readonly id: number;
  readonly createdAt: string | null;
  readonly updatedAt: string | null;
  readonly [field: string]: RecordValue;
}

/** What the caller may do with the records beyond reading them. */
export interface RecordPermissions {
  readonly create: boolean;
  readonly edit: boolean;
  readonly delete: boolean;
}

/** How a list names the records its link fields link to, by link field and then by id. */
export type RecordLabels = Record<string, Record<string, string>>;

/** A record a link may choose, by its label. */
export interface LinkOption {
  readonly id: number;
  readonly label: string;
}

const MAX_OPTIONS = 20;
const MAX_LONG_TEXT_LENGTH = 16777215;
const MAX_DECIMAL = 999999999999.99;
const DATE = /^\\d{4}-\\d{2}-\\d{2}$/;

interface Violation {
  readonly field: string;
  readonly description: string;
}

function forbidden(): ApiError {
  return new ApiError({
    status: 'PERMISSION_DENIED',
    reason: 'FORBIDDEN',
    domain: MODULE,
    message: 'Your role may not do this with these records.',
  });
}

function notFound(table: string, id: number): ApiError {
  return new ApiError({
    status: 'NOT_FOUND',
    reason: 'RECORD_NOT_FOUND',
    domain: MODULE,
    message: 'The table "' + table + '" has no record ' + String(id) + '.',
  });
}

/** The column a field is stored in: a link's is its name with Id. */
function columnOf(field: TableField): string {
  return field.kind === 'link' ? field.name + 'Id' : field.name;
}

/** The text a record of \`table\` is shown by where a link points to it: its first short text field, or its number. */
function labelOf(table: TableConfig, row: Record<string, unknown>): string {
  const field = table.fields.find((item) => item.kind === 'text');
  const value = field ? row[field.name] : undefined;
  return typeof value === 'string' && value.trim() !== ''
    ? value
    : '#' + String(Number(row.id));
}

function tableOf(name: string): TableConfig {
  const table = TABLES.find((item) => item.name === name);
  if (!table) throw new Error('No exported table "' + name + '".');
  return table;
}

function invalidValues(violations: readonly Violation[]): ApiError {
  return new ApiError({
    status: 'INVALID_ARGUMENT',
    reason: 'INVALID_INPUT',
    domain: MODULE,
    message: 'Some values do not fit the table’s fields.',
    fieldViolations: violations.map(({ field, description }) => ({
      field: 'values.' + field,
      description,
    })),
  });
}

function isRealDate(value: string): boolean {
  if (!DATE.test(value)) return false;
  const date = new Date(value + 'T00:00:00Z');
  return (
    !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}

/** Why \`value\` does not fit \`field\`, or undefined when it does; \`null\` is judged by the caller. */
export function problemOf(
  field: TableField,
  value: RecordValue,
): string | undefined {
  switch (field.kind) {
    case 'text':
      return typeof value === 'string' && value.length <= 255
        ? undefined
        : 'Expected text of at most 255 characters.';
    case 'longText':
      return typeof value === 'string' && value.length <= MAX_LONG_TEXT_LENGTH
        ? undefined
        : 'Expected text of at most ' +
            String(MAX_LONG_TEXT_LENGTH) +
            ' characters.';
    case 'integer':
      return Number.isSafeInteger(value)
        ? undefined
        : 'Expected a whole number.';
    case 'decimal':
      return typeof value === 'number' &&
        Number.isFinite(value) &&
        Math.abs(value) <= MAX_DECIMAL &&
        Math.abs(Math.round(value * 100) - value * 100) < 1e-6
        ? undefined
        : 'Expected a number with at most 2 decimal places.';
    case 'boolean':
      return typeof value === 'boolean' ? undefined : 'Expected true or false.';
    case 'date':
      return typeof value === 'string' && isRealDate(value)
        ? undefined
        : 'Expected a date as YYYY-MM-DD.';
    case 'datetime':
      return typeof value === 'string' &&
        /^\\d{4}-\\d{2}-\\d{2}T/.test(value) &&
        !Number.isNaN(Date.parse(value))
        ? undefined
        : 'Expected an instant in ISO 8601.';
    case 'choice':
      return typeof value === 'string' && field.choices?.includes(value)
        ? undefined
        : 'Expected one of: ' + (field.choices ?? []).join(', ') + '.';
    case 'link':
      return Number.isSafeInteger(value) && (value as number) > 0
        ? undefined
        : 'Expected the id of a record.';
  }
}

/** A stored value as the API answers it. */
function answered(
  kind: TableField['kind'] | 'system',
  value: unknown,
): RecordValue {
  if (value === null || value === undefined) return null;
  if (value instanceof Date)
    return kind === 'date'
      ? value.toISOString().slice(0, 10)
      : value.toISOString();
  if (typeof value === 'bigint') return Number(value);
  if (
    (kind === 'decimal' || kind === 'integer' || kind === 'link') &&
    typeof value === 'string'
  )
    return Number(value);
  if (kind === 'boolean' && typeof value === 'number') return value !== 0;
  if (
    (kind === 'datetime' || kind === 'system') &&
    typeof value === 'string' &&
    /^\\d{4}-/.test(value)
  )
    return new Date(value).toISOString();
  if (
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean'
  )
    return value;
  return JSON.stringify(value);
}

export class TableRecords {
  private readonly policies = new Map<TableAction, RepositoryPolicy | null>();

  public constructor(
    private readonly table: TableConfig,
    private readonly connection: DatabaseConnection,
    private readonly authz: AuthorizationContext,
  ) {}

  /** Whether the caller holds \`action\` on the table. */
  public async may(action: TableAction): Promise<boolean> {
    return (await this.policy(action)) !== null;
  }

  /** What the caller may do beyond reading. */
  public async permissions(): Promise<RecordPermissions> {
    const [create, edit, remove] = await Promise.all([
      this.may('create'),
      this.may('edit'),
      this.may('delete'),
    ]);
    return { create, edit, delete: remove };
  }

  /** One page of the records the caller may read, newest first. */
  public async list(
    page: number,
    pageSize: number,
  ): Promise<{ records: TableRecord[]; total: number }> {
    const repository = await this.repository('view');
    const [total, rows] = await Promise.all([
      repository.count(),
      repository.findMany({
        sort: (sort) => sort.field('id').desc(),
        limit: pageSize,
        offset: (page - 1) * pageSize,
      }),
    ]);
    return { total, records: rows.map((row) => this.answer(row)) };
  }

  public async get(id: number): Promise<TableRecord> {
    return this.answer(await this.find(await this.repository('view'), id));
  }

  /** Creates a record; every required field needs a value, and the others default to nothing. */
  public async create(
    values: Readonly<Record<string, RecordValue>>,
  ): Promise<TableRecord> {
    const repository = await this.repository('create');
    const data = this.checked(values, 'create');
    await this.checkReferences(values);
    const now = new Date();
    const { record } = await repository.createOne({
      values: {
        ...data,
        createdAt: now,
        updatedAt: now,
      } as never,
    });
    return this.answer(record);
  }

  /** Changes the fields \`values\` names and leaves the others as they are. */
  public async update(
    id: number,
    values: Readonly<Record<string, RecordValue>>,
  ): Promise<TableRecord> {
    const repository = await this.repository('edit');
    await this.find(repository, id);
    const data = this.checked(values, 'update');
    await this.checkReferences(values, id);
    const { record } = await repository.updateOne({
      filter: { id } as never,
      values: {
        ...data,
        updatedAt: new Date(),
      } as never,
    });
    return this.answer(record);
  }

  /** Deletes a record no other record links to. */
  public async delete(id: number): Promise<void> {
    const repository = await this.repository('delete');
    const row = await this.find(repository, id);
    for (const source of TABLES)
      for (const field of source.fields) {
        if (field.kind !== 'link' || field.target !== this.table.name) continue;
        const count = await this.connection
          .repository(source.name)
          .count({ filter: { [columnOf(field)]: id } as never });
        // A record that links to itself does not keep itself from being deleted.
        const own =
          source.name === this.table.name && Number(row[columnOf(field)]) === id
            ? 1
            : 0;
        if (count > own)
          throw new ApiError({
            status: 'FAILED_PRECONDITION',
            reason: 'RECORD_LINKED',
            domain: MODULE,
            message:
              'Records of "' +
              source.name +
              '" link to record ' +
              String(id) +
              '.',
          });
      }
    await repository.deleteOne({ filter: { id } as never });
  }

  /** The labels of the records \`records\` link to, for the linked tables the caller may view. */
  public async labels(records: readonly TableRecord[]): Promise<RecordLabels> {
    const labels: RecordLabels = {};
    for (const field of this.table.fields) {
      if (field.kind !== 'link' || !field.target) continue;
      const ids = [
        ...new Set(
          records.flatMap((record) => {
            const value = record[field.name];
            return typeof value === 'number' ? [value] : [];
          }),
        ),
      ];
      const target = tableOf(field.target);
      const other = new TableRecords(target, this.connection, this.authz);
      if (!ids.length || !(await other.may('view'))) continue;
      const rows = await (await other.repository('view')).findMany({
        filter: (filter) =>
          filter.or(ids.map((id) => filter.number('id').eq(id))),
      });
      labels[field.name] = Object.fromEntries(
        rows.map((row) => [String(Number(row.id)), labelOf(target, row)]),
      );
    }
    return labels;
  }

  /** The records a link to this table may choose, by label: those whose label contains \`search\`, or the first ones. */
  public async options(search?: string): Promise<LinkOption[]> {
    const repository = await this.repository('view');
    const label = this.table.fields.find((field) => field.kind === 'text');
    const rows = await repository.findMany({
      ...(search && label
        ? {
            filter: (filter) =>
              filter.string(label.name).includes(search),
          }
        : {}),
      sort: (sort) =>
        label ? sort.field(label.name).asc() : sort.field('id').desc(),
      limit: MAX_OPTIONS,
    });
    return rows.map((row) => ({
      id: Number(row.id),
      label: labelOf(this.table, row),
    }));
  }

  /** The policy \`action\` grants on the table, or null when the caller does not hold it. */
  private async policy(action: TableAction): Promise<RepositoryPolicy | null> {
    if (!this.policies.has(action)) {
      const decision = await this.authz.authorize({
        resource: { type: 'composite', id: this.table.resourceId },
        action,
      });
      const policy =
        decision.effect === 'deny'
          ? undefined
          : decision.conditions?.database?.[this.table.name];
      this.policies.set(action, policy ?? null);
    }
    return this.policies.get(action) ?? null;
  }

  public async repository(action: TableAction) {
    const policy = await this.policy(action);
    if (!policy) throw forbidden();
    return this.connection.repository(this.table.name).withPolicy(policy);
  }

  private async find(
    repository: Awaited<ReturnType<TableRecords['repository']>>,
    id: number,
  ): Promise<Record<string, unknown>> {
    const row = await repository.findOne({ filter: { id } as never });
    if (!row) throw notFound(this.table.name, id);
    return row;
  }

  /** Checks the records the links name exist, and that unique fields hold a value no other record holds. */
  private async checkReferences(
    values: Readonly<Record<string, RecordValue>>,
    id?: number,
  ): Promise<void> {
    const violations: Violation[] = [];
    for (const field of this.table.fields) {
      const value = values[field.name];
      if (value === undefined || value === null) continue;
      if (field.kind === 'link' && field.target) {
        const found = await this.connection
          .repository(field.target)
          .count({ filter: { id: value } as never });
        if (!found)
          violations.push({
            field: field.name,
            description:
              'The table "' + field.target + '" has no record ' + String(value) + '.',
          });
      } else if (field.unique) {
        const holders = await this.connection
          .repository(this.table.name)
          .findMany({
            filter: {
              [field.name]:
                field.kind === 'datetime' ? new Date(value as string) : value,
            } as never,
            limit: 2,
          });
        if (holders.some((row) => Number(row.id) !== id))
          violations.push({
            field: field.name,
            description: 'Another record already holds this value.',
          });
      }
    }
    if (violations.length) throw invalidValues(violations);
  }

  /** The values as the database takes them, or every reason they do not fit. */
  private checked(
    values: Readonly<Record<string, RecordValue>>,
    mode: 'create' | 'update',
  ): Record<string, unknown> {
    const fields = new Map(
      this.table.fields.map((field) => [field.name, field]),
    );
    const violations: Violation[] = [];
    const data: Record<string, unknown> = {};
    for (const [name, value] of Object.entries(values)) {
      const field = fields.get(name);
      if (!field) {
        violations.push({
          field: name,
          description: 'The table has no such field.',
        });
        continue;
      }
      if (value === null) {
        if (field.required)
          violations.push({ field: name, description: 'A value is required.' });
        else data[columnOf(field)] = null;
        continue;
      }
      const problem = problemOf(field, value);
      if (problem) violations.push({ field: name, description: problem });
      else if (field.required && field.kind === 'text' && value === '')
        violations.push({ field: name, description: 'A value is required.' });
      else
        data[columnOf(field)] =
          field.kind === 'datetime' ? new Date(value as string) : value;
    }
    if (mode === 'create')
      for (const field of this.table.fields)
        if (field.required && !(field.name in values))
          violations.push({
            field: field.name,
            description: 'A value is required.',
          });
    if (violations.length) throw invalidValues(violations);
    return data;
  }

  private answer(row: Record<string, unknown>): TableRecord {
    const record: Record<string, RecordValue> = {
      id: answered('system', row.id),
      createdAt: answered('system', row.createdAt),
      updatedAt: answered('system', row.updatedAt),
    };
    for (const field of this.table.fields)
      record[field.name] = answered(field.kind, row[columnOf(field)]);
    return record as unknown as TableRecord;
  }
}
`,
  'external.ts': `/**
 * The records of the external tables the exported pages show, read from a database another system owns through the
 * connection config.yml declares for it (\`database.connections\`, with \`schemaManagement: external\`). They are only
 * read: nothing here writes them. Each read asks the authorization plugin for the table's View action first, reads
 * only the columns \`config.ts\` lists, sends every value as a parameter and gives up after 15 seconds.
 *
 * Exported from the visual builder; the application owns this file from now on.
 */
import type { AuthorizationContext } from '@nocobase/app-plugin-authorization/server';
import { ApiError } from '@nocobase/app-server/router';
import type { DatabaseConnection } from '@nocobase/db';

import {
  MODULE,
  type ExternalTableConfig,
  type ExternalTableField,
} from './config.js';

/** A value as the API answers it: text, a number, yes or no, a date (YYYY-MM-DD), an instant (ISO 8601) or nothing. */
export type ExternalValue = string | number | boolean | null;

export type ExternalRecord = Readonly<Record<string, ExternalValue>>;

/** How long one read may take, in milliseconds. */
const QUERY_TIMEOUT = 15000;

/** The dialects whose Knex client can cancel a query that runs past its timeout; the others abandon it. */
const CANCELLABLE = new Set(['mysql', 'postgres']);

/**
 * The part of the Knex query builder this file uses. The connection's client is Knex for every dialect; naming only
 * what is used keeps Knex out of the application's dependencies.
 */
interface QueryBuilder extends PromiseLike<Record<string, unknown>[]> {
  withSchema(schema: string): QueryBuilder;
  select(columns: readonly string[]): QueryBuilder;
  where(column: string, operator: string, value: unknown): QueryBuilder;
  orderBy(column: string, direction: 'asc' | 'desc'): QueryBuilder;
  limit(count: number): QueryBuilder;
  offset(count: number): QueryBuilder;
  timeout(milliseconds: number, options?: { cancel?: boolean }): QueryBuilder;
}

type Client = (table: string) => QueryBuilder;

function forbidden(): ApiError {
  return new ApiError({
    status: 'PERMISSION_DENIED',
    reason: 'FORBIDDEN',
    domain: MODULE,
    message: 'Your role may not read these records.',
  });
}

function unavailable(table: ExternalTableConfig, cause: unknown): ApiError {
  const timedOut =
    cause instanceof Error &&
    (cause.name === 'KnexTimeoutError' || /timeout/i.test(cause.message));
  return new ApiError(
    timedOut
      ? {
          status: 'DEADLINE_EXCEEDED',
          reason: 'EXTERNAL_QUERY_TIMEOUT',
          domain: MODULE,
          message:
            'The database of "' +
            table.connection +
            '" took longer than ' +
            String(QUERY_TIMEOUT / 1000) +
            ' seconds to answer.',
        }
      : {
          status: 'UNAVAILABLE',
          reason: 'EXTERNAL_UNAVAILABLE',
          domain: MODULE,
          message: 'The database of "' + table.connection + '" could not be read.',
        },
  );
}

/** A local calendar day of a driver's Date, which drivers build at local midnight for a DATE column. */
function day(value: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    String(value.getFullYear()) +
    '-' +
    pad(value.getMonth() + 1) +
    '-' +
    pad(value.getDate())
  );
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

/** A value read from the database as the API answers it. A whole number too big to be exact stays text. */
export function answered(
  field: ExternalTableField,
  raw: unknown,
): ExternalValue {
  if (raw === null || raw === undefined) return null;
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
      return raw instanceof Date ? raw.toISOString() : textOf(raw);
    case 'json':
      return typeof raw === 'string' ? raw : JSON.stringify(raw);
    default:
      if (raw instanceof Date) return raw.toISOString();
      return typeof raw === 'object' ? JSON.stringify(raw) : textOf(raw);
  }
}

/** \`value\` from the query string as the database compares it with \`field\`, or undefined when no record can hold it. */
function bound(
  field: ExternalTableField,
  value: string,
  dialect: string,
): unknown {
  switch (field.kind) {
    case 'integer':
      if (/^-?\\d+$/.test(value)) {
        const number = Number(value);
        // A whole number too big to be exact is compared as text, which every database converts exactly.
        return Number.isSafeInteger(number) ? number : value;
      }
      return undefined;
    case 'decimal': {
      const number = Number(value);
      return value.trim() !== '' && Number.isFinite(number)
        ? number
        : undefined;
    }
    case 'boolean': {
      if (value !== 'true' && value !== 'false') return undefined;
      // PostgreSQL compares a boolean with a boolean; the others store yes or no as 1 or 0.
      if (dialect === 'postgres') return value === 'true';
      return value === 'true' ? 1 : 0;
    }
    default:
      return value;
  }
}

export class ExternalRecords {
  public constructor(
    private readonly table: ExternalTableConfig,
    private readonly connection: () => DatabaseConnection,
    private readonly authz: AuthorizationContext,
  ) {}

  /**
   * One page of the records, in the order of the primary key; \`more\` says whether another page follows. With
   * \`filter\`, only the records whose \`by\` field equals \`value\`; \`by\` must be one of the table's filters.
   */
  public async list(
    page: number,
    pageSize: number,
    filter?: { readonly by: string; readonly value: string },
  ): Promise<{ records: ExternalRecord[]; more: boolean }> {
    const decision = await this.authz.authorize({
      resource: { type: 'composite', id: this.table.resourceId },
      action: 'view',
    });
    if (decision.effect === 'deny') throw forbidden();
    const field = filter
      ? this.table.fields.find((item) => item.name === filter.by)
      : undefined;
    if (filter && (!field || !this.table.filters.includes(filter.by)))
      throw new ApiError({
        status: 'INVALID_ARGUMENT',
        reason: 'INVALID_INPUT',
        domain: MODULE,
        message: 'The records cannot be listed by "' + filter.by + '".',
        fieldViolations: [
          {
            field: 'by',
            description:
              'Expected one of: ' + this.table.filters.join(', ') + '.',
          },
        ],
      });
    let connection: DatabaseConnection;
    let client: Client;
    try {
      connection = this.connection();
      client = await connection.client<Client>();
    } catch (error) {
      throw unavailable(this.table, error);
    }
    let builder = client(this.table.tableName);
    // SQLite has one schema; every other dialect qualifies the table with the schema it was found in.
    if (connection.dialect !== 'sqlite')
      builder = builder.withSchema(this.table.schema);
    builder = builder.select(this.table.fields.map((item) => item.name));
    if (filter && field) {
      const value = bound(field, filter.value, connection.dialect);
      if (value === undefined) return { records: [], more: false };
      builder = builder.where(field.name, '=', value);
    }
    for (const column of this.table.primaryKey)
      builder = builder.orderBy(column, 'asc');
    if (page > 1) builder = builder.offset((page - 1) * pageSize);
    builder = builder
      .limit(pageSize + 1)
      .timeout(QUERY_TIMEOUT, { cancel: CANCELLABLE.has(connection.dialect) });
    let rows: Record<string, unknown>[];
    try {
      rows = await builder;
    } catch (error) {
      throw unavailable(this.table, error);
    }
    return {
      records: rows.slice(0, pageSize).map((row) =>
        Object.fromEntries(
          this.table.fields.map((item) => [
            item.name,
            answered(item, row[item.name]),
          ]),
        ),
      ),
      more: rows.length > pageSize,
    };
  }
}
`,
  'provider.ts': `/**
 * Registers what a role may be granted on the exported tables: each table is a collection the authorization plugin
 * knows, and a business object with four actions (View, Create, Edit, Delete) in its own section of the role editor.
 * Each external table is a business object with View alone, which grants reading it through \`external.ts\`.
 * No role holds any of them until an administrator grants it.
 *
 * Exported from the visual builder; the application owns this file from now on.
 */
import {
  authorizationToken,
  defineDatabasePermission,
} from '@nocobase/app-plugin-authorization/server';
import type { Application } from '@nocobase/app-server/application';
import { defineCompositeResource } from '@nocobase/authorization/core';
import { ServiceProvider } from '@nocobase/service-provider';

import {
  EXTERNAL_TABLES,
  MODULE,
  SECTION,
  TABLES,
  type ExternalTableConfig,
  type TableConfig,
} from './config.js';

const SYSTEM_FIELDS = ['id', 'createdAt', 'updatedAt'];

/** The record type the View action of an external table grants, by the table's name. */
export const EXTERNAL_RESOURCE_TYPE = MODULE + '.externalTable';

/** The business object of \`table\`: what each action lets a role read and write. */
export function resourceOf(table: TableConfig) {
  // A link is stored in its column, the field's name with Id.
  const fields = table.fields.map((field) =>
    field.kind === 'link' ? field.name + 'Id' : field.name,
  );
  const read = defineDatabasePermission((p) =>
    p.collection(table.name).read([...SYSTEM_FIELDS, ...fields]),
  );
  return defineCompositeResource(table.resourceId, (r) =>
    r
      .title(table.title)
      // The pages the actions take effect on; opening one turns View on in the role editor. Neither grants anything.
      .usedOn(...table.pages)
      .action('view', (a) =>
        a
          .title('View')
          .defaultFor(...table.pages)
          .grant(table.name, read),
      )
      .action('create', (a) =>
        a
          .title('Create')
          .grant(
            table.name,
            read.create([...fields, 'createdAt', 'updatedAt']),
          ),
      )
      .action('edit', (a) =>
        a
          .title('Edit')
          .grant(table.name, read.update([...fields, 'updatedAt'])),
      )
      .action('delete', (a) =>
        a.title('Delete').grant(table.name, read.delete()),
      ),
  );
}

/** The business object of an external table: View, which reads its records and nothing else. */
export function externalResourceOf(table: ExternalTableConfig) {
  return defineCompositeResource(table.resourceId, (r) =>
    r
      .title(table.title)
      .usedOn(...table.pages)
      .action('view', (a) =>
        a
          .title('View')
          .defaultFor(...table.pages)
          .grant({
            build: () => ({
              grants: [
                {
                  resource: { type: EXTERNAL_RESOURCE_TYPE, id: table.name },
                  actions: [{ action: 'view' }],
                },
              ],
            }),
          }),
      ),
  );
}

export default class ExportedTablesProvider extends ServiceProvider<Application> {
  public readonly name = 'app/' + MODULE;

  public override async boot(): Promise<void> {
    const authz = this.app.container.resolve(authorizationToken);
    authz.ui.sections.add({ name: MODULE, title: SECTION, parent: 'business' });
    for (const table of TABLES) {
      authz.database.collections.add({ name: table.name, title: table.title });
      authz.ui.place(
        authz.compositeResources.define(resourceOf(table).build()),
        { section: MODULE },
      );
    }
    if (EXTERNAL_TABLES.length)
      authz.resourceTypes.add({ type: EXTERNAL_RESOURCE_TYPE, actions: ['view'] });
    for (const table of EXTERNAL_TABLES)
      authz.ui.place(
        authz.compositeResources.define(externalResourceOf(table).build()),
        { section: MODULE },
      );
  }
}
`,
  'routes.ts': `/**
 * The records API of the exported tables, one set of routes per table under /api/{module}/{table}. Every route needs
 * a signed-in person, and each one asks for the table's business action before it reads anything, so a person
 * without it gets 403 whatever the client shows.
 *
 * Exported from the visual builder; the application owns this file from now on.
 */
import {
  authenticationToken,
  type AuthEnv,
} from '@nocobase/app-plugin-authentication';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization/server';
import type { Application } from '@nocobase/app-server/application';
import {
  apiErrorHandler,
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  dataResponse,
  defineApiRoutes,
  describeRoute,
  emptyResponse,
  listResponse,
} from '@nocobase/app-server/router';
import { databaseManagerToken } from '@nocobase/db';
import { Hono } from 'hono';
import { z } from 'zod';

import { EXTERNAL_TABLES, MODULE, TABLES } from './config.js';
import { ExternalRecords } from './external.js';
import { TableRecords } from './records.js';

const PASCAL = MODULE.charAt(0).toUpperCase() + MODULE.slice(1);
const tags = [PASCAL];

const Value = z.union([z.string(), z.number(), z.boolean(), z.null()]);
const RecordSchema = z.record(z.string(), Value).meta({
  ref: PASCAL + 'Record',
  description:
    'A record: its id, createdAt, updatedAt and a value for each field.',
});
const Values = z.strictObject({
  values: z
    .record(z.string(), Value)
    .meta({ description: 'The values by field name.' }),
});
const Params = z.object({ id: z.coerce.number().int().min(1) });
const Query = z.object({
  page: z.coerce.number().int().min(1).max(100000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
const Labels = z
  .record(z.string(), z.record(z.string(), z.string()))
  .meta({
    ref: PASCAL + 'RecordLabels',
    description:
      'The labels of the records the link fields link to, by link field and then by id, for the linked tables the caller may view.',
  });
const Meta = z.object({
  page: z.number(),
  pageSize: z.number(),
  total: z.number(),
  permissions: z.object({
    create: z.boolean(),
    edit: z.boolean(),
    delete: z.boolean(),
  }),
  labels: Labels,
});
const Option = z
  .object({ id: z.number(), label: z.string() })
  .meta({ ref: PASCAL + 'LinkOption' });
const OptionsQuery = z.object({
  search: z.string().trim().max(100).optional(),
});

const NOTE =
  'Requires the business action of the table, which no role holds until an administrator grants it.';

const ExternalRecordSchema = z.record(z.string(), Value).meta({
  ref: PASCAL + 'ExternalRecord',
  description: 'A record of an external table: a value for each column the export reads.',
});
const ExternalQuery = z.object({
  page: z.coerce.number().int().min(1).max(100000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  by: z
    .string()
    .max(128)
    .optional()
    .meta({ description: 'The field whose value must equal value; one the table lists records by.' }),
  value: z.string().max(1000).optional(),
});
const ExternalMeta = z.object({
  page: z.number(),
  pageSize: z.number(),
  more: z.boolean().meta({ description: 'Whether another page follows.' }),
});

export const exportedRoutes = defineApiRoutes((app: Application) => {
  const router = new Hono<AuthEnv & AuthorizationEnv>();
  router.onError(apiErrorHandler);
  router.use(
    '/' + MODULE + '/*',
    app.container.resolve(authenticationToken).required(),
    app.container.resolve(authorizationToken).middleware(),
  );
  const connection = () =>
    app.container.resolve(databaseManagerToken).connection();
  // The external tables come first, so a builder table's /:id route never answers for one of them.
  for (const table of EXTERNAL_TABLES) {
    const Table = table.name.charAt(0).toUpperCase() + table.name.slice(1);
    router.get(
      '/' + MODULE + '/external/' + table.name,
      describeRoute({
        tags,
        operationId: MODULE + 'ListExternal' + Table,
        summary: 'List the records of the external table ' + table.title,
        description:
          'Requires the View action of the external table, which no role holds until an administrator grants it. Read only, from the connection ' +
          table.connection +
          ', in the order of the primary key; meta.more says whether another page follows. With by and value, only the records whose by field equals value.',
        responses: {
          200: listResponse(ExternalRecordSchema, ExternalMeta),
          ...apiErrorResponses,
          503: apiErrorResponse(503),
          504: apiErrorResponse(504),
        },
      }),
      apiValidator('query', ExternalQuery),
      async (c) => {
        const { page, pageSize, by, value } = c.req.valid('query');
        const { records, more } = await new ExternalRecords(
          table,
          () =>
            app.container
              .resolve(databaseManagerToken)
              .connection(table.connection),
          c.get('authz'),
        ).list(
          page,
          pageSize,
          by === undefined ? undefined : { by, value: value ?? '' },
        );
        return c.json({ data: records, meta: { page, pageSize, more } });
      },
    );
  }
  for (const table of TABLES) {
    const path = '/' + MODULE + '/' + table.name;
    const Table = table.name.charAt(0).toUpperCase() + table.name.slice(1);
    const records = (authz: AuthorizationEnv['Variables']['authz']) =>
      new TableRecords(table, connection(), authz);

    router.get(
      path,
      describeRoute({
        tags,
        operationId: MODULE + 'List' + Table,
        summary: 'List the records of ' + table.title,
        description:
          NOTE +
          ' Newest first; meta.permissions says what the caller may do beyond reading.',
        responses: {
          200: listResponse(RecordSchema, Meta),
          ...apiErrorResponses,
        },
      }),
      apiValidator('query', Query),
      async (c) => {
        const { page, pageSize } = c.req.valid('query');
        const service = records(c.get('authz'));
        const { records: data, total } = await service.list(page, pageSize);
        return c.json({
          data,
          meta: {
            page,
            pageSize,
            total,
            permissions: await service.permissions(),
            labels: await service.labels(data),
          },
        });
      },
    );
    router.get(
      path + '/options',
      describeRoute({
        tags,
        operationId: MODULE + 'List' + Table + 'Options',
        summary: 'List the records of ' + table.title + ' a link may choose',
        description:
          NOTE +
          ' At most 20, by label (the first short text field): those whose label contains search, or the first ones.',
        responses: { 200: listResponse(Option), ...apiErrorResponses },
      }),
      apiValidator('query', OptionsQuery),
      async (c) => {
        const data = await records(c.get('authz')).options(
          c.req.valid('query').search,
        );
        return c.json({ data, meta: { total: data.length } });
      },
    );
    router.get(
      path + '/:id',
      describeRoute({
        tags,
        operationId: MODULE + 'Get' + Table,
        summary: 'Read a record of ' + table.title,
        description: NOTE,
        responses: {
          200: dataResponse(RecordSchema),
          ...apiErrorResponses,
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', Params),
      async (c) =>
        c.json({
          data: await records(c.get('authz')).get(c.req.valid('param').id),
        }),
    );
    router.get(
      path + '/:id/labels',
      describeRoute({
        tags,
        operationId: MODULE + 'Get' + Table + 'Labels',
        summary: 'Read the labels of the records a record of ' + table.title + ' links to',
        description: NOTE,
        responses: {
          200: dataResponse(Labels),
          ...apiErrorResponses,
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', Params),
      async (c) => {
        const service = records(c.get('authz'));
        return c.json({
          data: await service.labels([
            await service.get(c.req.valid('param').id),
          ]),
        });
      },
    );
    router.post(
      path,
      describeRoute({
        tags,
        operationId: MODULE + 'Create' + Table,
        summary: 'Create a record of ' + table.title,
        description:
          NOTE +
          ' Every required field needs a value; id, createdAt and updatedAt are filled by the server.',
        responses: { 201: dataResponse(RecordSchema), ...apiErrorResponses },
      }),
      apiValidator('json', Values),
      async (c) =>
        c.json(
          {
            data: await records(c.get('authz')).create(
              c.req.valid('json').values,
            ),
          },
          201,
        ),
    );
    router.patch(
      path + '/:id',
      describeRoute({
        tags,
        operationId: MODULE + 'Update' + Table,
        summary: 'Change a record of ' + table.title,
        description: NOTE + ' Only the fields the values name change.',
        responses: {
          200: dataResponse(RecordSchema),
          ...apiErrorResponses,
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', Params),
      apiValidator('json', Values),
      async (c) =>
        c.json({
          data: await records(c.get('authz')).update(
            c.req.valid('param').id,
            c.req.valid('json').values,
          ),
        }),
    );
    router.delete(
      path + '/:id',
      describeRoute({
        tags,
        operationId: MODULE + 'Delete' + Table,
        summary: 'Delete a record of ' + table.title,
        description: NOTE + ' A record other records link to is not deleted (400).',
        responses: {
          204: emptyResponse(),
          ...apiErrorResponses,
          400: apiErrorResponse(400),
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', Params),
      async (c) => {
        await records(c.get('authz')).delete(c.req.valid('param').id);
        return c.body(null, 204);
      },
    );
  }
  return new Hono().route('/', router);
});

export default exportedRoutes;
`,
};

/** The client files, by name, under `client/pages/{module}/`. */
export const CLIENT_FILES: Readonly<Record<string, string>> = {
  'api.ts': `/**
 * Reads and changes the records of the exported tables through /api/{module}/{table}.
 *
 * Exported from the visual builder; the application owns this file from now on.
 */
import { ApiClientError, useApiClient } from '@nocobase/app-client';
import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query';

import { MODULE } from './config.js';

/** A stored value: text, a number, yes or no, a date (YYYY-MM-DD), an instant (ISO 8601) or nothing. */
export type RecordValue = string | number | boolean | null;

export interface TableRecord {
  readonly id: number;
  readonly [field: string]: RecordValue;
}

export interface RecordPermissions {
  readonly create: boolean;
  readonly edit: boolean;
  readonly delete: boolean;
}

/** How a list names the records its link fields link to, by link field and then by id. */
export type RecordLabels = Readonly<
  Record<string, Readonly<Record<string, string>>>
>;

export interface LinkOption {
  readonly id: number;
  readonly label: string;
}

export interface RecordsPage {
  readonly records: readonly TableRecord[];
  readonly total: number;
  readonly permissions: RecordPermissions;
  readonly labels: RecordLabels;
}

export const PAGE_SIZE = 20;

const key = (table: string) => [MODULE, table];
const path = (table: string) => MODULE + '/' + encodeURIComponent(table);

/** One page of the records, newest first, with what the caller may do. */
export function useRecords(
  table: string,
  page: number,
): UseQueryResult<RecordsPage> {
  const api = useApiClient();
  return useQuery({
    queryKey: [...key(table), 'list', page],
    queryFn: async () => {
      const answer = await api.request<{
        data: TableRecord[];
        meta: {
          total: number;
          permissions: RecordPermissions;
          labels: RecordLabels;
        };
      }>({
        path: path(table),
        query: { page: String(page), pageSize: String(PAGE_SIZE) },
      });
      return {
        records: answer.data,
        total: answer.meta.total,
        permissions: answer.meta.permissions,
        labels: answer.meta.labels,
      };
    },
    retry: false,
    refetchOnWindowFocus: false,
  });
}

export function useRecord(
  table: string,
  id: number | undefined,
): UseQueryResult<TableRecord> {
  const api = useApiClient();
  return useQuery({
    queryKey: [...key(table), 'one', id],
    enabled: id !== undefined,
    queryFn: async () =>
      (
        await api.request<{ data: TableRecord }>({
          path: path(table) + '/' + String(id),
        })
      ).data,
    retry: false,
    refetchOnWindowFocus: false,
  });
}

/** The labels of the records a record links to. */
export function useLabels(
  table: string,
  id: number | undefined,
  enabled: boolean,
): UseQueryResult<RecordLabels> {
  const api = useApiClient();
  return useQuery({
    queryKey: [...key(table), 'labels', id],
    enabled: enabled && id !== undefined,
    queryFn: async () =>
      (
        await api.request<{ data: RecordLabels }>({
          path: path(table) + '/' + String(id) + '/labels',
        })
      ).data,
    retry: false,
    refetchOnWindowFocus: false,
  });
}

/** The records of \`table\` a link may choose, by label. */
export function useOptions(
  table: string,
  search: string,
): UseQueryResult<readonly LinkOption[]> {
  const api = useApiClient();
  return useQuery({
    queryKey: [...key(table), 'options', search],
    queryFn: async () =>
      (
        await api.request<{ data: LinkOption[] }>({
          path: path(table) + '/options',
          query: search ? { search } : {},
        })
      ).data,
    retry: false,
    refetchOnWindowFocus: false,
    placeholderData: (previous) => previous,
  });
}

export type RecordAction =
  | { readonly type: 'create'; readonly values: Record<string, RecordValue> }
  | {
      readonly type: 'update';
      readonly id: number;
      readonly values: Record<string, RecordValue>;
    }
  | { readonly type: 'delete'; readonly id: number };

/** Creates, changes or deletes a record, then refreshes the table's records. */
export function useRecordAction(
  table: string,
): UseMutationResult<TableRecord | undefined, Error, RecordAction> {
  const api = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (action: RecordAction) => {
      switch (action.type) {
        case 'create':
          return (
            await api.request<{ data: TableRecord }>({
              path: path(table),
              method: 'POST',
              json: { values: action.values },
            })
          ).data;
        case 'update':
          return (
            await api.request<{ data: TableRecord }>({
              path: path(table) + '/' + String(action.id),
              method: 'PATCH',
              json: { values: action.values },
            })
          ).data;
        case 'delete':
          await api.request({
            path: path(table) + '/' + String(action.id),
            method: 'DELETE',
          });
          return undefined;
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: key(table) }),
  });
}

/** A record of an external table: a value for each column the export reads. */
export type ExternalRecord = Readonly<Record<string, RecordValue>>;

export interface ExternalPage {
  readonly records: readonly ExternalRecord[];
  /** Whether another page follows. */
  readonly more: boolean;
}

/**
 * One page of the records of an external table, in the order of its primary key. With \`filter\`, only those whose
 * \`by\` field equals \`value\`; without a value, none is asked for.
 */
export function useExternalRecords(
  table: string,
  page: number,
  filter?: { readonly by: string; readonly value: RecordValue | undefined },
): UseQueryResult<ExternalPage> {
  const api = useApiClient();
  const value =
    filter?.value === null || filter?.value === undefined
      ? undefined
      : String(filter.value);
  return useQuery({
    queryKey: [MODULE, 'external', table, page, filter?.by, value],
    enabled: !filter || value !== undefined,
    queryFn: async () => {
      const answer = await api.request<{
        data: ExternalRecord[];
        meta: { more: boolean };
      }>({
        path: MODULE + '/external/' + encodeURIComponent(table),
        query: {
          page: String(page),
          pageSize: String(PAGE_SIZE),
          ...(filter && value !== undefined ? { by: filter.by, value } : {}),
        },
      });
      return { records: answer.data, more: answer.meta.more };
    },
    retry: false,
    refetchOnWindowFocus: false,
  });
}

/** The translation key of a refusal. */
export function errorKey(error: unknown): string {
  const status = error instanceof ApiClientError ? error.status : undefined;
  if (status === 503 || status === 504)
    return MODULE + '.ui.externalUnavailable';
  if (status === 403) return MODULE + '.ui.forbidden';
  if (status === 404) return MODULE + '.ui.notFound';
  if (status === 400) return MODULE + '.ui.invalid';
  return MODULE + '.ui.failed';
}

/** The fields a refused record names, as fieldViolations lists them (values.name is name). */
export function violatedFields(error: unknown): readonly string[] {
  if (!(error instanceof ApiClientError)) return [];
  const body = error.payload as {
    error?: { fieldViolations?: readonly { field?: unknown }[] };
  } | null;
  return (body?.error?.fieldViolations ?? []).flatMap(({ field }) =>
    typeof field === 'string' && field.startsWith('values.')
      ? [field.slice('values.'.length)]
      : [],
  );
}
`,
  'blocks.tsx': `/**
 * The blocks of the exported pages: a table of records, a form that adds one, the details of the selected record
 * with edit and delete, and the records of an external table, read only. Buttons follow what the person's role may
 * do; the server checks again on every request.
 *
 * Exported from the visual builder; the application owns this file from now on.
 */
import { useLocale, useTranslation } from '@nocobase/i18n/client';
import { Pencil, Trash2 } from 'lucide-react';
import {
  useId,
  useMemo,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';

import { Button } from '#components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '#components/ui/dialog';
import { Input } from '#components/ui/input';

import {
  errorKey,
  PAGE_SIZE,
  useExternalRecords,
  useLabels,
  useOptions,
  useRecord,
  useRecordAction,
  useRecords,
  violatedFields,
  type RecordLabels,
  type RecordPermissions,
  type RecordValue,
  type TableRecord,
} from './api.js';
import {
  EXTERNAL_TABLES,
  MODULE,
  type BlockConfig,
  type ExternalFieldConfig,
  type ExternalTableConfig,
  type FieldConfig,
  type TableConfig,
} from './config.js';

type InputValue = string | boolean;

const CONTROL_CLASS =
  'w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive dark:bg-input/30';

const ui = (name: string) => MODULE + '.ui.' + name;

/** The fields of \`names\` the table has, in that order. */
function fieldsOf(table: TableConfig, names: readonly string[]): FieldConfig[] {
  const byName = new Map(table.fields.map((field) => [field.name, field]));
  return names.flatMap((name) => byName.get(name) ?? []);
}

function editable(fields: readonly FieldConfig[]): FieldConfig[] {
  return fields.filter((field) => field.kind !== 'system');
}

function useFieldTitle(): (field: FieldConfig) => string {
  const { t } = useTranslation();
  return (field) =>
    field.kind === 'system' ? t(MODULE + '.system.' + field.name) : field.title;
}

/** A stored value as a cell shows it, in the interface language; a link by the label \`labels\` gives it. */
function useFormat(): (
  field: FieldConfig,
  value: RecordValue | undefined,
  labels?: RecordLabels,
) => string {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const yes = t(ui('yes'));
  const no = t(ui('no'));
  return useMemo(() => {
    const date = new Intl.DateTimeFormat(locale, {
      dateStyle: 'medium',
      timeZone: 'UTC',
    });
    const dateTime = new Intl.DateTimeFormat(locale, {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
    const decimal = new Intl.NumberFormat(locale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    const integer = new Intl.NumberFormat(locale);
    return (field, value, labels) => {
      if (value === null || value === undefined || value === '') return '—';
      if (field.kind === 'link')
        return labels?.[field.name]?.[String(value)] ?? '#' + String(value);
      if (field.kind === 'boolean') return value === true ? yes : no;
      if (field.kind === 'date') {
        const parsed = new Date(String(value) + 'T00:00:00Z');
        return Number.isNaN(parsed.getTime())
          ? String(value)
          : date.format(parsed);
      }
      if (
        field.kind === 'datetime' ||
        (field.kind === 'system' && field.name !== 'id')
      ) {
        const parsed = new Date(String(value));
        return Number.isNaN(parsed.getTime())
          ? String(value)
          : dateTime.format(parsed);
      }
      if (field.kind === 'decimal' && typeof value === 'number')
        return decimal.format(value);
      if (field.kind === 'integer' && typeof value === 'number')
        return integer.format(value);
      return String(value);
    };
  }, [locale, yes, no]);
}

const pad = (value: number) => String(value).padStart(2, '0');

function inputOf(
  field: FieldConfig,
  value: RecordValue | undefined,
): InputValue {
  if (field.kind === 'boolean') return value === true;
  if (value === null || value === undefined) return '';
  if (field.kind === 'datetime') {
    const date = new Date(String(value));
    if (Number.isNaN(date.getTime())) return '';
    return (
      String(date.getFullYear()) +
      '-' +
      pad(date.getMonth() + 1) +
      '-' +
      pad(date.getDate()) +
      'T' +
      pad(date.getHours()) +
      ':' +
      pad(date.getMinutes())
    );
  }
  return String(value);
}

/** A control's content as the API takes it; undefined when it cannot be a value of the field's kind. */
function valueOf(
  field: FieldConfig,
  input: InputValue,
): RecordValue | undefined {
  if (field.kind === 'boolean') return input === true;
  const text = typeof input === 'string' ? input.trim() : '';
  if (text === '') return null;
  if (field.kind === 'integer' || field.kind === 'link') {
    const number = Number(text);
    return Number.isSafeInteger(number) ? number : undefined;
  }
  if (field.kind === 'decimal') {
    const number = Number(text.replace(',', '.'));
    return Number.isFinite(number) ? number : undefined;
  }
  if (field.kind === 'datetime') {
    const date = new Date(text);
    return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
  }
  return typeof input === 'string' ? input : undefined;
}

function inputsOf(
  fields: readonly FieldConfig[],
  record?: TableRecord,
): Record<string, InputValue> {
  return Object.fromEntries(
    fields.map((field) => [field.name, inputOf(field, record?.[field.name])]),
  );
}

function valuesOf(
  fields: readonly FieldConfig[],
  inputs: Readonly<Record<string, InputValue>>,
): { values: Record<string, RecordValue>; invalid: string[] } {
  const values: Record<string, RecordValue> = {};
  const invalid: string[] = [];
  for (const field of fields) {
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

/** Chooses a record of a link's table: the search narrows the list to the records whose label contains it. */
function LinkControl(props: {
  readonly field: FieldConfig;
  readonly id: string;
  readonly value: string;
  readonly current?: string;
  readonly invalid: boolean;
  readonly onChange: (value: string) => void;
}): ReactElement {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const options = useOptions(props.field.target ?? '', search.trim());
  const listed = options.data ?? [];
  const chosen =
    props.value !== '' &&
    !listed.some((option) => String(option.id) === props.value)
      ? [{ id: Number(props.value), label: props.current ?? '#' + props.value }]
      : [];
  return (
    <div className='grid gap-1 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]'>
      <Input
        type='search'
        aria-label={t(ui('search'), { field: props.field.title })}
        placeholder={t(ui('searchPlaceholder'))}
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />
      <select
        id={props.id}
        aria-invalid={props.invalid || undefined}
        aria-required={props.field.required || undefined}
        className={'h-8 ' + CONTROL_CLASS}
        value={props.value}
        onChange={(event) => props.onChange(event.target.value)}
      >
        <option value=''>
          {options.isError ? t(ui('unavailable')) : t(ui('none'))}
        </option>
        {[...chosen, ...listed].map((option) => (
          <option key={option.id} value={String(option.id)}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function FieldControl(props: {
  readonly field: FieldConfig;
  readonly value: InputValue;
  readonly invalid: boolean;
  readonly onChange: (value: InputValue) => void;
  readonly labels?: RecordLabels;
}): ReactElement {
  const { t } = useTranslation();
  const id = useId();
  const { field, value, invalid } = props;
  const label = (
    <span>
      {field.title}
      {field.required ? (
        <span className='text-destructive' aria-hidden>
          {' *'}
        </span>
      ) : null}
    </span>
  );
  const text = typeof value === 'string' ? value : '';
  const common = {
    id,
    'aria-invalid': invalid || undefined,
    'aria-required': field.required || undefined,
  };
  if (field.kind === 'boolean')
    return (
      <label className='flex items-center gap-2 text-sm'>
        <input
          type='checkbox'
          className='size-4'
          checked={value === true}
          onChange={(event) => props.onChange(event.target.checked)}
        />
        {label}
      </label>
    );
  let control: ReactElement;
  if (field.kind === 'link')
    control = (
      <LinkControl
        field={field}
        id={id}
        value={text}
        invalid={invalid}
        onChange={props.onChange}
        {...(props.labels?.[field.name]?.[text]
          ? { current: props.labels[field.name]?.[text] }
          : {})}
      />
    );
  else if (field.kind === 'longText')
    control = (
      <textarea
        {...common}
        rows={3}
        className={CONTROL_CLASS}
        value={text}
        onChange={(event) => props.onChange(event.target.value)}
      />
    );
  else if (field.kind === 'choice')
    control = (
      <select
        {...common}
        className={'h-8 ' + CONTROL_CLASS}
        value={text}
        onChange={(event) => props.onChange(event.target.value)}
      >
        <option value=''>{t(ui('none'))}</option>
        {(field.choices ?? []).map((choice) => (
          <option key={choice} value={choice}>
            {choice}
          </option>
        ))}
      </select>
    );
  else
    control = (
      <Input
        {...common}
        type={
          field.kind === 'integer' || field.kind === 'decimal'
            ? 'number'
            : field.kind === 'date'
              ? 'date'
              : field.kind === 'datetime'
                ? 'datetime-local'
                : 'text'
        }
        step={
          field.kind === 'decimal'
            ? '0.01'
            : field.kind === 'integer'
              ? '1'
              : undefined
        }
        maxLength={field.kind === 'text' ? 255 : undefined}
        value={text}
        onChange={(event) => props.onChange(event.target.value)}
      />
    );
  return (
    <div className='grid gap-1 text-sm'>
      <label htmlFor={id}>{label}</label>
      {control}
      {field.description ? (
        <span className='text-xs text-muted-foreground'>
          {field.description}
        </span>
      ) : null}
    </div>
  );
}

/** The controls of \`fields\`, the check of what they hold, and the message that names what is wrong. */
function useRecordForm(
  fields: readonly FieldConfig[],
  error: unknown,
  record?: TableRecord,
  labels?: RecordLabels,
) {
  const { t } = useTranslation();
  const [inputs, setInputs] = useState(() => inputsOf(fields, record));
  const [touched, setTouched] = useState(false);
  const { values, invalid } = valuesOf(fields, inputs);
  const shown = new Set([
    ...(touched ? invalid : []),
    ...violatedFields(error),
  ]);
  const controls = fields.map((field) => (
    <FieldControl
      key={field.name}
      field={field}
      value={inputs[field.name] ?? ''}
      invalid={shown.has(field.name)}
      {...(labels ? { labels } : {})}
      onChange={(value) => setInputs({ ...inputs, [field.name]: value })}
    />
  ));
  const problem = shown.size ? (
    <p role='alert' className='text-sm text-destructive'>
      {t(ui('check'), {
        fields: fields
          .filter((field) => shown.has(field.name))
          .map((field) => field.title)
          .join(', '),
      })}
    </p>
  ) : error ? (
    <p role='alert' className='text-sm text-destructive'>
      {t(errorKey(error))}
    </p>
  ) : null;
  return {
    controls,
    problem,
    values,
    /** Marks the form as sent; answers whether it may go to the server. */
    send: () => {
      setTouched(true);
      return invalid.length === 0;
    },
    reset: () => {
      setInputs(inputsOf(fields));
      setTouched(false);
    },
  };
}

function BlockCard(props: {
  readonly title?: string;
  readonly action?: ReactNode;
  readonly children: ReactNode;
}) {
  return (
    <section className='rounded-lg border bg-card p-4 text-card-foreground sm:p-6'>
      {props.title || props.action ? (
        <div className='mb-3 flex flex-wrap items-center justify-between gap-2'>
          {props.title ? (
            <h2 className='text-base font-semibold'>{props.title}</h2>
          ) : (
            <span />
          )}
          {props.action}
        </div>
      ) : null}
      {props.children}
    </section>
  );
}

/** The records, newest first, with the block's fields as columns; a row can be selected for a details block. */
export function TableBlock(props: {
  readonly table: TableConfig;
  readonly block: BlockConfig;
  readonly selectable: boolean;
  readonly selected?: number;
  readonly onSelect: (id: number) => void;
}): ReactElement {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const records = useRecords(props.table.name, page);
  const format = useFormat();
  const title = useFieldTitle();
  const columns = fieldsOf(props.table, props.block.fields);
  const total = records.data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  let body: ReactNode;
  if (records.isError)
    body = (
      <p role='alert' className='text-sm text-destructive'>
        {t(errorKey(records.error))}
      </p>
    );
  else if (records.isPending)
    body = (
      <p role='status' className='text-sm text-muted-foreground'>
        {t(ui('loading'))}
      </p>
    );
  else if (records.data.records.length === 0)
    body = (
      <p className='py-6 text-center text-sm text-muted-foreground'>
        {t(ui('empty'))}
      </p>
    );
  else
    body = (
      <div className='overflow-x-auto'>
        <table className='w-full text-sm'>
          <thead>
            <tr className='border-b text-left text-muted-foreground'>
              {columns.map((field) => (
                <th key={field.name} className='py-2 pr-3 font-medium'>
                  {title(field)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {records.data.records.map((record) => {
              const selected = props.selected === record.id;
              const select = () => props.onSelect(record.id);
              return (
                <tr
                  key={record.id}
                  aria-selected={props.selectable ? selected : undefined}
                  tabIndex={props.selectable ? 0 : undefined}
                  className={
                    !props.selectable
                      ? 'border-b last:border-0'
                      : selected
                        ? 'cursor-pointer border-b bg-primary/10 last:border-0'
                        : 'cursor-pointer border-b last:border-0 hover:bg-muted/50'
                  }
                  onClick={props.selectable ? select : undefined}
                  onKeyDown={
                    props.selectable
                      ? (event) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault();
                            select();
                          }
                        }
                      : undefined
                  }
                >
                  {columns.map((field) => (
                    <td key={field.name} className='py-2 pr-3 align-top'>
                      {format(field, record[field.name], records.data.labels)}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  return (
    <BlockCard
      title={props.block.title}
      action={
        records.isSuccess ? (
          <span className='text-sm text-muted-foreground'>
            {t(ui('count'), { count: total })}
          </span>
        ) : undefined
      }
    >
      {body}
      {pages > 1 ? (
        <div className='mt-3 flex items-center justify-end gap-2 text-sm'>
          <Button
            variant='outline'
            size='sm'
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
          >
            {t(ui('previous'))}
          </Button>
          <span>{t(ui('page'), { page, pages })}</span>
          <Button
            variant='outline'
            size='sm'
            disabled={page >= pages}
            onClick={() => setPage(page + 1)}
          >
            {t(ui('next'))}
          </Button>
        </div>
      ) : null}
    </BlockCard>
  );
}

/** A form with the block's fields that adds a record, for people who may create records in the table. */
export function FormBlock(props: {
  readonly table: TableConfig;
  readonly block: BlockConfig;
  readonly permissions?: RecordPermissions;
}): ReactElement {
  const { t } = useTranslation();
  const action = useRecordAction(props.table.name);
  const fields = editable(fieldsOf(props.table, props.block.fields));
  const form = useRecordForm(fields, action.error);
  const [created, setCreated] = useState<number>();
  const title = props.block.title ?? t(ui('formTitle'));
  if (props.permissions && !props.permissions.create)
    return (
      <BlockCard title={title}>
        <p className='text-sm text-muted-foreground'>{t(ui('formNoAccess'))}</p>
      </BlockCard>
    );
  return (
    <BlockCard title={title}>
      <form
        className='grid gap-3'
        onSubmit={(event) => {
          event.preventDefault();
          setCreated(undefined);
          if (!form.send()) return;
          action.mutate(
            { type: 'create', values: form.values },
            {
              onSuccess: (record) => {
                form.reset();
                setCreated(record?.id);
              },
            },
          );
        }}
      >
        <div className='grid gap-3 sm:grid-cols-2'>{form.controls}</div>
        {form.problem ??
          (created !== undefined ? (
            <p role='status' className='text-sm text-primary'>
              {t(ui('created'), { id: created })}
            </p>
          ) : null)}
        <div className='flex justify-end'>
          <Button type='submit' disabled={action.isPending}>
            {t(ui('add'))}
          </Button>
        </div>
      </form>
    </BlockCard>
  );
}

function EditDialog(props: {
  readonly table: TableConfig;
  readonly record: TableRecord;
  readonly fields: readonly FieldConfig[];
  readonly onClose: () => void;
}): ReactElement {
  const { t } = useTranslation();
  const action = useRecordAction(props.table.name);
  const links = useLabels(
    props.table.name,
    props.record.id,
    props.fields.some((field) => field.kind === 'link'),
  );
  const form = useRecordForm(
    props.fields,
    action.error,
    props.record,
    links.data,
  );
  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : props.onClose())}>
      <DialogContent className='max-h-[90vh] overflow-y-auto sm:max-w-xl'>
        <DialogHeader>
          <DialogTitle>
            {t(ui('editTitle'), { id: props.record.id })}
          </DialogTitle>
        </DialogHeader>
        <div className='grid gap-3'>{form.controls}</div>
        {form.problem}
        <DialogFooter>
          <Button variant='outline' onClick={props.onClose}>
            {t(ui('cancel'))}
          </Button>
          <Button
            disabled={action.isPending}
            onClick={() => {
              if (form.send())
                action.mutate(
                  { type: 'update', id: props.record.id, values: form.values },
                  { onSuccess: props.onClose },
                );
            }}
          >
            {t(ui('save'))}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function DeleteDialog(props: {
  readonly table: TableConfig;
  readonly record: TableRecord;
  readonly onClose: () => void;
  readonly onDeleted: () => void;
}): ReactElement {
  const { t } = useTranslation();
  const action = useRecordAction(props.table.name);
  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : props.onClose())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {t(ui('deleteTitle'), { id: props.record.id })}
          </DialogTitle>
          <DialogDescription>{t(ui('deleteWarning'))}</DialogDescription>
        </DialogHeader>
        {action.isError ? (
          <p role='alert' className='text-sm text-destructive'>
            {t(errorKey(action.error))}
          </p>
        ) : null}
        <DialogFooter>
          <Button variant='outline' onClick={props.onClose}>
            {t(ui('cancel'))}
          </Button>
          <Button
            variant='destructive'
            disabled={action.isPending}
            onClick={() =>
              action.mutate(
                { type: 'delete', id: props.record.id },
                {
                  onSuccess: () => {
                    props.onClose();
                    props.onDeleted();
                  },
                },
              )
            }
          >
            {t(ui('delete'))}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** The block's fields of the record selected in a table block, with edit and delete as the person's role allows. */
export function DetailsBlock(props: {
  readonly table: TableConfig;
  readonly block: BlockConfig;
  readonly permissions?: RecordPermissions;
  readonly selected?: number;
  readonly onDeleted: () => void;
}): ReactElement {
  const { t } = useTranslation();
  const record = useRecord(props.table.name, props.selected);
  const format = useFormat();
  const title = useFieldTitle();
  const [open, setOpen] = useState<'edit' | 'delete'>();
  const fields = fieldsOf(props.table, props.block.fields);
  const links = useLabels(
    props.table.name,
    props.selected,
    fields.some((field) => field.kind === 'link'),
  );
  const changeable = editable(fields);
  let body: ReactNode;
  if (props.selected === undefined)
    body = (
      <p className='text-sm text-muted-foreground'>{t(ui('selectRecord'))}</p>
    );
  else if (record.isError)
    body = (
      <p role='alert' className='text-sm text-destructive'>
        {t(errorKey(record.error))}
      </p>
    );
  else if (record.isPending)
    body = (
      <p role='status' className='text-sm text-muted-foreground'>
        {t(ui('loading'))}
      </p>
    );
  else
    body = (
      <dl className='grid gap-x-6 gap-y-3 sm:grid-cols-2'>
        {fields.map((field) => (
          <div key={field.name} className='min-w-0'>
            <dt className='text-xs text-muted-foreground'>{title(field)}</dt>
            <dd className='text-sm break-words whitespace-pre-wrap'>
              {format(field, record.data[field.name], links.data)}
            </dd>
          </div>
        ))}
      </dl>
    );
  const current = props.selected === undefined ? undefined : record.data;
  return (
    <BlockCard
      title={props.block.title ?? t(ui('detailsTitle'))}
      action={
        current ? (
          <div className='flex gap-1'>
            {props.permissions?.edit && changeable.length ? (
              <Button
                size='sm'
                variant='outline'
                onClick={() => setOpen('edit')}
              >
                <Pencil data-icon='inline-start' />
                {t(ui('edit'))}
              </Button>
            ) : null}
            {props.permissions?.delete ? (
              <Button
                size='sm'
                variant='outline'
                onClick={() => setOpen('delete')}
              >
                <Trash2 data-icon='inline-start' />
                {t(ui('delete'))}
              </Button>
            ) : null}
          </div>
        ) : undefined
      }
    >
      {body}
      {open === 'edit' && current ? (
        <EditDialog
          table={props.table}
          record={current}
          fields={changeable}
          onClose={() => setOpen(undefined)}
        />
      ) : null}
      {open === 'delete' && current ? (
        <DeleteDialog
          table={props.table}
          record={current}
          onClose={() => setOpen(undefined)}
          onDeleted={props.onDeleted}
        />
      ) : null}
    </BlockCard>
  );
}

/** An external column as a cell shows it: \`json\` and the other kinds as text. */
function asField(field: ExternalFieldConfig): FieldConfig {
  return {
    name: field.name,
    kind: field.kind === 'json' ? 'longText' : field.kind,
    title: field.title,
    required: false,
  };
}

/**
 * The records of an external table, read only, in the order of its primary key. With \`via\` and \`match\`, only those
 * whose \`via\` field equals the \`match\` field of the record selected in a table block.
 */
export function ExternalBlock(props: {
  readonly table: TableConfig;
  readonly block: BlockConfig;
  readonly selected?: number;
}): ReactElement {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const external: ExternalTableConfig | undefined =
    EXTERNAL_TABLES[props.block.external ?? ''];
  const { via, match } = props.block;
  const filtered = via !== undefined && match !== undefined;
  const record = useRecord(
    props.table.name,
    filtered ? props.selected : undefined,
  );
  const value = filtered ? record.data?.[match] : undefined;
  // A selected record without a value to compare has no external records.
  const nothing =
    filtered && record.isSuccess && (value === null || value === undefined);
  const records = useExternalRecords(
    external?.name ?? '',
    page,
    filtered ? { by: via, value } : undefined,
  );
  const format = useFormat();
  const byName = new Map(
    (external?.fields ?? []).map((field) => [field.name, field]),
  );
  const columns = props.block.fields.flatMap((name) => {
    const field = byName.get(name);
    return field ? [asField(field)] : [];
  });
  let body: ReactNode;
  if (filtered && props.selected === undefined)
    body = (
      <p className='py-6 text-center text-sm text-muted-foreground'>
        {t(ui('externalSelect'))}
      </p>
    );
  else if (records.isError || record.isError)
    body = (
      <p role='alert' className='text-sm text-destructive'>
        {t(errorKey(records.error ?? record.error))}
      </p>
    );
  else if (!nothing && !records.isSuccess)
    body = (
      <p role='status' className='text-sm text-muted-foreground'>
        {t(ui('loading'))}
      </p>
    );
  else if (nothing || !records.data || records.data.records.length === 0)
    body = (
      <p className='py-6 text-center text-sm text-muted-foreground'>
        {t(ui('empty'))}
      </p>
    );
  else
    body = (
      <div className='overflow-x-auto'>
        <table className='w-full text-sm'>
          <thead>
            <tr className='border-b text-left text-muted-foreground'>
              {columns.map((field) => (
                <th key={field.name} className='py-2 pr-3 font-medium'>
                  {field.title}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {records.data.records.map((row) => (
              <tr
                key={JSON.stringify(
                  external?.key.length
                    ? external.key.map((column) => row[column])
                    : row,
                )}
                className='border-b last:border-0'
              >
                {columns.map((field) => (
                  <td key={field.name} className='py-2 pr-3 align-top'>
                    {format(field, row[field.name])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  return (
    <BlockCard title={props.block.title ?? external?.title}>
      {body}
      {page > 1 || records.data?.more ? (
        <div className='mt-3 flex items-center justify-end gap-2 text-sm'>
          <Button
            variant='outline'
            size='sm'
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
          >
            {t(ui('previous'))}
          </Button>
          <Button
            variant='outline'
            size='sm'
            disabled={!records.data?.more}
            onClick={() => setPage(page + 1)}
          >
            {t(ui('next'))}
          </Button>
        </div>
      ) : null}
    </BlockCard>
  );
}
`,
  'page.tsx': `/**
 * An exported page: its title and description, and its blocks in order. A details block shows the row selected in
 * a table block, and an external block may list the external records that belong to it.
 *
 * Exported from the visual builder; the application owns this file from now on.
 */
import { useState, type ReactElement } from 'react';

import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';

import { useRecords } from './api.js';
import {
  DetailsBlock,
  ExternalBlock,
  FormBlock,
  TableBlock,
} from './blocks.js';
import type { PageConfig } from './config.js';

export function ExportedPage(props: {
  readonly page: PageConfig;
}): ReactElement {
  const { page } = props;
  const [selected, setSelected] = useState<number>();
  // The first page of records also says what the person may do, which the form and details blocks follow.
  const permissions = useRecords(page.table.name, 1).data?.permissions;
  // A details block, or an external block listing the records of the selected one, follows the selected row.
  const selectable = page.blocks.some(
    (block) =>
      block.kind === 'details' ||
      (block.kind === 'external' && block.via !== undefined),
  );
  return (
    <PageContainer>
      <PageHeader title={page.title} description={page.description} />
      <div className='flex flex-col gap-4'>
        {page.blocks.map((block, index) => {
          const key = String(index) + block.kind;
          if (block.kind === 'table')
            return (
              <TableBlock
                key={key}
                table={page.table}
                block={block}
                selectable={selectable}
                selected={selected}
                onSelect={setSelected}
              />
            );
          if (block.kind === 'external')
            return (
              <ExternalBlock
                // Another selected record starts its list again from the first page.
                key={block.via === undefined ? key : key + String(selected)}
                table={page.table}
                block={block}
                selected={selected}
              />
            );
          if (block.kind === 'form')
            return (
              <FormBlock
                key={key}
                table={page.table}
                block={block}
                permissions={permissions}
              />
            );
          return (
            <DetailsBlock
              key={key}
              table={page.table}
              block={block}
              permissions={permissions}
              selected={selected}
              onDeleted={() => setSelected(undefined)}
            />
          );
        })}
      </div>
    </PageContainer>
  );
}
`,
};
