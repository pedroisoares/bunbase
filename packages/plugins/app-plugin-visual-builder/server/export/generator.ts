/**
 * Writes what was built in the builder as code for an application made from the default template. The generator is
 * a pure function of the tables and pages it is given, so the same build always exports the same files but for the
 * migrations' timestamp. What every export carries unchanged lives in `static-files.ts`; this file writes what
 * depends on the build: the migrations, the `config.ts` files the static files read, the page routes and modules,
 * the translations and the instructions to wire it in.
 */
import type {
  ExportFile,
  ExportResult,
  ExportWarning,
} from '../../shared/export.js';
import { ApiError } from '@nocobase/app-server/router';

import { VISUAL_BUILDER_NAMESPACE } from '../../shared/access.js';
import { isValueField } from '../../shared/data.js';
import type {
  ExternalConnectionView,
  ExternalFieldView,
  ExternalTableView,
} from '../../shared/external.js';
import type { PageView } from '../../shared/pages.js';
import {
  linkColumnOf,
  type FieldView,
  type TableView,
} from '../../shared/tables.js';
import { definitionOf, snake } from '../tables/service.js';
import { CLIENT_FILES, SERVER_FILES } from './static-files.js';

export interface ExportInput {
  readonly module: string;
  readonly title: string;
  readonly tables: readonly TableView[];
  /** The builder's pages; those that show an exported table are exported. */
  readonly pages: readonly PageView[];
  /** The number of rules on the exported tables, which are not exported. */
  readonly rules?: number;
  /** The number of documents of the exported tables, which are not exported. */
  readonly documents?: number;
  /** The number of public forms of the exported tables, which are not exported. */
  readonly publicForms?: number;
  /** The registered external tables; those the exported pages' external blocks show are exported for reading. */
  readonly externalTables?: readonly ExternalTableView[];
  /** The external connections the builder reads, which the instructions ask the application to declare. */
  readonly externalConnections?: readonly ExternalConnectionView[];
  readonly now: Date;
}

/** An external table an exported page shows, with the pages that show it and the fields its blocks list records by. */
interface ExportedExternal {
  readonly table: ExternalTableView;
  readonly fields: readonly ExternalFieldView[];
  readonly pages: Set<string>;
  readonly filters: Set<string>;
}

/** A block as the exported page config holds it. */
interface ExportedBlock {
  readonly kind: 'table' | 'form' | 'details' | 'external';
  readonly title?: string;
  readonly fields: readonly string[];
  readonly external?: string;
  readonly via?: string;
  readonly match?: string;
}

/** The columns of an external table the generated code reads: neither hidden, restricted nor of a kind it cannot show. */
function readableColumns(table: ExternalTableView): ExternalFieldView[] {
  return table.fields.filter(
    (field) => !field.hidden && !field.restricted && field.kind !== 'other',
  );
}

const EXTERNAL_KINDS = `export type ExternalFieldKind =
  | 'text'
  | 'longText'
  | 'integer'
  | 'decimal'
  | 'boolean'
  | 'date'
  | 'datetime'
  | 'choice'
  | 'json';`;

const HEADER =
  '// Exported from the visual builder. The application owns this file from now on.\n';

/** `loanRequests` as `LoanRequests`. */
export function pascal(name: string): string {
  return name.charAt(0).toUpperCase() + name.slice(1);
}

/** `loanRequests` as `loan-requests`. */
export function kebab(name: string): string {
  return snake(name).replace(/_/g, '-');
}

/** Source code a literal writes as it is, such as a reference to a constant. */
class Code {
  public constructor(public readonly source: string) {}
}

const IDENTIFIER = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

/** A string as Prettier writes it: in single quotes, unless that needs more escapes than double quotes. */
function quote(text: string): string {
  if (text.includes("'") && !text.includes('"')) return JSON.stringify(text);
  return `'${JSON.stringify(text)
    .slice(1, -1)
    .replace(/\\"/g, '"')
    .replace(/'/g, "\\'")}'`;
}

/**
 * A value as TypeScript source, close to how Prettier writes it so that the application's formatter changes little:
 * objects one property per line, arrays on one line when they fit.
 */
function literal(value: unknown, indent = ''): string {
  if (value instanceof Code) return value.source;
  if (typeof value === 'string') return quote(value);
  if (value === null || typeof value !== 'object') return String(value);
  const inner = `${indent}  `;
  if (Array.isArray(value)) {
    if (!value.length) return '[]';
    const items = value.map((item) => literal(item, inner));
    const inline = `[${items.join(', ')}]`;
    if (!inline.includes('\n') && indent.length + inline.length <= 72)
      return inline;
    return `[\n${items.map((item) => `${inner}${item},`).join('\n')}\n${indent}]`;
  }
  const entries = Object.entries(value).filter(
    ([, item]) => item !== undefined,
  );
  if (!entries.length) return '{}';
  return `{\n${entries
    .map(([key, item]) => {
      const name = IDENTIFIER.test(key) ? key : quote(key);
      const line = `${inner}${name}: ${literal(item, inner)},`;
      // A string too long for the line goes on the next one, as Prettier breaks it.
      return typeof item === 'string' && line.length > 80
        ? `${inner}${name}:\n${inner}  ${quote(item)},`
        : line;
    })
    .join('\n')}\n${indent}}`;
}

/** The database options of a long text column: MySQL's `TEXT` holds 64 KB, less than a record's long text may. */
const LONG_TEXT_COLUMN = new Code(
  "connection.dialect === 'mysql' ? { nativeType: 'longtext' } : {}",
);

const pad = (value: number): string => String(value).padStart(2, '0');

/** The migrations' prefix, the instant to the minute in UTC (`202611301405`), so they sort after older ones. */
function stampOf(now: Date): string {
  return (
    String(now.getUTCFullYear()) +
    pad(now.getUTCMonth() + 1) +
    pad(now.getUTCDate()) +
    pad(now.getUTCHours()) +
    pad(now.getUTCMinutes())
  );
}

function userFields(table: TableView): FieldView[] {
  return table.fields.filter((field) => field.kind !== 'system');
}

/**
 * The migration that creates a table and, where the builder made it, copies the builder table's records in. The
 * records are numbered again from 1 in the order of their ids, so a link's value becomes the new number of the record
 * it linked to, found by its place among the ids of its builder table, which the last migration drops.
 */
