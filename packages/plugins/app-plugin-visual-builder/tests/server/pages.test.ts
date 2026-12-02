import path from 'node:path';

import { ApiError } from '@nocobase/app-server/router';
import { createDatabaseTest } from '@nocobase/app-testing/server';
import type { DatabaseConnection } from '@nocobase/db';
import { expect } from 'vitest';

import { VisualBuilderPages } from '../../server/pages/service.js';
import { VisualBuilderTables } from '../../server/tables/service.js';

const test = createDatabaseTest({
  migrations: [
    {
      packageName: '@nocobase/app-plugin-visual-builder',
      directory: path.resolve(import.meta.dirname, '../../database/migrations'),
    },
  ],
});

async function refusal(promise: Promise<unknown>): Promise<string[]> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof ApiError)
      return [
        error.reason,
        ...(error.fieldViolations ?? []).map(
          ({ field, description }) => `${field}: ${description}`,
        ),
      ];
    throw error;
  }
  return [];
}

async function setup(connection: DatabaseConnection) {
  const tables = new VisualBuilderTables(() => connection);
  const pages = new VisualBuilderPages(tables, () => connection);
  await tables.apply({
    type: 'createTable',
    name: 'loanRequests',
    title: 'Empréstimos',
    fields: [
      { name: 'borrower', kind: 'text', title: 'Quem', required: true },
      { name: 'notes', kind: 'longText', title: 'Notas' },
    ],
  });
  return { tables, pages };
}

test('creates, lists, changes and deletes a page', async ({ connection }) => {
  const { pages } = await setup(connection);
  const created = await pages.create({
    name: 'loanDesk',
    title: 'Balcão',
    table: 'loanRequests',
    blocks: [
      { kind: 'table', fields: ['borrower', 'updatedAt'] },
      { kind: 'form', title: 'Pedir', fields: ['borrower', 'notes'] },
      { kind: 'details', fields: ['id', 'borrower', 'notes'] },
    ],
  });
  expect(created).toMatchObject({
    name: 'loanDesk',
    title: 'Balcão',
    table: 'loanRequests',
    blocks: [
      { kind: 'table', fields: ['borrower', 'updatedAt'] },
      { kind: 'form', title: 'Pedir', fields: ['borrower', 'notes'] },
      { kind: 'details', fields: ['id', 'borrower', 'notes'] },
    ],
  });
  expect(created).not.toHaveProperty('description');
  expect(Date.parse(created.createdAt)).not.toBeNaN();

  expect(await refusal(pages.create({ ...created }))).toEqual(['PAGE_EXISTS']);

  const changed = await pages.update('loanDesk', {
    description: 'Pedidos de equipamento',
    blocks: [{ kind: 'table', fields: ['borrower'] }],
  });
  expect(changed).toMatchObject({
    title: 'Balcão',
    description: 'Pedidos de equipamento',
    blocks: [{ kind: 'table', fields: ['borrower'] }],
  });
  expect(
    (await pages.update('loanDesk', { description: null })).description,
  ).toBeUndefined();

  expect((await pages.list()).map(({ name }) => name)).toEqual(['loanDesk']);
  await pages.delete('loanDesk');
  expect(await pages.list()).toEqual([]);
  expect(await refusal(pages.get('loanDesk'))).toEqual(['PAGE_NOT_FOUND']);
  expect(await refusal(pages.delete('loanDesk'))).toEqual(['PAGE_NOT_FOUND']);
});

