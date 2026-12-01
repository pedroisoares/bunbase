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

async function reasons(promise: Promise<unknown>): Promise<string[]> {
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

test('stores and answers every field kind as the API describes it', async ({
  connection,
}) => {
  const tables = new VisualBuilderTables(() => connection);
  const records = new VisualBuilderRecords(tables, () => connection);
  await tables.apply({
    type: 'createTable',
    name: 'loanRequests',
    title: 'Empréstimos',
    fields: [
      { name: 'borrower', kind: 'text', title: 'Quem', required: true },
      { name: 'notes', kind: 'longText', title: 'Notas' },
      { name: 'quantity', kind: 'integer', title: 'Quantidade' },
      { name: 'deposit', kind: 'decimal', title: 'Caução' },
      { name: 'returned', kind: 'boolean', title: 'Devolvido' },
      { name: 'dueDate', kind: 'date', title: 'Até' },
      { name: 'takenAt', kind: 'datetime', title: 'Retirado em' },
      {
        name: 'status',
        kind: 'choice',
        title: 'Situação',
        choices: ['Aberto', 'Fechado'],
      },
    ],
  });

  const created = await records.create('loanRequests', {
    borrower: 'Ana',
    notes: 'Notebook 14',
    quantity: 2,
    deposit: 150.5,
    returned: false,
    dueDate: '2026-12-15',
    takenAt: '2026-12-01T13:30:00.000Z',
    status: 'Aberto',
  });
  expect(created).toMatchObject({
    id: expect.any(Number),
    borrower: 'Ana',
    notes: 'Notebook 14',
    quantity: 2,
    deposit: 150.5,
    returned: false,
    dueDate: '2026-12-15',
    takenAt: '2026-12-01T13:30:00.000Z',
    status: 'Aberto',
    createdAt: expect.any(String),
    updatedAt: expect.any(String),
  });
  expect(await records.get('loanRequests', created.id)).toEqual(created);

  const updated = await records.update('loanRequests', created.id, {
    returned: true,
    notes: null,
  });
  expect(updated).toMatchObject({
    returned: true,
    notes: null,
    borrower: 'Ana',
  });

  expect(
    await reasons(
      records.create('loanRequests', {
        borrower: '',
        quantity: 1.5,
        deposit: 1.234,
        dueDate: '2026-02-30',
        status: 'Perdido',
      }),
    ),
  ).toEqual([
    'INVALID_INPUT',
    'values.borrower',
    'values.quantity',
    'values.deposit',
    'values.dueDate',
    'values.status',
  ]);
  expect(
    await reasons(
      records.update('loanRequests', created.id, { borrower: null }),
    ),
  ).toEqual(['INVALID_INPUT', 'values.borrower']);

  const page = await records.list('loanRequests', { page: 1, pageSize: 10 });
  expect(page.total).toBe(1);
  await records.delete('loanRequests', created.id);
  expect(await reasons(records.get('loanRequests', created.id))).toEqual([
    'RECORD_NOT_FOUND',
  ]);
  expect(
    await reasons(records.list('missing', { page: 1, pageSize: 10 })),
  ).toEqual(['TABLE_NOT_FOUND']);
});
