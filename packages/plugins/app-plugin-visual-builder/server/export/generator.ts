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
import type { PageView } from '../../shared/pages.js';
import type { FieldView, TableView } from '../../shared/tables.js';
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
  readonly now: Date;
}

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

/** The migration that takes over the builder table, or creates the table where there is none. */
function migrationOf(table: TableView, name: string): string {
  const fields = [
    { name: 'id', type: 'increments', primaryKey: true, title: 'ID' },
    ...userFields(table).map((field) =>
      definitionOf(
        {
          name: field.name,
          kind: field.kind as Exclude<FieldView['kind'], 'system'>,
          title: field.title,
          ...(field.description ? { description: field.description } : {}),
          ...(field.choices ? { choices: field.choices } : {}),
        },
        field.required,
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
  ];
  const definition = {
    title: table.title,
    ...(table.description ? { description: table.description } : {}),
    fields,
  };
  const copied = [
    ...userFields(table).map((field) => field.name),
    'createdAt',
    'updatedAt',
  ];
  return (
    HEADER +
    `import { defineMigration, type MigrationDefinition } from '@nocobase/db';

const BATCH = 500;

/**
 * Creates the table ${table.name}. Where the visual builder made it, the records of the builder's table
 * (${table.collection}) are copied in, oldest first and with their dates, and the builder's table is dropped, so the
 * builder stops listing it. The records are numbered again from 1 in the same order.
 */
const migration: MigrationDefinition = defineMigration({
  name: ${literal(name)},
  // Rolling back would drop the records the table took over from the builder.
  irreversible: true,
  async up(context) {
    const { builder } = context;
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
    const fields = ${literal(copied, '    ')};
    for (let offset = 0; ; offset += BATCH) {
      const rows = await source.findMany({
        sort: (sort) => sort.field('id').asc(),
        limit: BATCH,
        offset,
      });
      const [first, ...rest] = rows.map((row) =>
        Object.fromEntries(fields.map((field) => [field, row[field] ?? null])),
      );
      if (first) await target.createMany({ values: [first, ...rest] });
      if (rows.length < BATCH) break;
    }
    await builder.dropCollection(${literal(table.collection)});
  },
});

export default migration;
`
  );
}

function serverConfigOf(
  module: string,
  title: string,
  tables: readonly TableView[],
  pageIds: (table: string) => string[],
): string {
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
  | 'choice';

/** The business actions of a table, which a role is granted in the role editor. */
export type TableAction = 'view' | 'create' | 'edit' | 'delete';

export interface TableField {
  readonly name: string;
  readonly kind: FieldKind;
  readonly title: string;
  readonly required: boolean;
  readonly choices?: readonly string[];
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
`
  );
}

function clientConfigOf(module: string, tables: readonly TableView[]): string {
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
  | 'choice';

export interface FieldConfig {
  readonly name: string;
  /** \`system\` for id, createdAt and updatedAt, whose titles are translated. */
  readonly kind: FieldKind | 'system';
  readonly title: string;
  readonly description?: string;
  readonly required: boolean;
  readonly choices?: readonly string[];
}

export interface TableConfig {
  readonly name: string;
  readonly title: string;
  readonly fields: readonly FieldConfig[];
}

export interface BlockConfig {
  readonly kind: 'table' | 'form' | 'details';
  readonly title?: string;
  /** The fields the block shows, in order, by name. */
  readonly fields: readonly string[];
}

export interface PageConfig {
  readonly title: string;
  readonly description?: string;
  readonly table: TableConfig;
  readonly blocks: readonly BlockConfig[];
}

export const TABLES = ${literal(configs)} as const satisfies Record<string, TableConfig>;
`
  );
}

function pageModuleOf(page: PageView, blocks: PageView['blocks']): string {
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
    },
    ui: {
      loading: 'Loading…',
      empty: 'No records yet.',
      count: 'Records: {{count}}',
      previous: 'Previous',
      next: 'Next',
      page: 'Page {{page}} of {{pages}}',
      none: '— None —',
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
    },
  },
  ptBR: {
    system: { id: 'ID', createdAt: 'Criado em', updatedAt: 'Atualizado em' },
    actions: {
      view: 'Abre os registros e os detalhes deles.',
      create: 'Adiciona registros.',
      edit: 'Altera os registros.',
      delete: 'Exclui registros de vez.',
    },
    ui: {
      loading: 'Carregando…',
      empty: 'Nenhum registro ainda.',
      count: 'Registros: {{count}}',
      previous: 'Anterior',
      next: 'Próxima',
      page: 'Página {{page}} de {{pages}}',
      none: '— Nenhum —',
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
    },
  },
  zhCN: {
    system: { id: 'ID', createdAt: '创建时间', updatedAt: '更新时间' },
    actions: {
      view: '查看记录及其详情。',
      create: '添加记录。',
      edit: '修改记录。',
      delete: '永久删除记录。',
    },
    ui: {
      loading: '加载中…',
      empty: '还没有记录。',
      count: '记录：{{count}}',
      previous: '上一页',
      next: '下一页',
      page: '第 {{page}} 页，共 {{pages}} 页',
      none: '— 无 —',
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
    },
  },
} as const;

