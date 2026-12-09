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