test('refuses blocks that do not fit the table', async ({ connection }) => {
  const { pages } = await setup(connection);
  const page = { name: 'loanDesk', title: 'Balcão', table: 'loanRequests' };

  expect(
    await refusal(
      pages.create({
        ...page,
        table: 'nothing',
        blocks: [{ kind: 'table', fields: ['borrower'] }],
      }),
    ),
  ).toEqual(['INVALID_INPUT', 'table: The builder has no table "nothing".']);

  expect(
    await refusal(
      pages.create({
        ...page,
        blocks: [
          { kind: 'table', fields: ['borrower', 'missing'] },
          { kind: 'form', fields: ['notes', 'createdAt'] },
        ],
      }),
    ),
  ).toEqual([
    'INVALID_INPUT',
    'blocks.0.fields: The table has no field "missing".',
    'blocks.1.fields: A form cannot fill "createdAt", which is filled automatically.',
    'blocks.1.fields: A form must offer the required field "borrower".',
  ]);

  await pages.create({
    ...page,
    blocks: [{ kind: 'table', fields: ['borrower'] }],
  });
  expect(
    await refusal(
      pages.update('loanDesk', {
        blocks: [{ kind: 'form', fields: ['notes'] }],
      }),
    ),
  ).toEqual([
    'INVALID_INPUT',
    'blocks.0.fields: A form must offer the required field "borrower".',
  ]);
  // A change of titles alone does not check the blocks again.
  expect((await pages.update('loanDesk', { title: 'Outro' })).title).toBe(
    'Outro',
  );
});

test('keeps where each block sits and how its fields are laid out', async ({
  connection,
}) => {
  const { pages } = await setup(connection);
  const blocks = [
    { kind: 'table', width: 8, fields: ['borrower'] },
    { kind: 'details', width: 4, columns: 1, fields: ['borrower', 'notes'] },
    { kind: 'form', columns: 3, fields: ['borrower', 'notes'] },
  ] as const;
  const created = await pages.create({
    name: 'loanDesk',
    title: 'Balcão',
    table: 'loanRequests',
    blocks,
  });
  expect(created.blocks).toEqual(blocks);
  expect((await pages.get('loanDesk')).blocks).toEqual(blocks);

  expect(
    await refusal(
      pages.update('loanDesk', {
        blocks: [{ kind: 'table', columns: 2, fields: ['borrower'] }],
      }),
    ),
  ).toEqual([
    'INVALID_INPUT',
    'blocks.0.columns: Only a form or details block lays its fields out in columns.',
  ]);
});

test('keeps tabs, badges, counts and the columns of each field', async ({
  connection,
}) => {
  const { pages, tables } = await setup(connection);
  await tables.apply({
    type: 'addField',
    table: 'loanRequests',
    field: {
      name: 'state',
      kind: 'choice',
      title: 'Situação',
      choices: ['Aberto', 'Fechado'],
    },
  });
  const blocks = [
    {
      kind: 'table',
      fields: ['borrower', 'state'],
      views: [
        {
          title: 'Abertos',
          conditions: [{ field: 'state', op: 'eq', value: 'Aberto' }],
        },
      ],
      counts: true,
      colors: { state: { Aberto: 'yellow', Fechado: 'green' } },
    },
    {
      kind: 'details',
      tab: 'Informações',
      columns: 3,
      spans: { notes: 3 },
      fields: ['borrower', 'notes', 'state'],
      colors: { state: { Aberto: 'yellow' } },
    },
    { kind: 'form', tab: 'Novo', fields: ['borrower', 'notes'] },
  ] as const;
  const created = await pages.create({
    name: 'loanDesk',
    title: 'Balcão',
    table: 'loanRequests',
    blocks,
  });
  expect(created.blocks).toEqual(blocks);

  expect(
    await refusal(
      pages.update('loanDesk', {
        blocks: [
          {
            kind: 'form',
            fields: ['borrower'],
            spans: { notes: 2 },
            colors: { state: { Aberto: 'red' } },
          },
          {
            kind: 'details',
            fields: ['borrower'],
            counts: true,
            colors: { borrower: { Ana: 'red' }, state: { Perdido: 'red' } },
          },
        ],
      }),
    ),
  ).toEqual([
    'INVALID_INPUT',
    'blocks.0.spans: The block does not show "notes".',
    'blocks.0.colors: A form shows no badges.',
    'blocks.1.colors: The table has no choice field "borrower".',
    'blocks.1.colors.state: "state" offers no choice "Perdido".',
    'blocks.1.counts: Only a table block counts the records of its saved views.',
  ]);
});
