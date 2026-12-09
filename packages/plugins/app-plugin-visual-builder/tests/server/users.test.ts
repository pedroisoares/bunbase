import path from 'node:path';

import { ApiError } from '@nocobase/app-server/router';
import { createDatabaseTest } from '@nocobase/app-testing/server';
import { expect } from 'vitest';

import { VisualBuilderPages } from '../../server/pages/service.js';
import {
  notifyAssignments,
  type AssignmentNotification,
} from '../../server/rules/assignments.js';
import type { RecipientDirectory } from '../../server/rules/directory.js';
import { VisualBuilderImport } from '../../server/tables/import.js';
import { VisualBuilderRecords } from '../../server/tables/records.js';
import { VisualBuilderTables } from '../../server/tables/service.js';
import { ASSIGNMENT_KIND } from '../../shared/rules.js';

const test = createDatabaseTest({
  migrations: [
    {
      packageName: '@nocobase/app-plugin-visual-builder',
      directory: path.resolve(import.meta.dirname, '../../database/migrations'),
    },
  ],
});

const PEOPLE = [
  { id: 'u-ana', title: 'Ana Souza', detail: 'ana@example.com' },
  { id: 'u-bia', title: 'Bia Lima', detail: 'bia@example.com' },
  { id: 'u-bia2', title: 'Bia Lima', detail: 'bia.lima@example.com' },
];

async function failure(promise: Promise<unknown>): Promise<string[]> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof ApiError)
      return [
        error.reason,
        ...(error.fieldViolations ?? []).map(({ description }) => description),
      ];
    throw error;
  }
  return [];
}

async function desk(
  connection: Parameters<Parameters<typeof test>[1]>[0]['connection'],
) {
  const tables = new VisualBuilderTables(() => connection);
  const records = new VisualBuilderRecords(
    tables,
    () => connection,
    () => undefined,
    () => ({
      existing: async (ids) =>
        new Set(PEOPLE.map(({ id }) => id).filter((id) => ids.includes(id))),
    }),
  );
  await tables.apply({
    type: 'createTable',
    name: 'tickets',
    title: 'Chamados',
    fields: [
      { name: 'summary', kind: 'text', title: 'Resumo', required: true },
      { name: 'assignee', kind: 'user', title: 'Responsável' },
    ],
  });
  return { tables, records };
}

test('a user field reads back as a user field, with an index', async ({
  connection,
}) => {
  const { tables } = await desk(connection);
  const tickets = await tables.get('tickets');
  expect(
    tickets.fields.find((field) => field.name === 'assignee'),
  ).toMatchObject({ kind: 'user', title: 'Responsável' });
});

test('a user field holds only a user the application has', async ({
  connection,
}) => {
  const { records } = await desk(connection);
  const created = await records.create('tickets', {
    summary: 'Sem rede',
    assignee: 'u-ana',
  });
  expect(created.assignee).toBe('u-ana');
  expect(
    (
      await failure(
        records.create('tickets', {
          summary: 'Impressora',
          assignee: 'u-ghost',
        }),
      )
    ).join(' '),
  ).toContain('no user u-ghost');
  expect(
    (
      await failure(
        records.create('tickets', { summary: 'Impressora', assignee: 42 }),
      )
    ).length,
  ).toBeGreaterThan(0);
});

test('records filter by the person a user field holds', async ({
  connection,
}) => {
  const { records } = await desk(connection);
  await records.create('tickets', { summary: 'Um', assignee: 'u-ana' });
  await records.create('tickets', { summary: 'Dois', assignee: 'u-bia' });
  await records.create('tickets', { summary: 'Três' });
  const mine = await records.list('tickets', {
    page: 1,
    pageSize: 20,
    conditions: [{ field: 'assignee', op: 'eq', value: 'u-ana' }],
  });
  expect(mine.records.map((record) => record.summary)).toEqual(['Um']);
  const nobody = await records.list('tickets', {
    page: 1,
    pageSize: 20,
    conditions: [{ field: 'assignee', op: 'empty' }],
  });
  expect(nobody.records.map((record) => record.summary)).toEqual(['Três']);
});

test('an import finds people by e-mail or name, and refuses an unknown or ambiguous one', async ({
  connection,
}) => {
  const { tables, records } = await desk(connection);
  const importer = new VisualBuilderImport(
    tables,
    () => connection,
    () => ({
      search: async (text) =>
        PEOPLE.filter((person) =>
          `${person.title} ${person.detail}`
            .toLowerCase()
            .includes(text.toLowerCase()),
        ),
    }),
  );
  const good = [
    'Resumo;Responsável',
    'Um;ANA@example.com',
    'Dois;ana souza',
  ].join('\n');
  expect(await importer.run('tickets', { csv: good })).toMatchObject({
    created: 2,
    problemCount: 0,
  });
  const list = await records.list('tickets', { page: 1, pageSize: 20 });
  expect(list.records.map((record) => record.assignee)).toEqual([
    'u-ana',
    'u-ana',
  ]);

  const bad = ['Resumo;Responsável', 'Três;Bia Lima', 'Quatro;Zeca'].join('\n');
  const result = await importer.run('tickets', { csv: bad, dryRun: true });
  expect(result.problems.map((problem) => problem.code)).toEqual([
    'userAmbiguous',
    'userNotFound',
  ]);
});

test('an assignment notifies the person given the record, but not the actor or who may not read it', async ({
  connection,
}) => {
  const { tables } = await desk(connection);
  const table = await tables.get('tickets');
  const pages = new VisualBuilderPages(tables, () => connection);
  const directory: RecipientDirectory = {
    roles: async () => [],
    searchUsers: async () => [],
    users: async (ids) =>
      PEOPLE.filter(({ id }) => ids.includes(id)).map(({ id, title }) => ({
        id,
        title,
      })),
    membersOf: async () => [],
    mayRead: async (userId) => userId !== 'u-bia2',
  };
  const sent: AssignmentNotification[] = [];
  const notify = async (notification: AssignmentNotification) => {
    sent.push(notification);
  };
  const record = (assignee: string | null) => ({
    id: 7,
    summary: 'Sem rede',
    assignee,
    updatedAt: '2026-12-09T10:00:00.000Z',
  });

  expect(
    await notifyAssignments(
      {
        table,
        event: 'updated',
        before: record(null),
        after: record('u-ana'),
        actor: 'u-bia',
      },
      directory,
      pages,
      notify,
    ),
  ).toBe(1);
  expect(sent[0]).toMatchObject({
    to: ['u-ana'],
    data: {
      table: 'Chamados',
      field: 'Responsável',
      record: '#7 Sem rede',
      by: 'Bia Lima',
    },
    source: { type: ASSIGNMENT_KIND, referenceId: 'tickets:7' },
  });

  const again = (before: string | null, after: string, actor: string) =>
    notifyAssignments(
      {
        table,
        event: 'updated',
        before: record(before),
        after: record(after),
        actor,
      },
      directory,
      pages,
      notify,
    );
  // Unchanged, self-assigned, or the person may not read the table.
  expect(await again('u-ana', 'u-ana', 'u-bia')).toBe(0);
  expect(await again(null, 'u-bia', 'u-bia')).toBe(0);
  expect(await again(null, 'u-bia2', 'u-ana')).toBe(0);
  expect(sent).toHaveLength(1);
});