function migrationOf(table: TableView, name: string): string {
  const longTexts = userFields(table).some(
    (field) => field.kind === 'longText',
  );
  const fields = [
    { name: 'id', type: 'increments', primaryKey: true, title: 'ID' },
    ...userFields(table).map((field) => ({
      ...definitionOf(
        {
          name: field.name,
          kind: field.kind as Exclude<FieldView['kind'], 'system'>,
          title: field.title,
          ...(field.description ? { description: field.description } : {}),
          ...(field.choices ? { choices: field.choices } : {}),
          ...(field.unique ? { unique: true } : {}),
        },
        field.required,
        field.target,
      ),
      // The export may be installed on another database, so its migration chooses the column's type when it runs.
      ...(field.kind === 'longText' ? { db: LONG_TEXT_COLUMN } : {}),
    })),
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
  // Links and the fields marked for fast search keep their indexes; a unique field has its constraint's.
  const indexes = userFields(table).flatMap((field) => {
    const column =
      field.kind === 'link'
        ? linkColumnOf(field.name)
        : field.indexed
          ? field.name
          : undefined;
    return column === undefined
      ? []
      : [{ name: `${snake(name)}_${snake(column)}_index`, fields: [column] }];
  });
  const definition = {
    title: table.title,
    ...(table.description ? { description: table.description } : {}),
    fields,
    ...(indexes.length ? { indexes } : {}),
  };
  const links = userFields(table).flatMap((field) =>
    field.kind === 'link' && field.target
      ? [
          {
            column: linkColumnOf(field.name),
            source: collectionOf(field.target),
          },
        ]
      : [],
  );
  const copied = [
    ...userFields(table)
      .filter((field) => field.kind !== 'link')
      .map((field) => field.name),
    'createdAt',
    'updatedAt',
  ];
  const linkCode = links.length
    ? `
    // Each link's value becomes the new number of the record it linked to.
    const links = ${literal(links, '    ')};
    const numbers = new Map<string, Map<number, number>>();
    for (const link of links)
      if (!numbers.has(link.source))
        numbers.set(link.source, await renumbered(context, link.source));`
    : '';
  const linkValues = links.length
    ? `
          ...Object.fromEntries(
            links.map((link) => [
              link.column,
              numbers.get(link.source)?.get(Number(row[link.column])) ?? null,
            ]),
          ),`
    : '';
  return (
    HEADER +
    `import {
  defineMigration,${links.length ? '\n  type MigrationContext,' : ''}
  type MigrationDefinition,
} from '@nocobase/db';

const BATCH = 500;
${
  links.length
    ? `
/** The number each record of a builder table gets once copied: its place among the table's ids, from 1. */
async function renumbered(
  context: MigrationContext,
  collection: string,
): Promise<Map<number, number>> {
  const numbers = new Map<number, number>();
  if (!(await context.builder.hasCollection(collection))) return numbers;
  const source = context.repository(collection);
  for (let offset = 0; ; offset += BATCH) {
    const rows = await source.findMany({
      sort: (sort) => sort.field('id').asc(),
      limit: BATCH,
      offset,
    });
    for (const row of rows) numbers.set(Number(row.id), numbers.size + 1);
    if (rows.length < BATCH) break;
  }
  return numbers;
}
`
    : ''
}
/**
 * Creates the table ${table.name}. Where the visual builder made it, the records of the builder's table
 * (${table.collection}) are copied in, oldest first and with their dates; the last migration of the export drops
 * the builder's tables. The records are numbered again from 1 in the same order.
 */
const migration: MigrationDefinition = defineMigration({
  name: ${literal(name)},
  // Rolling back would drop the records the table took over from the builder.
  irreversible: true,
  async up(context) {
    const { builder${longTexts ? ', connection' : ''} } = context;
    await builder.apply([
      {
        type: 'createCollection',
        name: ${literal(table.name)},
        definition: ${literal(definition, '        ')},
      },
    ]);
    if (!(await builder.hasCollection(${literal(table.collection)}))) return;
    // The repositories encode dates, yes or no and decimals as each database stores them, which query would not.
    const source = context.repository(${literal(table.collection)});
    const target = context.repository(${literal(table.name)});
    const fields = ${literal(copied, '    ')};${linkCode}
    for (let offset = 0; ; offset += BATCH) {
      const rows = await source.findMany({
        sort: (sort) => sort.field('id').asc(),
        limit: BATCH,
        offset,
      });
      const [first, ...rest] = rows.map((row) => ({
        ...Object.fromEntries(fields.map((field) => [field, row[field] ?? null])),${linkValues}
      }));
      if (first) await target.createMany({ values: [first, ...rest] });
      if (rows.length < BATCH) break;
    }
  },
});

export default migration;
`
  );
}

/** The last migration: drops the builder's tables the export took over, so the builder stops listing them. */
function dropMigrationOf(tables: readonly TableView[], name: string): string {
  return (
    HEADER +
    `import { defineMigration, type MigrationDefinition } from '@nocobase/db';

/** Drops the visual builder's tables whose records the migrations before this one copied. */
const migration: MigrationDefinition = defineMigration({
  name: ${literal(name)},
  irreversible: true,
  async up({ builder }) {
    for (const collection of ${literal(
      tables.map((table) => table.collection),
      '    ',
    )})
      if (await builder.hasCollection(collection))
        await builder.dropCollection(collection);
  },
});

export default migration;
`
  );
}

/** The builder collection of the exported table `name`. */
function collectionOf(name: string): string {
  return `bb${pascal(name)}`;
}

function serverConfigOf(
  module: string,
  title: string,
  tables: readonly TableView[],
  pageIds: (table: string) => string[],
  externals: readonly ExportedExternal[],
): string {
  const externalConfigs = externals.map(
    ({ table, fields, pages, filters }) => ({
      name: table.name,
      title: table.title,
      connection: table.connection,
      schema: table.schema,
      tableName: table.tableName,
      primaryKey: table.primaryKey,
      resourceId: `${module}.external.${table.name}`,
      pages: [...pages].sort(),
      fields: fields.map((field) => ({
        name: field.name,
        kind: field.kind,
        title: field.title,
      })),
      filters: [...filters].sort(),
    }),
  );
  const configs = tables.map((table) => ({
    name: table.name,
    title: table.title,
    resourceId: `${module}.${table.name}`,
    pages: pageIds(table.name),
    fields: userFields(table).map((field) => ({
      name: field.name,
      kind: field.kind,
      title: field.title,
      required: field.required,
      ...(field.choices ? { choices: field.choices } : {}),
      ...(field.target ? { target: field.target } : {}),
      ...(field.unique ? { unique: true } : {}),
    })),
  }));
  return (
    HEADER +
    `/** What was built: the module, its section of the role editor and its tables. */
export const MODULE = ${literal(module)};

export const SECTION = ${literal(title)};

export type FieldKind =
  | 'text'
  | 'longText'
  | 'integer'
  | 'decimal'
  | 'boolean'
  | 'date'
  | 'datetime'
  | 'choice'
  | 'link';

/** The business actions of a table, which a role is granted in the role editor. */
export type TableAction = 'view' | 'create' | 'edit' | 'delete';

export interface TableField {
  readonly name: string;
  readonly kind: FieldKind;
  readonly title: string;
  readonly required: boolean;
  readonly choices?: readonly string[];
  /** The table a link links to; the link is stored in the column named after the field with Id. */
  readonly target?: string;
  /** Whether no two records may hold the same value. */
  readonly unique?: boolean;
}

export interface TableConfig {
  /** The collection, which is the table's name. */
  readonly name: string;
  readonly title: string;
  /** The business object a role is granted. */
  readonly resourceId: string;
  /** The page grants that open the table's pages, which turn View on in the role editor. */
  readonly pages: readonly string[];
  /** Every field but id, createdAt and updatedAt, which the server fills. */
  readonly fields: readonly TableField[];
}

export const TABLES: readonly TableConfig[] = ${literal(configs)};

/** How an external table's column is shown; columns the builder could not show, hidden or restricted are not read. */
${EXTERNAL_KINDS}

export interface ExternalTableField {
  /** The column's name in the external table. */
  readonly name: string;
  readonly kind: ExternalFieldKind;
  readonly title: string;
}

/** A table of a database another system owns, which the exported pages read and never write. */
export interface ExternalTableConfig {
  readonly name: string;
  readonly title: string;
  /** The connection declared in config.yml under database.connections, with schemaManagement: external. */
  readonly connection: string;
  readonly schema: string;
  readonly tableName: string;
  /** The records are listed in the order of these columns. */
  readonly primaryKey: readonly string[];
  /** The business object whose View action a role is granted to read the records. */
  readonly resourceId: string;
  /** The page grants that open the table's pages, which turn View on in the role editor. */
  readonly pages: readonly string[];
  readonly fields: readonly ExternalTableField[];
  /** The fields a block lists the records by, which the API accepts as \`by\`. */
  readonly filters: readonly string[];
}

export const EXTERNAL_TABLES: readonly ExternalTableConfig[] = ${literal(externalConfigs)};
`
  );
}

function clientConfigOf(
  module: string,
  tables: readonly TableView[],
  externals: readonly ExportedExternal[],
): string {
  const externalConfigs = Object.fromEntries(
    externals.map(({ table, fields }) => [
      table.name,
      {
        name: table.name,
        title: table.title,
        // A row is told apart by its primary key, when every column of it is read.
        key: table.primaryKey.every((column) =>
          fields.some((field) => field.name === column),
        )
          ? table.primaryKey
          : [],
        fields: fields.map((field) => ({
          name: field.name,
          kind: field.kind,
          title: field.title,
          ...(field.description ? { description: field.description } : {}),
        })),
      },
    ]),
  );
  const configs = Object.fromEntries(
    tables.map((table) => [
      table.name,
      {
        name: table.name,
        title: table.title,
        fields: table.fields.map((field) => ({
          name: field.name,
          kind: field.kind,
          title: field.kind === 'system' ? '' : field.title,
          ...(field.description ? { description: field.description } : {}),
          required: field.required,
          ...(field.choices ? { choices: field.choices } : {}),
          ...(field.target ? { target: field.target } : {}),
        })),
      },
    ]),
  );
  return (
    HEADER +
    `/** What was built: the module and its tables as the pages show them. */
export const MODULE = ${literal(module)};

export type FieldKind =
  | 'text'
  | 'longText'
  | 'integer'
  | 'decimal'
  | 'boolean'
  | 'date'
  | 'datetime'
  | 'choice'
  | 'link';

export interface FieldConfig {
  readonly name: string;
  /** \`system\` for id, createdAt and updatedAt, whose titles are translated. */
  readonly kind: FieldKind | 'system';
  readonly title: string;
  readonly description?: string;
  readonly required: boolean;
  readonly choices?: readonly string[];
  /** The table a link field links to. */
  readonly target?: string;
}

export interface TableConfig {
  readonly name: string;
  readonly title: string;
  readonly fields: readonly FieldConfig[];
}

export interface BlockConfig {
  readonly kind: 'table' | 'form' | 'details' | 'external';
  readonly title?: string;
  /** The fields the block shows, in order, by name; for an \`external\` block, fields of its external table. */
  readonly fields: readonly string[];
  /** For an \`external\` block: the external table whose records it lists. */
  readonly external?: string;
  /** For an \`external\` block: the field of the external table that equals \`match\` on the selected record. */
  readonly via?: string;
  /** For an \`external\` block with \`via\`: the field of the page's table, \`id\` included, it is compared with. */
  readonly match?: string;
}

export interface PageConfig {
  readonly title: string;
  readonly description?: string;
  readonly table: TableConfig;
  readonly blocks: readonly BlockConfig[];
}

export const TABLES = ${literal(configs)} as const satisfies Record<string, TableConfig>;

/** How an external table's column is shown. */
${EXTERNAL_KINDS}

export interface ExternalFieldConfig {
  readonly name: string;
  readonly kind: ExternalFieldKind;
  readonly title: string;
  readonly description?: string;
}

/** A table of a database another system owns, which the pages read and never write. */
export interface ExternalTableConfig {
  readonly name: string;
  readonly title: string;
  /** The primary key's columns, which tell the rows apart; empty when the export does not read all of them. */
  readonly key: readonly string[];
  readonly fields: readonly ExternalFieldConfig[];
}

export const EXTERNAL_TABLES: Readonly<Record<string, ExternalTableConfig>> = ${literal(externalConfigs)};
`
  );
}

function pageModuleOf(
  page: PageView,
  blocks: readonly ExportedBlock[],
): string {
  const config = {
    title: page.title,
    description: page.description,
    table: new Code(`TABLES.${page.table}`),
    blocks,
  };
  return (
    HEADER +
    `import type { ReactElement } from 'react';

import { TABLES, type PageConfig } from './config.js';
import { ExportedPage } from './page.js';

const PAGE: PageConfig = ${literal(config)};

export default function ${pascal(page.name)}Page(): ReactElement {
  return <ExportedPage page={PAGE} />;
}
`
  );
}

function routesOf(module: string, pages: readonly PageView[]): string {
  const base = kebab(module);
  const entries = pages.map((page) => {
    const title = `${module}.pages.${page.name}`;
    return literal(
      {
        auth: 'required',
        authz: {
          resource: { type: 'page', id: `${base}-${kebab(page.name)}` },
          action: 'access',
        },
        breadcrumb: { title },
        componentLoader: new Code(
          `() => import(${quote(`./${kebab(page.name)}.js`)})`,
        ),
        name: `${module}${pascal(page.name)}`,
        navigation: { title, icon: new Code('LayoutTemplate') },
        path: `/${base}/${kebab(page.name)}`,
      },
      '  ',
    );
  });
  return (
    HEADER +
    `import {
  defineAppRoutes,
  type AppClientRouteContribution,
} from '@nocobase/app-client/plugins';
import { LayoutTemplate } from 'lucide-react';

/** The exported pages, each behind its own page grant, which Page access in the role editor lists. */
const routes: AppClientRouteContribution = defineAppRoutes([
${entries.map((entry) => `  ${entry},`).join('\n')}
]);

export default routes;
`
  );
}

const UI = {
  enUS: {
    system: { id: 'ID', createdAt: 'Created at', updatedAt: 'Updated at' },
    actions: {
      view: 'Opens the records and their details.',
      create: 'Adds records.',
      edit: 'Changes the records.',
      delete: 'Deletes records for good.',
      externalView:
        'Reads the records of a table in a database another system owns.',
    },
    ui: {
      loading: 'Loading…',
      empty: 'No records yet.',
      count: 'Records: {{count}}',
      previous: 'Previous',
      next: 'Next',
      page: 'Page {{page}} of {{pages}}',
      none: '— None —',
      search: 'Search {{field}}',
      searchPlaceholder: 'Search…',
      unavailable: '— Your role cannot see that table —',
      yes: 'Yes',
      no: 'No',
      formTitle: 'New record',
      formNoAccess: 'Your role cannot add records here.',
      add: 'Add',
      created: 'Record {{id}} added.',
      detailsTitle: 'Details',
      selectRecord: 'Select a row in the table to see its details.',
      edit: 'Edit',
      editTitle: 'Edit record {{id}}',
      delete: 'Delete',
      deleteTitle: 'Delete record {{id}}',
      deleteWarning:
        'The record is deleted from the database. This cannot be undone.',
      cancel: 'Cancel',
      save: 'Save',
      check: 'Check these fields: {{fields}}.',
      forbidden: 'Your role may not do this with these records.',
      notFound: 'The record no longer exists.',
      invalid: 'Some values do not fit the fields.',
      failed: 'Something went wrong. Try again.',
      externalSelect: 'Select a row in the table to see its records here.',
      externalUnavailable:
        'The database of this table did not answer. Try again later.',
    },
  },
  ptBR: {
    system: { id: 'ID', createdAt: 'Criado em', updatedAt: 'Atualizado em' },
    actions: {
      view: 'Abre os registros e os detalhes deles.',
      create: 'Adiciona registros.',
      edit: 'Altera os registros.',
      delete: 'Exclui registros de vez.',
      externalView:
        'Lê os registros de uma tabela de um banco de dados de outro sistema.',
    },
    ui: {
      loading: 'Carregando…',
      empty: 'Nenhum registro ainda.',
      count: 'Registros: {{count}}',
      previous: 'Anterior',
      next: 'Próxima',
      page: 'Página {{page}} de {{pages}}',
      none: '— Nenhum —',
      search: 'Buscar {{field}}',
      searchPlaceholder: 'Buscar…',
      unavailable: '— Seu papel não vê essa tabela —',
      yes: 'Sim',
      no: 'Não',
      formTitle: 'Novo registro',
      formNoAccess: 'Seu papel não pode adicionar registros aqui.',
      add: 'Adicionar',
      created: 'Registro {{id}} adicionado.',
      detailsTitle: 'Detalhes',
      selectRecord: 'Selecione uma linha da tabela para ver os detalhes.',
      edit: 'Editar',
      editTitle: 'Editar o registro {{id}}',
      delete: 'Excluir',
      deleteTitle: 'Excluir o registro {{id}}',
      deleteWarning:
        'O registro é excluído do banco de dados. Isso não pode ser desfeito.',
      cancel: 'Cancelar',
      save: 'Salvar',
      check: 'Confira estes campos: {{fields}}.',
      forbidden: 'Seu papel não pode fazer isso com estes registros.',
      notFound: 'O registro não existe mais.',
      invalid: 'Alguns valores não cabem nos campos.',
      failed: 'Algo deu errado. Tente de novo.',
      externalSelect:
        'Selecione uma linha da tabela para ver os registros aqui.',
      externalUnavailable:
        'O banco de dados desta tabela não respondeu. Tente mais tarde.',
    },
  },
  zhCN: {
    system: { id: 'ID', createdAt: '创建时间', updatedAt: '更新时间' },
    actions: {
      view: '查看记录及其详情。',
      create: '添加记录。',
      edit: '修改记录。',
      delete: '永久删除记录。',
      externalView: '读取其他系统数据库中某个表的记录。',
    },
    ui: {
      loading: '加载中…',
      empty: '还没有记录。',
      count: '记录：{{count}}',
      previous: '上一页',
      next: '下一页',
      page: '第 {{page}} 页，共 {{pages}} 页',
      none: '— 无 —',
      search: '搜索{{field}}',
      searchPlaceholder: '搜索…',
      unavailable: '— 你的角色无法查看该表 —',
      yes: '是',
      no: '否',
      formTitle: '新记录',
      formNoAccess: '你的角色不能在这里添加记录。',
      add: '添加',
      created: '已添加记录 {{id}}。',
      detailsTitle: '详情',
      selectRecord: '在表格中选择一行查看详情。',
      edit: '编辑',
      editTitle: '编辑记录 {{id}}',
      delete: '删除',
      deleteTitle: '删除记录 {{id}}',
      deleteWarning: '记录将从数据库中删除，无法撤销。',
      cancel: '取消',
      save: '保存',
      check: '请检查这些字段：{{fields}}。',
      forbidden: '你的角色不能对这些记录执行此操作。',
      notFound: '该记录已不存在。',
      invalid: '部分值不符合字段要求。',
      failed: '出了点问题，请重试。',
      externalSelect: '在表格中选择一行，在这里查看相关记录。',
      externalUnavailable: '该表所在的数据库没有响应，请稍后重试。',
    },
  },
} as const;

/** The role editor's entries: each table's business object with its actions, and the object each page uses. */
function permissionsOf(
  module: string,
  tables: readonly TableView[],
  pages: readonly PageView[],
  externals: readonly ExportedExternal[],
): string {
  const ACTIONS = ['view', 'create', 'edit', 'delete'];
  const related = (page: PageView) =>
    externals
      .filter(({ pages: shown }) =>
        shown.has(`${kebab(module)}-${kebab(page.name)}`),
      )
      .map(({ table }) => `${module}.external.${table.name}`);
  const selection = {
    business: [
      ...tables.map((table) => ({
        type: 'composite',
        id: `${module}.${table.name}`,
        actions: ACTIONS,
        actionDescriptions: Object.fromEntries(
          ACTIONS.map((action) => [
            action,
            { key: `${module}.actions.${action}` },
          ]),
        ),
        scopeOrder: ['allRecords', 'customFilter'],
        // Create adds a record, so it has no existing records to choose a range of.
        hiddenActionScopes: { create: [table.name] },
      })),
      // An external table is only read: View is its one action, without a data scope.
      ...externals.map(({ table }) => ({
        type: 'composite',
        id: `${module}.external.${table.name}`,
        actions: ['view'],
        actionDescriptions: {
          view: { key: `${module}.actions.externalView` },
        },
      })),
    ],
    pages: Object.fromEntries(
      pages.map((page) => [
        `${module}${pascal(page.name)}`,
        {
          primary: [`${module}.${page.table}`],
          ...(related(page).length ? { related: related(page) } : {}),
        },
      ]),
    ),
  };
  return (
    HEADER +
    `import type { PermissionWorkspaceSelection } from '@nocobase/app-plugin-authorization/client/settings';

/** Spread into client/pages/settings/permission-workspace.ts, so the role editor shows the module's objects. */
export const ${module}Permissions = ${literal(selection)} satisfies Pick<PermissionWorkspaceSelection, 'business' | 'pages'>;
`
  );
}

function localesOf(module: string, pages: readonly PageView[]): string {
  const titles = Object.fromEntries(
    pages.map((page) => [page.name, page.title]),
  );
  const locale = (language: keyof typeof UI) =>
    literal({ [module]: { pages: titles, ...UI[language] } });
  return (
    HEADER +
    `/**
 * The module's copy, spread into the application's locales. Page titles are written once, as they were built; the
 * rest is translated.
 */
export const ${module}EnUS = ${locale('enUS')};

export const ${module}PtBR: typeof ${module}EnUS = ${locale('ptBR')};

export const ${module}ZhCN: typeof ${module}EnUS = ${locale('zhCN')};
`
  );
}

/** A warning as the instructions write it, in English for the developer. */
function describeWarning(warning: ExportWarning): string {
  switch (warning.code) {
    case 'rulesLeftOut':
      return `${warning.rules} rule(s) on these tables are not exported: the generated code sends no notifications. Send them from the routes with the notification plugin's notify().`;
    case 'fieldsLeftOut':
      return `The page "${warning.page}" shows fields its table no longer has (${warning.fields.join(', ')}); they are left out.`;
    case 'relatedLeftOut':
      return `The page "${warning.page}" lists related records in ${warning.blocks} block(s), which are not exported. Add them to the page with the table block and a filter on the link.`;
    case 'externalLeftOut':
      return `The page "${warning.page}" shows ${warning.blocks} external block(s) that are not exported: their external table is no longer registered in the builder, or the field they list records by is restricted or hidden.`;
    case 'externalReadOnly':
      return `The external table "${warning.table}" is exported for reading only: the generated code writes none of its records and has no level that limits a role to the records it owns. Add writes to \`external.ts\` with the checks the builder made, if the application needs them.`;
    case 'externalRestrictedLeftOut':
      return `The restricted columns of the external table "${warning.table}" (${warning.fields.join(', ')}) are not exported: the generated code does not read them. Add them to \`EXTERNAL_TABLES\` in the server's \`config.ts\` and check who may read them in \`external.ts\`.`;
    case 'chartsLeftOut':
      return `The page "${warning.page}" shows ${warning.blocks} chart block(s), which the exported page leaves out. Work their totals out in the page component to show them.`;
    case 'calendarAsTable':
      return `The page "${warning.page}" shows its records on a calendar in ${warning.blocks} block(s), exported as table blocks. Place the records by their date in the page component to show them on a calendar.`;
    case 'kanbanAsTable':
      return `The page "${warning.page}" shows its records as a kanban in ${warning.blocks} block(s), exported as table blocks. Group the records by their choice field in the page component to show them as a kanban.`;
    case 'listFormatLeftOut':
      return `The page "${warning.page}" groups its records, shows totals or colours rows in ${warning.blocks} table block(s); the exported table blocks list the records without them. Add them to the page component.`;
    case 'attachmentsLeftOut':
      return `The attachment fields of "${warning.table}" (${warning.fields.join(', ')}) are not exported, nor their files: the generated table has no column for them. Add them with the file plugin's repository, as a file collection related to the table.`;
    case 'formulasLeftOut':
      return `The calculated fields of "${warning.table}" (${warning.fields.join(', ')}) are exported as plain fields with the values they hold; the generated records API neither works them out nor refuses a value for them. Work them out in \`records.ts\` before saving.`;
    case 'usersAsText':
      return `The user fields of "${warning.table}" (${warning.fields.join(', ')}) are exported as text fields holding the id of the user, without checking that the user exists or showing their name. Show the name through the users plugin's service.`;
    case 'behavioursLeftOut':
      return `The fields of "${warning.table}" (${warning.fields.join(', ')}) allow only some changes between their choices, or are required only under a condition; the generated records API does not check this. Check it in \`records.ts\` before saving.`;
    case 'documentsLeftOut':
      return `${warning.documents} printable document(s) of these tables are not exported. Print them from a page of the application, filling the text with the record's values.`;
    case 'publicFormsLeftOut':
      return `${warning.forms} public form(s) of these tables are not exported. The generated application takes no submissions from visitors who are not signed in.`;
    case 'restrictedLeftOut':
      return `The fields of "${warning.table}" (${warning.fields.join(', ')}) are restricted to some roles; the generated records API lets whoever reads the table read and change them, and keeps neither who created each record nor its history. Check the fields in \`records.ts\`.`;
    case 'filterLeftOut':
      return `${warning.blocks} table block(s) of the page "${warning.page}" list only the records that meet their conditions; the exported page lists them all. Add the conditions to the generated table block as filters on the records API.`;
    case 'viewsLeftOut':
      return `The page "${warning.page}" offers ${warning.views} saved view(s) (${warning.titles.join(', ')}), which are not exported, nor are its search and column ordering. Add them to the generated table block as filters on the records API.`;
  }
}

function instructionsOf(
  module: string,
  title: string,
  tables: readonly TableView[],
  pages: readonly PageView[],
  migrations: readonly string[],
  warnings: readonly ExportWarning[],
  externals: readonly ExportedExternal[],
  connections: readonly ExternalConnectionView[],
): string {
  const base = kebab(module);
  const Module = pascal(module);
  const used = [...new Set(externals.map(({ table }) => table.connection))]
    .sort()
    .map(
      (name): { name: string; dialect: string; databaseName?: string } =>
        connections.find((connection) => connection.name === name) ?? {
          name,
          dialect: '',
        },
    );
  const declared = used
    .map((connection) => {
      const env = `DB_${snake(connection.name).toUpperCase()}_PASSWORD`;
      const database =
        connection.dialect === 'oracle'
          ? `      serviceName: ${connection.databaseName ?? 'replace-with-the-service-name'}`
          : connection.dialect === 'sqlite'
            ? `      filename: replace-with-the-file`
            : `      database: ${connection.databaseName ?? 'replace-with-the-database'}`;
      return [
        `    ${connection.name}:`,
        `      dialect: ${connection.dialect || 'replace-with-the-dialect'}`,
        ...(connection.dialect === 'sqlite'
          ? []
          : [`      host: replace-with-the-host`]),
        database,
        ...(connection.dialect === 'sqlite'
          ? []
          : [
              `      username: replace-with-an-account-that-may-only-select`,
              `      password: replace-with-the-password # or ${env}`,
            ]),
        `      schemaManagement: external`,
      ].join('\n');
    })
    .join('\n');
  const externalSection = externals.length
    ? `
## External tables

The pages read ${externals.map(({ table }) => `${table.title} (\`${table.name}\`)`).join(', ')} from the database another system owns, through \`server/${base}/external.ts\` and \`/api/${module}/external/{table}\`, without copying their records and without writing them. Unless \`config.yml\` already declares ${used.length === 1 ? 'its connection' : 'their connections'} (one registered on screen in the builder is not in the file), declare ${used.length === 1 ? 'it' : 'them'} under the name the builder used, with an account that may only read; the generated code runs no migration on ${used.length === 1 ? 'it' : 'them'}:

\`\`\`yaml
database:
  connections:
${declared}
\`\`\`

Keep the password out of the file: declare the variable with \`connectionEnvironment\` as \`config.example.yml\` shows. In **Roles and permissions**, each external table is listed under **Operations** («${title}») with View, which no role holds until you grant it.
`
    : '';
  return `# Exported from the visual builder: ${module}

These files are the tables and pages built in the visual builder, as code an application made from the default template owns. Copy them into the application's root, keeping their paths, then wire them in as below.

## What is here

- ${migrations.map((name) => `\`database/main/migrations/${name}.ts\``).join(', ')}: one migration per table, which creates it, then one that drops the builder's tables. Where the builder made a table, its migration copies its records in, oldest first and with their dates; the records are numbered again from 1 in the same order, and links follow the records they linked to. Once the last migration runs, the builder stops listing the tables.
- \`server/${base}/\`: the records API under \`/api/${module}/{table}\` (\`routes.ts\`, \`records.ts\`), the reading of the external tables (\`external.ts\`), and the business permissions a role is granted (\`provider.ts\`), all read from \`config.ts\`.
- \`client/pages/${base}/\`: one page per exported page (${pages.map((page) => `\`/${base}/${kebab(page.name)}\``).join(', ') || 'none'}), their routes (\`routes.ts\`), their entries in the role editor (\`permissions.ts\`) and their copy (\`locales.ts\`).

Tables: ${tables.map((table) => `${table.title} (\`${table.name}\`)`).join(', ')}.

