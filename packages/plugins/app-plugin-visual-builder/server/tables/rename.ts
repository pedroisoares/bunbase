/**
 * Renaming a field of a builder table: its internal name, which its column, its link column, its metadata and every
 * page, rule, document, state, condition, file and history entry of the builder that names it carry. A renamed field
 * keeps its values, its position, its constraints and its index.
 *
 * Renaming is meant for building a system, not for running one: anything outside the builder that names the field,
 * such as an API client, a CSV someone keeps, a page exported earlier or a grant on a restricted field, still uses
 * the old name. So the routes offer it only where the application's configuration switches it on
 * (`visualBuilder.allowFieldRename`) outside production, and only to an unrestricted identity (root).
 */
import type { DatabaseConnection } from '@nocobase/db';
import { renameInFormula, type FieldFormula } from '../../shared/formulas.js';
import { ApiError } from '@nocobase/app-server/router';

import { DOCUMENTS_COLLECTION } from '../../shared/documents.js';
import type { WebhookPolicy } from '../webhooks/address.js';
import { PUBLIC_FORMS_COLLECTION } from '../../shared/public-forms.js';
import { TEMPLATES_COLLECTION } from '../../shared/templates.js';
import type { PageBlock, SavedView } from '../../shared/pages.js';
import type {
  ActionValue,
  RuleAction,
  RuleCondition,
  RuleMessage,
  RuleSchedule,
} from '../../shared/rules.js';
import {
  FIELD_BEHAVIOURS_COLLECTION,
  FILES_COLLECTION,
  RECORD_CHANGES_COLLECTION,
  SEQUENCES_COLLECTION,
  collectionNameOf,
  isFieldName,
  linkColumnOf,
  type FieldCondition,
  type FieldRenameResult,
  type RenameLeftover,
} from '../../shared/tables.js';
import { VISUAL_BUILDER_NAMESPACE } from '../../shared/access.js';
import { PAGES_COLLECTION } from '../pages/service.js';
import { RULES_COLLECTION } from '../rules/service.js';
import { indexNameOf, snake, type VisualBuilderTables } from './service.js';

const domain = VISUAL_BUILDER_NAMESPACE;

/** The field `from` of the builder table `table` is called `to` from now on. */
export interface FieldRename {
  readonly table: string;
  readonly from: string;
  readonly to: string;
}

/** The configuration section the switch is read from. */
export interface VisualBuilderConfig {
  /** Lets root rename a field of a builder table; ignored in production. Off by default. */
  readonly allowFieldRename?: boolean;
  /** What webhooks may reach beyond public `https` addresses. */
  readonly webhooks?: WebhookPolicy;
  /**
   * The external connections whose tables the builder may show, each configured under `database.connections` with
   * `schemaManagement: external`. None by default.
   */
  readonly externalConnections?: readonly string[];
  /**
   * Those of the external connections whose records the builder may also write, once a manager makes a table writable
   * and a role is granted the action. None by default.
   */
  readonly externalWrites?: readonly string[];
  /**
   * The servers a connection registered on screen may reach: a name or address, `*.domain` for the names under a
   * domain, or `*` for any. None by default, which keeps the screen from registering connections.
   */
  readonly externalHosts?: readonly string[];
}

/** Whether renaming fields is switched on: by the configuration, and never in production. */
export function fieldRenameEnabled(
  config: VisualBuilderConfig | undefined,
  nodeEnv: string | undefined,
): boolean {
  return config?.allowFieldRename === true && nodeEnv !== 'production';
}

/** The tables the rewriters need: the link targets of each table's link fields. */
export type LinkTargets = (table: string) => ReadonlyMap<string, string>;

/** `{{field}}` or `{{link.field}}`, as the rules and documents write them. */
const PLACEHOLDER =
  /\{\{(\s*)([a-zA-Z][a-zA-Z0-9]*)(?:\.([a-zA-Z][a-zA-Z0-9]*))?(\s*)\}\}/g;

