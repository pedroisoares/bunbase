import path from 'node:path';

import { ApiError } from '@nocobase/app-server/router';
import { createDatabaseTest } from '@nocobase/app-testing/server';
import type { DatabaseConnection } from '@nocobase/db';
import { expect } from 'vitest';

import { VisualBuilderPages } from '../../server/pages/service.js';
import { renamePageBlocks } from '../../server/tables/rename.js';
import { VisualBuilderTables } from '../../server/tables/service.js';
import type {
  ExternalFieldView,
  ExternalTableView,
} from '../../shared/external.js';

const test = createDatabaseTest({
  migrations: [
    {
      packageName: '@nocobase/app-plugin-visual-builder',
      directory: path.resolve(import.meta.dirname, '../../database/migrations'),
    },
  ],
});

async function refusal(promise: Promise<unknown>): Promise<string[]> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof ApiError)
      return [
        error.reason,
        ...(error.fieldViolations ?? []).map(
          ({ field, description }) => `${field}: ${description}`,
        ),
      ];
    throw error;
  }
  return [];
}

async function setup(connection: DatabaseConnection) {
  const tables = new VisualBuilderTables(() => connection);
  const pages = new VisualBuilderPages(tables, () => connection);
  await tables.apply({
    type: 'createTable',
    name: 'loanRequests',
    title: 'Empréstimos',
    fields: [
      { name: 'borrower', kind: 'text', title: 'Quem', required: true },
      { name: 'notes', kind: 'longText', title: 'Notas' },
    ],
  });
  return { tables, pages };
}

test('creates, lists, changes and deletes a page', async ({ connection }) => {
  const { pages } = await setup(connection);
  const created = await pages.create({
    name: 'loanDesk',
    title: 'Balcão',
    table: 'loanRequests',
    blocks: [
      { kind: 'table', fields: ['borrower', 'updatedAt'] },
      { kind: 'form', title: 'Pedir', fields: ['borrower', 'notes'] },
      { kind: 'details', fields: ['id', 'borrower', 'notes'] },
    ],
  });
  expect(created).toMatchObject({
    name: 'loanDesk',
    title: 'Balcão',
    table: 'loanRequests',
    blocks: [
      { kind: 'table', fields: ['borrower', 'updatedAt'] },
      { kind: 'form', title: 'Pedir', fields: ['borrower', 'notes'] },
      { kind: 'details', fields: ['id', 'borrower', 'notes'] },
    ],
  });
  expect(created).not.toHaveProperty('description');
  expect(Date.parse(created.createdAt)).not.toBeNaN();

  expect(await refusal(pages.create({ ...created }))).toEqual(['PAGE_EXISTS']);

  const changed = await pages.update('loanDesk', {
    description: 'Pedidos de equipamento',
    blocks: [{ kind: 'table', fields: ['borrower'] }],
  });
  expect(changed).toMatchObject({
    title: 'Balcão',
    description: 'Pedidos de equipamento',
    blocks: [{ kind: 'table', fields: ['borrower'] }],
  });
  expect(
    (await pages.update('loanDesk', { description: null })).description,
  ).toBeUndefined();

  expect((await pages.list()).map(({ name }) => name)).toEqual(['loanDesk']);
  await pages.delete('loanDesk');
  expect(await pages.list()).toEqual([]);
  expect(await refusal(pages.get('loanDesk'))).toEqual(['PAGE_NOT_FOUND']);
  expect(await refusal(pages.delete('loanDesk'))).toEqual(['PAGE_NOT_FOUND']);
});

test('refuses blocks that do not fit the table', async ({ connection }) => {
  const { pages } = await setup(connection);
  const page = { name: 'loanDesk', title: 'Balcão', table: 'loanRequests' };

  expect(
    await refusal(
      pages.create({
        ...page,
        table: 'nothing',
        blocks: [{ kind: 'table', fields: ['borrower'] }],
      }),
    ),
  ).toEqual(['INVALID_INPUT', 'table: The builder has no table "nothing".']);

  expect(
    await refusal(
      pages.create({
        ...page,
        blocks: [
          { kind: 'table', fields: ['borrower', 'missing'] },
          { kind: 'form', fields: ['notes', 'createdAt'] },
        ],
      }),
    ),
  ).toEqual([
    'INVALID_INPUT',
    'blocks.0.fields: The table has no field "missing".',
    'blocks.1.fields: A form cannot fill "createdAt", which is filled automatically.',
    'blocks.1.fields: A form must offer the required field "borrower".',
  ]);

  await pages.create({
    ...page,
    blocks: [{ kind: 'table', fields: ['borrower'] }],
  });
  expect(
    await refusal(
      pages.update('loanDesk', {
        blocks: [{ kind: 'form', fields: ['notes'] }],
      }),
    ),
  ).toEqual([
    'INVALID_INPUT',
    'blocks.0.fields: A form must offer the required field "borrower".',
  ]);
  // A change of titles alone does not check the blocks again.
  expect((await pages.update('loanDesk', { title: 'Outro' })).title).toBe(
    'Outro',
  );
});