## Wire it in

1. In \`server/providers/index.ts\`, import \`${Module}Provider from '../${base}/provider.js'\` and add \`${Module}Provider\` to the list.
2. In \`server/routes/index.ts\`, import \`${module}Routes from '../${base}/routes.js'\` and add \`${module}Routes\` to the list.
3. In \`client/routes.ts\`, import \`${module}Routes from './pages/${base}/routes.js'\` and add \`${module}Routes\` to the array \`createApplicationRoutes()\` returns.
4. In \`client/locales/en-US.ts\`, \`pt-BR.ts\` and \`zh-CN.ts\`, import \`${module}EnUS\`, \`${module}PtBR\` and \`${module}ZhCN\` from \`../pages/${base}/locales.js\` and spread each into its locale, after the system copy.
5. In \`client/pages/settings/permission-workspace.ts\`, import \`${module}Permissions\` from \`../${base}/permissions.js\`, add \`...${module}Permissions.business\` to \`business\` and spread \`...${module}Permissions.pages\` into the \`pages\` object, adding it if the selection has none, so the role editor shows the module.
6. Run \`bun run fix\`, then \`bun run typecheck\`.
7. Run \`bun run nocobase db apply\` (or start the application), which runs the migrations.

## Then, in the application

- Grant the roles in **Roles and permissions**: each page is listed under **Page access**, and each table under **Operations** («${title}») with View, Create, Edit and Delete. Choose the data scope of View, such as All records: with the default rules a role reads nothing. No role holds them until you grant them; what a role had on the builder tables does not carry over.
- In the visual builder, delete the pages and rules of the exported tables: the builder no longer lists the tables, so they show nothing.
${externalSection}${warnings.length ? `\n## Left out\n\n${warnings.map((warning) => `- ${describeWarning(warning)}`).join('\n')}\n` : ''}`;
}

