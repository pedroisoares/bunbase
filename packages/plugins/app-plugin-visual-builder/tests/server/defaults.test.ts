import path from 'node:path';

import { ApiError } from '@nocobase/app-server/router';
import { createDatabaseTest } from '@nocobase/app-testing/server';
import { describe, expect, it } from 'vitest';

import { VisualBuilderImport } from '../../server/tables/import.js';
import { VisualBuilderRecords } from '../../server/tables/records.js';
import { VisualBuilderTables } from '../../server/tables/service.js';
import { dayIn, defaultValueAt } from '../../shared/defaults.js';

describe('defaultValueAt', () => {
  it('gives the day in the default’s time zone, and the instant', () => {
    const at = new Date('2026-12-10T01:30:00.000Z');
    expect(dayIn(at, 'America/Sao_Paulo')).toBe('2026-12-09');
    expect(defaultValueAt({ kind: 'today', timeZone: 'Asia/Tokyo' }, at)).toBe(
      '2026-12-10',
    );
    expect(defaultValueAt({ kind: 'now' }, at)).toBe(at.toISOString());
    expect(defaultValueAt({ kind: 'value', value: 'Aberto' }, at)).toBe(
      'Aberto',
    );
  });
});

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

test('a new record starts with each field’s default, on save and on import', async ({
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
        name: 'status',
        kind: 'choice',
        title: 'Situação',
        required: true,
        choices: ['Aberto', 'Fechado'],
      },
      { name: 'openedOn', kind: 'date', title: 'Aberto em' },
      { name: 'openedAt', kind: 'datetime', title: 'Aberto às' },
      { name: 'urgent', kind: 'boolean', title: 'Urgente' },
      { name: 'code', kind: 'text', title: 'Código', unique: true },
      { name: 'contact', kind: 'text', title: 'Contato' },
    ],
  });

  expect(
    await failure(
      tables.updateField('tickets', 'status', {
        defaultValue: { kind: 'value', value: 'Pendente' },
      }),
    ),
  ).toEqual(['INVALID_INPUT', 'defaultValue']);
  expect(
    await failure(
      tables.updateField('tickets', 'code', {
        defaultValue: { kind: 'value', value: 'X' },
      }),
    ),
  ).toEqual(['INVALID_INPUT', 'defaultValue']);
  expect(
    await failure(
      tables.updateField('tickets', 'openedAt', {
        defaultValue: { kind: 'today', timeZone: 'America/Sao_Paulo' },
      }),
    ),
  ).toEqual(['INVALID_INPUT', 'defaultValue']);
  expect(
    await failure(
      tables.updateField('tickets', 'openedOn', {
        defaultValue: { kind: 'today', timeZone: 'Mars/Olympus' },
      }),
    ),
  ).toEqual(['INVALID_INPUT', 'defaultValue']);
  // A default must also meet the field's format, chosen with it or before.
  expect(
    await failure(
      tables.updateField('tickets', 'contact', {
        format: 'email',
        defaultValue: { kind: 'value', value: 'ninguém' },
      }),
    ),
  ).toEqual(['INVALID_INPUT', 'defaultValue']);

  await tables.updateField('tickets', 'status', {
    defaultValue: { kind: 'value', value: 'Aberto' },
  });
  await tables.updateField('tickets', 'openedOn', {
    defaultValue: { kind: 'today', timeZone: 'America/Sao_Paulo' },
  });
  await tables.updateField('tickets', 'openedAt', {
    defaultValue: { kind: 'now' },
  });
  const table = await tables.updateField('tickets', 'urgent', {
    defaultValue: { kind: 'value', value: false },
  });
  expect(table.fields.find(({ name }) => name === 'openedOn')).toMatchObject({
    defaultValue: { kind: 'today', timeZone: 'America/Sao_Paulo' },
  });

  const before = Date.now();
  const ticket = await records.create('tickets', { summary: 'Sem rede' });
  expect(ticket).toMatchObject({
    status: 'Aberto',
    openedOn: defaultValueAt(
      { kind: 'today', timeZone: 'America/Sao_Paulo' },
      new Date(),
    ),
    urgent: false,
  });
  expect(Date.parse(ticket.openedAt as string)).toBeGreaterThanOrEqual(
    before - 1000,
  );
  // A value given wins, and an empty one stays empty.
  const other = await records.create('tickets', {
    summary: 'Impressora',
    status: 'Fechado',
    openedOn: null,
  });
  expect(other).toMatchObject({ status: 'Fechado', openedOn: null });
  // A saved record is not refilled.
  expect(
    await records.update('tickets', other.id, { summary: 'Impressora 2' }),
  ).toMatchObject({ openedOn: null });

  // The import fills an empty cell and a missing column, even of a required field.
  const result = await importer.run('tickets', {
    csv: 'Resumo;Situação\nMonitor;\nTeclado;Fechado',
  });
  expect(result.problems).toEqual([]);
  const imported = await records.list('tickets', {
    page: 1,
    pageSize: 10,
  });
  expect(
    imported.records
      .slice(0, 2)
      .map(({ summary, status, urgent }) => ({ summary, status, urgent })),
  ).toEqual([
    { summary: 'Teclado', status: 'Fechado', urgent: false },
    { summary: 'Monitor', status: 'Aberto', urgent: false },
  ]);
  expect(imported.records[1]?.openedAt).not.toBeNull();

  // Dropping the default lets records start empty again.
  await tables.updateField('tickets', 'urgent', { defaultValue: null });
  expect(
    (await records.create('tickets', { summary: 'Mouse' })).urgent,
  ).toBeNull();
});
