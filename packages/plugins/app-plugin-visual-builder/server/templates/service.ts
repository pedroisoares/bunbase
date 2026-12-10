/**
 * The builder's record templates, stored in `visualBuilderTemplates`. A template is checked against its table when it
 * is saved: the table exists, and every value fits a field a template may fill in. The table may change later; a value
 * whose field is gone, or no longer fits, is left out when the template is read.
 */
import { ApiError } from '@nocobase/app-server/router';
import type { DatabaseConnection } from '@nocobase/db';

import { VISUAL_BUILDER_NAMESPACE } from '../../shared/access.js';
import type { RecordValue, RecordValues } from '../../shared/data.js';
import type { TableView } from '../../shared/tables.js';
import {
  MAX_TABLE_TEMPLATES,
  TEMPLATES_COLLECTION,
  templateFields,
  type TemplateInput,
  type TemplatePatch,
  type TemplateView,
} from '../../shared/templates.js';
import { problemOf, type Violation } from '../tables/records.js';
import type { VisualBuilderTables } from '../tables/service.js';

const domain = VISUAL_BUILDER_NAMESPACE;

function templateNotFound(name: string): ApiError {
  return new ApiError({
    status: 'NOT_FOUND',
    reason: 'TEMPLATE_NOT_FOUND',
    domain,
    message: `The builder has no template "${name}".`,
  });
}

function invalidTemplate(violations: readonly Violation[]): ApiError {
  return new ApiError({
    status: 'INVALID_ARGUMENT',
    reason: 'INVALID_INPUT',
    domain,
    message: 'The template does not fit its table.',
    fieldViolations: violations.map(({ field, description }) => ({
      field,
      description,
    })),
  });
}

function instant(value: unknown): string {
  return value instanceof Date
    ? value.toISOString()
    : new Date(String(value)).toISOString();
}

/** The values of a template that do not fit a field of `table` a template may fill in, as violations. */
export function templateViolations(
  table: TableView,
  values: RecordValues,
): Violation[] {
  const fields = new Map(
    templateFields(table.fields).map((field) => [field.name, field]),
  );
  return Object.entries(values).flatMap(([name, value]) => {
    const field = fields.get(name);
    const problem = !field
      ? 'A template cannot fill in this field.'
      : value === null
        ? 'A template leaves a field empty by not naming it.'
        : problemOf(field, value);
    return problem ? [{ field: `values.${name}`, description: problem }] : [];
  });
}

/** The values of a stored template that still fit its table as it is now. */
export function currentValues(
  table: TableView,
  values: RecordValues,
): RecordValues {
  const fields = new Map(
    templateFields(table.fields).map((field) => [field.name, field]),
  );
  const current: Record<string, RecordValue> = {};
  for (const [name, value] of Object.entries(values)) {
    const field = fields.get(name);
    if (field && value !== null && !problemOf(field, value))
      current[name] = value;
  }
  return current;
}

export class VisualBuilderTemplates {
  public constructor(
    private readonly tables: VisualBuilderTables,
    private readonly connection: () => DatabaseConnection,
  ) {}

  /** Every template, or those of `table`, by title. */
  public async list(table?: string): Promise<TemplateView[]> {
    const rows = await this.repository().findMany(
      table === undefined ? {} : { filter: { builderTable: table } as never },
    );
    return rows
      .map((row) => this.view(row))
      .sort((a, b) => a.title.localeCompare(b.title));
  }

  public async get(name: string): Promise<TemplateView> {
    const row = await this.find(name);
    if (!row) throw templateNotFound(name);
    return this.view(row);
  }

  public async create(input: TemplateInput): Promise<TemplateView> {
    if (await this.find(input.name))
      throw new ApiError({
        status: 'ALREADY_EXISTS',
        reason: 'TEMPLATE_EXISTS',
        domain,
        message: `The builder already has a template "${input.name}".`,
      });
    await this.check(input.table, input.values);
    const count = await this.repository().count({
      filter: { builderTable: input.table } as never,
    });
    if (count >= MAX_TABLE_TEMPLATES)
      throw invalidTemplate([
        {
          field: 'table',
          description: `A table has at most ${MAX_TABLE_TEMPLATES} templates.`,
        },
      ]);
    const now = new Date();
    const { record } = await this.repository().createOne({
      values: {
        name: input.name,
        title: input.title,
        builderTable: input.table,
        values: input.values,
        createdAt: now,
        updatedAt: now,
      } as never,
    });
    return this.view(record);
  }

  public async update(
    name: string,
    patch: TemplatePatch,
  ): Promise<TemplateView> {
    const current = await this.get(name);
    if (patch.values !== undefined)
      await this.check(current.table, patch.values);
    const values: Record<string, unknown> = { updatedAt: new Date() };
    if (patch.title !== undefined) values.title = patch.title;
    if (patch.values !== undefined) values.values = patch.values;
    const { record } = await this.repository().updateOne({
      filter: { name } as never,
      values: values as never,
    });
    return this.view(record);
  }

  public async delete(name: string): Promise<void> {
    await this.get(name);
    await this.repository().deleteOne({ filter: { name } as never });
  }

  /** Deletes the templates of a table that was dropped. */
  public async deleteTable(table: string): Promise<void> {
    await this.repository().deleteMany({
      filter: { builderTable: table } as never,
    });
  }

  private async check(tableName: string, values: RecordValues): Promise<void> {
    const table = await this.tables.get(tableName).catch((error: unknown) => {
      if (error instanceof ApiError && error.reason === 'TABLE_NOT_FOUND')
        throw invalidTemplate([
          {
            field: 'table',
            description: `The builder has no table "${tableName}".`,
          },
        ]);
      throw error;
    });
    const violations = templateViolations(table, values);
    if (violations.length) throw invalidTemplate(violations);
  }

  private async find(
    name: string,
  ): Promise<Record<string, unknown> | undefined> {
    return (
      (await this.repository().findOne({ filter: { name } as never })) ??
      undefined
    );
  }

  private repository() {
    return this.connection().repository(TEMPLATES_COLLECTION);
  }

  private view(row: Record<string, unknown>): TemplateView {
    const values =
      typeof row.values === 'string'
        ? (JSON.parse(row.values) as RecordValues)
        : ((row.values ?? {}) as RecordValues);
    return {
      name: String(row.name),
      title: String(row.title),
      table: String(row.builderTable),
      values,
      createdAt: instant(row.createdAt),
      updatedAt: instant(row.updatedAt),
    };
  }
}