test('keeps where each block sits and how its fields are laid out', async ({
  connection,
}) => {
  const { pages } = await setup(connection);
  const blocks = [
    { kind: 'table', width: 8, fields: ['borrower'] },
    { kind: 'details', width: 4, columns: 1, fields: ['borrower', 'notes'] },
    { kind: 'form', columns: 3, fields: ['borrower', 'notes'] },
  ] as const;
  const created = await pages.create({
    name: 'loanDesk',
    title: 'Balcão',
    table: 'loanRequests',
    blocks,
  });
  expect(created.blocks).toEqual(blocks);
  expect((await pages.get('loanDesk')).blocks).toEqual(blocks);

  expect(
    await refusal(
      pages.update('loanDesk', {
        blocks: [{ kind: 'table', columns: 2, fields: ['borrower'] }],
      }),
    ),
  ).toEqual([
    'INVALID_INPUT',
    'blocks.0.columns: Only a form or details block lays its fields out in columns.',
  ]);
});

test('keeps tabs, badges, counts and the columns of each field', async ({
  connection,
}) => {
  const { pages, tables } = await setup(connection);
  await tables.apply({
    type: 'addField',
    table: 'loanRequests',
    field: {
      name: 'state',
      kind: 'choice',
      title: 'Situação',
      choices: ['Aberto', 'Fechado'],
    },
  });
  const blocks = [
    {
      kind: 'table',
      fields: ['borrower', 'state'],
      views: [
        {
          title: 'Abertos',
          conditions: [{ field: 'state', op: 'eq', value: 'Aberto' }],
        },
      ],
      counts: true,
      colors: { state: { Aberto: 'yellow', Fechado: 'green' } },
    },
    {
      kind: 'details',
      tab: 'Informações',
      columns: 3,
      spans: { notes: 3 },
      fields: ['borrower', 'notes', 'state'],
      colors: { state: { Aberto: 'yellow' } },
    },
    { kind: 'form', tab: 'Novo', fields: ['borrower', 'notes'] },
  ] as const;
  const created = await pages.create({
    name: 'loanDesk',
    title: 'Balcão',
    table: 'loanRequests',
    blocks,
  });
  expect(created.blocks).toEqual(blocks);

  expect(
    await refusal(
      pages.update('loanDesk', {
        blocks: [
          {
            kind: 'form',
            fields: ['borrower'],
            spans: { notes: 2 },
            colors: { state: { Aberto: 'red' } },
          },
          {
            kind: 'details',
            fields: ['borrower'],
            counts: true,
            colors: { borrower: { Ana: 'red' }, state: { Perdido: 'red' } },
          },
        ],
      }),
    ),
  ).toEqual([
    'INVALID_INPUT',
    'blocks.0.spans: The block does not show "notes".',
    'blocks.0.colors: A form shows no badges.',
    'blocks.1.colors: The table has no choice field "borrower".',
    'blocks.1.colors.state: "state" offers no choice "Perdido".',
    'blocks.1.counts: Only a table block counts the records of its saved views.',
  ]);
});

