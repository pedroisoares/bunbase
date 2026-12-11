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

async function desk(
  connection: Parameters<Parameters<typeof test>[1]>[0]['connection'],
) {
  const tables = new VisualBuilderTables(() => connection);
  const records = new VisualBuilderRecords(tables, () => connection);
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
      { name: 'floor', kind: 'integer', title: 'Andar' },
    ],
  });
  await tables.apply({
    type: 'createTable',
    name: 'tickets',
    title: 'Chamados',
    fields: [
      { name: 'summary', kind: 'text', title: 'Resumo', required: true },
      {
        name: 'place',
        kind: 'link',
        title: 'Local',
        target: 'places',
        required: true,
      },
      { name: 'parent', kind: 'link', title: 'Chamado pai', target: 'tickets' },
    ],
  });
  return { tables, records };
}

test('a link field reads back with its target, and its column is not a field of its own', async ({
  connection,
}) => {
  const { tables } = await desk(connection);
  const tickets = await tables.get('tickets');
  expect(tickets.fields.map((field) => [field.name, field.kind])).toEqual([
    ['id', 'system'],
    ['summary', 'text'],
    ['place', 'link'],
    ['parent', 'link'],
    ['createdAt', 'system'],
    ['updatedAt', 'system'],
  ]);
  expect(tickets.fields.find((field) => field.name === 'place')).toMatchObject({
    target: 'places',
    required: true,
  });
  expect(
    (await tables.get('places')).fields.find(
      (field) => field.name === 'acronym',
    ),
  ).toMatchObject({ unique: true });
  expect(await tables.linksTo('places')).toEqual([
    { table: 'tickets', field: 'place' },
  ]);
});

test('a link added to a table indexes its column once', async ({
  connection,
}) => {
  const { tables } = await desk(connection);
  await tables.apply({
    type: 'addField',
    table: 'places',
    field: { name: 'building', kind: 'link', title: 'Prédio', target: 'places' },
  });
  const physical = await connection.schemaInspector.getPhysicalCollection({
    tableName: 'bb_places',
  });
  // Oracle refuses a second index on the same columns (ORA-01408), so the relation adds none of its own.
  expect(
    (physical?.indexes ?? [])
      .filter((index) =>
        index.keys.every((key) => key.columnName === 'building_id'),
      )
      .map((index) => index.name),
  ).toEqual(['bb_places_building_id_index']);
});

test('a link must name a table, and a linked table cannot be dropped', async ({
  connection,
}) => {
  const { tables } = await desk(connection);
  expect(
    await failure(
      tables.apply({
        type: 'addField',
        table: 'places',
        field: { name: 'owner', kind: 'link', title: 'Dono', target: 'people' },
      }),
    ),
  ).toEqual(['INVALID_INPUT', 'field.target']);
  expect(
    await failure(
      tables.apply({ type: 'dropTable', table: 'places' }, 'places'),
    ),
  ).toEqual(['TABLE_LINKED']);
  await tables.apply(
    { type: 'dropField', table: 'tickets', field: 'place' },
    'place',
  );
  await tables.apply({ type: 'dropTable', table: 'places' }, 'places');
  expect((await tables.list()).map((table) => table.name)).toEqual(['tickets']);
});

test('a link field takes a new title and description, and can be required while another field holds a value', async ({
  connection,
}) => {
  const { tables, records } = await desk(connection);
  const table = await tables.updateField('tickets', 'parent', {
    title: 'Chamado de origem',
    description: 'O chamado que este continua.',
    requiredWhen: { field: 'summary', equals: 'Continuação' },
  });
  expect(table.fields.find(({ name }) => name === 'parent')).toMatchObject({
    kind: 'link',
    target: 'tickets',
    title: 'Chamado de origem',
    description: 'O chamado que este continua.',
    required: false,
    requiredWhen: { field: 'summary', equals: 'Continuação' },
  });
  expect(
    (
      await tables.updateField('tickets', 'parent', { description: null })
    ).fields.find(({ name }) => name === 'parent'),
  ).not.toHaveProperty('description');

  const room = await records.create('places', { acronym: 'SALA2' });
  expect(
    await failure(
      records.create('tickets', { summary: 'Continuação', place: room.id }),
    ),
  ).toEqual(['INVALID_INPUT', 'values.parent']);
  const first = await records.create('tickets', {
    summary: 'Sem rede',
    place: room.id,
  });
  await records.create('tickets', {
    summary: 'Continuação',
    place: room.id,
    parent: first.id,
  });
});