/**
 * `template`, written for a record of `context`, with the renamed field's placeholders renamed: `{{from}}` and
 * `{{from.x}}` on its own table, and `{{link.from}}` through a link to its table.
 */
export function renameTemplate(
  template: string,
  context: string,
  rename: FieldRename,
  links: LinkTargets,
): string {
  return template.replace(
    PLACEHOLDER,
    (
      whole: string,
      before: string,
      field: string,
      linked: string | undefined,
      after: string,
    ) => {
      const own =
        context === rename.table && field === rename.from ? rename.to : field;
      const through =
        linked !== undefined &&
        linked === rename.from &&
        links(context).get(field) === rename.table
          ? rename.to
          : linked;
      if (own === field && through === linked) return whole;
      return `{{${before}${own}${through === undefined ? '' : `.${through}`}${after}}}`;
    },
  );
}

function renameKeys<T>(
  record: Readonly<Record<string, T>>,
  from: string,
  to: string,
): Record<string, T> {
  return Object.fromEntries(
    Object.entries(record).map(([key, value]) => [
      key === from ? to : key,
      value,
    ]),
  );
}

function renameView(view: SavedView, from: string, to: string): SavedView {
  return {
    ...view,
    conditions: view.conditions.map((condition) =>
      condition.field === from ? { ...condition, field: to } : condition,
    ),
    ...(view.sort
      ? {
          sort:
            view.sort.field === from ? { ...view.sort, field: to } : view.sort,
        }
      : {}),
  };
}

/** The blocks of a page of `pageTable`, with the renamed field renamed wherever a block names it. */
export function renamePageBlocks(
  pageTable: string,
  blocks: readonly PageBlock[],
  rename: FieldRename,
  links: LinkTargets = () => new Map(),
): PageBlock[] {
  const { from, to } = rename;
  return blocks.map((block) => {
    // An external block shows columns of another database; only the page's field it matches records with is renamed.
    if (block.kind === 'external')
      return rename.table === pageTable && block.match === from
        ? { ...block, match: to }
        : block;
    const shown = block.kind === 'related' ? block.table : pageTable;
    // A chart grouped by a field of a linked table names that field after its link: `place.city`.
    const [link, inner] = block.groupBy?.split('.') ?? [];
    if (
      block.kind === 'chart' &&
      inner !== undefined &&
      links(pageTable).get(link ?? '') === rename.table &&
      inner === from
    ) {
      const renamed = { ...block, groupBy: `${link ?? ''}.${to}` };
      return shown === rename.table
        ? renamePageBlocks(pageTable, [renamed], rename)[0]
        : renamed;
    }
    if (shown !== rename.table) return block;
    if (block.kind === 'chart' && inner !== undefined && link === from)
      return {
        ...renamePageBlocks(
          pageTable,
          [{ ...block, groupBy: undefined }],
          rename,
        )[0],
        groupBy: `${to}.${inner}`,
      };
    return {
      ...block,
      fields: block.fields.map((name) => (name === from ? to : name)),
      ...(block.kind === 'related' && block.via === from ? { via: to } : {}),
      ...(block.groupBy === from ? { groupBy: to } : {}),
      ...(block.dateField === from ? { dateField: to } : {}),
      ...(block.chart?.seriesBy === from
        ? { chart: { ...block.chart, seriesBy: to } }
        : {}),
      ...(block.views
        ? { views: block.views.map((view) => renameView(view, from, to)) }
        : {}),
      ...(block.filter
        ? {
            filter: block.filter.map((condition) =>
              condition.field === from
                ? { ...condition, field: to }
                : condition,
            ),
          }
        : {}),
      ...(block.spans ? { spans: renameKeys(block.spans, from, to) } : {}),
      ...(block.colors ? { colors: renameKeys(block.colors, from, to) } : {}),
      ...(block.totals ? { totals: renameKeys(block.totals, from, to) } : {}),
      ...(block.rowColors
        ? {
            rowColors: block.rowColors.map((color) => ({
              ...color,
              when: color.when.map((condition) =>
                condition.field === from
                  ? { ...condition, field: to }
                  : condition,
              ),
            })),
          }
        : {}),
      ...(block.readOnly
        ? {
            readOnly: block.readOnly.map((name) => (name === from ? to : name)),
          }
        : {}),
      ...(block.buttons
        ? {
            buttons: block.buttons.map((button) => ({
              ...button,
              set: renameKeys(button.set, from, to),
            })),
          }
        : {}),
    };
  });
}