/** The files of an export, and what it leaves out. */
export function generateExport(source: ExportInput): ExportResult {
  const { module, title } = source;
  // Attachment fields keep their files in the builder's file storage, which the generated code does not use.
  const attachments = source.tables.flatMap((table) => {
    const fields = table.fields.filter((field) => !isValueField(field));
    return fields.length
      ? [
          {
            code: 'attachmentsLeftOut' as const,
            table: table.title,
            fields: fields.map((field) => field.title),
          },
        ]
      : [];
  });
  // The states and conditional requirements the builder checks on save, which the generated API does not.
  const behaviours = source.tables.flatMap((table) => {
    const fields = table.fields.filter(
      (field) => field.transitions || field.requiredWhen,
    );
    return fields.length
      ? [
          {
            code: 'behavioursLeftOut' as const,
            table: table.title,
            fields: fields.map((field) => field.title),
          },
        ]
      : [];
  });
  const hidden = new Set(
    source.tables.flatMap((table) =>
      table.fields
        .filter((field) => !isValueField(field))
        .map((field) => `${table.name}.${field.name}`),
    ),
  );
  // The generated code knows no users: a user field becomes a text field holding the person's id.
  const people = source.tables.flatMap((table) => {
    const fields = table.fields.filter((field) => field.kind === 'user');
    return fields.length
      ? [
          {
            code: 'usersAsText' as const,
            table: table.title,
            fields: fields.map((field) => field.title),
          },
        ]
      : [];
  });
  // The generated code keeps a calculated field's values but does not work them out.
  const calculatedFields = source.tables.flatMap((table) => {
    const fields = table.fields.filter((field) => field.formula);
    return fields.length
      ? [
          {
            code: 'formulasLeftOut' as const,
            table: table.title,
            fields: fields.map((field) => field.title),
          },
        ]
      : [];
  });
  const input: ExportInput = {
    ...source,
    tables: source.tables.map((table) => ({
      ...table,
      fields: table.fields
        .filter(isValueField)
        .map((field) =>
          field.kind === 'user' ? { ...field, kind: 'text' as const } : field,
        ),
    })),
  };
  const base = kebab(module);
  const names = new Set(input.tables.map((table) => table.name));
  const missing = input.tables.flatMap((table) =>
    userFields(table).flatMap((field) =>
      field.kind === 'link' && field.target && !names.has(field.target)
        ? [`${table.name}.${field.name} → ${field.target}`]
        : [],
    ),
  );
  if (missing.length)
    throw new ApiError({
      status: 'FAILED_PRECONDITION',
      reason: 'LINK_TARGET_NOT_EXPORTED',
      domain: VISUAL_BUILDER_NAMESPACE,
      message: `Export the tables these fields link to as well: ${missing.join(', ')}.`,
      metadata: { links: missing.join(', ') },
    });
  const warnings: ExportWarning[] = [];
  const pages = input.pages
    .filter((page) => names.has(page.table))
    .sort((a, b) => a.name.localeCompare(b.name));
  const tableOf = new Map(input.tables.map((table) => [table.name, table]));
  const pageId = (page: PageView) => `${base}-${kebab(page.name)}`;
  const stamp = stampOf(input.now);
  // A table is created after the tables it links to, so its links find them.
  const ordered = linkOrder(input.tables);
  const migrations = ordered.map(
    (table, index) => `${stamp}${pad(index + 1)}_create_${snake(table.name)}`,
  );
  const dropName = `${stamp}${pad(ordered.length + 1)}_drop_builder_tables`;
  if (input.rules) warnings.push({ code: 'rulesLeftOut', rules: input.rules });
  if (input.documents)
    warnings.push({ code: 'documentsLeftOut', documents: input.documents });
  if (input.publicForms)
    warnings.push({ code: 'publicFormsLeftOut', forms: input.publicForms });
  // Who may read the restricted fields, which the generated API does not know.
  const restricted = source.tables.flatMap((table) => {
    const fields = table.fields.filter((field) => field.restricted);
    return fields.length
      ? [
          {
            code: 'restrictedLeftOut' as const,
            table: table.title,
            fields: fields.map((field) => field.title),
          },
        ]
      : [];
  });
  warnings.push(
    ...attachments,
    ...behaviours,
    ...restricted,
    ...people,
    ...calculatedFields,
  );

  const files: ExportFile[] = [];
  ordered.forEach((table, index) => {
    files.push({
      path: `database/main/migrations/${migrations[index]}.ts`,
      content: migrationOf(table, migrations[index] ?? ''),
    });
  });
  files.push({
    path: `database/main/migrations/${dropName}.ts`,
    content: dropMigrationOf(ordered, dropName),
  });
  // The configs are written once the pages tell which external tables they show; their places come first.
  const serverConfig =
    files.push({ path: `server/${base}/config.ts`, content: '' }) - 1;
  for (const [name, content] of Object.entries(SERVER_FILES))
    files.push({ path: `server/${base}/${name}`, content });
  const clientConfig =
    files.push({ path: `client/pages/${base}/config.ts`, content: '' }) - 1;
  for (const [name, content] of Object.entries(CLIENT_FILES))
    files.push({ path: `client/pages/${base}/${name}`, content });
  const externalTables = new Map(
    (source.externalTables ?? []).map((table) => [table.name, table]),
  );
  const exportedExternals = new Map<string, ExportedExternal>();
  /** An external block as the exported page shows it, or undefined when it cannot be exported. */
  const externalBlockOf = (
    page: PageView,
    block: PageView['blocks'][number],
    known: ReadonlySet<string>,
  ): ExportedBlock | undefined => {
    const table = externalTables.get(block.table ?? '');
    if (!table) return undefined;
    const fields = readableColumns(table);
    const readable = new Set(fields.map((field) => field.name));
    const filtered = block.via !== undefined && block.match !== undefined;
    // Listing by a column the role may not read, or by a field the page's table no longer has, would show the wrong records.
    if (
      filtered &&
      (!readable.has(block.via ?? '') ||
        !known.has(block.match ?? '') ||
        hidden.has(`${page.table}.${block.match ?? ''}`))
    )
      return undefined;
    const all = new Set(table.fields.map((field) => field.name));
    const gone = block.fields.filter((field) => !all.has(field));
    if (gone.length)
      warnings.push({ code: 'fieldsLeftOut', page: page.title, fields: gone });
    const entry = exportedExternals.get(table.name) ?? {
      table,
      fields,
      pages: new Set<string>(),
      filters: new Set<string>(),
    };
    entry.pages.add(pageId(page));
    if (filtered && block.via) entry.filters.add(block.via);
    exportedExternals.set(table.name, entry);
    return {
      kind: 'external' as const,
      ...(block.title ? { title: block.title } : {}),
      fields: block.fields.filter((field) => readable.has(field)),
      external: table.name,
      ...(filtered ? { via: block.via, match: block.match } : {}),
    };
  };
  for (const page of pages) {
    const table = tableOf.get(page.table);
    const known = new Set(table?.fields.map((field) => field.name));
    const related = page.blocks.filter((block) => block.kind === 'related');
    if (related.length)
      warnings.push({
        code: 'relatedLeftOut',
        page: page.title,
        blocks: related.length,
      });
    const kanbans = page.blocks.filter((block) => block.kind === 'kanban');
    if (kanbans.length)
      warnings.push({
        code: 'kanbanAsTable',
        page: page.title,
        blocks: kanbans.length,
      });
    const charts = page.blocks.filter((block) => block.kind === 'chart');
    if (charts.length)
      warnings.push({
        code: 'chartsLeftOut',
        page: page.title,
        blocks: charts.length,
      });
    const calendars = page.blocks.filter((block) => block.kind === 'calendar');
    if (calendars.length)
      warnings.push({
        code: 'calendarAsTable',
        page: page.title,
        blocks: calendars.length,
      });
    const formatted = page.blocks.filter(
      (block) =>
        block.kind === 'table' &&
        (block.groupBy !== undefined ||
          block.totals !== undefined ||
          block.rowColors !== undefined),
    );
    if (formatted.length)
      warnings.push({
        code: 'listFormatLeftOut',
        page: page.title,
        blocks: formatted.length,
      });
    const filtered = page.blocks.filter((block) => block.filter?.length);
    if (filtered.length)
      warnings.push({
        code: 'filterLeftOut',
        page: page.title,
        blocks: filtered.length,
      });
    const views = page.blocks.flatMap((block) => block.views ?? []);
    if (views.length)
      warnings.push({
        code: 'viewsLeftOut',
        page: page.title,
        views: views.length,
        titles: views.map((view) => view.title),
      });
    let externalLeftOut = 0;
    const blocks = page.blocks.flatMap((block): ExportedBlock[] => {
      if (block.kind === 'external') {
        const config = externalBlockOf(page, block, known);
        if (!config) externalLeftOut += 1;
        return config ? [config] : [];
      }
      if (block.kind === 'related' || block.kind === 'chart') return [];
      const shown = block.fields.filter(
        (field) => !hidden.has(`${page.table}.${field}`),
      );
      const fields = shown.filter((field) => known.has(field));
      if (fields.length < shown.length)
        warnings.push({
          code: 'fieldsLeftOut',
          page: page.title,
          fields: shown.filter((field) => !known.has(field)),
        });
      return [
        {
          kind:
            block.kind === 'kanban' || block.kind === 'calendar'
              ? ('table' as const)
              : block.kind,
          ...(block.title ? { title: block.title } : {}),
          fields,
        },
      ];
    });
    if (externalLeftOut)
      warnings.push({
        code: 'externalLeftOut',
        page: page.title,
        blocks: externalLeftOut,
      });
    files.push({
      path: `client/pages/${base}/${kebab(page.name)}.tsx`,
      content: pageModuleOf(page, blocks),
    });
  }
  const externals = [...exportedExternals.values()].sort((a, b) =>
    a.table.name.localeCompare(b.table.name),
  );
  for (const { table } of externals) {
    if (table.writable || table.owner)
      warnings.push({ code: 'externalReadOnly', table: table.title });
    const restrictedColumns = table.fields.filter(
      (field) => field.restricted && !field.hidden && field.kind !== 'other',
    );
    if (restrictedColumns.length)
      warnings.push({
        code: 'externalRestrictedLeftOut',
        table: table.title,
        fields: restrictedColumns.map((field) => field.title),
      });
  }
  files[serverConfig] = {
    path: `server/${base}/config.ts`,
    content: serverConfigOf(
      module,
      title,
      input.tables,
      (table) => pages.filter((page) => page.table === table).map(pageId),
      externals,
    ),
  };
  files[clientConfig] = {
    path: `client/pages/${base}/config.ts`,
    content: clientConfigOf(module, input.tables, externals),
  };
  files.push({
    path: `client/pages/${base}/routes.ts`,
    content: routesOf(module, pages),
  });
  files.push({
    path: `client/pages/${base}/permissions.ts`,
    content: permissionsOf(module, input.tables, pages, externals),
  });
  files.push({
    path: `client/pages/${base}/locales.ts`,
    content: localesOf(module, pages),
  });
  files.push({
    path: `EXPORT-${base}.md`,
    content: instructionsOf(
      module,
      title,
      input.tables,
      pages,
      [...migrations, dropName],
      warnings,
      externals,
      source.externalConnections ?? [],
    ),
  });
  return { files, warnings };
}

/** The tables, each after the tables it links to where links allow it; a cycle keeps the given order. */
function linkOrder(tables: readonly TableView[]): TableView[] {
  const byName = new Map(tables.map((table) => [table.name, table]));
  const ordered: TableView[] = [];
  const visiting = new Set<string>();
  const visit = (table: TableView) => {
    if (ordered.includes(table) || visiting.has(table.name)) return;
    visiting.add(table.name);
    for (const field of table.fields) {
      const target =
        field.kind === 'link' && field.target
          ? byName.get(field.target)
          : undefined;
      if (target && target !== table) visit(target);
    }
    visiting.delete(table.name);
    ordered.push(table);
  };
  tables.forEach(visit);
  return ordered;
}