test('records link by id, name what they link to, and keep linked records from being deleted', async ({
  connection,
}) => {
  const { records, tables } = await desk(connection);
  const room = await records.create('places', { acronym: 'SALA2', floor: 2 });
  const hall = await records.create('places', { acronym: 'HALL' });
  expect(await failure(records.create('places', { acronym: 'SALA2' }))).toEqual(
    ['INVALID_INPUT', 'values.acronym'],
  );
  expect(
    await failure(records.update('places', hall.id, { acronym: 'SALA2' })),
  ).toEqual(['INVALID_INPUT', 'values.acronym']);
  await records.update('places', hall.id, { acronym: 'HALL', floor: 0 });

  expect(
    await failure(records.create('tickets', { summary: 'x', place: 99 })),
  ).toEqual(['INVALID_INPUT', 'values.place']);
  expect(
    await failure(records.create('tickets', { summary: 'x', place: 'SALA2' })),
  ).toEqual(['INVALID_INPUT', 'values.place']);
  const first = await records.create('tickets', {
    summary: 'Sem rede',
    place: room.id,
  });
  expect(first).toMatchObject({
    summary: 'Sem rede',
    place: room.id,
    parent: null,
  });
  const second = await records.create('tickets', {
    summary: 'Continuação',
    place: hall.id,
    parent: first.id,
  });
  await records.update('tickets', first.id, { parent: first.id });

  const inRoom = await records.list('tickets', {
    page: 1,
    pageSize: 20,
    conditions: [{ field: 'place', op: 'eq', value: room.id }],
  });
  expect(inRoom.total).toBe(1);
  expect(inRoom.records.map((record) => record.id)).toEqual([first.id]);
  expect(
    await failure(
      records.list('tickets', {
        page: 1,
        pageSize: 20,
        conditions: [{ field: 'nothing', op: 'eq', value: 1 }],
      }),
    ),
  ).toEqual(['INVALID_INPUT', 'filter.0']);

  const all = await records.list('tickets', { page: 1, pageSize: 20 });
  const table = await tables.get('tickets');
  expect(await records.labels(table, all.records, async () => true)).toEqual({
    place: { [String(room.id)]: 'SALA2', [String(hall.id)]: 'HALL' },
    parent: { [String(first.id)]: 'Sem rede' },
  });
  expect(
    await records.labels(
      table,
      all.records,
      async (target) => target !== 'places',
    ),
  ).toEqual({ parent: { [String(first.id)]: 'Sem rede' } });

  expect(await records.options('places', 'sal')).toEqual([
    { id: room.id, label: 'SALA2' },
  ]);
  expect(
    (await records.options('places')).map((option) => option.label),
  ).toEqual(['HALL', 'SALA2']);

  expect(await failure(records.delete('places', room.id))).toEqual([
    'RECORD_LINKED',
  ]);
  expect(await failure(records.delete('tickets', first.id))).toEqual([
    'RECORD_LINKED',
  ]);
  await records.delete('tickets', second.id);
  // A record that links only to itself may go.
  await records.delete('tickets', first.id);
  await records.delete('places', room.id);
});

test('a related block lists a table that links to the page table', async ({
  connection,
}) => {
  const { tables } = await desk(connection);
  const pages = new VisualBuilderPages(tables, () => connection);
  await pages.create({
    name: 'placeDesk',
    title: 'Locais',
    table: 'places',
    blocks: [
      { kind: 'table', fields: ['acronym'] },
      {
        kind: 'related',
        table: 'tickets',
        via: 'place',
        fields: ['id', 'summary'],
      },
    ],
  });
  expect(
    await failure(
      pages.create({
        name: 'wrong',
        title: 'Errada',
        table: 'places',
        blocks: [
          {
            kind: 'related',
            table: 'tickets',
            via: 'parent',
            fields: ['summary'],
          },
          {
            kind: 'related',
            table: 'nowhere',
            via: 'place',
            fields: ['summary'],
          },
          { kind: 'table', table: 'tickets', fields: ['acronym'] },
        ],
      }),
    ),
  ).toEqual([
    'INVALID_INPUT',
    'blocks.0.via',
    'blocks.1.table',
    'blocks.2.table',
  ]);
});
