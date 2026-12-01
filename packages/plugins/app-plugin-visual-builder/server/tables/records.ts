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
  MAX_LINK_OPTIONS,
  MAX_LONG_TEXT_LENGTH,
  type BuilderRecord,
  type LinkOption,
  type RecordFilter,
  type RecordLabels,
  type RecordValue,
  type RecordValues,
} from '../../shared/data.js';
import {
  labelFieldOf,
  linkColumnOf,
  type FieldView,
  type TableView,
} from '../../shared/tables.js';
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
    case 'link':
      return Number.isSafeInteger(value) && (value as number) > 0
        ? undefined
        : 'Expected the id of a record.';
    case 'system':
      return 'This field is filled automatically.';
  }
}

/** The attribute a field is stored under: a link's column, or the field itself. */
function columnOf(field: FieldView): string {
  return field.kind === 'link' ? linkColumnOf(field.name) : field.name;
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
  if (
    (kind === 'decimal' || kind === 'integer' || kind === 'link') &&
    typeof value === 'string'
  )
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

/** The text a record is shown by where a link points to it: its label field, or nothing. */
function labelOf(table: TableView, row: Record<string, unknown>): string {
  const field = labelFieldOf(table);
  const value = field === undefined ? undefined : row[field];
  return typeof value === 'string' && value.trim() !== ''
    ? value
    : `#${Number(row.id)}`;
}

export class VisualBuilderRecords {
  public constructor(
    private readonly tables: VisualBuilderTables,
    private readonly connection: () => DatabaseConnection,
  ) {}

  /** One page of the table's records, newest first, of those whose fields equal what `filter` names. */
  public async list(
    name: string,
    page: {
      readonly page: number;
      readonly pageSize: number;
      readonly filter?: RecordFilter;
    },
  ): Promise<RecordPage> {
    const table = await this.tables.get(name);
    const repository = this.connection().repository(table.collection);
    const where = this.where(table, page.filter ?? {});
    const [total, rows] = await Promise.all([
      repository.count(where === undefined ? {} : { filter: where as never }),
      repository.findMany({
        ...(where === undefined ? {} : { filter: where as never }),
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
    await this.checkReferences(table, values);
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
    await this.checkReferences(table, values, id);
    const { record } = await this.connection()
      .repository(table.collection)
      .updateOne({
        filter: { id } as never,
        values: { ...data, updatedAt: new Date() } as never,
      });
    return this.answer(table, record);
  }

  /** Deletes a record that no other record links to. */
  public async delete(name: string, id: number): Promise<void> {
    const table = await this.tables.get(name);
    await this.find(table, id);
    const linked: string[] = [];
    for (const link of await this.tables.linksTo(name)) {
      const source = await this.tables.get(link.table);
      const count = await this.connection()
        .repository(source.collection)
        .count({ filter: { [linkColumnOf(link.field)]: id } as never });
      // A record that links to itself does not keep itself from being deleted.
      const own =
        link.table === name &&
        Number((await this.find(table, id))[linkColumnOf(link.field)]) === id
          ? 1
          : 0;
      if (count > own) linked.push(`${source.title} (${count - own})`);
    }
    if (linked.length)
      throw new ApiError({
        status: 'FAILED_PRECONDITION',
        reason: 'RECORD_LINKED',
        domain,
        message: `Other records link to record ${id} of "${name}": ${linked.join(', ')}.`,
        metadata: { linked: linked.join(', ') },
      });
    await this.connection()
      .repository(table.collection)
      .deleteOne({ filter: { id } as never });
  }

  /**
   * The labels of the records `records` link to, by link field and id, for the link fields whose target `mayRead`
   * allows.
   */
  public async labels(
    table: TableView,
    records: readonly BuilderRecord[],
    mayRead: (table: string) => Promise<boolean>,
  ): Promise<RecordLabels> {
    const labels: Record<string, Record<string, string>> = {};
    for (const field of table.fields) {
      if (field.kind !== 'link' || !field.target) continue;
      const ids = [
        ...new Set(
          records.flatMap((record) => {
            const value = record[field.name];
            return typeof value === 'number' ? [value] : [];
          }),
        ),
      ];
      if (!ids.length || !(await mayRead(field.target))) continue;
      const target = await this.tables.get(field.target);
      const rows = await this.connection()
        .repository(target.collection)
        .findMany({
          filter: (filter) =>
            filter.or(ids.map((id) => filter.number('id').eq(id))),
        });
      labels[field.name] = Object.fromEntries(
        rows.map((row) => [String(Number(row.id)), labelOf(target, row)]),
      );
    }
    return labels;
  }

  /** The records a link to `name` may choose, by label: those whose label contains `search`, or the newest. */
  public async options(name: string, search?: string): Promise<LinkOption[]> {
    const table = await this.tables.get(name);
    const label = labelFieldOf(table);
    const rows = await this.connection()
      .repository(table.collection)
      .findMany({
        ...(search && label
          ? {
              filter: (filter) =>
                filter.or([
                  filter.string(label).includes(search),
                  ...(/^\d+$/.test(search)
                    ? [filter.number('id').eq(Number(search))]
                    : []),
                ]),
            }
          : search && /^\d+$/.test(search)
            ? { filter: { id: Number(search) } as never }
            : {}),
        sort: (sort) =>
          label ? sort.field(label).asc() : sort.field('id').desc(),
        limit: MAX_LINK_OPTIONS,
      });
    return rows.map((row) => ({
      id: Number(row.id),
      label: labelOf(table, row),
    }));
  }

  /** The database filter of `filter`, after checking it names fields of the table with values that fit them. */
  private where(
    table: TableView,
    filter: RecordFilter,
  ): Record<string, unknown> | undefined {
    const fields = new Map(table.fields.map((field) => [field.name, field]));
    const violations: Violation[] = [];
    const where: Record<string, unknown> = {};
    for (const [name, value] of Object.entries(filter)) {
      const field = fields.get(name);
      const problem =
        !field || field.kind === 'system'
          ? 'The table has no such field.'
          : value === null
            ? undefined
            : problemOf(field, value);
      if (problem || !field)
        violations.push({ field: name, description: problem ?? '' });
      else where[columnOf(field)] = stored(field, value);
    }
    if (violations.length)
      throw new ApiError({
        status: 'INVALID_ARGUMENT',
        reason: 'INVALID_INPUT',
        domain,
        message: 'The filter does not fit the table’s fields.',
        fieldViolations: violations.map(({ field, description }) => ({
          field: `filter.${field}`,
          description,
        })),
      });
    return Object.keys(where).length ? where : undefined;
  }

  /** Checks the records the links name exist, and that unique fields hold a value no other record holds. */
  private async checkReferences(
    table: TableView,
    values: RecordValues,
    id?: number,
  ): Promise<void> {
    const violations: Violation[] = [];
    for (const field of table.fields) {
      const value = values[field.name];
      if (value === undefined || value === null) continue;
      if (field.kind === 'link' && field.target) {
        const target = await this.tables.get(field.target);
        const found = await this.connection()
          .repository(target.collection)
          .count({ filter: { id: value } as never });
        if (!found)
          violations.push({
            field: field.name,
            description: `The table "${field.target}" has no record ${String(value)}.`,
          });
      } else if (field.unique) {
        const holders = await this.connection()
          .repository(table.collection)
          .findMany({
            filter: { [field.name]: stored(field, value) } as never,
            limit: 2,
          });
        const repeated = holders.some((row) => Number(row.id) !== id);
        if (repeated)
          violations.push({
            field: field.name,
            description: 'Another record already holds this value.',
          });
      }
    }
    if (violations.length) throw invalidValues(violations);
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
        else data[columnOf(field)] = null;
        continue;
      }
      const problem = problemOf(field, value);
      if (problem) violations.push({ field: name, description: problem });
      else if (field.required && field.kind === 'text' && value === '')
        violations.push({ field: name, description: 'A value is required.' });
      else data[columnOf(field)] = stored(field, value);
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
      record[field.name] = answered(
        fields.get(field.name),
        row[columnOf(field)],
      );
    return record as unknown as BuilderRecord;
  }
}
