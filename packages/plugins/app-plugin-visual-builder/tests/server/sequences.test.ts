import path from 'node:path';

import { ApiError } from '@nocobase/app-server/router';
import { createDatabaseTest } from '@nocobase/app-testing/server';
import { expect } from 'vitest';

import { VisualBuilderImport } from '../../server/tables/import.js';
import { VisualBuilderRecords } from '../../server/tables/records.js';
import { VisualBuilderTables } from '../../server/tables/service.js';
import { sequencePeriod, type FieldSequence } from '../../shared/sequences.js';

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

const protocol: FieldSequence = {
  prefix: 'CH-',
  digits: 6,
  yearly: true,
  timeZone: 'America/Sao_Paulo',
};

test('a numbered field gives each new record the next number, never twice', async ({
  connection,
}) => {
  const tables = new VisualBuilderTables(() => connection);
  const records = new VisualBuilderRecords(tables, () => connection);
  const importer = new VisualBuilderImport(tables, () => connection);
  await tables.apply({
    type: 'createTable',
    name: 'tickets',
    title: 'Chamados',
    fields: [
      { name: 'summary', kind: 'text', title: 'Resumo', required: true },
      {
        name: 'protocol',
        kind: 'text',
        title: 'Protocolo',
        required: true,
        unique: true,
      },
      { name: 'note', kind: 'text', title: 'Nota' },
    ],
  });

  expect(
    await failure(
      tables.updateField('tickets', 'note', { sequence: protocol }),
    ),
  ).toEqual(['INVALID_INPUT', 'sequence']);
  expect(
    await failure(
      tables.updateField('tickets', 'protocol', {
        sequence: { ...protocol, prefix: 'CH<script>' },
      }),
    ),
  ).toEqual(['INVALID_INPUT', 'sequence']);
  expect(
    await failure(
      tables.updateField('tickets', 'protocol', {
        sequence: protocol,
        format: 'email',
      }),
    ),
  ).toEqual(['INVALID_INPUT', 'sequence']);
  const table = await tables.updateField('tickets', 'protocol', {
    sequence: protocol,
  });
  expect(table.fields.find(({ name }) => name === 'protocol')).toMatchObject({
    sequence: protocol,
  });

  const year = sequencePeriod(protocol, new Date());
  // A required numbered field is not asked for, and nobody may write it.
  const first = await records.create('tickets', { summary: 'Sem rede' });
  expect(first.protocol).toBe(`CH-${year}-000001`);
  expect(
    await failure(
      records.create('tickets', { summary: 'Impressora', protocol: 'CH-1' }),
    ),
  ).toEqual(['INVALID_INPUT', 'values.protocol']);
  expect(
    await failure(
      records.update('tickets', first.id, { protocol: 'CH-2026-999999' }),
    ),
  ).toEqual(['INVALID_INPUT', 'values.protocol']);
  // A refused record uses no number.
  expect(await failure(records.create('tickets', {}))).toEqual([
    'INVALID_INPUT',
    'values.summary',
  ]);

  // The import keeps the numbers a file brings from an earlier system and numbers the other rows, skipping them.
  const result = await importer.run('tickets', {
    csv: `Resumo;Protocolo\nMonitor;CH-${year}-000003\nTeclado;\nMouse;`,
  });
  expect(result.problems).toEqual([]);
  const listed = await records.list('tickets', { page: 1, pageSize: 10 });
  expect(
    Object.fromEntries(
      listed.records.map(({ summary, protocol }) => [summary, protocol]),
    ),
  ).toEqual({
    'Sem rede': `CH-${year}-000001`,
    Monitor: `CH-${year}-000003`,
    Teclado: `CH-${year}-000002`,
    Mouse: `CH-${year}-000004`,
  });

  // A deleted record's number is not given again.
  const fifth = await records.create('tickets', { summary: 'Cabo' });
  expect(fifth.protocol).toBe(`CH-${year}-000005`);
  await records.delete('tickets', fifth.id);
  expect((await records.create('tickets', { summary: 'Fonte' })).protocol).toBe(
    `CH-${year}-000006`,
  );

  // Many records created at once never share a number.
  const many = await Promise.all(
    Array.from({ length: 8 }, (_, index) =>
      records.create('tickets', { summary: `Lote ${index}` }),
    ),
  );
  expect(new Set(many.map(({ protocol }) => protocol)).size).toBe(8);

  // Emptying the table starts the numbering again.
  await tables.empty('tickets', 'tickets');
  expect((await records.create('tickets', { summary: 'Novo' })).protocol).toBe(
    `CH-${year}-000001`,
  );
});