/** The parts of a rule that name fields, as its row keeps them. */
export interface RuleParts {
  readonly table: string;
  readonly condition?: RuleCondition | null;
  readonly schedule?: RuleSchedule | null;
  readonly message?: RuleMessage | null;
  readonly actions?: readonly RuleAction[] | null;
}

/** `rule` with the renamed field renamed in its condition, schedule, message and actions. */
export function renameRule(
  rule: RuleParts,
  rename: FieldRename,
  links: LinkTargets,
): Omit<RuleParts, 'table'> {
  const own = rule.table === rename.table;
  const field = (name: string) =>
    own && name === rename.from ? rename.to : name;
  const text = (template: string) =>
    renameTemplate(template, rule.table, rename, links);
  const value = (source: ActionValue): ActionValue =>
    'field' in source
      ? { field: field(source.field) }
      : 'template' in source
        ? { template: text(source.template) }
        : source;
  const values = (
    target: string | undefined,
    entries: Readonly<Record<string, ActionValue>>,
  ): Record<string, ActionValue> =>
    Object.fromEntries(
      Object.entries(entries).map(([key, source]) => [
        target === rename.table && key === rename.from ? rename.to : key,
        value(source),
      ]),
    );
  const action = (item: RuleAction): RuleAction => {
    switch (item.type) {
      case 'set':
        return { ...item, field: field(item.field), to: value(item.to) };
      case 'create':
        return { ...item, values: values(item.table, item.values) };
      case 'update':
        return {
          ...item,
          via: field(item.via),
          values: values(links(rule.table).get(item.via), item.values),
        };
      case 'email':
        return {
          ...item,
          to: { ...item.to, fields: item.to.fields.map(field) },
          subject: text(item.subject),
          body: text(item.body),
        };
    }
  };
  return {
    condition: rule.condition
      ? { ...rule.condition, field: field(rule.condition.field) }
      : rule.condition,
    schedule: rule.schedule?.date
      ? {
          ...rule.schedule,
          date: {
            ...rule.schedule.date,
            field: field(rule.schedule.date.field),
          },
        }
      : rule.schedule,
    message: rule.message
      ? {
          ...rule.message,
          title: text(rule.message.title),
          ...(rule.message.body === undefined
            ? {}
            : { body: text(rule.message.body) }),
        }
      : rule.message,
    actions: rule.actions ? rule.actions.map(action) : rule.actions,
  };
}

function json<T>(value: unknown): T | undefined {
  if (value === null || value === undefined) return undefined;
  return (typeof value === 'string' ? JSON.parse(value) : value) as T;
}

function same(a: unknown, b: unknown): boolean {
  return JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
}

function invalid(field: string, description: string): ApiError {
  return new ApiError({
    status: 'INVALID_ARGUMENT',
    reason: 'INVALID_INPUT',
    domain,
    message: description,
    fieldViolations: [{ field, description }],
  });
}

/** The physical column of the logical column `logical` in `columns`, and what it is called once renamed to `next`. */
function physicalRename(
  columns: readonly string[],
  logical: string,
  next: string,
): { readonly from: string; readonly to: string } | undefined {
  if (columns.includes(snake(logical)))
    return { from: snake(logical), to: snake(next) };
  if (columns.includes(logical)) return { from: logical, to: next };
  return undefined;
}

/** What the rename needs of the native client: knex's schema builder. */
interface SchemaClient {
  readonly schema: {
    alterTable(
      table: string,
      callback: (table: {
        renameColumn(from: string, to: string): void;
      }) => void,
    ): PromiseLike<unknown>;
  };
}

