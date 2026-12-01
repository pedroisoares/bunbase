/**
 * The builder's documents, stored in `visualBuilderDocuments`. A document is checked against its table when it is
 * saved: the table exists and every placeholder names one of its fields, a field of a record one of its link fields
 * links to (`{{link.field}}`), or `today`. The table may change later; a
 * placeholder whose field is gone then prints nothing.
 */
import { ApiError } from '@nocobase/app-server/router';
import type { DatabaseConnection } from '@nocobase/db';

import { VISUAL_BUILDER_NAMESPACE } from '../../shared/access.js';
import {
  DOCUMENTS_COLLECTION,
  MAX_TABLE_DOCUMENTS,
  TODAY,
  placeholdersOf,
  type DocumentInput,
  type DocumentPatch,
  type DocumentView,
} from '../../shared/documents.js';
import { placeholderProblem } from '../../shared/rules.js';
import type { TableView } from '../../shared/tables.js';
import { linkedTables } from '../rules/service.js';
import type { VisualBuilderTables } from '../tables/service.js';

const domain = VISUAL_BUILDER_NAMESPACE;

interface Violation {
  readonly field: string;
  readonly description: string;
}

function documentNotFound(name: string): ApiError {
  return new ApiError({
    status: 'NOT_FOUND',
    reason: 'DOCUMENT_NOT_FOUND',
    domain,
    message: `The builder has no document "${name}".`,
  });
}

function invalidDocument(violations: readonly Violation[]): ApiError {
  return new ApiError({
    status: 'INVALID_ARGUMENT',
    reason: 'INVALID_INPUT',
    domain,
    message: 'The document does not fit its table.',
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

/**
 * The placeholders of `body` that name no field of `table` that a document can print, nor one of a record its link
 * fields link to, read from `linked`.
 */
export function documentViolations(
  table: TableView,
  body: string,
  linked: (table: string) => TableView | undefined = () => undefined,
): Violation[] {
  return [...new Set(placeholdersOf(body))].flatMap((name) => {
    const problem = placeholderProblem(table, name, linked, [TODAY]);
    return problem ? [{ field: 'body', description: problem }] : [];
  });
}

export class VisualBuilderDocuments {
  public constructor(
    private readonly tables: VisualBuilderTables,
    private readonly connection: () => DatabaseConnection,
  ) {}

  /** Every document, or those of `table`, by title. */
  public async list(table?: string): Promise<DocumentView[]> {
    const rows = await this.repository().findMany(
      table === undefined ? {} : { filter: { builderTable: table } as never },
    );
    return rows
      .map((row) => this.view(row))
      .sort((a, b) => a.title.localeCompare(b.title));
  }

  public async get(name: string): Promise<DocumentView> {
    const row = await this.find(name);
    if (!row) throw documentNotFound(name);
    return this.view(row);
  }

  public async create(input: DocumentInput): Promise<DocumentView> {
    if (await this.find(input.name))
      throw new ApiError({
        status: 'ALREADY_EXISTS',
        reason: 'DOCUMENT_EXISTS',
        domain,
        message: `The builder already has a document "${input.name}".`,
      });
    await this.check(input.table, input.body);
    const count = await this.repository().count({
      filter: { builderTable: input.table } as never,
    });
    if (count >= MAX_TABLE_DOCUMENTS)
      throw invalidDocument([
        {
          field: 'table',
          description: `A table has at most ${MAX_TABLE_DOCUMENTS} documents.`,
        },
      ]);
    const now = new Date();
    const { record } = await this.repository().createOne({
      values: {
        name: input.name,
        title: input.title,
        builderTable: input.table,
        body: input.body,
        createdAt: now,
        updatedAt: now,
      } as never,
    });
    return this.view(record);
  }

  public async update(
    name: string,
    patch: DocumentPatch,
  ): Promise<DocumentView> {
    const current = await this.get(name);
    if (patch.body !== undefined) await this.check(current.table, patch.body);
    const values: Record<string, unknown> = { updatedAt: new Date() };
    if (patch.title !== undefined) values.title = patch.title;
    if (patch.body !== undefined) values.body = patch.body;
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

  /** Deletes the documents of a table that was dropped. */
  public async deleteTable(table: string): Promise<void> {
    await this.repository().deleteMany({
      filter: { builderTable: table } as never,
    });
  }

  private async check(tableName: string, body: string): Promise<void> {
    const table = await this.tables.get(tableName).catch((error: unknown) => {
      if (error instanceof ApiError && error.reason === 'TABLE_NOT_FOUND')
        throw invalidDocument([
          {
            field: 'table',
            description: `The builder has no table "${tableName}".`,
          },
        ]);
      throw error;
    });
    const violations = documentViolations(
      table,
      body,
      await linkedTables(table, (name) =>
        this.tables.get(name).catch(() => undefined),
      ),
    );
    if (violations.length) throw invalidDocument(violations);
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
    return this.connection().repository(DOCUMENTS_COLLECTION);
  }

  private view(row: Record<string, unknown>): DocumentView {
    return {
      name: String(row.name),
      title: String(row.title),
      table: String(row.builderTable),
      body: String(row.body),
      createdAt: instant(row.createdAt),
      updatedAt: instant(row.updatedAt),
    };
  }
}
