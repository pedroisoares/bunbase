import path from 'node:path';

import { ApiError } from '@nocobase/app-server/router';
import { createDatabaseTest } from '@nocobase/app-testing/server';
import { expect } from 'vitest';

import { VisualBuilderPages } from '../../server/pages/service.js';
import { VisualBuilderRecords } from '../../server/tables/records.js';
import { VisualBuilderTables } from '../../server/tables/service.js';

const test = createDatabaseTest({
  migrations: [
    {
      packageName: '@nocobase/app-plugin-visual-builder',
      directory: path.resolve(import.meta.dirname, '../../database/migrations'),
    },
  ],
});

async function failure(promise: Promise<unknown>): Promise<string[]> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof ApiError)
      return [
        error.reason,
        ...(error.fieldViolations ?? []).map(({ field }) => field),
      ];
    throw error;
  }
  return [];
}

test('works out the totals of every record a list holds, and of each group', async ({
  connection,
}) => {
  const tables = new VisualBuilderTables(() => connection);
  const records = new VisualBuilderRecords(tables, () => connection);
  await tables.apply({
    type: 'createTable',
    name: 'orders',
    title: 'Pedidos',
    fields: [
      { name: 'item', kind: 'text', title: 'Item', required: true },
      {
        name: 'status',
        kind: 'choice',
        title: 'Status',
        choices: ['Aberto', 'Pago'],
      },
      { name: 'amount', kind: 'decimal', title: 'Valor' },
      { name: 'dueOn', kind: 'date', title: 'Vence' },
      { name: 'secret', kind: 'integer', title: 'Margem' },
    ],
  });
  await tables.updateField('orders', 'secret', { restricted: true });
  for (const values of [
    {
      item: 'Caneta',
      status: 'Aberto',
      amount: 10.5,
      dueOn: '2026-12-01',
      secret: 1,
    },
    { item: 'Lápis', status: 'Aberto', amount: 2.25, dueOn: '2026-12-20' },
    { item: 'Caderno', status: 'Pago', amount: 30 },
    { item: 'Borracha' },
  ])
    await records.create('orders', values, { actor: 'u-ana' });
  await records.create(
    'orders',
    { item: 'Régua', amount: 100 },
    { actor: 'u-bia' },
  );

  const totals: [string, 'sum' | 'avg' | 'min' | 'max' | 'count'][] = [
    ['amount', 'sum'],
    ['amount', 'avg'],
    ['dueOn', 'min'],
    ['dueOn', 'max'],
    ['status', 'count'],
  ];
  expect(
    await records.totals('orders', {}, totals, 'status', { owner: 'u-ana' }),
  ).toEqual({
    count: 4,
    totals: {
      'sum.amount': 42.75,
      'avg.amount': 14.25,
      'min.dueOn': '2026-12-01',
      'max.dueOn': '2026-12-20',
      'count.status': 3,
    },
    groups: expect.arrayContaining([
      {
        value: 'Aberto',
        count: 2,
        totals: {
          'sum.amount': 12.75,
          'avg.amount': 6.38,
          'min.dueOn': '2026-12-01',
          'max.dueOn': '2026-12-20',
          'count.status': 2,
        },
      },
      {
        value: null,
        count: 1,
        totals: {
          'sum.amount': null,
          'avg.amount': null,
          'min.dueOn': null,
          'max.dueOn': null,
          'count.status': 0,
        },
      },
    ]),
  });
  // The same conditions and search as the list.
  expect(
    await records.totals(
      'orders',
      {
        conditions: [{ field: 'status', op: 'eq', value: 'Aberto' }],
        search: 'lá',
      },
      [['amount', 'sum']],
      undefined,
    ),
  ).toEqual({ count: 1, totals: { 'sum.amount': 2.25 } });
  // A field the caller may not read, or a total its field has not.
  expect(
    await failure(
      records.totals('orders', {}, [['secret', 'sum']], undefined, {
        hidden: new Set(['secret']),
      }),
    ),
  ).toEqual(['INVALID_INPUT', 'totals']);
  expect(
    await failure(records.totals('orders', {}, [['item', 'sum']], undefined)),
  ).toEqual(['INVALID_INPUT', 'totals']);
  expect(await failure(records.totals('orders', {}, [], 'item'))).toEqual([
    'INVALID_INPUT',
    'groupBy',
  ]);
});

