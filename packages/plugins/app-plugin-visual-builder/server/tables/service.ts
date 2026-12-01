/**
 * The builder's tables on the application's default database connection. Every change goes through the database
 * builder's operation plan, so it can be previewed (`preview`) exactly as it will run (`apply`), and the plan only
 * ever names collections with the builder prefix: the builder cannot reach a table the application's code owns.
 */
import type {
  BuilderResult,
  CollectionDefinition,
  CollectionOperation,
  DatabaseConnection,
  FieldDefinition,
  RelationFieldDefinition,
} from '@nocobase/db';
import { ApiError } from '@nocobase/app-server/router';

import { VISUAL_BUILDER_NAMESPACE } from '../../shared/access.js';
import {
  BUILDER_TABLE_PREFIX,
  SYSTEM_FIELDS,
  collectionNameOf,
  tableNameFromCollection,
  type ChangePreview,
  type FieldInput,
  type FieldKind,
  type FieldView,
  type TableChange,
  type TableSummary,
  type TableView,
  type TitlesPatch,
} from '../../shared/tables.js';

const domain = VISUAL_BUILDER_NAMESPACE;

type AnyFieldDefinition = FieldDefinition | RelationFieldDefinition;

/** The database type of each field kind. */
export function definitionOf(
  field: FieldInput,
  required: boolean,
): FieldDefinition {
  const base = {
    name: field.name,
    title: field.title,
    ...(field.description ? { description: field.description } : {}),
    nullable: !required,
  };
  switch (field.kind) {
    case 'text':
      return { ...base, type: 'string', length: 255 };
    case 'longText':
      return { ...base, type: 'text' };
    case 'integer':
      return { ...base, type: 'integer' };
    case 'decimal':
      return { ...base, type: 'decimal', precision: 14, scale: 2 };
    case 'boolean':
      return { ...base, type: 'boolean' };
    case 'date':
      return { ...base, type: 'date' };
    case 'datetime':
      return { ...base, type: 'datetimeTz' };
    case 'choice':
      return {
        ...base,
        type: 'enum',
        length: 64,
        values: [...(field.choices ?? [])],
      };
  }
}

/** The field kind a stored field reads back as; undefined for a type the builder does not offer. */
function kindOf(field: AnyFieldDefinition): FieldKind | undefined {
  switch (field.type) {
    case 'string':
      return 'text';
    case 'text':
      return 'longText';
    case 'integer':
    case 'bigInt':
      return 'integer';
    case 'decimal':
    case 'float':
    case 'double':
      return 'decimal';
    case 'boolean':
      return 'boolean';
    case 'date':
      return 'date';
    case 'datetime':
    case 'datetimeTz':
      return 'datetime';
    case 'enum':
      return 'choice';
    default:
      return undefined;
  }
}

function tableNotFound(name: string): ApiError {
  return new ApiError({
    status: 'NOT_FOUND',
    reason: 'TABLE_NOT_FOUND',
    domain,
    message: `The builder has no table "${name}".`,
  });
}

function fieldNotFound(table: string, field: string): ApiError {
  return new ApiError({
    status: 'NOT_FOUND',
    reason: 'FIELD_NOT_FOUND',
    domain,
    message: `The builder table "${table}" has no field "${field}".`,
  });
}

export class VisualBuilderTables {
  public constructor(private readonly connection: () => DatabaseConnection) {}

  /** Every builder table, by title. */
  public async list(): Promise<TableSummary[]> {
    const connection = this.connection();
    const tables: TableSummary[] = [];
    let cursor: string | undefined;
    do {
      const page = await connection.collections.list({
        limit: 100,
        tableNamePrefixes: [BUILDER_TABLE_PREFIX],
        kinds: ['table'],
        ...(cursor === undefined ? {} : { cursor }),
      });
      for (const item of page.items) {
        const name = tableNameFromCollection(item.name);
        if (name === undefined) continue;
        tables.push({
          name,
          collection: item.name,
          tableName: item.tableName,
          title: item.title ?? name,
          ...(item.description ? { description: item.description } : {}),
        });
      }
      cursor = page.nextCursor;
    } while (cursor !== undefined);
    return tables.sort((a, b) => a.title.localeCompare(b.title));
  }

