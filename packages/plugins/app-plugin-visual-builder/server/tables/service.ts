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
import {
  FORMULA_KINDS,
  checkFormula,
  formulaOrder,
  formulaTypeOf,
  type FieldFormula,
} from '../../shared/formulas.js';
import { forgetComments } from './comments.js';
import { ApiError } from '@nocobase/app-server/router';

import { VISUAL_BUILDER_NAMESPACE } from '../../shared/access.js';
import {
  DEFAULT_KINDS,
  isTimeZone,
  type FieldDefault,
} from '../../shared/defaults.js';
import {
  MAX_SEQUENCE_DIGITS,
  MAX_SEQUENCE_PREFIX,
  MIN_SEQUENCE_DIGITS,
  SEQUENCE_PREFIX_PATTERN,
  type FieldSequence,
} from '../../shared/sequences.js';
import {
  formatProblem,
  isTextFormat,
  meetsFormat,
  type TextFormat,
} from '../../shared/formats.js';
import {
  limitProblem,
  limitsProblem,
  type FieldLimits,
} from '../../shared/limits.js';
import {
  BUILDER_TABLE_PREFIX,
  CONDITION_FIELD_KINDS,
  FIELD_BEHAVIOURS_COLLECTION,
  FILES_COLLECTION,
  OWNER_COLUMN,
  RECORD_CHANGES_COLLECTION,
  SYSTEM_FIELDS,
  UNIQUE_KINDS,
  INDEX_KINDS,
  collectionNameOf,
  linkColumnOf,
  tableNameFromCollection,
  type ChangePreview,
  type FieldBehaviour,
  type FieldCondition,
  type FieldInput,
  type FieldKind,
  type FieldTransitions,
  type FieldView,
  type TableChange,
  type TableSummary,
  type TableView,
  type TitlesPatch,
  USER_COLUMN_LENGTH,
} from '../../shared/tables.js';
import type {
  EmptyTablePreview,
  EmptyTableResult,
  LinkedRecords,
} from '../../shared/data.js';
import { recordsLinked, restartIds, restartsIds } from './empty.js';
import { forgetSequences } from './sequences.js';
import { problemOf } from './records.js';

const domain = VISUAL_BUILDER_NAMESPACE;

type AnyFieldDefinition = FieldDefinition | RelationFieldDefinition;

/**
 * The database type of each field kind. A `link` field is a `belongsTo` relation without a database constraint, whose
 * column is indexed; `target` is the collection it links to, `collectionNameOf(field.target)` unless given. The link
 * leaves out the relation's own index, because the builder adds the column's index under its own name
 * (`indexOf`): a second index on the same column is refused by Oracle (ORA-01408).
 */
