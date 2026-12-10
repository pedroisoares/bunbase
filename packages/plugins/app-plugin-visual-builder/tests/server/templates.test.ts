import path from 'node:path';

import { ApiError } from '@nocobase/app-server/router';
import { createDatabaseTest } from '@nocobase/app-testing/server';
import { expect } from 'vitest';

import { VisualBuilderTables } from '../../server/tables/service.js';
import {
  VisualBuilderTemplates,
  currentValues,
} from '../../server/templates/service.js';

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

test('keeps templates checked against their table, and reads them as the table is now', async ({
  connection,
}) => {
  const tables = new VisualBuilderTables(() => connection);
  const templates = new VisualBuilderTemplates(tables, () => connection);
  await tables.apply({
    type: 'createTable',
    name: 'tickets',
    title: 'Chamados',
    fields: [
      { name: 'summary', kind: 'text', title: 'Resumo', required: true },
      { name: 'code', kind: 'text', title: 'Código', unique: true },
      {
        name: 'priority',
        kind: 'choice',
        title: 'Prioridade',
        choices: ['low', 'high'],
      },
      { name: 'hours', kind: 'integer', title: 'Horas' },
      { name: 'urgent', kind: 'boolean', title: 'Urgente' },
    ],
  });

  const created = await templates.create({
    name: 'printer',
    title: 'Impressora',
    table: 'tickets',
    values: { summary: 'Impressora parada', priority: 'high', urgent: false },
  });
  expect(created).toMatchObject({
    name: 'printer',
    table: 'tickets',
    values: { summary: 'Impressora parada', priority: 'high', urgent: false },
  });
  expect(
    await failure(
      templates.create({ ...created, name: 'printer', values: {} }),
    ),
  ).toEqual(['TEMPLATE_EXISTS']);

  // A value that does not fit, a unique field, a field the table lacks and an empty value are refused.
  expect(
    await failure(
      templates.create({
        name: 'wrong',
        title: 'Errado',
        table: 'tickets',
        values: {
          priority: 'urgent',
          code: 'A1',
          missing: 'x',
          hours: null,
          id: 3,
        },
      }),
    ),
  ).toEqual([
    'INVALID_INPUT',
    'values.priority',
    'values.code',
    'values.missing',
    'values.hours',
    'values.id',
  ]);
  expect(
    await failure(
      templates.create({
        name: 'nowhere',
        title: 'Nenhum',
        table: 'nothing',
        values: {},
      }),
    ),
  ).toEqual(['INVALID_INPUT', 'table']);

  const changed = await templates.update('printer', {
    title: 'Impressora (padrão)',
    values: { summary: 'Impressora', hours: 2 },
  });
  expect(changed).toMatchObject({
    title: 'Impressora (padrão)',
    values: { summary: 'Impressora', hours: 2 },
  });
  expect(await templates.list('tickets')).toHaveLength(1);
  expect(await templates.list('others')).toEqual([]);

  // A field dropped since is left out when the template is read for a new record.
  await tables.apply(
    { type: 'dropField', table: 'tickets', field: 'hours' },
    'hours',
  );
  expect(currentValues(await tables.get('tickets'), changed.values)).toEqual({
    summary: 'Impressora',
  });

  await templates.delete('printer');
  expect(await failure(templates.get('printer'))).toEqual([
    'TEMPLATE_NOT_FOUND',
  ]);
  await templates.create({ ...created, name: 'again' });
  await templates.deleteTable('tickets');
  expect(await templates.list()).toEqual([]);
});