test('keeps record pages, editing in place, read-only fields, buttons and the width', async ({
  connection,
}) => {
  const { pages, tables } = await setup(connection);
  await tables.apply({
    type: 'addField',
    table: 'loanRequests',
    field: {
      name: 'state',
      kind: 'choice',
      title: 'Situação',
      choices: ['Aberto', 'Importado'],
    },
  });
  await tables.apply({
    type: 'addField',
    table: 'loanRequests',
    field: { name: 'urgent', kind: 'boolean', title: 'Urgente' },
  });
  await tables.apply({
    type: 'createTable',
    name: 'places',
    title: 'Locais',
    fields: [{ name: 'placeName', kind: 'text', title: 'Nome' }],
  });
  await pages.create({
    name: 'placeDesk',
    title: 'Locais',
    table: 'places',
    blocks: [{ kind: 'table', fields: ['placeName'] }],
  });
  const record = {
    kind: 'details',
    fields: ['borrower', 'notes', 'state'],
    editInPlace: true,
    readOnly: ['state'],
    buttons: [
      { title: 'Importar', set: { state: 'Importado' }, color: 'green' },
      { title: 'Urgente', set: { urgent: true, state: null } },
    ],
  } as const;
  const ticket = await pages.create({
    name: 'ticket',
    title: 'Ver pedido',
    table: 'loanRequests',
    blocks: [record],
    wide: true,
  });
  expect(ticket).toMatchObject({ blocks: [record], wide: true });
  // A list page opens the record page, and a page may open itself on a record.
  const desk = await pages.create({
    name: 'loanDesk',
    title: 'Balcão',
    table: 'loanRequests',
    blocks: [
      { kind: 'table', fields: ['borrower'], opens: 'ticket' },
      { kind: 'table', fields: ['borrower'], opens: 'loanDesk' },
    ],
  });
  expect(desk.wide).toBeUndefined();
  expect((await pages.update('loanDesk', { wide: true })).wide).toBe(true);
  expect((await pages.get('loanDesk')).wide).toBe(true);
  expect(
    (await pages.update('loanDesk', { wide: false })).wide,
  ).toBeUndefined();

  expect(
    await refusal(
      pages.update('loanDesk', {
        blocks: [
          { kind: 'table', fields: ['borrower'], opens: 'placeDesk' },
          { kind: 'table', fields: ['borrower'], opens: 'nowhere' },
          {
            kind: 'form',
            fields: ['borrower'],
            opens: 'ticket',
            editInPlace: true,
            buttons: [{ title: 'X', set: { state: 'Aberto' } }],
          },
          {
            kind: 'details',
            fields: ['borrower'],
            readOnly: ['notes'],
            buttons: [
              {
                title: 'Y',
                set: { borrower: 'Ana', state: 'Perdido', urgent: 'sim' },
              },
            ],
          },
        ],
      }),
    ),
  ).toEqual([
    'INVALID_INPUT',
    'blocks.2.opens: Only a table, kanban or calendar block opens a page on a record.',
    'blocks.2.editInPlace: Only a details block changes the record it shows.',
    'blocks.2.buttons: Only a details block changes the record it shows.',
    'blocks.3.readOnly: The block does not show "notes".',
    'blocks.3.buttons.0.set.borrower: The table has no choice or yes or no field "borrower".',
    'blocks.3.buttons.0.set.state: "state" offers no choice "Perdido".',
    'blocks.3.buttons.0.set.urgent: "urgent" is set to true or false.',
    'blocks.0.opens: The builder has no page "placeDesk" of the table "loanRequests".',
    'blocks.1.opens: The builder has no page "nowhere" of the table "loanRequests".',
  ]);
});

test('keeps a kanban block grouped by a choice field, and refuses one grouped by anything else', async ({
  connection,
}) => {
  const { tables, pages } = await setup(connection);
  await tables.apply({
    type: 'addField',
    table: 'loanRequests',
    field: {
      name: 'status',
      kind: 'choice',
      title: 'Situação',
      choices: ['Pedido', 'Entregue'],
    },
  });
  const kanban = {
    kind: 'kanban' as const,
    groupBy: 'status',
    fields: ['borrower'],
    filter: [{ field: 'borrower', op: 'notEmpty' as const }],
    colors: { status: { Entregue: 'green' as const } },
  };
  const created = await pages.create({
    name: 'board',
    title: 'Quadro',
    table: 'loanRequests',
    blocks: [kanban, { kind: 'details', fields: ['borrower'] }],
  });
  expect(created.blocks[0]).toEqual(kanban);

  expect(
    await refusal(
      pages.update('board', {
        blocks: [
          { kind: 'kanban', fields: ['borrower'] },
          { kind: 'kanban', groupBy: 'notes', fields: ['borrower'] },
          { kind: 'details', groupBy: 'status', fields: ['borrower'] },
        ],
      }),
    ),
  ).toEqual([
    'INVALID_INPUT',
    'blocks.0.groupBy: A kanban block groups its cards by a choice field; the table has no choice field "".',
    'blocks.1.groupBy: A kanban block groups its cards by a choice field; the table has no choice field "notes".',
    'blocks.2.groupBy: Only a table or kanban block groups its records.',
  ]);
});

