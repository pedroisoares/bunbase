import path from 'node:path';

import { ApiError } from '@nocobase/app-server/router';
import { createDatabaseTest } from '@nocobase/app-testing/server';
import { expect } from 'vitest';

import type { RecordQuery } from '../../shared/data.js';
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

async function desk(
  connection: Parameters<Parameters<typeof test>[1]>[0]['connection'],
) {
  const tables = new VisualBuilderTables(() => connection);
  const records = new VisualBuilderRecords(tables, () => connection);
  await tables.apply({
    type: 'createTable',
    name: 'places',
    title: 'Locais',
    fields: [{ name: 'acronym', kind: 'text', title: 'Sigla' }],
  });
  await tables.apply({
    type: 'createTable',
    name: 'tickets',
    title: 'Chamados',
    fields: [
      { name: 'summary', kind: 'text', title: 'Resumo', indexed: true },
      { name: 'notes', kind: 'longText', title: 'Notas' },
      { name: 'priority', kind: 'integer', title: 'Prioridade' },
      { name: 'cost', kind: 'decimal', title: 'Custo' },
      { name: 'urgent', kind: 'boolean', title: 'Urgente' },
      { name: 'due', kind: 'date', title: 'Prazo' },
      { name: 'closedAt', kind: 'datetime', title: 'Fechado em' },
      {
        name: 'status',
        kind: 'choice',
        title: 'Situação',
        choices: ['Aberto', 'Fechado'],
        indexed: true,
      },
      { name: 'place', kind: 'link', title: 'Local', target: 'places' },
    ],
  });
  const room = await records.create('places', { acronym: 'SALA2' });
  const hall = await records.create('places', { acronym: 'HALL' });
  const one = await records.create('tickets', {
    summary: 'Sem rede',
    notes: 'Cabo rompido no rack',
    priority: 1,
    cost: 10.5,
    urgent: true,
    due: '2026-12-01',
    closedAt: '2026-12-01T10:00:00.000Z',
    status: 'Fechado',
    place: room.id,
  });
  const two = await records.create('tickets', {
    summary: 'Impressora',
    priority: 3,
    cost: 0,
    urgent: false,
    due: '2026-12-05',
    status: 'Aberto',
    place: hall.id,
  });
  const three = await records.create('tickets', { summary: 'Monitor' });
  return { tables, records, ids: [one.id, two.id, three.id] as const, room };
}

test('a field marked indexed reads back indexed, and the index can be dropped and added again', async ({
  connection,
}) => {
  const { tables } = await desk(connection);
  const fields = (await tables.get('tickets')).fields;
  expect(
    fields.filter((field) => field.indexed).map((field) => field.name),
  ).toEqual(['summary', 'status']);
  await tables.updateField('tickets', 'summary', { indexed: false });
  await tables.updateField('tickets', 'priority', { indexed: true });
  expect(
    (await tables.get('tickets')).fields
      .filter((field) => field.indexed)
      .map((field) => field.name),
  ).toEqual(['priority', 'status']);
  expect(
    await failure(tables.updateField('tickets', 'notes', { indexed: true })),
  ).toEqual(['INVALID_INPUT', 'indexed']);
});

test('conditions narrow the records by every kind of field', async ({
  connection,
}) => {
  const { records, ids, room } = await desk(connection);
  const [one, two, three] = ids;
  const found = async (query: RecordQuery) =>
    (
      await records.list('tickets', { page: 1, pageSize: 20, ...query })
    ).records.map((record) => record.id);
  const where = (
    field: string,
    op: NonNullable<RecordQuery['conditions']>[number]['op'],
    value?: string | number | boolean,
  ) =>
    found({
      conditions: [{ field, op, ...(value === undefined ? {} : { value }) }],
    });

  expect(await where('summary', 'contains', 'rede')).toEqual([one]);
  expect(await where('summary', 'contains', 'REDE')).toEqual([one]);
  expect(await where('notes', 'contains', 'rack')).toEqual([one]);
  expect(await where('notes', 'notContains', 'rack')).toEqual([three, two]);
  expect(await where('notes', 'empty')).toEqual([three, two]);
  expect(await where('priority', 'gte', 3)).toEqual([two]);
  expect(await where('priority', 'lt', 3)).toEqual([one]);
  expect(await where('priority', 'ne', 3)).toEqual([three, one]);
  expect(await where('cost', 'gt', 1)).toEqual([one]);
  expect(await where('urgent', 'eq', true)).toEqual([one]);
  expect(await where('urgent', 'eq', false)).toEqual([two]);
  expect(await where('due', 'eq', '2026-12-05')).toEqual([two]);
  expect(await where('due', 'lte', '2026-12-02')).toEqual([one]);
  expect(await where('closedAt', 'gte', '2026-12-01T00:00:00.000Z')).toEqual([
    one,
  ]);
  expect(await where('closedAt', 'notEmpty')).toEqual([one]);
  expect(await where('status', 'eq', 'Aberto')).toEqual([two]);
  expect(await where('status', 'ne', 'Fechado')).toEqual([three, two]);
  expect(await where('place', 'eq', room.id)).toEqual([one]);
  expect(await where('place', 'empty')).toEqual([three]);
  expect(await where('id', 'gt', one)).toEqual([three, two]);
  expect(
    await found({
      conditions: [
        { field: 'status', op: 'notEmpty' },
        { field: 'priority', op: 'lte', value: 3 },
      ],
    }),
  ).toEqual([two, one]);

  expect(
    await failure(
      records.list('tickets', {
        page: 1,
        pageSize: 20,
        conditions: [
          { field: 'notes', op: 'eq', value: 'x' },
          { field: 'priority', op: 'gt', value: 'x' },
          { field: 'status', op: 'empty', value: 'Aberto' },
          { field: 'due', op: 'gt' },
        ],
      }),
    ),
  ).toEqual(['INVALID_INPUT', 'filter.0', 'filter.1', 'filter.2', 'filter.3']);
});

