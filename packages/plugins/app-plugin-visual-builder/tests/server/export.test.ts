import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import { createDatabaseTest } from '@nocobase/app-testing/server';
import type { DatabaseConnection, MigrationDefinition } from '@nocobase/db';
import { describe, expect, it } from 'vitest';

import { generateExport } from '../../server/export/generator.js';
import { VisualBuilderRecords } from '../../server/tables/records.js';
import { VisualBuilderTables } from '../../server/tables/service.js';
import type { PageView } from '../../shared/pages.js';
import type { TableView } from '../../shared/tables.js';

const test = createDatabaseTest({
  migrations: [
    {
      packageName: '@nocobase/app-plugin-visual-builder',
      directory: path.resolve(import.meta.dirname, '../../database/migrations'),
    },
  ],
});

const system = (name: string, title: string) =>
  ({ name, kind: 'system', title, required: false }) as const;

const loans: TableView = {
  name: 'loanRequests',
  collection: 'bbLoanRequests',
  tableName: 'bb_loan_requests',
  title: 'Empréstimos',
  fields: [
    system('id', 'ID'),
    { name: 'borrower', kind: 'text', title: 'Quem pegou', required: true },
    {
      name: 'item',
      kind: 'choice',
      title: 'Equipamento',
      required: false,
      choices: ['Notebook', "Projetor d'água"],
    },
    { name: 'dueDate', kind: 'date', title: 'Até', required: false },
    system('createdAt', 'Created at'),
    system('updatedAt', 'Updated at'),
  ],
};

const desk: PageView = {
  name: 'loanDesk',
  title: 'Balcão',
  description: 'Peça e acompanhe.',
  table: 'loanRequests',
  blocks: [
    {
      kind: 'table',
      title: 'Pedidos',
      fields: ['borrower', 'gone', 'createdAt'],
    },
    { kind: 'form', fields: ['borrower', 'item'] },
  ],
  createdAt: '2026-11-30T00:00:00.000Z',
  updatedAt: '2026-11-30T00:00:00.000Z',
};

const other: PageView = {
  ...desk,
  name: 'assetList',
  table: 'assets',
  blocks: [],
};