test('a renamed field stays the one a kanban block groups by', () => {
  expect(
    renamePageBlocks(
      'loanRequests',
      [{ kind: 'kanban', groupBy: 'status', fields: ['borrower', 'status'] }],
      { table: 'loanRequests', from: 'status', to: 'stage' },
    ),
  ).toEqual([
    { kind: 'kanban', groupBy: 'stage', fields: ['borrower', 'stage'] },
  ]);
});

test('keeps a calendar block placed by a date field, and refuses one placed by anything else', async ({
  connection,
}) => {
  const { tables, pages } = await setup(connection);
  await tables.apply({
    type: 'addField',
    table: 'loanRequests',
    field: { name: 'dueOn', kind: 'date', title: 'Devolução' },
  });
  const calendar = {
    kind: 'calendar' as const,
    dateField: 'dueOn',
    fields: ['borrower'],
    filter: [{ field: 'borrower', op: 'notEmpty' as const }],
  };
  const created = await pages.create({
    name: 'agenda',
    title: 'Agenda',
    table: 'loanRequests',
    blocks: [calendar],
  });
  expect(created.blocks[0]).toEqual(calendar);

  expect(
    await refusal(
      pages.update('agenda', {
        blocks: [
          { kind: 'calendar', fields: ['borrower'] },
          { kind: 'calendar', dateField: 'borrower', fields: ['borrower'] },
          { kind: 'table', dateField: 'dueOn', fields: ['borrower'] },
        ],
      }),
    ),
  ).toEqual([
    'INVALID_INPUT',
    'blocks.0.dateField: A calendar block places its records by a date or date and time field; the table has no such field "".',
    'blocks.1.dateField: A calendar block places its records by a date or date and time field; the table has no such field "borrower".',
    'blocks.2.dateField: Only a calendar block places its records by a date.',
  ]);
  expect(
    renamePageBlocks('loanRequests', [calendar], {
      table: 'loanRequests',
      from: 'dueOn',
      to: 'returnOn',
    })[0],
  ).toMatchObject({ dateField: 'returnOn' });
});

test('keeps a chart block of a total of one field, and refuses one that does not fit', async ({
  connection,
}) => {
  const { tables, pages } = await setup(connection);
  await tables.apply({
    type: 'addField',
    table: 'loanRequests',
    field: {
      name: 'status',
      kind: 'choice',
      title: 'Situação',
      choices: ['Pedido', 'Entregue'],
    },
  });
  await tables.apply({
    type: 'addField',
    table: 'loanRequests',
    field: { name: 'days', kind: 'integer', title: 'Dias' },
  });
  const bars = {
    kind: 'chart' as const,
    fields: ['id'],
    chart: { type: 'bars' as const, total: 'count' as const },
    groupBy: 'status',
    filter: [{ field: 'borrower', op: 'notEmpty' as const }],
    width: 6 as const,
  };
  const number = {
    kind: 'chart' as const,
    fields: ['days'],
    chart: { type: 'number' as const, total: 'avg' as const },
    width: 6 as const,
  };
  const created = await pages.create({
    name: 'dashboard',
    title: 'Painel',
    table: 'loanRequests',
    blocks: [bars, number],
  });
  expect(created.blocks).toEqual([bars, number]);

  expect(
    await refusal(
      pages.update('dashboard', {
        blocks: [
          { kind: 'chart', fields: ['id'] },
          {
            kind: 'chart',
            fields: ['borrower'],
            chart: { type: 'number', total: 'sum' },
          },
          {
            kind: 'chart',
            fields: ['id', 'days'],
            chart: { type: 'bars', total: 'count' },
            groupBy: 'borrower',
          },
          {
            kind: 'chart',
            fields: ['id'],
            chart: { type: 'number', total: 'count' },
            groupBy: 'status',
          },
          {
            kind: 'table',
            fields: ['borrower'],
            chart: { type: 'number', total: 'count' },
          },
        ],
      }),
    ),
  ).toEqual([
    'INVALID_INPUT',
    'blocks.0.chart: A chart block needs a chart.',
    'blocks.1.chart.total: "borrower" has no sum total.',
    'blocks.2.fields: A chart block works out the total of one field.',
    'blocks.2.groupBy: The table has no choice, yes or no, date, link or user field "borrower".',
    'blocks.3.groupBy: A chart of number has no groups.',
    'blocks.4.chart: Only a chart block shows a chart.',
  ]);
});

