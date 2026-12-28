import path from 'node:path';

import { createDatabaseTest } from '@nocobase/app-testing/server';
import { expect } from 'vitest';

import { restartsIds } from '../../server/tables/empty.js';
import { VisualBuilderImport } from '../../server/tables/import.js';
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

async function desk(
  connection: Parameters<Parameters<typeof test>[1]>[0]['connection'],
) {
  const tables = new VisualBuilderTables(() => connection);
  const records = new VisualBuilderRecords(tables, () => connection);
  const importer = new VisualBuilderImport(tables, () => connection);
  await tables.apply({
    type: 'createTable',
    name: 'places',
    title: 'Locais',
    fields: [
      { name: 'acronym', kind: 'text', title: 'Sigla', required: true },
      { name: 'code', kind: 'integer', title: 'Código', unique: true },
      { name: 'parent', kind: 'link', title: 'Prédio', target: 'places' },
    ],
  });
  await tables.apply({
    type: 'createTable',
    name: 'tickets',
    title: 'Chamados',
    fields: [
      { name: 'summary', kind: 'text', title: 'Resumo', required: true },
      { name: 'place', kind: 'link', title: 'Local', target: 'places' },
    ],
  });
  return { tables, records, importer };
}

const page = { page: 1, pageSize: 20 };

test('empties a table confirmed by its name, with its history, and starts its ids at 1 again', async ({
  connection,
}) => {
  const { tables, records } = await desk(connection);
  const block = await records.create('places', { acronym: 'BLOCO', code: 1 });
  await records.create('places', {
    acronym: 'SALA2',
    code: 2,
    parent: block.id,
  });
  const third = await records.create('places', { acronym: 'HALL', code: 3 });
  await records.update('places', third.id, { acronym: 'SAGUAO' });
  expect(third.id).toBe(3);
  expect((await records.changes('places', third.id, page)).total).toBe(2);

  // A link of the table to itself does not keep it from being emptied.
  expect(await tables.emptyPreview('places')).toEqual({
    records: 3,
    linked: [],
    restartsIds: restartsIds(connection),
  });

  for (const confirm of [undefined, '', 'Locais', 'tickets'])
    await expect(tables.empty('places', confirm)).rejects.toMatchObject({
      reason: 'CONFIRMATION_REQUIRED',
    });
  expect((await records.list('places', page)).total).toBe(3);

  expect(await tables.empty('places', 'places')).toEqual({
    deleted: 3,
    idsRestarted: restartsIds(connection),
  });
  expect((await records.list('places', page)).total).toBe(0);
  expect((await records.changes('places', third.id, page)).total).toBe(0);

  const again = await records.create('places', { acronym: 'NOVO', code: 1 });
  expect(again.id).toBe(restartsIds(connection) ? 1 : 4);
  expect((await records.changes('places', again.id, page)).total).toBe(1);
  expect(
    (await tables.get('places')).fields.map((field) => field.name),
  ).toEqual(expect.arrayContaining(['acronym', 'code', 'parent']));
});

test('refuses to empty a table while records of another table link to its records', async ({
  connection,
}) => {
  const { tables, records } = await desk(connection);
  const room = await records.create('places', { acronym: 'SALA2' });
  const ticket = await records.create('tickets', {
    summary: 'Sem rede',
    place: room.id,
  });
  await records.create('tickets', { summary: 'Sem local' });

  expect(await tables.emptyPreview('places')).toEqual({
    records: 1,
    linked: [
      {
        table: 'tickets',
        tableTitle: 'Chamados',
        field: 'place',
        fieldTitle: 'Local',
        count: 1,
      },
    ],
    restartsIds: restartsIds(connection),
  });
  await expect(tables.empty('places', 'places')).rejects.toMatchObject({
    reason: 'TABLE_RECORDS_LINKED',
    metadata: { linked: 'Chamados · Local (1)' },
  });
  expect((await records.list('places', page)).total).toBe(1);

  // Clearing the link, or emptying the table that links, lets it be emptied.
  await records.update('tickets', ticket.id, { place: null });
  expect((await tables.emptyPreview('places')).linked).toEqual([]);
  expect(await tables.empty('places', 'places')).toMatchObject({ deleted: 1 });
});

test('replaces the records of a table with an imported file, starting the ids at 1 again', async ({
  connection,
}) => {
  const { records, importer } = await desk(connection);
  for (const [acronym, code] of [
    ['A', 1],
    ['B', 2],
    ['C', 3],
  ] as const)
    await records.create('places', { acronym, code });
  const csv = ['Sigla;Código;Prédio', 'BLOCO;1;', 'SALA2;2;'].join('\n');

  // Added to the records already there, the codes repeat; replacing them, they do not.
  expect(await importer.run('places', { csv, dryRun: true })).toMatchObject({
    problemCount: 2,
    problems: [{ code: 'alreadyExists' }, { code: 'alreadyExists' }],
  });
  expect(
    await importer.run('places', { csv, dryRun: true, replace: true }),
  ).toMatchObject({ rows: 2, created: 0, deleted: 0, problemCount: 0 });

  await expect(
    importer.run('places', { csv, replace: true }),
  ).rejects.toMatchObject({ reason: 'CONFIRMATION_REQUIRED' });
  expect((await records.list('places', page)).total).toBe(3);

  expect(
    await importer.run('places', { csv, replace: true, confirm: 'places' }),
  ).toMatchObject({ rows: 2, created: 2, deleted: 3, problemCount: 0 });
  const list = await records.list('places', {
    ...page,
    sort: { field: 'id', direction: 'asc' },
  });
  // Where the ids carry on, they follow the three records replaced.
  const first = restartsIds(connection) ? 1 : 4;
  expect(list.records.map((record) => [record.id, record.acronym])).toEqual([
    [first, 'BLOCO'],
    [first + 1, 'SALA2'],
  ]);
});

test('keeps the records when a replacing import has problems, and links nothing to the records it replaces', async ({
  connection,
}) => {
  const { records, importer } = await desk(connection);
  await records.create('places', { acronym: 'BLOCO', code: 1 });
  const csv = ['Sigla;Prédio', 'SALA2;BLOCO'].join('\n');

  // BLOCO is a record the import deletes, so it cannot be linked to.
  expect(
    await importer.run('places', { csv, replace: true, confirm: 'places' }),
  ).toMatchObject({
    created: 0,
    deleted: 0,
    problems: [{ row: 2, field: 'parent', code: 'linkNotFound' }],
  });
  expect((await records.list('places', page)).total).toBe(1);
});

test('refuses a replacing import while records of another table link to the table', async ({
  connection,
}) => {
  const { records, importer } = await desk(connection);
  const room = await records.create('places', { acronym: 'SALA2' });
  await records.create('tickets', { summary: 'Sem rede', place: room.id });

  await expect(
    importer.run('places', {
      csv: 'Sigla\nHALL',
      dryRun: true,
      replace: true,
    }),
  ).rejects.toMatchObject({ reason: 'TABLE_RECORDS_LINKED' });
  await expect(
    importer.run('places', {
      csv: 'Sigla\nHALL',
      replace: true,
      confirm: 'places',
    }),
  ).rejects.toMatchObject({ reason: 'TABLE_RECORDS_LINKED' });
  expect((await records.list('places', page)).total).toBe(1);
});
