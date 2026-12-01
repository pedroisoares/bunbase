import path from 'node:path';

import { ApiError } from '@nocobase/app-server/router';
import { createDatabaseTest } from '@nocobase/app-testing/server';
import { expect } from 'vitest';

import { VisualBuilderTables } from '../../server/tables/service.js';
import type { TableChange } from '../../shared/tables.js';

const test = createDatabaseTest({
  migrations: [
    {
      packageName: '@nocobase/app-plugin-visual-builder',
      directory: path.resolve(import.meta.dirname, '../../database/migrations'),
    },
  ],
});

const loans: Extract<TableChange, { type: 'createTable' }> = {
  type: 'createTable',
  name: 'loanRequests',
  title: 'Empréstimos',
  description: 'Notebooks emprestados',
  fields: [
    { name: 'borrower', kind: 'text', title: 'Quem pegou', required: true },
    { name: 'dueDate', kind: 'date', title: 'Devolver até' },
    {
      name: 'status',
      kind: 'choice',
      title: 'Situação',
      choices: ['Emprestado', 'Devolvido'],
    },
    { name: 'deposit', kind: 'decimal', title: 'Caução' },
  ],
};

async function reason(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof ApiError) return error.reason;
    throw error;
  }
  return 'NONE';
}

test('creates a table with its fields and the system fields, and lists it', async ({
  connection,
}) => {
  const tables = new VisualBuilderTables(() => connection);
  expect(await tables.list()).toEqual([]);

  const preview = await tables.preview(loans);
  expect(preview.destructive).toBe(false);
  expect(preview.sql.join(' ')).toMatch(/bb_loan_requests/);
  expect(await tables.list()).toEqual([]);

  const created = await tables.apply(loans);
  expect(created).toMatchObject({
    name: 'loanRequests',
    collection: 'bbLoanRequests',
    tableName: 'bb_loan_requests',
    title: 'Empréstimos',
    description: 'Notebooks emprestados',
  });
  expect(
    created!.fields.map(({ name, kind, required }) => ({
      name,
      kind,
      required,
    })),
  ).toEqual([
    { name: 'id', kind: 'system', required: false },
    { name: 'borrower', kind: 'text', required: true },
    { name: 'dueDate', kind: 'date', required: false },
    { name: 'status', kind: 'choice', required: false },
    { name: 'deposit', kind: 'decimal', required: false },
    { name: 'createdAt', kind: 'system', required: false },
    { name: 'updatedAt', kind: 'system', required: false },
  ]);
  expect(created!.fields.find((f) => f.name === 'status')?.choices).toEqual([
    'Emprestado',
    'Devolvido',
  ]);
  expect(await tables.list()).toEqual([
    {
      name: 'loanRequests',
      collection: 'bbLoanRequests',
      tableName: 'bb_loan_requests',
      title: 'Empréstimos',
      description: 'Notebooks emprestados',
    },
  ]);
  expect(await reason(tables.apply(loans))).toBe('TABLE_EXISTS');
});

test('never lists or reaches a table the application owns', async ({
  connection,
}) => {
  await connection.builder.createCollection('loanRequests', (collection) => {
    collection.increments('id');
  });
  const tables = new VisualBuilderTables(() => connection);
  expect(await tables.list()).toEqual([]);
  expect(await reason(tables.get('loanRequests'))).toBe('TABLE_NOT_FOUND');
  expect(
    await reason(
      tables.apply(
        { type: 'dropTable', table: 'loanRequests' },
        'loanRequests',
      ),
    ),
  ).toBe('TABLE_NOT_FOUND');
  expect(await connection.collections.get('loanRequests')).toBeDefined();
});

test('adds optional fields and changes titles and choices without removing any', async ({
  connection,
}) => {
  const tables = new VisualBuilderTables(() => connection);
  await tables.apply(loans);

  const added = await tables.apply({
    type: 'addField',
    table: 'loanRequests',
    field: {
      name: 'notes',
      kind: 'longText',
      title: 'Observações',
      required: true,
    },
  });
  expect(added!.fields.find((f) => f.name === 'notes')).toMatchObject({
    kind: 'longText',
    required: false,
  });
  expect(
    await reason(
      tables.apply({
        type: 'addField',
        table: 'loanRequests',
        field: { name: 'notes', kind: 'text', title: 'Again' },
      }),
    ),
  ).toBe('FIELD_EXISTS');

  const renamed = await tables.updateTable('loanRequests', {
    title: 'Empréstimos de notebooks',
    description: null,
  });
  expect(renamed.title).toBe('Empréstimos de notebooks');
  expect(renamed.description).toBeUndefined();

  const field = await tables.updateField('loanRequests', 'status', {
    title: 'Estado',
    choices: ['Emprestado', 'Atrasado', 'Devolvido'],
  });
  expect(field.fields.find((f) => f.name === 'status')).toMatchObject({
    title: 'Estado',
    choices: ['Emprestado', 'Atrasado', 'Devolvido'],
  });
  expect(
    await reason(
      tables.updateField('loanRequests', 'status', { choices: ['Emprestado'] }),
    ),
  ).toBe('CHOICES_REMOVED');
  expect(
    await reason(tables.updateField('loanRequests', 'id', { title: 'X' })),
  ).toBe('FIELD_NOT_FOUND');
});

test('drops a field or a table only when confirmed by name, after a destructive preview', async ({
  connection,
}) => {
  const tables = new VisualBuilderTables(() => connection);
  await tables.apply(loans);
  await connection
    .repository('bbLoanRequests')
    .createOne({ values: { borrower: 'Ana' } });

  const dropField = {
    type: 'dropField',
    table: 'loanRequests',
    field: 'dueDate',
  } as const;
  expect(await tables.preview(dropField)).toMatchObject({
    destructive: true,
    affectedRecords: 1,
  });
  expect(await reason(tables.apply(dropField))).toBe('CONFIRMATION_REQUIRED');
  expect(await reason(tables.apply(dropField, 'loanRequests'))).toBe(
    'CONFIRMATION_REQUIRED',
  );
  const after = await tables.apply(dropField, 'dueDate');
  expect(after!.fields.map((f) => f.name)).not.toContain('dueDate');
  expect(
    await reason(
      tables.apply(
        { type: 'dropField', table: 'loanRequests', field: 'id' },
        'id',
      ),
    ),
  ).toBe('FIELD_NOT_FOUND');

  const dropTable = { type: 'dropTable', table: 'loanRequests' } as const;
  expect(await tables.preview(dropTable)).toMatchObject({
    destructive: true,
    affectedRecords: 1,
  });
  expect(await reason(tables.apply(dropTable, 'wrong'))).toBe(
    'CONFIRMATION_REQUIRED',
  );
  expect(await tables.apply(dropTable, 'loanRequests')).toBeUndefined();
  expect(await tables.list()).toEqual([]);

  // The name can be used again: dropping removed the metadata along with the table.
  expect(await tables.apply(loans)).toMatchObject({ name: 'loanRequests' });
});