/** Runs the export's migrations in order, each written beside the test so it resolves @nocobase/db as an application would. */
async function runMigrations(
  connection: DatabaseConnection,
  files: readonly { path: string; content: string }[],
): Promise<void> {
  const directory = await mkdtemp(path.join(import.meta.dirname, '.export-'));
  try {
    for (const [index, migration] of files
      .filter((file) => file.path.startsWith('database/'))
      .entries()) {
      const file = path.join(directory, `migration${index}.ts`);
      await writeFile(file, migration.content);
      const { default: loaded } = (await import(pathToFileURL(file).href)) as {
        default: MigrationDefinition;
      };
      await loaded.up({
        builder: connection.builder,
        connection,
        repository: (collection: string) => connection.repository(collection),
      } as never);
    }
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

function exported() {
  return generateExport({
    module: 'loanDesk',
    title: 'Empréstimos',
    tables: [loans],
    pages: [desk, other],
    rules: 2,
    now: new Date('2026-11-30T14:05:00Z'),
  });
}

describe('generateExport', () => {
  it('exports a calendar block as a table block, and says so', () => {
    const { files, warnings } = generateExport({
      module: 'loanDesk',
      title: 'Empréstimos',
      tables: [loans],
      pages: [
        {
          ...desk,
          blocks: [
            {
              kind: 'calendar',
              dateField: 'dueDate',
              fields: ['borrower'],
            },
          ],
        },
      ],
      rules: 0,
      now: new Date('2026-11-30T14:05:00Z'),
    });
    const page = files.find((file) => file.path.endsWith('/loan-desk.tsx'));
    expect(page?.content).toContain("kind: 'table',");
    expect(page?.content).not.toContain('calendar');
    expect(warnings).toContainEqual({
      code: 'calendarAsTable',
      page: 'Balcão',
      blocks: 1,
    });
  });

  it('leaves the chart blocks of a page out, and says so', () => {
    const { files, warnings } = generateExport({
      module: 'loanDesk',
      title: 'Empréstimos',
      tables: [loans],
      pages: [
        {
          ...desk,
          blocks: [
            { kind: 'table', fields: ['borrower'] },
            {
              kind: 'chart',
              fields: ['id'],
              chart: { type: 'bars', total: 'count' },
              groupBy: 'item',
            },
          ],
        },
      ],
      rules: 0,
      now: new Date('2026-11-30T14:05:00Z'),
    });
    const page = files.find((file) => file.path.endsWith('/loan-desk.tsx'));
    expect(page?.content).not.toContain('chart');
    expect(warnings).toContainEqual({
      code: 'chartsLeftOut',
      page: 'Balcão',
      blocks: 1,
    });
  });
  it('writes a migration per table, the server and client modules and the instructions', () => {
    const { files } = exported();
    expect(files.map((file) => file.path)).toEqual([
      'database/main/migrations/20261130140501_create_loan_requests.ts',
      'database/main/migrations/20261130140502_drop_builder_tables.ts',
      'server/loan-desk/config.ts',
      'server/loan-desk/records.ts',
      'server/loan-desk/external.ts',
      'server/loan-desk/provider.ts',
      'server/loan-desk/routes.ts',
      'client/pages/loan-desk/config.ts',
      'client/pages/loan-desk/api.ts',
      'client/pages/loan-desk/blocks.tsx',
      'client/pages/loan-desk/page.tsx',
      'client/pages/loan-desk/loan-desk.tsx',
      'client/pages/loan-desk/routes.ts',
      'client/pages/loan-desk/permissions.ts',
      'client/pages/loan-desk/locales.ts',
      'EXPORT-loan-desk.md',
    ]);
  });

  it('exports only the pages of the exported tables, without the fields their table no longer has', () => {
    const { files, warnings } = exported();
    const page = files.find((file) => file.path.endsWith('/loan-desk.tsx'));
    expect(page?.content).toContain('table: TABLES.loanRequests,');
    expect(page?.content).toContain("fields: ['borrower', 'createdAt'],");
    expect(page?.content).not.toContain("'gone'");
    expect(files.some((file) => file.path.includes('asset-list'))).toBe(false);
    expect(warnings).toEqual([
      { code: 'rulesLeftOut', rules: 2 },
      { code: 'fieldsLeftOut', page: 'Balcão', fields: ['gone'] },
    ]);
  });

  it('leaves attachment fields and their files out, wherever a page shows them', () => {
    const { files, warnings } = generateExport({
      module: 'loanDesk',
      title: 'Empréstimos',
      tables: [
        {
          ...loans,
          fields: [
            ...loans.fields,
            {
              name: 'photos',
              kind: 'attachment',
              title: 'Fotos',
              required: false,
            },
          ],
        },
      ],
      pages: [
        {
          ...desk,
          blocks: [{ kind: 'details', fields: ['borrower', 'photos'] }],
        },
      ],
      rules: 0,
      now: new Date('2026-11-30T14:05:00Z'),
    });
    expect(warnings).toEqual([
      { code: 'attachmentsLeftOut', table: 'Empréstimos', fields: ['Fotos'] },
    ]);
    expect(files.map((file) => file.content).join('\n')).not.toContain(
      'photos',
    );
  });

  it('says which fields allow only some changes or are required under a condition', () => {
    const { warnings } = generateExport({
      module: 'loanDesk',
      title: 'Empréstimos',
      tables: [
        {
          ...loans,
          fields: loans.fields.map((field) =>
            field.kind === 'choice'
              ? { ...field, transitions: { [field.choices![0]!]: [] } }
              : field,
          ),
        },
      ],
      pages: [desk],
      rules: 0,
      now: new Date('2026-11-30T14:05:00Z'),
    });
    expect(warnings).toContainEqual({
      code: 'behavioursLeftOut',
      table: 'Empréstimos',
      fields: [loans.fields.find((field) => field.kind === 'choice')!.title],
    });
  });

  it('names the business object, the page grant and the route after the module', () => {
    const { files } = exported();
    const content = (suffix: string) =>
      files.find((file) => file.path.endsWith(suffix))?.content ?? '';
    expect(content('server/loan-desk/config.ts')).toContain(
      "resourceId: 'loanDesk.loanRequests',",
    );
    expect(content('server/loan-desk/config.ts')).toContain(
      "pages: ['loan-desk-loan-desk'],",
    );
    const routes = content('client/pages/loan-desk/routes.ts');
    expect(routes).toContain("id: 'loan-desk-loan-desk',");
    expect(routes).toContain("path: '/loan-desk/loan-desk',");
    expect(routes).toContain("title: 'loanDesk.pages.loanDesk',");
    expect(content('locales.ts')).toContain("loanDesk: 'Balcão',");
    const permissions = content('permissions.ts');
    expect(permissions).toContain("id: 'loanDesk.loanRequests',");
    expect(permissions).toContain("create: ['loanRequests'],");
    expect(permissions).toContain("primary: ['loanDesk.loanRequests'],");
    expect(content('EXPORT-loan-desk.md')).toContain(
      '2 rule(s) on these tables',
    );
  });

  it('quotes text the way the source needs it', () => {
    const config = exported().files.find(
      (file) => file.path === 'client/pages/loan-desk/config.ts',
    );
    expect(config?.content).toContain(
      `choices: ['Notebook', "Projetor d'água"],`,
    );
  });
});

test('the exported migration takes over the builder table and its records', async ({
  connection,
}) => {
  const tables = new VisualBuilderTables(() => connection);
  const records = new VisualBuilderRecords(tables, () => connection);
  await tables.apply({
    type: 'createTable',
    name: 'loanRequests',
    title: 'Empréstimos',
    fields: [
      { name: 'borrower', kind: 'text', title: 'Quem pegou', required: true },
      {
        name: 'item',
        kind: 'choice',
        title: 'Equipamento',
        choices: ['Notebook', 'Projetor'],
      },
      { name: 'returned', kind: 'boolean', title: 'Devolvido' },
      { name: 'takenAt', kind: 'datetime', title: 'Retirado em' },
      { name: 'notes', kind: 'longText', title: 'Observações' },
    ],
  });
  // More than MySQL's TEXT holds.
  const notes = 'x'.repeat(100_000);
  const first = await records.create('loanRequests', {
    borrower: 'Ana',
    item: 'Notebook',
    returned: true,
    takenAt: '2026-12-01T13:30:00.000Z',
    notes,
  });
  await records.create('loanRequests', { borrower: 'Bruno', item: 'Projetor' });

  await runMigrations(
    connection,
    generateExport({
      module: 'loans',
      title: 'Empréstimos',
      tables: [await tables.get('loanRequests')],
      pages: [],
      now: new Date('2026-11-30T14:05:00Z'),
    }).files,
  );

  expect(await connection.builder.hasCollection('bbLoanRequests')).toBe(false);
  expect(await tables.list()).toEqual([]);
  const rows = await connection.repository('loanRequests').findMany({
    sort: (sort) => sort.field('id').asc(),
  });
  expect(rows).toHaveLength(2);
  expect(rows[0]).toMatchObject({
    id: 1,
    borrower: 'Ana',
    item: 'Notebook',
    returned: true,
    notes,
  });
  expect(new Date(String(rows[0]?.takenAt)).toISOString()).toBe(
    '2026-12-01T13:30:00.000Z',
  );
  expect(new Date(String(rows[0]?.createdAt)).toISOString()).toBe(
    first.createdAt,
  );
  expect(rows[1]).toMatchObject({ id: 2, borrower: 'Bruno', item: 'Projetor' });
});

test('the exported migrations keep links pointing at the records they linked to', async ({
  connection,
}) => {
  const tables = new VisualBuilderTables(() => connection);
  const records = new VisualBuilderRecords(tables, () => connection);
  await tables.apply({
    type: 'createTable',
    name: 'tickets',
    title: 'Chamados',
    fields: [
      {
        name: 'summary',
        kind: 'text',
        title: 'Resumo',
        required: true,
        indexed: true,
      },
    ],
  });
  await tables.apply({
    type: 'createTable',
    name: 'places',
    title: 'Locais',
    fields: [
      {
        name: 'acronym',
        kind: 'text',
        title: 'Sigla',
        required: true,
        unique: true,
      },
    ],
  });
  await tables.apply({
    type: 'addField',
    table: 'tickets',
    field: { name: 'place', kind: 'link', title: 'Local', target: 'places' },
  });
  await tables.apply({
    type: 'addField',
    table: 'tickets',
    field: { name: 'parent', kind: 'link', title: 'Pai', target: 'tickets' },
  });
  // Ids with gaps, so the copies are numbered differently from the builder's records.
  const gone = await records.create('places', { acronym: 'OLD' });
  const hall = await records.create('places', { acronym: 'HALL' });
  const room = await records.create('places', { acronym: 'SALA2' });
  await records.delete('places', gone.id);
  const scrap = await records.create('tickets', { summary: 'x' });
  const first = await records.create('tickets', {
    summary: 'Sem rede',
    place: room.id,
  });
  await records.create('tickets', {
    summary: 'Continua',
    place: hall.id,
    parent: first.id,
  });
  await records.delete('tickets', scrap.id);

  const placeTable = await tables.get('places');
  const ticketTable = await tables.get('tickets');
  expect(() =>
    generateExport({
      module: 'desk',
      title: 'Balcão',
      tables: [ticketTable],
      pages: [],
      now: new Date('2026-11-30T14:05:00Z'),
    }),
  ).toThrow(/link to as well/);
  const { files, warnings } = generateExport({
    module: 'desk',
    title: 'Balcão',
    tables: [ticketTable, placeTable],
    pages: [
      {
        name: 'ticketDesk',
        title: 'Chamados',
        table: 'tickets',
        blocks: [
          {
            kind: 'table',
            fields: ['summary'],
            views: [{ title: 'Na sala', conditions: [] }],
          },
        ],
        createdAt: '2026-11-30T14:00:00.000Z',
        updatedAt: '2026-11-30T14:00:00.000Z',
      },
    ],
    now: new Date('2026-11-30T14:05:00Z'),
  });
  expect(warnings).toContainEqual({
    code: 'viewsLeftOut',
    page: 'Chamados',
    views: 1,
    titles: ['Na sala'],
  });
  expect(
    files
      .filter((file) => file.path.startsWith('database/'))
      .map((file) => file.path),
  ).toEqual([
    'database/main/migrations/20261130140501_create_places.ts',
    'database/main/migrations/20261130140502_create_tickets.ts',
    'database/main/migrations/20261130140503_drop_builder_tables.ts',
  ]);
  await runMigrations(connection, files);

  expect(await tables.list()).toEqual([]);
  const places = await connection.repository('places').findMany({
    sort: (sort) => sort.field('id').asc(),
  });
  expect(places.map((row) => [row.id, row.acronym])).toEqual([
    [1, 'HALL'],
    [2, 'SALA2'],
  ]);
  const tickets = await connection.repository('tickets').findMany({
    sort: (sort) => sort.field('id').asc(),
  });
  expect(
    tickets.map((row) => [row.id, row.summary, row.placeId, row.parentId]),
  ).toEqual([
    [1, 'Sem rede', 2, null],
    [2, 'Continua', 1, 1],
  ]);
  await expect(
    connection
      .repository('places')
      .createOne({ values: { acronym: 'HALL' } as never }),
  ).rejects.toThrow();
  // The links and the field marked for fast search keep their indexes.
  expect(
    ((await connection.collections.get('tickets'))?.indexes ?? []).map(
      (index) => index.fields,
    ),
  ).toEqual(expect.arrayContaining([['summary'], ['placeId'], ['parentId']]));
});