/**
 * Renames the field `rename.from` of the builder table `rename.table` to `rename.to`, in one transaction where the
 * database allows: its column (or a link's column), its metadata and its index, then every page, rule, document,
 * state, condition, attached file and history entry of the builder that names it.
 */
export async function renameField(
  tables: VisualBuilderTables,
  connection: () => DatabaseConnection,
  rename: FieldRename,
): Promise<FieldRenameResult> {
  const { from, to } = rename;
  const table = await tables.get(rename.table);
  const field = table.fields.find((item) => item.name === from);
  if (!field || field.kind === 'system')
    throw new ApiError({
      status: 'NOT_FOUND',
      reason: 'FIELD_NOT_FOUND',
      domain,
      message: `The builder table "${rename.table}" has no field "${from}".`,
    });
  if (!isFieldName(to))
    throw invalid(
      'name',
      'A field name starts with a lowercase letter and holds only letters and digits.',
    );
  if (to === from) return { table, updated: emptyCounts(), notUpdated: [] };
  const taken = new Set(
    table.fields.flatMap((item) =>
      item.kind === 'link' ? [item.name, linkColumnOf(item.name)] : [item.name],
    ),
  );
  if (
    taken.has(to) ||
    (field.kind === 'link' && taken.has(linkColumnOf(to))) ||
    [...taken].some((name) => linkColumnOf(name) === to)
  )
    throw new ApiError({
      status: 'ALREADY_EXISTS',
      reason: 'FIELD_EXISTS',
      domain,
      message: `The builder table "${rename.table}" already has a field "${to}".`,
    });

  // The link targets of every table, read before anything changes.
  const targets = new Map<string, Map<string, string>>();
  const summaries = await tables.list();
  // The physical table, as the connection names it (a test or an application may prefix it).
  const tableName =
    summaries.find((summary) => summary.name === table.name)?.tableName ??
    table.tableName;
  for (const summary of summaries) {
    const view =
      summary.name === table.name ? table : await tables.get(summary.name);
    targets.set(
      view.name,
      new Map(
        view.fields.flatMap((item) =>
          item.kind === 'link' && item.target ? [[item.name, item.target]] : [],
        ),
      ),
    );
  }
  const links: LinkTargets = (name) => targets.get(name) ?? new Map();

  const collection = collectionNameOf(rename.table);
  const root = connection();
  const physical = await root.schemaInspector.getPhysicalCollection({
    tableName,
  });
  const columns = (physical?.columns ?? []).map((column) => column.columnName);
  const logicalColumn =
    field.kind === 'link'
      ? { from: linkColumnOf(from), to: linkColumnOf(to) }
      : field.kind === 'attachment'
        ? undefined
        : { from, to };
  const column =
    logicalColumn &&
    physicalRename(columns, logicalColumn.from, logicalColumn.to);
  if (logicalColumn && !column)
    throw new ApiError({
      status: 'FAILED_PRECONDITION',
      reason: 'COLUMN_NOT_FOUND',
      domain,
      message: `The column of "${from}" was not found in "${tableName}".`,
    });
  if (column && columns.includes(column.to))
    throw new ApiError({
      status: 'ALREADY_EXISTS',
      reason: 'FIELD_EXISTS',
      domain,
      message: `The table "${tableName}" already has a column "${column.to}".`,
    });
  const definition = await root.collections.get(collection);
  const builderIndex = (name: string) => indexNameOf(rename.table, name);
  const index =
    logicalColumn &&
    (definition?.indexes ?? []).find(
      (item) =>
        item.name === builderIndex(logicalColumn.from) &&
        item.fields?.length === 1 &&
        item.fields[0] === logicalColumn.from,
    );

  const counts = await root.transaction(async (tx) => {
    if (column)
      await tx.notifySchemaChange(async () => {
        const client = await tx.client<SchemaClient>();
        await client.schema.alterTable(tableName, (builder) =>
          builder.renameColumn(column.from, column.to),
        );
      });

    const stored = await tx.collectionMetadata.get(collection);
    if (stored) {
      const document = stored.document;
      const fields = document.fields
        ? renameKeys(
            renameKeys(document.fields, from, to),
            linkColumnOf(from),
            linkColumnOf(to),
          )
        : undefined;
      const relations = document.relations
        ? Object.fromEntries(
            Object.entries(document.relations).map(([key, relation]) =>
              key === from
                ? [
                    to,
                    relation.foreignKey === linkColumnOf(from)
                      ? { ...relation, foreignKey: linkColumnOf(to) }
                      : relation,
                  ]
                : [key, relation],
            ),
          )
        : undefined;
      await tx.collectionMetadata.replaceDocument({
        ...document,
        ...(fields ? { fields } : {}),
        ...(relations ? { relations } : {}),
      });
    }

    // The builder's own index keeps the builder's naming, so that dropping the field later finds it.
    if (index?.name && logicalColumn)
      await tx.builder.apply(
        [
          { type: 'dropIndex', collection, index: index.name },
          {
            type: 'addIndex',
            collection,
            index: {
              name: builderIndex(logicalColumn.to),
              fields: [logicalColumn.to],
            },
          },
        ],
        { strict: true },
      );

    return rewriteReferences(tx, rename, links);
  });

  const notUpdated: RenameLeftover[] = [
    ...(field.restricted ? (['restrictedGrants'] as const) : []),
    'outsideBuilder',
  ];
  return { table: await tables.get(rename.table), updated: counts, notUpdated };
}