test('a search finds text in any text field, or a record by its id, and a sort orders the list', async ({
  connection,
}) => {
  const { records, ids } = await desk(connection);
  const [one, two, three] = ids;
  const found = async (query: RecordQuery) =>
    (
      await records.list('tickets', { page: 1, pageSize: 20, ...query })
    ).records.map((record) => record.id);
  expect(await found({ search: 'rack' })).toEqual([one]);
  expect(await found({ search: 'moni' })).toEqual([three]);
  expect(await found({ search: String(two) })).toEqual([two]);
  expect(await found({ search: 'nada' })).toEqual([]);
  expect(
    await found({
      search: 'o',
      conditions: [{ field: 'status', op: 'eq', value: 'Aberto' }],
    }),
  ).toEqual([two]);

  expect(
    await found({ sort: { field: 'priority', direction: 'asc' } }),
  ).toEqual(
    // Records without a value come first or last as the database orders them; ties are newest first.
    expect.arrayContaining([one, two, three]),
  );
  const byPriority = await found({
    conditions: [{ field: 'priority', op: 'notEmpty' }],
    sort: { field: 'priority', direction: 'desc' },
  });
  expect(byPriority).toEqual([two, one]);
  expect(await found({ sort: { field: 'summary', direction: 'asc' } })).toEqual(
    [two, three, one],
  );
  expect(await found({ sort: { field: 'id', direction: 'asc' } })).toEqual([
    one,
    two,
    three,
  ]);
  expect(
    await failure(
      records.list('tickets', {
        page: 1,
        pageSize: 20,
        sort: { field: 'notes', direction: 'asc' },
      }),
    ),
  ).toEqual(['INVALID_INPUT', 'sort']);
});

test('a table block keeps saved views whose conditions fit its table', async ({
  connection,
}) => {
  const { tables } = await desk(connection);
  const pages = new VisualBuilderPages(tables, () => connection);
  const page = await pages.create({
    name: 'desk',
    title: 'Chamados',
    table: 'tickets',
    blocks: [
      {
        kind: 'table',
        fields: ['summary', 'status'],
        views: [
          {
            title: 'Abertos',
            conditions: [{ field: 'status', op: 'eq', value: 'Aberto' }],
            sort: { field: 'due', direction: 'asc' },
          },
          {
            title: 'Na sala 2',
            conditions: [
              { field: 'place', op: 'eq', value: 1, label: 'SALA2' },
            ],
          },
        ],
      },
    ],
  });
  expect(page.blocks[0]?.views?.map((view) => view.title)).toEqual([
    'Abertos',
    'Na sala 2',
  ]);
  expect(page.blocks[0]?.views?.[1]?.conditions[0]?.label).toBe('SALA2');
  expect(
    await failure(
      pages.create({
        name: 'wrong',
        title: 'Errada',
        table: 'tickets',
        blocks: [
          {
            kind: 'table',
            fields: ['summary'],
            views: [
              {
                title: 'X',
                conditions: [{ field: 'nothing', op: 'eq', value: 1 }],
                sort: { field: 'notes', direction: 'asc' },
              },
            ],
          },
          {
            kind: 'details',
            fields: ['summary'],
            views: [{ title: 'Y', conditions: [] }],
          },
        ],
      }),
    ),
  ).toEqual([
    'INVALID_INPUT',
    'blocks.0.views.0.conditions.0',
    'blocks.0.views.0.sort',
    'blocks.1.views',
  ]);
});

test('a table block keeps conditions that fit its table as the records it lists', async ({
  connection,
}) => {
  const { tables } = await desk(connection);
  const pages = new VisualBuilderPages(tables, () => connection);
  const page = await pages.create({
    name: 'openDesk',
    title: 'Abertos',
    table: 'tickets',
    blocks: [
      {
        kind: 'table',
        fields: ['summary', 'status'],
        filter: [{ field: 'status', op: 'eq', value: 'Aberto' }],
      },
    ],
  });
  expect(page.blocks[0]?.filter).toEqual([
    { field: 'status', op: 'eq', value: 'Aberto' },
  ]);
  expect(
    await failure(
      pages.create({
        name: 'wrongFilter',
        title: 'Errada',
        table: 'tickets',
        blocks: [
          {
            kind: 'table',
            fields: ['summary'],
            filter: [{ field: 'nothing', op: 'eq', value: 1 }],
          },
          {
            kind: 'details',
            fields: ['summary'],
            filter: [{ field: 'status', op: 'eq', value: 'Aberto' }],
          },
        ],
      }),
    ),
  ).toEqual(['INVALID_INPUT', 'blocks.0.filter.0', 'blocks.1.filter']);
});
