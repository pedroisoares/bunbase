/**
 * The records of the builder's tables. Every value a person sends is checked against the table's fields as they are
 * now (kind, whether it is required, its choices) before it reaches the database, and the fields every table has
 * (`id`, `createdAt`, `updatedAt`) are filled by the server and never accepted. Who may read or change a table's
 * records is decided by the routes, per table; this service assumes the caller may.
 */
import { ApiError } from '@nocobase/app-server/router';
import type { DatabaseConnection } from '@nocobase/db';

import { VISUAL_BUILDER_NAMESPACE } from '../../shared/access.js';
import {
  MAX_DECIMAL,
  MAX_LONG_TEXT_LENGTH,
  type BuilderRecord,
  type RecordValue,
  type RecordValues,
} from '../../shared/data.js';
import type { FieldView, TableView } from '../../shared/tables.js';
import type { VisualBuilderTables } from './service.js';

const domain = VISUAL_BUILDER_NAMESPACE;

const DATE = /^\d{4}-\d{2}-\d{2}$/;

interface Violation {
  readonly field: string;
  readonly description: string;
}

function invalidValues(violations: readonly Violation[]): ApiError {
  return new ApiError({
    status: 'INVALID_ARGUMENT',
    reason: 'INVALID_INPUT',
    domain,
    message: 'Some values do not fit the table’s fields.',
    fieldViolations: violations.map(({ field, description }) => ({
      field: `values.${field}`,
      description,
    })),
  });
}

function recordNotFound(table: string, id: number): ApiError {
  return new ApiError({
    status: 'NOT_FOUND',
    reason: 'RECORD_NOT_FOUND',
    domain,
    message: `The builder table "${table}" has no record ${id}.`,
  });
}

function isRealDate(value: string): boolean {
  if (!DATE.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return (
    !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}

/** Why `value` does not fit `field`, or undefined when it does; `null` is judged by the caller. */
export function problemOf(
  field: FieldView,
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
        : `Expected text of at most ${MAX_LONG_TEXT_LENGTH} characters.`;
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
        /^\d{4}-\d{2}-\d{2}T/.test(value) &&
        !Number.isNaN(Date.parse(value))
        ? undefined
        : 'Expected an instant in ISO 8601.';
    case 'choice':
      return typeof value === 'string' && field.choices?.includes(value)
        ? undefined
        : `Expected one of: ${(field.choices ?? []).join(', ')}.`;
    case 'system':
      return 'This field is filled automatically.';
  }
}

/** The value as the database takes it: an instant as a `Date`, text trimmed of nothing. */
function stored(field: FieldView, value: RecordValue): unknown {
  if (value === null) return null;
  if (field.kind === 'datetime') return new Date(value as string);
  return value;
}

/** A stored value as the API answers it. */
function answered(field: FieldView | undefined, value: unknown): RecordValue {
  if (value === null || value === undefined) return null;
  const kind = field?.kind;
  if (value instanceof Date)
    return kind === 'date'
      ? value.toISOString().slice(0, 10)
      : value.toISOString();
  if (typeof value === 'bigint') return Number(value);
  if ((kind === 'decimal' || kind === 'integer') && typeof value === 'string')
    return Number(value);
  if (kind === 'boolean' && typeof value === 'number') return value !== 0;
  if (kind === 'datetime' && typeof value === 'string')
    return new Date(value).toISOString();
  if (
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean'
  )
    return value;
  return JSON.stringify(value);
}

export interface RecordPage {
  readonly records: BuilderRecord[];
  readonly total: number;
}

export class VisualBuilderRecords {
  public constructor(
    private readonly tables: VisualBuilderTables,
    private readonly connection: () => DatabaseConnection,
  ) {}

  /** One page of the table's records, newest first. */
  public async list(
    name: string,
    page: { readonly page: number; readonly pageSize: number },
  ): Promise<RecordPage> {
    const table = await this.tables.get(name);
    const repository = this.connection().repository(table.collection);
    const [total, rows] = await Promise.all([
      repository.count(),
      repository.findMany({
        sort: (sort) => sort.field('id').desc(),
        limit: page.pageSize,
        offset: (page.page - 1) * page.pageSize,
      }),
    ]);
    return {
      total,
      records: rows.map((row) => this.answer(table, row)),
    };
  }

  public async get(name: string, id: number): Promise<BuilderRecord> {
    const table = await this.tables.get(name);
    return this.answer(table, await this.find(table, id));
  }

  /** Creates a record; every required field needs a value, and the others default to nothing. */
  public async create(
    name: string,
    values: RecordValues,
  ): Promise<BuilderRecord> {
    const table = await this.tables.get(name);
    const data = this.checked(table, values, 'create');
    const { record } = await this.connection()
      .repository(table.collection)
      .createOne({ values: data as never });
    return this.answer(table, record);
  }

  /** Changes the fields `values` names and leaves the others as they are. */
  public async update(
    name: string,
    id: number,
    values: RecordValues,
  ): Promise<BuilderRecord> {
    const table = await this.tables.get(name);
    await this.find(table, id);
    const data = this.checked(table, values, 'update');
    const { record } = await this.connection()
      .repository(table.collection)
      .updateOne({
        filter: { id } as never,
        values: { ...data, updatedAt: new Date() } as never,
      });
    return this.answer(table, record);
  }

  public async delete(name: string, id: number): Promise<void> {
    const table = await this.tables.get(name);
    await this.find(table, id);
    await this.connection()
      .repository(table.collection)
      .deleteOne({ filter: { id } as never });
  }

  private async find(
    table: TableView,
    id: number,
  ): Promise<Record<string, unknown>> {
    const row = await this.connection()
      .repository(table.collection)
      .findOne({ filter: { id } as never });
    if (!row) throw recordNotFound(table.name, id);
    return row;
  }

  /** The values as the database takes them, or every reason they do not fit. */
  private checked(
    table: TableView,
    values: RecordValues,
    mode: 'create' | 'update',
  ): Record<string, unknown> {
    const fields = new Map(table.fields.map((field) => [field.name, field]));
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
      if (field.kind === 'system') {
        violations.push({
          field: name,
          description: 'This field is filled automatically.',
        });
        continue;
      }
      if (value === null) {
        if (field.required)
          violations.push({ field: name, description: 'A value is required.' });
        else data[name] = null;
        continue;
      }
      const problem = problemOf(field, value);
      if (problem) violations.push({ field: name, description: problem });
      else if (field.required && field.kind === 'text' && value === '')
        violations.push({ field: name, description: 'A value is required.' });
      else data[name] = stored(field, value);
    }
    if (mode === 'create')
      for (const field of table.fields)
        if (
          field.kind !== 'system' &&
          field.required &&
          !(field.name in values)
        )
          violations.push({
            field: field.name,
            description: 'A value is required.',
          });
    if (violations.length) throw invalidValues(violations);
    if (mode === 'create') {
      const now = new Date();
      data.createdAt = now;
      data.updatedAt = now;
    }
    return data;
  }

  private answer(
    table: TableView,
    row: Record<string, unknown>,
  ): BuilderRecord {
    const fields = new Map(table.fields.map((field) => [field.name, field]));
    const record: Record<string, RecordValue> = {};
    for (const field of table.fields)
      record[field.name] = answered(fields.get(field.name), row[field.name]);
    return record as unknown as BuilderRecord;
  }
}