function emptyCounts(): FieldRenameResult['updated'] {
  return {
    pages: 0,
    rules: 0,
    documents: 0,
    forms: 0,
    templates: 0,
    behaviours: 0,
    history: 0,
    files: 0,
  };
}

/** Rewrites what the builder keeps about its tables wherever it names the renamed field. */
async function rewriteReferences(
  tx: DatabaseConnection,
  rename: FieldRename,
  links: LinkTargets,
): Promise<FieldRenameResult['updated']> {
  const counts = { ...emptyCounts() };
  const { from, to } = rename;

  const pages = tx.repository(PAGES_COLLECTION);
  for (const row of await pages.findMany({})) {
    const blocks = json<PageBlock[]>(row.blocks) ?? [];
    const next = renamePageBlocks(
      text(row.builderTable),
      blocks,
      rename,
      links,
    );
    if (same(blocks, next)) continue;
    await pages.updateOne({
      filter: { name: row.name } as never,
      values: { blocks: next, updatedAt: new Date() } as never,
    });
    counts.pages += 1;
  }

  const rules = tx.repository(RULES_COLLECTION);
  for (const row of await rules.findMany({})) {
    const parts: RuleParts = {
      table: text(row.builderTable),
      condition: json<RuleCondition>(row.condition) ?? null,
      schedule: json<RuleSchedule>(row.schedule) ?? null,
      message: json<RuleMessage>(row.message) ?? null,
      actions: json<RuleAction[]>(row.actions) ?? null,
    };
    const next = renameRule(parts, rename, links);
    const changed = (
      ['condition', 'schedule', 'message', 'actions'] as const
    ).filter((key) => !same(parts[key], next[key]));
    if (!changed.length) continue;
    await rules.updateOne({
      filter: { name: row.name } as never,
      values: {
        ...Object.fromEntries(changed.map((key) => [key, next[key] ?? null])),
        updatedAt: new Date(),
      } as never,
    });
    counts.rules += 1;
  }

  const documents = tx.repository(DOCUMENTS_COLLECTION);
  for (const row of await documents.findMany({})) {
    const body = text(row.body);
    const next = renameTemplate(body, text(row.builderTable), rename, links);
    if (next === body) continue;
    await documents.updateOne({
      filter: { name: row.name } as never,
      values: { body: next, updatedAt: new Date() } as never,
    });
    counts.documents += 1;
  }

  const forms = tx.repository(PUBLIC_FORMS_COLLECTION);
  for (const row of await forms.findMany({
    filter: { builderTable: rename.table } as never,
  })) {
    const fields = (
      typeof row.fields === 'string' ? JSON.parse(row.fields) : row.fields
    ) as string[];
    if (!fields.includes(from)) continue;
    await forms.updateOne({
      filter: { name: row.name } as never,
      values: {
        fields: fields.map((name) => (name === from ? to : name)),
        updatedAt: new Date(),
      } as never,
    });
    counts.forms += 1;
  }

  // A template keeps its values by field name: the value moves to the new name.
  const templates = tx.repository(TEMPLATES_COLLECTION);
  for (const row of await templates.findMany({
    filter: { builderTable: rename.table } as never,
  })) {
    const values = json<Record<string, unknown>>(row.values) ?? {};
    if (!(from in values)) continue;
    const { [from]: value, ...others } = values;
    await templates.updateOne({
      filter: { name: row.name } as never,
      values: {
        values: { ...others, [to]: value },
        updatedAt: new Date(),
      } as never,
    });
    counts.templates += 1;
  }

  // Where a numbered field's numbering stands is kept by table and field: its rows follow the field.
  await tx.repository(SEQUENCES_COLLECTION).updateMany({
    filter: { builderTable: rename.table, field: from } as never,
    values: { field: to } as never,
  });

  // A field's states and condition are kept by table and field, which is the row's key: the row moves.
  const behaviours = tx.repository(FIELD_BEHAVIOURS_COLLECTION);
  for (const row of await behaviours.findMany({
    filter: { builderTable: rename.table } as never,
  })) {
    const requiredWhen = json<FieldCondition>(row.requiredWhen);
    const formula = json<FieldFormula>(row.formula);
    const expression = formula && renameInFormula(formula.expression, from, to);
    const moves = row.field === from;
    const retargets = requiredWhen?.field === from;
    const rewrites = !!formula && expression !== formula.expression;
    if (!moves && !retargets && !rewrites) continue;
    const values = {
      transitions: json(row.transitions) ?? null,
      requiredWhen: retargets
        ? { ...requiredWhen, field: to }
        : (requiredWhen ?? null),
      format: row.format ?? null,
      limits: json(row.limits) ?? null,
      defaultValue: json(row.defaultValue) ?? null,
      sequence: json(row.sequence) ?? null,
      formula: formula ? { ...formula, expression } : null,
      restricted: row.restricted ? true : null,
      updatedAt: new Date(),
    };
    const filter = { builderTable: rename.table, field: row.field } as never;
    if (moves) {
      await behaviours.deleteMany({ filter });
      await behaviours.createOne({
        values: { builderTable: rename.table, field: to, ...values } as never,
      });
    } else await behaviours.updateOne({ filter, values: values as never });
    counts.behaviours += 1;
  }

  const files = await tx.repository(FILES_COLLECTION).updateMany({
    filter: { builderTable: rename.table, field: from } as never,
    values: { field: to } as never,
  });
  counts.files = updatedCount(files);

  const history = tx.repository(RECORD_CHANGES_COLLECTION);
  for (const row of await history.findMany({
    filter: { builderTable: rename.table } as never,
  })) {
    const changes = json<{ field: string }[]>(row.changes) ?? [];
    if (!changes.some((change) => change.field === from)) continue;
    await history.updateOne({
      filter: { id: row.id } as never,
      values: {
        changes: changes.map((change) =>
          change.field === from ? { ...change, field: to } : change,
        ),
      } as never,
    });
    counts.history += 1;
  }
  return counts;
}

function text(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function updatedCount(result: unknown): number {
  if (result && typeof result === 'object') {
    const { updatedCount: count, affectedCount } = result as Record<
      string,
      unknown
    >;
    if (typeof count === 'number') return count;
    if (typeof affectedCount === 'number') return affectedCount;
  }
  return 0;
}