  /** One builder table with its fields, in the order they were created. */
  public async get(name: string): Promise<TableView> {
    const definition = await this.definition(name);
    if (!definition) throw tableNotFound(name);
    return this.view(name, definition);
  }

  /** What `change` would do, without doing it. */
  public async preview(change: TableChange): Promise<ChangePreview> {
    const operations = await this.plan(change);
    const result = await this.connection().builder.apply(operations, {
      dryRun: true,
      previewSql: true,
    });
    return {
      ...summarize(result),
      ...(change.type === 'dropTable' || change.type === 'dropField'
        ? { affectedRecords: await this.count(change.table) }
        : {}),
    };
  }

  /**
   * Makes `change`. A change that deletes data (dropping a table or a field) is made only when `confirm` repeats the
   * name of what it drops, so that a request cannot drop something by mistake.
   */
  public async apply(
    change: TableChange,
    confirm?: string,
  ): Promise<TableView | undefined> {
    const operations = await this.plan(change);
    if (change.type === 'dropTable' || change.type === 'dropField') {
      const expected =
        change.type === 'dropTable' ? change.table : change.field;
      if (confirm !== expected)
        throw new ApiError({
          status: 'FAILED_PRECONDITION',
          reason: 'CONFIRMATION_REQUIRED',
          domain,
          message: `Dropping deletes data; confirm with the name "${expected}".`,
          metadata: { confirm: expected },
        });
    }
    await this.connection().builder.apply(operations, { strict: true });
    if (change.type === 'dropTable') return undefined;
    return this.get(change.type === 'createTable' ? change.name : change.table);
  }

  /** Changes a table's title or description, which changes no structure. */
  public async updateTable(
    name: string,
    patch: TitlesPatch,
  ): Promise<TableView> {
    await this.require(name);
    await this.connection().collectionMetadata.updateCollection(
      collectionNameOf(name),
      {
        ...(patch.title === undefined ? {} : { title: patch.title }),
        ...(patch.description === undefined
          ? {}
          : { description: patch.description || null }),
      },
    );
    return this.get(name);
  }

  /** Changes a field's title, description or, for a choice field, its choices; existing choices are never removed. */
  public async updateField(
    name: string,
    field: string,
    patch: TitlesPatch & { readonly choices?: readonly string[] },
  ): Promise<TableView> {
    const table = await this.get(name);
    const current = table.fields.find((item) => item.name === field);
    if (!current || current.kind === 'system') throw fieldNotFound(name, field);
    if (patch.choices !== undefined) {
      if (current.kind !== 'choice')
        throw new ApiError({
          status: 'INVALID_ARGUMENT',
          reason: 'INVALID_INPUT',
          domain: 'app',
          message: 'Only a choice field has choices.',
          fieldViolations: [
            {
              field: 'choices',
              description: 'Only a choice field has choices.',
            },
          ],
        });
      const removed = (current.choices ?? []).filter(
        (choice) => !patch.choices!.includes(choice),
      );
      if (removed.length > 0)
        throw new ApiError({
          status: 'FAILED_PRECONDITION',
          reason: 'CHOICES_REMOVED',
          domain,
          message: `Choices already in use cannot be removed: ${removed.join(', ')}.`,
          metadata: { removed },
        });
    }
    await this.connection().collectionMetadata.updateField(
      collectionNameOf(name),
      field,
      {
        ...(patch.title === undefined ? {} : { title: patch.title }),
        ...(patch.description === undefined
          ? {}
          : { description: patch.description || null }),
        ...(patch.choices === undefined ? {} : { values: [...patch.choices] }),
      },
    );
    return this.get(name);
  }