test('keeps the charts of a dashboard, each with what its type takes, and refuses what does not fit', async ({
  connection,
}) => {
  const { tables, pages } = await setup(connection);
  for (const field of [
    {
      name: 'status',
      kind: 'choice' as const,
      title: 'Situação',
      choices: ['Pedido', 'Entregue'],
    },
    { name: 'urgent', kind: 'boolean' as const, title: 'Urgente' },
    { name: 'days', kind: 'integer' as const, title: 'Dias' },
    { name: 'cost', kind: 'decimal' as const, title: 'Custo' },
  ])
    await tables.apply({ type: 'addField', table: 'loanRequests', field });
  const charts = [
    {
      kind: 'chart' as const,
      fields: ['id'],
      groupBy: 'createdAt',
      chart: {
        type: 'line' as const,
        total: 'count' as const,
        bucket: 'quarter' as const,
        seriesBy: 'status',
      },
    },
    {
      kind: 'chart' as const,
      fields: ['days'],
      groupBy: 'status',
      chart: {
        type: 'heatmap' as const,
        total: 'avg' as const,
        seriesBy: 'urgent',
      },
    },
    {
      kind: 'chart' as const,
      fields: ['cost'],
      groupBy: 'urgent',
      chart: { type: 'donut' as const, total: 'sum' as const },
    },
    {
      kind: 'chart' as const,
      fields: ['id'],
      chart: { type: 'gauge' as const, total: 'count' as const, goal: 50 },
    },
    {
      kind: 'chart' as const,
      fields: ['days', 'cost'],
      chart: { type: 'scatter' as const, total: 'count' as const },
    },
  ];
  const created = await pages.create({
    name: 'dashboard',
    title: 'Painel',
    table: 'loanRequests',
    blocks: charts,
  });
  expect(created.blocks).toEqual(charts);

  expect(
    await refusal(
      pages.update('dashboard', {
        blocks: [
          {
            kind: 'chart',
            fields: ['days'],
            groupBy: 'status',
            chart: { type: 'pie', total: 'avg' },
          },
          {
            kind: 'chart',
            fields: ['id'],
            groupBy: 'status',
            chart: { type: 'heatmap', total: 'count' },
          },
          {
            kind: 'chart',
            fields: ['id'],
            chart: { type: 'gauge', total: 'count' },
          },
          {
            kind: 'chart',
            fields: ['days', 'borrower'],
            chart: { type: 'scatter', total: 'count' },
          },
          {
            kind: 'chart',
            fields: ['id'],
            groupBy: 'status',
            chart: {
              type: 'pie',
              total: 'count',
              bucket: 'month',
              seriesBy: 'urgent',
            },
          },
          {
            kind: 'chart',
            fields: ['id'],
            groupBy: 'status',
            chart: {
              type: 'bars',
              total: 'count',
              seriesBy: 'status',
              goal: 3,
            },
          },
        ],
      }),
    ),
  ).toEqual([
    'INVALID_INPUT',
    'blocks.0.chart.total: A chart of pie cannot show the avg of "days": its parts add up to a whole, so it takes a sum or a count, and only a KPI card or a table shows a date.',
    'blocks.1.chart.seriesBy: A heatmap needs a choice or yes or no field for its rows.',
    'blocks.2.chart.goal: A gauge needs a goal, the end of its dial.',
    'blocks.3.fields: A scatter chart places each record by two number fields of the table.',
    'blocks.4.chart.bucket: Only a chart grouped by a date puts its groups in periods.',
    'blocks.4.chart.seriesBy: A chart of pie does not split its groups.',
    'blocks.5.chart.seriesBy: A chart splits its groups by a choice or yes or no field other than its groups\'; the table has no such field "status".',
    'blocks.5.chart.goal: A chart of bars has no goal.',
  ]);
});

