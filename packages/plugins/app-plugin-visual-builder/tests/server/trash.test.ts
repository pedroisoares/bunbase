import path from 'node:path';

import { ApiError } from '@nocobase/app-server/router';
import { createDatabaseTest } from '@nocobase/app-testing/server';
import { expect } from 'vitest';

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

/** Every failure reason, then each field it names. */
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

test('a deleted record waits in the trash and comes back as it was', async ({
  connection,
}) => {
  const tables = new VisualBuilderTables(() => connection);
  const records = new VisualBuilderRecords(tables, () => connection);
  await tables.apply({
    type: 'createTable',
    name: 'tickets',
    title: 'Chamados',
    fields: [
      { name: 'summary', kind: 'text', title: 'Resumo', required: true },
      { name: 'code', kind: 'text', title: 'Código', unique: true },
      { name: 'secret', kind: 'text', title: 'Sigilo' },
      { name: 'hours', kind: 'integer', title: 'Horas' },
    ],
  });
  await tables.updateField('tickets', 'secret', { restricted: true });
  const first = await records.create(
    'tickets',
    { summary: 'Sem rede', code: 'A1', secret: 'senha', hours: 2 },
    { actor: 'u-ana' },
  );
  const second = await records.create(
    'tickets',
    { summary: 'Impressora', code: 'B2' },
    { actor: 'u-bia' },
  );
  await records.update('tickets', first.id, { hours: 3 }, { actor: 'u-ana' });
  await records.delete('tickets', first.id, { actor: 'u-boss' });
  await records.delete('tickets', second.id, { actor: 'u-boss' });

  // Last deleted first, with the values it held, without the fields the caller may not read.
  const trash = await records.trash(
    'tickets',
    { page: 1, pageSize: 10 },
    { hidden: new Set(['secret']) },
  );
  expect(trash).toEqual({
    total: 2,
    entries: [
      {
        recordId: second.id,
        deletedAt: expect.any(String),
        actorId: 'u-boss',
        values: { summary: 'Impressora', code: 'B2' },
      },
      {
        recordId: first.id,
        deletedAt: expect.any(String),
        actorId: 'u-boss',
        values: { summary: 'Sem rede', code: 'A1', hours: 3 },
      },
    ],
  });

  // Restored under its own id, with every value, its creator and when it was created; it leaves the trash.
  const restored = await records.restore('tickets', first.id, {
    actor: 'u-boss',
  });
  expect(restored).toMatchObject({
    id: first.id,
    summary: 'Sem rede',
    code: 'A1',
    secret: 'senha',
    hours: 3,
    createdById: 'u-ana',
  });
  // When it was created comes from its history, which keeps the moment the record was saved.
  expect(
    Math.abs(
      Date.parse(String(restored.createdAt)) -
        Date.parse(String(first.createdAt)),
    ),
  ).toBeLessThan(1000);
  expect(
    (await records.trash('tickets', { page: 1, pageSize: 10 })).entries.map(
      ({ recordId }) => recordId,
    ),
  ).toEqual([second.id]);
  expect(await failure(records.restore('tickets', first.id))).toEqual([
    'NOT_IN_TRASH',
  ]);
  const history = await records.changes('tickets', first.id, {
    page: 1,
    pageSize: 10,
  });
  expect(history.changes.map(({ event }) => event)).toEqual([
    'restored',
    'deleted',
    'updated',
    'created',
  ]);
  expect(history.changes[0]).toMatchObject({ actorId: 'u-boss' });

  // A value another record holds now is refused, and the record stays in the trash.
  await records.create('tickets', { summary: 'Outro', code: 'B2' });
  expect(await failure(records.restore('tickets', second.id))).toEqual([
    'INVALID_INPUT',
    'values.code',
  ]);
  expect(
    (await records.trash('tickets', { page: 1, pageSize: 10 })).total,
  ).toBe(1);

  // Deleted again, it is in the trash once, as it was last.
  await records.update('tickets', first.id, { hours: 5 });
  await records.delete('tickets', first.id);
  const again = await records.trash('tickets', { page: 1, pageSize: 10 });
  expect(again.entries.filter(({ recordId }) => recordId === first.id)).toEqual(
    [
      expect.objectContaining({
        values: expect.objectContaining({ hours: 5 }),
      }),
    ],
  );

  // A field dropped since is left out; a required field added since must be filled in.
  await tables.apply(
    { type: 'dropField', table: 'tickets', field: 'hours' },
    'hours',
  );
  expect(await records.restore('tickets', first.id)).toMatchObject({
    id: first.id,
    summary: 'Sem rede',
  });
  expect(await records.get('tickets', first.id)).not.toHaveProperty('hours');
});

test('a record whose id was taken since comes back under a new one', async ({
  connection,
}) => {
  const tables = new VisualBuilderTables(() => connection);
  const records = new VisualBuilderRecords(tables, () => connection);
  await tables.apply({
    type: 'createTable',
    name: 'notes',
    title: 'Notas',
    fields: [{ name: 'text', kind: 'text', title: 'Texto' }],
  });
  const note = await records.create('notes', { text: 'primeira' });
  await records.delete('notes', note.id);
  // Whatever the database does with the ids of deleted rows, a record may hold the old id by the time it is restored.
  const occupant = await records.create('notes', { text: 'ocupante' });
  const physical = await connection.collections.getPhysical(
    (await tables.get('notes')).collection,
  );
  const client = await connection.client<{
    raw(sql: string, bindings: readonly unknown[]): Promise<unknown>;
  }>();
  await client.raw('UPDATE ?? SET ?? = ? WHERE ?? = ?', [
    physical!.tableName,
    'id',
    note.id,
    'id',
    occupant.id,
  ]);
  const restored = await records.restore('notes', note.id);
  expect(restored.id).not.toBe(note.id);
  expect(restored).toMatchObject({ text: 'primeira' });
  expect((await records.trash('notes', { page: 1, pageSize: 10 })).total).toBe(
    0,
  );
  expect(
    (
      await records.changes('notes', restored.id, { page: 1, pageSize: 10 })
    ).changes.map(({ event }) => event),
  ).toEqual(['restored']);
});