test('works out the totals of a chart by period, by a second field, and the points of two numbers', async ({
  connection,
}) => {
  const tables = new VisualBuilderTables(() => connection);
  const records = new VisualBuilderRecords(tables, () => connection);
  await tables.apply({
    type: 'createTable',
    name: 'tickets',
    title: 'Chamados',
    fields: [
      { name: 'title', kind: 'text', title: 'Título', required: true },
      { name: 'level', kind: 'choice', title: 'Nível', choices: ['N1', 'N2'] },
      { name: 'urgent', kind: 'boolean', title: 'Urgente' },
      { name: 'openedOn', kind: 'date', title: 'Aberto em' },
      { name: 'hours', kind: 'decimal', title: 'Horas' },
      { name: 'cost', kind: 'integer', title: 'Custo' },
      { name: 'margin', kind: 'integer', title: 'Margem' },
    ],
  });
  await tables.updateField('tickets', 'margin', { restricted: true });
  for (const values of [
    {
      title: 'A',
      level: 'N1',
      urgent: true,
      openedOn: '2026-01-05',
      hours: 2,
      cost: 10,
    },
    {
      title: 'B',
      level: 'N1',
      urgent: false,
      openedOn: '2026-01-20',
      hours: 4,
      cost: 30,
    },
    { title: 'C', level: 'N2', urgent: true, openedOn: '2026-03-02', hours: 9 },
    { title: 'D', level: 'N2', openedOn: '2026-11-30', hours: 1, cost: 5 },
    { title: 'E' },
  ])
    await records.create('tickets', values, { actor: 'u-ana' });

  // The days of one month gather into it, an average worked out again over them.
  const monthly = await records.totals(
    'tickets',
    {},
    [
      ['hours', 'avg'],
      ['hours', 'sum'],
      ['openedOn', 'max'],
    ],
    'openedOn',
    {},
    { bucket: 'month' },
  );
  expect(monthly.groups).toEqual(
    expect.arrayContaining([
      {
        value: '2026-01',
        count: 2,
        totals: {
          'avg.hours': 3,
          'sum.hours': 6,
          'max.openedOn': '2026-01-20',
        },
      },
      {
        value: '2026-03',
        count: 1,
        totals: {
          'avg.hours': 9,
          'sum.hours': 9,
          'max.openedOn': '2026-03-02',
        },
      },
      {
        value: null,
        count: 1,
        totals: { 'avg.hours': null, 'sum.hours': null, 'max.openedOn': null },
      },
    ]),
  );
  expect(monthly.groups).toHaveLength(4);
  const quarters = await records.totals(
    'tickets',
    {},
    [['id', 'count']],
    'openedOn',
    {},
    { bucket: 'quarter' },
  );
  expect(
    Object.fromEntries(
      (quarters.groups ?? []).map((group) => [group.value, group.count]),
    ),
  ).toEqual({ '2026-Q1': 3, '2026-Q4': 1, null: 1 });
  // A record's creation time by its day in the viewer's time zone, and split by a second field.
  const byLevel = await records.totals(
    'tickets',
    {},
    [['id', 'count']],
    'createdAt',
    {},
    { bucket: 'year', seriesBy: 'urgent', timeZone: 'America/Sao_Paulo' },
  );
  const year = String(new Date().getFullYear());
  expect(byLevel.groups).toEqual(
    expect.arrayContaining([
      {
        value: expect.stringMatching(/^\d{4}$/),
        series: 'true',
        count: 2,
        totals: { 'count.id': 2 },
      },
      {
        value: expect.stringMatching(/^\d{4}$/),
        series: 'false',
        count: 1,
        totals: { 'count.id': 1 },
      },
      {
        value: expect.stringMatching(/^\d{4}$/),
        series: null,
        count: 2,
        totals: { 'count.id': 2 },
      },
    ]),
  );
  expect(byLevel.groups?.length).toBeGreaterThanOrEqual(3);
  expect([year, String(Number(year) - 1), String(Number(year) + 1)]).toContain(
    byLevel.groups?.[0]?.value,
  );
  const split = await records.totals(
    'tickets',
    {},
    [['hours', 'sum']],
    'level',
    {},
    { seriesBy: 'urgent' },
  );
  expect(split.groups).toEqual(
    expect.arrayContaining([
      { value: 'N1', series: 'true', count: 1, totals: { 'sum.hours': 2 } },
      { value: 'N1', series: 'false', count: 1, totals: { 'sum.hours': 4 } },
      { value: 'N2', series: null, count: 1, totals: { 'sum.hours': 1 } },
    ]),
  );
  // A second field that is not a choice or yes or no, the groups' own field, a time zone that does not exist.
  expect(
    await failure(
      records.totals('tickets', {}, [], 'level', {}, { seriesBy: 'title' }),
    ),
  ).toEqual(['INVALID_INPUT', 'seriesBy']);
  expect(
    await failure(
      records.totals('tickets', {}, [], 'level', {}, { seriesBy: 'level' }),
    ),
  ).toEqual(['INVALID_INPUT', 'seriesBy']);
  expect(
    await failure(
      records.totals(
        'tickets',
        {},
        [],
        'createdAt',
        {},
        { timeZone: 'Mars/Base' },
      ),
    ),
  ).toEqual(['INVALID_INPUT', 'timeZone']);

  // The points of two number fields, of the records that hold both, the most recent first.
  expect(await records.points('tickets', {}, 'hours', 'cost')).toEqual({
    total: 3,
    points: [
      [1, 5],
      [4, 30],
      [2, 10],
    ],
  });
  expect(
    await records.points(
      'tickets',
      { conditions: [{ field: 'level', op: 'eq', value: 'N1' }] },
      'hours',
      'cost',
    ),
  ).toEqual({
    total: 2,
    points: [
      [4, 30],
      [2, 10],
    ],
  });
  // A field the caller may not read is refused like a field that is not a number.
  expect(
    await failure(
      records.points('tickets', {}, 'hours', 'margin', {
        hidden: new Set(['margin']),
      }),
    ),
  ).toEqual(['INVALID_INPUT', 'y']);
  expect(await failure(records.points('tickets', {}, 'title', 'cost'))).toEqual(
    ['INVALID_INPUT', 'x'],
  );
});