/** The role editor's entries: each table's business object with its actions, and the object each page uses. */
function permissionsOf(
  module: string,
  tables: readonly TableView[],
  pages: readonly PageView[],
): string {
  const ACTIONS = ['view', 'create', 'edit', 'delete'];
  const selection = {
    business: tables.map((table) => ({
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
    pages: Object.fromEntries(
      pages.map((page) => [
        `${module}${pascal(page.name)}`,
        { primary: [`${module}.${page.table}`] },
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
  }
}

function instructionsOf(
  module: string,
  title: string,
  tables: readonly TableView[],
  pages: readonly PageView[],
  migrations: readonly string[],
  warnings: readonly ExportWarning[],
): string {
  const base = kebab(module);
  const Module = pascal(module);
  return `# Exported from the visual builder: ${module}

These files are the tables and pages built in the visual builder, as code an application made from the default template owns. Copy them into the application's root, keeping their paths, then wire them in as below.

## What is here

- ${migrations.map((name) => `\`database/main/migrations/${name}.ts\``).join(', ')}: one migration per table, which creates it. Where the builder made the table, the migration copies its records in, oldest first and with their dates, and drops the builder's table, so the builder stops listing it; the records are numbered again from 1 in the same order.
- \`server/${base}/\`: the records API under \`/api/${module}/{table}\` (\`routes.ts\`, \`records.ts\`), and the business permissions a role is granted (\`provider.ts\`), all read from \`config.ts\`.
- \`client/pages/${base}/\`: one page per exported page (${pages.map((page) => `\`/${base}/${kebab(page.name)}\``).join(', ') || 'none'}), their routes (\`routes.ts\`), their entries in the role editor (\`permissions.ts\`) and their copy (\`locales.ts\`).

Tables: ${tables.map((table) => `${table.title} (\`${table.name}\`)`).join(', ')}.

## Wire it in

1. In \`server/providers/index.ts\`, import \`${Module}Provider from '../${base}/provider.js'\` and add \`${Module}Provider\` to the list.
2. In \`server/routes/index.ts\`, import \`${module}Routes from '../${base}/routes.js'\` and add \`${module}Routes\` to the list.
3. In \`client/routes.ts\`, import \`${module}Routes from './pages/${base}/routes.js'\` and add \`${module}Routes\` to the array \`createApplicationRoutes()\` returns.
4. In \`client/locales/en-US.ts\`, \`pt-BR.ts\` and \`zh-CN.ts\`, import \`${module}EnUS\`, \`${module}PtBR\` and \`${module}ZhCN\` from \`../pages/${base}/locales.js\` and spread each into its locale, after the system copy.
5. In \`client/pages/settings/permission-workspace.ts\`, import \`${module}Permissions\` from \`../${base}/permissions.js\`, add \`...${module}Permissions.business\` to \`business\` and \`...${module}Permissions.pages\` to \`pages\`, so the role editor shows the module.
6. Run \`bun run fix\`, then \`bun run typecheck\`.
7. Run \`bun run nocobase db apply\` (or start the application), which runs the migrations.

## Then, in the application

- Grant the roles in **Roles and permissions**: each page is listed under **Page access**, and each table under **Operations** («${title}») with View, Create, Edit and Delete. Choose the data scope of View, such as All records: with the default rules a role reads nothing. No role holds them until you grant them; what a role had on the builder tables does not carry over.
- In the visual builder, delete the pages and rules of the exported tables: the builder no longer lists the tables, so they show nothing.
${warnings.length ? `\n## Left out\n\n${warnings.map((warning) => `- ${describeWarning(warning)}`).join('\n')}\n` : ''}`;
}

/** The files of an export, and what it leaves out. */
export function generateExport(input: ExportInput): ExportResult {
  const { module, title } = input;
  const base = kebab(module);
  const names = new Set(input.tables.map((table) => table.name));
  const warnings: ExportWarning[] = [];
  const pages = input.pages
    .filter((page) => names.has(page.table))
    .sort((a, b) => a.name.localeCompare(b.name));
  const tableOf = new Map(input.tables.map((table) => [table.name, table]));
  const pageId = (page: PageView) => `${base}-${kebab(page.name)}`;
  const stamp = stampOf(input.now);
  const migrations = input.tables.map(
    (table, index) => `${stamp}${pad(index + 1)}_create_${snake(table.name)}`,
  );
  if (input.rules) warnings.push({ code: 'rulesLeftOut', rules: input.rules });

  const files: ExportFile[] = [];
  input.tables.forEach((table, index) => {
    files.push({
      path: `database/main/migrations/${migrations[index]}.ts`,
      content: migrationOf(table, migrations[index] ?? ''),
    });
  });
  files.push({
    path: `server/${base}/config.ts`,
    content: serverConfigOf(module, title, input.tables, (table) =>
      pages.filter((page) => page.table === table).map(pageId),
    ),
  });
  for (const [name, content] of Object.entries(SERVER_FILES))
    files.push({ path: `server/${base}/${name}`, content });
  files.push({
    path: `client/pages/${base}/config.ts`,
    content: clientConfigOf(module, input.tables),
  });
  for (const [name, content] of Object.entries(CLIENT_FILES))
    files.push({ path: `client/pages/${base}/${name}`, content });
  for (const page of pages) {
    const table = tableOf.get(page.table);
    const known = new Set(table?.fields.map((field) => field.name));
    const blocks = page.blocks.map((block) => {
      const fields = block.fields.filter((field) => known.has(field));
      if (fields.length < block.fields.length)
        warnings.push({
          code: 'fieldsLeftOut',
          page: page.title,
          fields: block.fields.filter((field) => !known.has(field)),
        });
      return {
        kind: block.kind,
        ...(block.title ? { title: block.title } : {}),
        fields,
      };
    });
    files.push({
      path: `client/pages/${base}/${kebab(page.name)}.tsx`,
      content: pageModuleOf(page, blocks),
    });
  }
  files.push({
    path: `client/pages/${base}/routes.ts`,
    content: routesOf(module, pages),
  });
  files.push({
    path: `client/pages/${base}/permissions.ts`,
    content: permissionsOf(module, input.tables, pages),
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
      migrations,
      warnings,
    ),
  });
  return { files, warnings };
}