export function definitionOf(
  field: FieldInput,
  required: boolean,
  target?: string,
  dialect?: string,
): AnyFieldDefinition {
  const base = {
    name: field.name,
    title: field.title,
    ...(field.description ? { description: field.description } : {}),
    nullable: !required,
    ...(field.unique && UNIQUE_KINDS.includes(field.kind)
      ? { unique: true }
      : {}),
  };
  switch (field.kind) {
    case 'attachment':
      // No column: the files point at the record. The relation only says the field exists, and what it is called.
      return {
        name: field.name,
        title: field.title,
        ...(field.description ? { description: field.description } : {}),
        type: 'hasMany',
        target: FILES_COLLECTION,
        foreignKey: 'recordId',
        sourceKey: 'id',
        constraints: false,
      };
    case 'link':
      return {
        name: field.name,
        title: field.title,
        ...(field.description ? { description: field.description } : {}),
        nullable: !required,
        type: 'belongsTo',
        target: target ?? collectionNameOf(field.target ?? ''),
        foreignKey: linkColumnOf(field.name),
        targetKey: 'id',
        foreignKeyType: 'integer',
        constraints: false,
        index: false,
      };
    case 'text':
      return { ...base, type: 'string', length: 255 };
    case 'user':
      return { ...base, type: 'string', length: USER_COLUMN_LENGTH };
    case 'longText':
      // MySQL's TEXT holds 64 KB, less than the longest long text a record may hold (MAX_LONG_TEXT_LENGTH).
      return {
        ...base,
        type: 'text',
        ...(dialect === 'mysql' ? { db: { nativeType: 'longtext' } } : {}),
      };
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
      return field.length === USER_COLUMN_LENGTH ? 'user' : 'text';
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
    case 'belongsTo':
      return 'link';
    case 'hasMany':
      return 'target' in field && field.target === FILES_COLLECTION
        ? 'attachment'
        : undefined;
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

function confirmationRequired(expected: string, what: string): ApiError {
  return new ApiError({
    status: 'FAILED_PRECONDITION',
    reason: 'CONFIRMATION_REQUIRED',
    domain,
    message: `${what} deletes data; confirm with the name "${expected}".`,
    metadata: { confirm: expected },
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

function linkTargetMissing(field: string, target: string): ApiError {
  return new ApiError({
    status: 'INVALID_ARGUMENT',
    reason: 'INVALID_INPUT',
    domain,
    message: `The builder has no table "${target}" to link to.`,
    fieldViolations: [
      {
        field: `${field}.target`,
        description: `The builder has no table "${target}" to link to.`,
      },
    ],
  });
}

/** One field of another table that links to a table. */
export interface IncomingLink {
  readonly table: string;
  readonly field: string;
}

/** The column a table keeps the creator of each record in; not a field, so the builder never shows it. */
const OWNER_DEFINITION: FieldDefinition = {
  name: OWNER_COLUMN,
  type: 'string',
  length: 64,
  nullable: true,
  title: 'Created by',
};

export class VisualBuilderTables {
  /** The tables known to have the owner column, so that it is looked for once a process. */
  private readonly owned = new Set<string>();

  public constructor(private readonly connection: () => DatabaseConnection) {}

  /**
   * Adds the owner column to a table made before the builder kept who created each record; the records already in it
   * have no owner.
   */
  public async ensureOwnerColumn(name: string): Promise<void> {
    if (this.owned.has(name)) return;
    const definition = await this.definition(name);
    if (!definition) throw tableNotFound(name);
    if (!(definition.fields ?? []).some((field) => field.name === OWNER_COLUMN))
      await this.connection().builder.apply(
        [
          {
            type: 'addField',
            collection: collectionNameOf(name),
            field: OWNER_DEFINITION,
          },
        ],
        { strict: true },
      );
    this.owned.add(name);
  }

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

  /** One builder table with its fields, in the order they were created, and what the builder keeps about them. */
  public async get(name: string): Promise<TableView> {
    const definition = await this.definition(name);
    if (!definition) throw tableNotFound(name);
    return this.withBehaviours(this.view(name, definition));
  }

  /** The restricted fields of the table `name`, in the table's order. */
  public async restrictedFields(
    name: string,
  ): Promise<{ name: string; title: string }[]> {
    const count = await this.behaviours().count({
      filter: { builderTable: name, restricted: true } as never,
    });
    if (!count) return [];
    return (await this.get(name)).fields.flatMap((field) =>
      field.restricted ? [{ name: field.name, title: field.title }] : [],
    );
  }

  /** The link fields of every builder table that link to `name`, its own included. */
  public async linksTo(name: string): Promise<IncomingLink[]> {
    const links: IncomingLink[] = [];
    for (const summary of await this.list()) {
      const table = await this.get(summary.name);
      for (const field of table.fields)
        if (field.kind === 'link' && field.target === name)
          links.push({ table: table.name, field: field.name });
    }
    return links;
  }

  /**
   * The records of other tables that link to records of `name`, by link field; a table's links to itself are left
   * out, since emptying it deletes both ends.
   */
  public async linkedRecords(name: string): Promise<LinkedRecords[]> {
    const linked: LinkedRecords[] = [];
    for (const link of await this.linksTo(name)) {
      if (link.table === name) continue;
      const source = await this.get(link.table);
      const column = linkColumnOf(link.field);
      const count = await this.connection()
        .repository(source.collection)
        .count({ filter: (filter) => filter.number(column).notEmpty() });
      if (count)
        linked.push({
          table: source.name,
          tableTitle: source.title,
          field: link.field,
          fieldTitle:
            source.fields.find((field) => field.name === link.field)?.title ??
            link.field,
          count,
        });
    }
    return linked;
  }

  /** What emptying `name` would delete, and what keeps it from it. */
  public async emptyPreview(name: string): Promise<EmptyTablePreview> {
    await this.require(name);
    return {
      records: await this.count(name),
      linked: await this.linkedRecords(name),
      restartsIds: restartsIds(this.connection()),
    };
  }

  /**
   * Deletes every record of `name` and the history kept for them, and starts its ids at 1 again where the database
   * allows, on `connection`, which should be a transaction. The stored files of the records are the caller's to
   * remove once it commits. Checks nothing: `empty` and a replacing import check first.
   */
  public async clearRecords(
    connection: DatabaseConnection,
    name: string,
  ): Promise<EmptyTableResult> {
    const collection = collectionNameOf(name);
    const { deletedCount } = await connection
      .repository(collection)
      .deleteMany({ all: true });
    // The history of a deleted record is kept, but ids that start over would hand it to the new records.
    await connection
      .repository(RECORD_CHANGES_COLLECTION)
      .deleteMany({ filter: { builderTable: name } as never });
    await forgetComments(connection, name);
    // An emptied table numbers its records from 1 again, as its ids start again.
    await forgetSequences(connection, name);
    return {
      deleted: deletedCount,
      idsRestarted: await restartIds(connection, collection),
    };
  }

  /** Refuses to empty `name` without `confirm` repeating its name, or while other tables' records link to it. */
  public async checkEmpty(name: string, confirm?: string): Promise<void> {
    await this.require(name);
    if (confirm !== name) throw confirmationRequired(name, 'Emptying a table');
    const linked = await this.linkedRecords(name);
    if (linked.length) throw recordsLinked(name, linked);
  }

  /**
   * Empties the table `name`: deletes every record and its history, in one transaction, and starts the ids at 1 again
   * on SQLite and PostgreSQL. Made only when `confirm` repeats the table's name, and refused while records of other
   * tables link to its records.
   */
  public async empty(
    name: string,
    confirm?: string,
  ): Promise<EmptyTableResult> {
    await this.checkEmpty(name, confirm);
    return this.connection().transaction((connection) =>
      this.clearRecords(connection, name),
    );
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
        throw confirmationRequired(expected, 'Dropping');
    }
    try {
      await this.connection().builder.apply(operations, { strict: true });
    } catch (error) {
      // A unique field added to a table whose records already repeat a value.
      if (
        change.type === 'addField' &&
        change.field.unique &&
        /unique|duplicate/i.test(String(error))
      )
        throw new ApiError({
          status: 'FAILED_PRECONDITION',
          reason: 'VALUES_NOT_UNIQUE',
          domain,
          message: `Some records of "${change.table}" already hold the same value, so "${change.field.name}" cannot be unique.`,
        });
      throw error;
    }
    if (change.type === 'dropTable') {
      this.owned.delete(change.table);
      await forgetSequences(this.connection(), change.table);
      await this.behaviours().deleteMany({
        filter: { builderTable: change.table } as never,
      });
      await this.connection()
        .repository(RECORD_CHANGES_COLLECTION)
        .deleteMany({ filter: { builderTable: change.table } as never });
      await forgetComments(this.connection(), change.table);
      return undefined;
    }
    if (change.type === 'dropField') {
      await this.behaviours().deleteMany({
        filter: { builderTable: change.table, field: change.field } as never,
      });
      await forgetSequences(this.connection(), change.table, change.field);
    }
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

  /**
   * Changes a field's title, description or, for a choice field, its choices (existing choices are never removed), and
   * adds or drops its index.
   */
  public async updateField(
    name: string,
    field: string,
    patch: TitlesPatch & {
      readonly choices?: readonly string[];
      readonly indexed?: boolean;
      readonly transitions?: FieldTransitions | null;
      readonly requiredWhen?: FieldCondition | null;
      readonly format?: TextFormat | null;
      readonly limits?: FieldLimits | null;
      readonly defaultValue?: FieldDefault | null;
      readonly sequence?: FieldSequence | null;
      readonly formula?: FieldFormula | null;
      readonly restricted?: boolean;
    },
  ): Promise<TableView> {
    const table = await this.get(name);
    const current = table.fields.find((item) => item.name === field);
    if (!current || current.kind === 'system') throw fieldNotFound(name, field);
    // A default is checked against the field as the change leaves it, so a new format cannot strand an old default.
    const behaviourViolations = behaviourProblems(
      table,
      current,
      patch.choices ?? current.choices ?? [],
      {
        ...patch,
        format: patch.format === undefined ? current.format : patch.format,
        limits: patch.limits === undefined ? current.limits : patch.limits,
        defaultValue:
          patch.defaultValue === undefined
            ? current.defaultValue
            : patch.defaultValue,
        sequence:
          patch.sequence === undefined ? current.sequence : patch.sequence,
        formula: patch.formula === undefined ? current.formula : patch.formula,
      },
    );
    if (behaviourViolations.length)
      throw new ApiError({
        status: 'INVALID_ARGUMENT',
        reason: 'INVALID_INPUT',
        domain,
        message: 'The field’s states or condition do not fit the table.',
        fieldViolations: behaviourViolations,
      });
    if (
      patch.indexed !== undefined &&
      (!INDEX_KINDS.includes(current.kind) || current.unique)
    )
      throw new ApiError({
        status: 'INVALID_ARGUMENT',
        reason: 'INVALID_INPUT',
        domain: 'app',
        message:
          'Only a text, number, date, date and time, choice or yes or no field that is not unique takes an index.',
        fieldViolations: [
          {
            field: 'indexed',
            description:
              'Only a text, number, date, date and time, choice or yes or no field that is not unique takes an index.',
          },
        ],
      });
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
    if (current.kind === 'link' || current.kind === 'attachment')
      await this.retitleRelation(name, field, patch);
    else
      await this.connection().collectionMetadata.updateField(
        collectionNameOf(name),
        field,
        {
          ...(patch.title === undefined ? {} : { title: patch.title }),
          ...(patch.description === undefined
            ? {}
            : { description: patch.description || null }),
          ...(patch.choices === undefined
            ? {}
            : { values: [...patch.choices] }),
        },
      );
    if (
      patch.transitions !== undefined ||
      patch.requiredWhen !== undefined ||
      patch.format !== undefined ||
      patch.limits !== undefined ||
      patch.defaultValue !== undefined ||
      patch.sequence !== undefined ||
      patch.formula !== undefined ||
      patch.restricted !== undefined
    )
      await this.saveBehaviour(name, field, {
        restricted: patch.restricted ?? !!current.restricted,
        format:
          patch.format === undefined
            ? current.format
            : (patch.format ?? undefined),
        limits:
          patch.limits === undefined
            ? current.limits
            : (patch.limits ?? undefined),
        defaultValue:
          patch.defaultValue === undefined
            ? current.defaultValue
            : (patch.defaultValue ?? undefined),
        sequence:
          patch.sequence === undefined
            ? current.sequence
            : (patch.sequence ?? undefined),
        formula:
          patch.formula === undefined
            ? current.formula
            : (patch.formula ?? undefined),
        transitions:
          patch.transitions === undefined
            ? current.transitions
            : (patch.transitions ?? undefined),
        requiredWhen:
          patch.requiredWhen === undefined
            ? current.requiredWhen
            : (patch.requiredWhen ?? undefined),
      });
    if (patch.indexed !== undefined && patch.indexed !== !!current.indexed) {
      const existing = ((await this.definition(name))?.indexes ?? []).flatMap(
        (index) =>
          index.name && index.fields?.length === 1 && index.fields[0] === field
            ? [index.name]
            : [],
      );
      await this.connection().builder.apply(
        patch.indexed
          ? [
              {
                type: 'addIndex',
                collection: collectionNameOf(name),
                index: { name: indexNameOf(name, field), fields: [field] },
              },
            ]
          : existing.map((index) => ({
              type: 'dropIndex' as const,
              collection: collectionNameOf(name),
              index,
            })),
        { strict: true },
      );
    }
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
        for (const [index, field] of change.fields.entries())
          await this.requireTarget(`fields.${index}`, field, change.name);
        const fields: AnyFieldDefinition[] = [
          { name: 'id', type: 'increments', primaryKey: true, title: 'ID' },
          ...change.fields.map((field) =>
            definitionOf(
              field,
              !!field.required,
              undefined,
              this.connection().dialect,
            ),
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
          OWNER_DEFINITION,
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
              indexes: change.fields.flatMap(
                (field) => indexOf(change.name, field) ?? [],
              ),
            },
          },
        ];
      }
      case 'dropTable': {
        await this.require(change.table);
        const links = (await this.linksTo(change.table)).filter(
          (link) => link.table !== change.table,
        );
        if (links.length)
          throw new ApiError({
            status: 'FAILED_PRECONDITION',
            reason: 'TABLE_LINKED',
            domain,
            message: `Other tables link to "${change.table}": ${links.map((link) => `${link.table}.${link.field}`).join(', ')}. Drop those fields first.`,
            metadata: {
              links: links
                .map((link) => `${link.table}.${link.field}`)
                .join(', '),
            },
          });
        return [
          {
            type: 'dropCollection',
            collection: collectionNameOf(change.table),
          },
        ];
      }
      case 'addField': {
        const table = await this.get(change.table);
        if (table.fields.some((field) => field.name === change.field.name))
          throw new ApiError({
            status: 'ALREADY_EXISTS',
            reason: 'FIELD_EXISTS',
            domain,
            message: `The builder table "${change.table}" already has a field "${change.field.name}".`,
          });
        await this.requireTarget('field', change.field, change.table);
        // A field added to a table that may hold records is optional: the database cannot fill existing rows.
        const index = indexOf(change.table, change.field);
        return [
          {
            type: 'addField',
            collection: collectionNameOf(change.table),
            field: definitionOf(
              change.field,
              false,
              undefined,
              this.connection().dialect,
            ),
          },
          ...(index
            ? [
                {
                  type: 'addIndex' as const,
                  collection: collectionNameOf(change.table),
                  index,
                },
              ]
            : []),
        ];
      }
      case 'dropField': {
        const table = await this.get(change.table);
        const field = table.fields.find((item) => item.name === change.field);
        if (!field || field.kind === 'system')
          throw fieldNotFound(change.table, change.field);
        const readers = table.fields.filter((item) => {
          if (!item.formula || item.name === field.name) return false;
          const check = checkFormula(item.formula.expression, table.fields);
          return check.ok && check.fields.includes(field.name);
        });
        if (readers.length)
          throw new ApiError({
            status: 'FAILED_PRECONDITION',
            reason: 'FIELD_IN_FORMULA',
            domain,
            message: `The calculated fields ${readers.map((item) => `"${item.name}"`).join(', ')} read "${field.name}": change their formulas first.`,
            metadata: { fields: readers.map((item) => item.name).join(', ') },
          });
        const column =
          field.kind === 'link' ? linkColumnOf(field.name) : field.name;
        const indexes = (
          (await this.definition(change.table))?.indexes ?? []
        ).flatMap((index) =>
          index.name && index.fields?.includes(column) ? [index.name] : [],
        );
        return [
          ...indexes.map((index) => ({
            type: 'dropIndex' as const,
            collection: collectionNameOf(change.table),
            index,
          })),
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

  /** Checks that a link field's target is a builder table, or `self`, the table being created. */
  private async requireTarget(
    at: string,
    field: FieldInput,
    self: string,
  ): Promise<void> {
    if (field.kind !== 'link') return;
    const target = field.target ?? '';
    if (target !== self && !(await this.definition(target)))
      throw linkTargetMissing(at, target);
  }

  private async require(name: string): Promise<void> {
    if (!(await this.definition(name))) throw tableNotFound(name);
  }

  private async count(name: string): Promise<number> {
    return this.connection().repository(collectionNameOf(name)).count();
  }

  /**
   * Changes the title or description of a link or attachment field. Such a field is a relation, so its title is kept
   * with the relation and not as field metadata: a field entry under the same name would clash with the relation.
   */
  private async retitleRelation(
    name: string,
    field: string,
    patch: TitlesPatch,
  ): Promise<void> {
    if (patch.title === undefined && patch.description === undefined) return;
    const metadata = this.connection().collectionMetadata;
    const collection = collectionNameOf(name);
    const relation = (await metadata.get(collection))?.document.relations?.[
      field
    ];
    if (!relation) throw fieldNotFound(name, field);
    const { description: _previous, ...rest } = relation;
    const description =
      patch.description === undefined
        ? relation.description
        : patch.description || undefined;
    await metadata.setRelation(collection, field, {
      ...rest,
      ...(patch.title === undefined ? {} : { title: patch.title }),
      ...(description ? { description } : {}),
    });
  }

  /** Keeps `behaviour` for the field, or forgets it when it holds nothing. */
  private async saveBehaviour(
    table: string,
    field: string,
    behaviour: FieldBehaviour,
  ): Promise<void> {
    const repository = this.behaviours();
    const filter = { builderTable: table, field } as never;
    const values = {
      transitions: behaviour.transitions ?? null,
      requiredWhen: behaviour.requiredWhen ?? null,
      format: behaviour.format ?? null,
      limits: behaviour.limits ?? null,
      defaultValue: behaviour.defaultValue ?? null,
      sequence: behaviour.sequence ?? null,
      formula: behaviour.formula ?? null,
      restricted: behaviour.restricted ? true : null,
      updatedAt: new Date(),
    };
    const existing = await repository.count({ filter });
    if (
      !behaviour.transitions &&
      !behaviour.requiredWhen &&
      !behaviour.format &&
      !behaviour.limits &&
      !behaviour.defaultValue &&
      !behaviour.sequence &&
      !behaviour.formula &&
      !behaviour.restricted
    ) {
      if (existing) await repository.deleteMany({ filter });
    } else if (existing)
      await repository.updateOne({ filter, values: values as never });
    else
      await repository.createOne({
        values: { builderTable: table, field, ...values } as never,
      });
  }

  /**
   * `table` with the states and conditions kept for its fields. What no longer fits the table, such as a condition on
   * a field since dropped or made required, is left out rather than enforced.
   */
  private async withBehaviours(table: TableView): Promise<TableView> {
    const rows = await this.behaviours().findMany({
      filter: { builderTable: table.name } as never,
    });
    if (!rows.length) return table;
    const kept = new Map(
      rows.map((row) => [
        row.field as string,
        {
          transitions: json<FieldTransitions>(row.transitions),
          requiredWhen: json<FieldCondition>(row.requiredWhen),
          format: isTextFormat(row.format) ? row.format : undefined,
          limits: json<FieldLimits>(row.limits),
          defaultValue: json<FieldDefault>(row.defaultValue),
          sequence: json<FieldSequence>(row.sequence),
          formula: json<FieldFormula>(row.formula),
          restricted: !!row.restricted,
        },
      ]),
    );
    return {
      ...table,
      fields: table.fields.map((field) => {
        const behaviour = kept.get(field.name);
        if (!behaviour) return field;
        const transitions =
          field.kind === 'choice' && behaviour.transitions
            ? behaviour.transitions
            : undefined;
        const requiredWhen =
          behaviour.requiredWhen &&
          !behaviourProblems(table, field, field.choices ?? [], {
            requiredWhen: behaviour.requiredWhen,
          }).length
            ? behaviour.requiredWhen
            : undefined;
        const format =
          field.kind === 'text' && behaviour.format
            ? behaviour.format
            : undefined;
        const limits =
          behaviour.limits &&
          !behaviourProblems(table, field, field.choices ?? [], {
            limits: behaviour.limits,
          }).length
            ? behaviour.limits
            : undefined;
        const defaultValue =
          behaviour.defaultValue &&
          !behaviourProblems(table, field, field.choices ?? [], {
            defaultValue: behaviour.defaultValue,
            format: format ?? null,
            limits: limits ?? null,
          }).length
            ? behaviour.defaultValue
            : undefined;
        const sequence =
          behaviour.sequence &&
          !behaviourProblems(table, field, field.choices ?? [], {
            sequence: behaviour.sequence,
          }).length
            ? behaviour.sequence
            : undefined;
        const formula =
          behaviour.formula &&
          !behaviourProblems(table, field, field.choices ?? [], {
            formula: behaviour.formula,
          }).length
            ? behaviour.formula
            : undefined;
        return {
          ...field,
          ...(sequence ? { sequence } : {}),
          ...(formula ? { formula } : {}),
          ...(transitions ? { transitions } : {}),
          ...(requiredWhen ? { requiredWhen } : {}),
          ...(format ? { format } : {}),
          ...(limits ? { limits } : {}),
          ...(defaultValue ? { defaultValue } : {}),
          ...(behaviour.restricted && field.kind !== 'system'
            ? { restricted: true }
            : {}),
        };
      }),
    };
  }

  private behaviours() {
    return this.connection().repository(FIELD_BEHAVIOURS_COLLECTION);
  }

  private view(name: string, definition: CollectionDefinition): TableView {
    const all = definition.fields ?? [];
    // A link's column is read through the link, so it is not a field of its own: the link takes its place.
    const links = new Map(
      all.flatMap((field) =>
        field.type === 'belongsTo' && field.foreignKey
          ? [[field.foreignKey, field] as const]
          : [],
      ),
    );
    const ordered = all.flatMap((field) =>
      field.type === 'belongsTo' && field.foreignKey
        ? []
        : [links.get(field.name) ?? field],
    );
    const unique = new Set(
      (definition.constraints ?? []).flatMap((constraint) =>
        constraint.type === 'unique' && constraint.fields.length === 1
          ? constraint.fields
          : [],
      ),
    );
    const indexed = new Set(
      (definition.indexes ?? []).flatMap((index) =>
        index.fields?.length === 1 && !index.expressions?.length
          ? index.fields
          : [],
      ),
    );
    const fields: FieldView[] = [];
    for (const field of ordered) {
      if (field.name === OWNER_COLUMN) continue;
      const system = (SYSTEM_FIELDS as readonly string[]).includes(field.name);
      const kind = system ? 'system' : kindOf(field);
      if (kind === undefined) continue;
      const values = 'values' in field ? field.values : undefined;
      const target =
        kind === 'link' && 'target' in field && typeof field.target === 'string'
          ? tableNameFromCollection(field.target)
          : undefined;
      if (kind === 'link' && target === undefined) continue;
      const column =
        kind === 'link' && 'foreignKey' in field ? field.foreignKey : undefined;
      const nullable =
        kind === 'link'
          ? all.find((item) => item.name === column)?.nullable
          : field.nullable;
      fields.push({
        name: field.name,
        kind,
        title: field.title ?? field.name,
        ...(field.description ? { description: field.description } : {}),
        required: nullable === false && !system,
        ...(kind === 'choice' ? { choices: [...(values ?? [])] } : {}),
        ...(target === undefined ? {} : { target }),
        ...(!system && unique.has(field.name) ? { unique: true } : {}),
        ...(!system &&
        kind !== 'link' &&
        kind !== 'user' &&
        !unique.has(field.name) &&
        indexed.has(field.name)
          ? { indexed: true }
          : {}),
      });
    }
    // The database lists relations without a column after the columns; the instants every table has stay last.
    const stamps = ['createdAt', 'updatedAt'];
    fields.sort(
      (a, b) =>
        Number(stamps.includes(a.name)) - Number(stamps.includes(b.name)),
    );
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

/** The name of the index the builder adds to a field. */
export function indexNameOf(table: string, column: string): string {
  return `${BUILDER_TABLE_PREFIX}${snake(table)}_${snake(column)}_index`;
}

/**
 * The index a new field takes: every link, by its column, and a field marked indexed that is not unique (a unique
 * field has the unique constraint's index already).
 */
export function indexOf(
  table: string,
  field: FieldInput,
): { name: string; fields: string[] } | undefined {
  const column =
    field.kind === 'link'
      ? linkColumnOf(field.name)
      : field.kind === 'user'
        ? field.name
        : field.indexed &&
            INDEX_KINDS.includes(field.kind) &&
            !(field.unique && UNIQUE_KINDS.includes(field.kind))
          ? field.name
          : undefined;
  return column === undefined
    ? undefined
    : { name: indexNameOf(table, column), fields: [column] };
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

function json<T>(value: unknown): T | undefined {
  if (value === null || value === undefined) return undefined;
  return (typeof value === 'string' ? JSON.parse(value) : value) as T;
}

const CONDITION_KINDS = new Set(CONDITION_FIELD_KINDS);

/** Every reason the states or condition `patch` gives `field` do not fit `table`; `choices` are the field's choices. */
export function behaviourProblems(
  table: TableView,
  field: FieldView,
  choices: readonly string[],
  patch: {
    readonly transitions?: FieldTransitions | null;
    readonly requiredWhen?: FieldCondition | null;
    readonly format?: TextFormat | null;
    readonly limits?: FieldLimits | null;
    readonly defaultValue?: FieldDefault | null;
    readonly sequence?: FieldSequence | null;
    readonly formula?: FieldFormula | null;
  },
): { field: string; description: string }[] {
  const problems: { field: string; description: string }[] = [];
  if (patch.formula) {
    const problem = formulaProblem(table, field, patch.formula);
    if (problem) problems.push({ field: 'formula', description: problem });
    else if (
      patch.format ||
      patch.limits ||
      patch.defaultValue ||
      patch.sequence
    )
      problems.push({
        field: 'formula',
        description:
          'A calculated field takes no format, limits, default or numbering: the builder writes its values.',
      });
  }
  if (patch.sequence) {
    const problem = sequenceProblem(field, patch.sequence);
    if (problem) problems.push({ field: 'sequence', description: problem });
    else if (patch.format || patch.limits || patch.defaultValue)
      problems.push({
        field: 'sequence',
        description:
          'A numbered field takes no format, limits or default: the builder writes its values.',
      });
  }
  if (patch.limits) {
    const problem = limitsProblem(field.kind, patch.limits);
    if (problem) problems.push({ field: 'limits', description: problem });
  }
  if (patch.defaultValue) {
    const problem =
      defaultProblem(field, patch.defaultValue, patch.format) ??
      (patch.limits && patch.defaultValue.kind === 'value'
        ? limitProblem(field.kind, patch.limits, patch.defaultValue.value)
        : undefined);
    if (problem) problems.push({ field: 'defaultValue', description: problem });
  }
  if (patch.format && field.kind !== 'text')
    problems.push({
      field: 'format',
      description: 'Only a text field takes a format.',
    });
  if (patch.transitions) {
    if (field.kind !== 'choice')
      problems.push({
        field: 'transitions',
        description: 'Only a choice field has states.',
      });
    else
      for (const [from, to] of Object.entries(patch.transitions))
        for (const choice of [from, ...to])
          if (!choices.includes(choice))
            problems.push({
              field: 'transitions',
              description: `"${choice}" is not one of the field’s choices.`,
            });
  }
  const condition = patch.requiredWhen;
  if (condition) {
    const source = table.fields.find(({ name }) => name === condition.field);
    if (field.kind === 'attachment' || field.required)
      problems.push({
        field: 'requiredWhen',
        description:
          'Only a field that is not always required, and holds a value, can be required under a condition.',
      });
    if (!source || source.name === field.name)
      problems.push({
        field: 'requiredWhen.field',
        description: `The table has no other field "${condition.field}".`,
      });
    else if (!CONDITION_KINDS.has(source.kind))
      problems.push({
        field: 'requiredWhen.field',
        description: `A condition cannot compare "${condition.field}": choose a text, choice, number, yes or no, or date field.`,
      });
    else {
      const problem = problemOf(source, condition.equals);
      if (problem)
        problems.push({ field: 'requiredWhen.equals', description: problem });
    }
  }
  return problems;
}

/** Why `fieldDefault` cannot be the default of `field` written in `format`, or undefined when it can. */
function defaultProblem(
  field: FieldView,
  fieldDefault: FieldDefault,
  format: TextFormat | null | undefined,
): string | undefined {
  if (field.kind === 'system' || !DEFAULT_KINDS.includes(field.kind))
    return 'Only a text, number, yes or no, date, date and time or choice field takes a default.';
  if (field.unique)
    return 'A unique field takes no default: every record would hold the same value.';
  switch (fieldDefault.kind) {
    case 'today':
      return field.kind !== 'date'
        ? 'Only a date field starts on the day of its record.'
        : isTimeZone(fieldDefault.timeZone)
          ? undefined
          : `"${fieldDefault.timeZone}" is not a time zone.`;
    case 'now':
      return field.kind === 'datetime'
        ? undefined
        : 'Only a date and time field starts at the instant of its record.';
    case 'value': {
      if (
        typeof fieldDefault.value === 'string' &&
        fieldDefault.value.trim() === ''
      )
        return 'A default value cannot be empty.';
      const problem = problemOf(field, fieldDefault.value);
      if (problem) return problem;
      if (
        field.kind === 'text' &&
        format &&
        !meetsFormat(format, fieldDefault.value as string)
      )
        return formatProblem(format);
      return undefined;
    }
  }
}

/** Why `formula` cannot calculate `field` of `table`, or undefined when it can. */
function formulaProblem(
  table: TableView,
  field: FieldView,
  formula: FieldFormula,
): string | undefined {
  const result =
    field.kind === 'system' ? undefined : formulaTypeOf(field.kind);
  if (!result || !FORMULA_KINDS.includes(field.kind as FieldKind))
    return 'Only a text, number, yes or no or date field is calculated.';
  if (field.required || field.unique)
    return 'A calculated field is neither required nor unique: its value follows the record.';
  const check = checkFormula(formula.expression, table.fields, result);
  if (!check.ok) return check.message;
  if (check.fields.includes(field.name))
    return 'A formula cannot read its own field.';
  const fields = table.fields.map((item) =>
    item.name === field.name ? { ...item, formula } : item,
  );
  if (!formulaOrder(fields))
    return 'Calculated fields cannot read each other in a circle.';
  return undefined;
}

/** Why `sequence` cannot number `field`, or undefined when it can. */
function sequenceProblem(
  field: FieldView,
  sequence: FieldSequence,
): string | undefined {
  if (field.kind !== 'text' || !field.unique)
    return 'Only a unique text field is numbered.';
  if (
    sequence.prefix.length > MAX_SEQUENCE_PREFIX ||
    !SEQUENCE_PREFIX_PATTERN.test(sequence.prefix)
  )
    return `A prefix holds at most ${MAX_SEQUENCE_PREFIX} letters, digits, spaces and the marks - / . _ #.`;
  if (
    !Number.isInteger(sequence.digits) ||
    sequence.digits < MIN_SEQUENCE_DIGITS ||
    sequence.digits > MAX_SEQUENCE_DIGITS
  )
    return `A number is written with ${MIN_SEQUENCE_DIGITS} to ${MAX_SEQUENCE_DIGITS} digits.`;
  if (!isTimeZone(sequence.timeZone))
    return `"${sequence.timeZone}" is not a time zone.`;
  return undefined;
}