test('a table block checks its groups, totals and row colours', async ({
  connection,
}) => {
  const tables = new VisualBuilderTables(() => connection);
  const pages = new VisualBuilderPages(tables, () => connection);
  await tables.apply({
    type: 'createTable',
    name: 'tickets',
    title: 'Chamados',
    fields: [
      { name: 'summary', kind: 'text', title: 'Resumo', required: true },
      { name: 'status', kind: 'choice', title: 'Status', choices: ['Aberto'] },
      { name: 'dueOn', kind: 'date', title: 'Prazo' },
      { name: 'hours', kind: 'integer', title: 'Horas' },
    ],
  });
  const page = (block: Record<string, unknown>) =>
    pages.create({
      name: 'desk',
      title: 'Balcão',
      table: 'tickets',
      blocks: [
        { kind: 'table', fields: ['summary', 'hours', 'dueOn'], ...block },
      ],
    } as never);
  expect(await failure(page({ groupBy: 'summary' }))).toEqual([
    'INVALID_INPUT',
    'blocks.0.groupBy',
  ]);
  expect(await failure(page({ totals: { summary: 'sum' } }))).toEqual([
    'INVALID_INPUT',
    'blocks.0.totals.summary',
  ]);
  expect(await failure(page({ totals: { status: 'count' } }))).toEqual([
    'INVALID_INPUT',
    'blocks.0.totals.status',
  ]);
  expect(
    await failure(
      page({
        rowColors: [
          {
            when: [{ field: 'summary', op: 'lt', value: '@today' }],
            color: 'red',
          },
        ],
      }),
    ),
  ).toEqual(['INVALID_INPUT', 'blocks.0.rowColors.0.when.0']);
  expect(
    await failure(
      page({
        rowColors: [
          {
            when: [{ field: 'dueOn', op: 'contains', value: '@today' }],
            color: 'red',
          },
        ],
      }),
    ),
  ).toEqual([
    'INVALID_INPUT',
    'blocks.0.rowColors.0.when.0',
    'blocks.0.rowColors.0.when.0',
  ]);
  const created = await page({
    groupBy: 'status',
    totals: { hours: 'sum', dueOn: 'max' },
    rowColors: [
      {
        when: [
          { field: 'dueOn', op: 'lt', value: '@today' },
          { field: 'status', op: 'ne', value: 'Fechado' },
        ],
        color: 'red',
      },
    ],
  });
  expect(created.blocks[0]).toMatchObject({
    groupBy: 'status',
    totals: { hours: 'sum', dueOn: 'max' },
  });
});