  /** The database builder's operations for `change`, after checking it against the tables as they are. */
  private async plan(change: TableChange): Promise<CollectionOperation[]> {
    switch (change.type) {
      case 'createTable': {
        if (await this.definition(change.name))
          throw new ApiError({
            status: 'ALREADY_EXISTS',
            reason: 'TABLE_EXISTS',
            domain,
            message: `The builder already has a table "${change.name}".`,
          });
        const fields: AnyFieldDefinition[] = [
          { name: 'id', type: 'increments', primaryKey: true, title: 'ID' },
          ...change.fields.map((field) =>
            definitionOf(field, !!field.required),
          ),
          {
            name: 'createdAt',
            type: 'datetimeTz',
            nullable: true,
            title: 'Created at',
          },
          {
            name: 'updatedAt',
            type: 'datetimeTz',
            nullable: true,
            title: 'Updated at',
          },
        ];
        return [
          {
            type: 'createCollection',
            name: collectionNameOf(change.name),
            definition: {
              title: change.title,
              ...(change.description
                ? { description: change.description }
                : {}),
              fields,
            },
          },
        ];
      }
      case 'dropTable':
        await this.require(change.table);
        return [
          {
            type: 'dropCollection',
            collection: collectionNameOf(change.table),
          },
        ];
      case 'addField': {
        const table = await this.get(change.table);
        if (table.fields.some((field) => field.name === change.field.name))
          throw new ApiError({
            status: 'ALREADY_EXISTS',
            reason: 'FIELD_EXISTS',
            domain,
            message: `The builder table "${change.table}" already has a field "${change.field.name}".`,
          });
        // A field added to a table that may hold records is optional: the database cannot fill existing rows.
        return [
          {
            type: 'addField',
            collection: collectionNameOf(change.table),
            field: definitionOf(change.field, false),
          },
        ];
      }
      case 'dropField': {
        const table = await this.get(change.table);
        const field = table.fields.find((item) => item.name === change.field);
        if (!field || field.kind === 'system')
          throw fieldNotFound(change.table, change.field);
        return [
          {
            type: 'dropField',
            collection: collectionNameOf(change.table),
            field: change.field,
          },
        ];
      }
    }
  }

  private async definition(
    name: string,
  ): Promise<CollectionDefinition | undefined> {
    const definition = await this.connection().collections.get(
      collectionNameOf(name),
    );
    return definition && definition.kind !== 'view' ? definition : undefined;
  }

  private async require(name: string): Promise<void> {
    if (!(await this.definition(name))) throw tableNotFound(name);
  }

  private async count(name: string): Promise<number> {
    return this.connection().repository(collectionNameOf(name)).count();
  }

  private view(name: string, definition: CollectionDefinition): TableView {
    const fields: FieldView[] = [];
    for (const field of definition.fields ?? []) {
      const system = (SYSTEM_FIELDS as readonly string[]).includes(field.name);
      const kind = system ? 'system' : kindOf(field);
      if (kind === undefined) continue;
      const values = 'values' in field ? field.values : undefined;
      fields.push({
        name: field.name,
        kind,
        title: field.title ?? field.name,
        ...(field.description ? { description: field.description } : {}),
        required: field.nullable === false && !system,
        ...(kind === 'choice' ? { choices: [...(values ?? [])] } : {}),
      });
    }
    return {
      name,
      collection: collectionNameOf(name),
      tableName: `${BUILDER_TABLE_PREFIX}${snake(name)}`,
      title: definition.title ?? name,
      ...(definition.description
        ? { description: definition.description }
        : {}),
      fields,
    };
  }
}

/** `loanRequests` as the database names it, `loan_requests`. */
export function snake(name: string): string {
  return name.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase();
}

function summarize(
  result: BuilderResult,
): Omit<ChangePreview, 'affectedRecords'> {
  return {
    destructive: (result.impact ?? []).some(
      (item) => item.level === 'destructive',
    ),
    sql: result.sql ?? [],
    warnings: (result.warnings ?? []).map((warning) => warning.message),
  };
}