test('keeps a chart grouped by a field of a linked table, and refuses one the link does not reach', async ({
  connection,
}) => {
  const { tables, pages } = await setup(connection);
  await tables.apply({
    type: 'createTable',
    name: 'places',
    title: 'Locais',
    fields: [
      { name: 'name', kind: 'text', title: 'Nome', required: true },
      { name: 'city', kind: 'choice', title: 'Cidade', choices: ['Recife'] },
    ],
  });
  await tables.apply({
    type: 'addField',
    table: 'loanRequests',
    field: { name: 'place', kind: 'link', title: 'Local', target: 'places' },
  });
  const chart = (groupBy: string) => ({
    kind: 'chart' as const,
    fields: ['id'],
    groupBy,
    chart: { type: 'pie' as const, total: 'count' as const },
  });
  const created = await pages.create({
    name: 'dashboard',
    title: 'Painel',
    table: 'loanRequests',
    blocks: [chart('place.city'), chart('place')],
  });
  expect(created.blocks.map((block) => block.groupBy)).toEqual([
    'place.city',
    'place',
  ]);
  expect(
    await refusal(
      pages.update('dashboard', {
        blocks: [chart('place.name'), chart('borrower.city')],
      }),
    ),
  ).toEqual([
    'INVALID_INPUT',
    'blocks.0.groupBy: The linked table "places" has no choice, yes or no, or date field "name".',
    'blocks.1.groupBy: The table has no link field "borrower" to group by a field of the table it links to.',
  ]);
});

const orders: ExternalTableView = {
  name: 'legacyPedidos',
  connection: 'legacy',
  schema: 'erp',
  tableName: 'pedidos',
  kind: 'table',
  title: 'Pedidos',
  primaryKey: ['id'],
  fields: [
    externalField('id', { kind: 'integer', primaryKey: true, indexed: true }),
    externalField('Cliente_Codigo', { indexed: true }),
    externalField('obs', {}),
    externalField('blob', { kind: 'other', hidden: true }),
  ],
  gaps: [],
  fingerprint: 'f',
  createdAt: '2026-12-10T00:00:00.000Z',
  updatedAt: '2026-12-10T00:00:00.000Z',
};

function externalField(
  name: string,
  extra: Partial<ExternalFieldView>,
): ExternalFieldView {
  return {
    name,
    title: name,
    kind: 'text',
    nativeType: 'varchar(20)',
    required: false,
    nullable: true,
    unique: false,
    primaryKey: false,
    generated: false,
    indexed: false,
    restricted: false,
    hidden: false,
    suggestions: [],
    ...extra,
  };
}

test('shows an external table in a block, matched with the record the page shows', async ({
  connection,
}) => {
  const tables = new VisualBuilderTables(() => connection);
  const pages = new VisualBuilderPages(
    tables,
    () => connection,
    () => Promise.resolve([orders]),
  );
  await tables.apply({
    type: 'createTable',
    name: 'customers',
    title: 'Clientes',
    fields: [
      { name: 'code', kind: 'text', title: 'Código', required: true },
      { name: 'notes', kind: 'longText', title: 'Notas' },
    ],
  });
  const block = {
    kind: 'external' as const,
    table: 'legacyPedidos',
    via: 'Cliente_Codigo',
    match: 'code',
    fields: ['id', 'obs'],
    title: 'Pedidos no ERP',
  };
  const created = await pages.create({
    name: 'customerDesk',
    title: 'Clientes',
    table: 'customers',
    blocks: [{ kind: 'details', fields: ['code'] }, block],
  });
  expect(created.blocks[1]).toEqual(block);

  expect(
    await refusal(
      pages.update('customerDesk', {
        blocks: [
          { ...block, table: 'nothing' },
          { ...block, fields: ['blob', 'missing'] },
          { ...block, via: 'obs' },
          { ...block, match: 'notes' },
          { ...block, views: [] },
          { kind: 'table', fields: ['code'], match: 'code' },
        ],
      }),
    ),
  ).toEqual([
    'INVALID_INPUT',
    'blocks.0.table: The builder has no external table "nothing".',
    'blocks.1.fields: The external table "legacyPedidos" shows no column "blob".',
    'blocks.1.fields: The external table "legacyPedidos" shows no column "missing".',
    'blocks.2.via: The external table "legacyPedidos" cannot be looked up by "obs": only by its primary key or a column an index starts with.',
    'blocks.3.match: The table "customers" has no field "notes" to match "Cliente_Codigo" with.',
    'blocks.4.views: An external block has no "views": it lists the records as they are, read only.',
    'blocks.5.match: Only an external block matches a field of the record.',
  ]);

  // Renaming the page table's field renames what the block matches; the external columns keep their names.
  expect(
    renamePageBlocks('customers', [block], {
      table: 'customers',
      from: 'code',
      to: 'customerCode',
    }),
  ).toEqual([{ ...block, match: 'customerCode' }]);
  expect(
    renamePageBlocks('customers', [block], {
      table: 'customers',
      from: 'obs',
      to: 'notes2',
    }),
  ).toEqual([block]);
});