test('works out the totals of a chart through a link, as the caller may read the linked table', async ({
  connection,
}) => {
  const tables = new VisualBuilderTables(() => connection);
  const records = new VisualBuilderRecords(tables, () => connection);
  await tables.apply({
    type: 'createTable',
    name: 'places',
    title: 'Locais',
    fields: [
      { name: 'name', kind: 'text', title: 'Nome', required: true },
      {
        name: 'city',
        kind: 'choice',
        title: 'Cidade',
        choices: ['Recife', 'Natal'],
      },
      {
        name: 'budget',
        kind: 'choice',
        title: 'Verba',
        choices: ['Alta', 'Baixa'],
      },
    ],
  });
  await tables.updateField('places', 'budget', { restricted: true });
  await tables.apply({
    type: 'createTable',
    name: 'tickets',
    title: 'Chamados',
    fields: [
      { name: 'title', kind: 'text', title: 'Título', required: true },
      { name: 'place', kind: 'link', title: 'Local', target: 'places' },
      { name: 'hours', kind: 'decimal', title: 'Horas' },
    ],
  });
  const place = async (name: string, city: string, actor: string) =>
    (await records.create('places', { name, city, budget: 'Alta' }, { actor }))
      .id;
  const sede = await place('Sede', 'Recife', 'u-ana');
  const praia = await place('Praia', 'Recife', 'u-ana');
  const centro = await place('Centro', 'Natal', 'u-bia');
  for (const [title, at, hours] of [
    ['A', sede, 2],
    ['B', sede, 4],
    ['C', praia, 6],
    ['D', centro, 10],
    ['E', null, 1],
  ] as const)
    await records.create(
      'tickets',
      { title, place: at, hours },
      { actor: 'u-ana' },
    );
  const all = () => Promise.resolve({ hidden: new Set(['budget']) });

  // By the linked record, named by its label.
  const byPlace = await records.totals(
    'tickets',
    {},
    [['hours', 'sum']],
    'place',
    {},
    {},
    all,
  );
  expect(byPlace.labels).toEqual({
    [String(sede)]: 'Sede',
    [String(praia)]: 'Praia',
    [String(centro)]: 'Centro',
  });
  expect(byPlace.groups).toEqual(
    expect.arrayContaining([
      { value: String(sede), count: 2, totals: { 'sum.hours': 6 } },
      { value: null, count: 1, totals: { 'sum.hours': 1 } },
    ]),
  );
  // By a field of the linked table: the places of one city gathered, an average worked out again over them.
  const byCity = await records.totals(
    'tickets',
    {},
    [
      ['hours', 'avg'],
      ['id', 'count'],
    ],
    'place.city',
    {},
    {},
    all,
  );
  expect(byCity.groups).toEqual(
    expect.arrayContaining([
      { value: 'Recife', count: 3, totals: { 'avg.hours': 4, 'count.id': 3 } },
      { value: 'Natal', count: 1, totals: { 'avg.hours': 10, 'count.id': 1 } },
      { value: null, count: 1, totals: { 'avg.hours': 1, 'count.id': 1 } },
    ]),
  );
  expect(byCity.groups).toHaveLength(3);
  // At the own level only the caller's places are named; the others count together, unnamed.
  const own = await records.totals(
    'tickets',
    {},
    [['id', 'count']],
    'place.city',
    {},
    {},
    () => Promise.resolve({ owner: 'u-ana', hidden: new Set(['budget']) }),
  );
  expect(own.groups).toEqual(
    expect.arrayContaining([
      { value: 'Recife', count: 3, totals: { 'count.id': 3 } },
      { value: '@unreadable', count: 1, totals: { 'count.id': 1 } },
    ]),
  );
  // A linked table the caller may not read, or a restricted field of it, is refused like one that does not exist.
  expect(
    await failure(records.totals('tickets', {}, [], 'place.city')),
  ).toEqual(['INVALID_INPUT', 'groupBy']);
  expect(
    await failure(
      records.totals('tickets', {}, [], 'place.budget', {}, {}, all),
    ),
  ).toEqual(['INVALID_INPUT', 'groupBy']);
  expect(
    await failure(records.totals('tickets', {}, [], 'title.city', {}, {}, all)),
  ).toEqual(['INVALID_INPUT', 'groupBy']);
});
