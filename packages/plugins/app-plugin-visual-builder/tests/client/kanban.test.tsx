import {
  answerApi,
  renderWithApp,
  type ApiCall,
} from '@nocobase/app-testing/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';

import {
  columnQuery,
  kanbanColumns,
  moveTargets,
} from '../../client/lib/kanban.js';
import { newBlock } from '../../client/lib/page-draft.js';
import OpenPage from '../../client/pages/open-page.js';
import plugin from '../../client/plugin.js';
import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import type {
  BuilderRecord,
  DataTableView,
  RecordCondition,
} from '../../shared/data.js';
import type { OpenPageView } from '../../shared/pages.js';

const status = {
  name: 'status',
  kind: 'choice' as const,
  title: 'Status',
  required: false,
  choices: ['Open', 'Doing', 'Closed'],
  transitions: { Open: ['Doing'], Doing: ['Closed', 'Open'], Closed: [] },
};

const table: DataTableView = {
  name: 'tickets',
  collection: 'bbTickets',
  tableName: 'bb_tickets',
  title: 'Tickets',
  permissions: { create: true, update: true, delete: true },
  fields: [
    { name: 'id', kind: 'system', title: 'ID', required: true },
    { name: 'summary', kind: 'text', title: 'Summary', required: true },
    status,
    { name: 'createdAt', kind: 'system', title: 'Created', required: false },
    { name: 'updatedAt', kind: 'system', title: 'Updated', required: false },
  ],
};

describe('kanban columns', () => {
  it('makes a column per choice and one for records without a choice', () => {
    expect(kanbanColumns(status)).toEqual(['Open', 'Doing', 'Closed', null]);
    expect(columnQuery('status', 'Open', [], ' net ')).toEqual({
      conditions: [{ field: 'status', op: 'eq', value: 'Open' }],
      search: 'net',
    });
    const fixed: RecordCondition[] = [{ field: 'summary', op: 'notEmpty' }];
    expect(columnQuery('status', null, fixed, '')).toEqual({
      conditions: [...fixed, { field: 'status', op: 'empty' }],
    });
  });

  it('moves a card only where the states allow, never to the empty column', () => {
    expect(moveTargets(status, 'Open')).toEqual(['Doing']);
    expect(moveTargets(status, 'Doing')).toEqual(['Open', 'Closed']);
    expect(moveTargets(status, 'Closed')).toEqual([]);
    expect(moveTargets(status, null)).toEqual(['Open', 'Doing', 'Closed']);
  });

  it('starts a new kanban block on the first choice field, with a few other fields on its cards', () => {
    expect(newBlock('kanban', table)).toEqual({
      kind: 'kanban',
      groupBy: 'status',
      fields: ['summary'],
    });
  });
});

const record = (id: number, summary: string, value: string | null) =>
  ({
    id,
    summary,
    status: value,
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
  }) as BuilderRecord;

const records = [
  record(1, 'Printer', 'Open'),
  record(2, 'Network', 'Doing'),
  record(3, 'Monitor', 'Closed'),
];

const view: OpenPageView = {
  page: {
    name: 'board',
    title: 'Board',
    table: 'tickets',
    blocks: [
      {
        kind: 'kanban',
        title: 'Tickets',
        groupBy: 'status',
        fields: ['summary'],
      },
    ],
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
  },
  table,
  related: [],
};

describe('a kanban block', () => {
  it('shows a column per choice and moves a card to a state it may take', async () => {
    const calls: ApiCall[] = [];
    await renderWithApp(
      <QueryClientProvider client={new QueryClient()}>
        <Routes>
          <Route path='/pages/:page' element={<OpenPage />} />
        </Routes>
      </QueryClientProvider>,
      {
        plugins: [plugin()],
        namespace: VISUAL_BUILDER_PACKAGE,
        route: '/pages/board',
        fetch: answerApi((call) => {
          calls.push(call);
          if (call.path === 'visualBuilder/me')
            return Response.json(
              { error: { reason: 'AUTHORIZATION_DENIED', message: 'No.' } },
              { status: 403 },
            );
          if (call.path === 'visualBuilder/pageViews/board')
            return { data: view };
          if (call.path === 'visualBuilder/data/tickets/records') {
            const filter = JSON.parse(String(call.query?.filter)) as {
              op: string;
              value?: string;
            }[];
            const [condition] = filter;
            const shown = records.filter((item) =>
              condition?.op === 'empty'
                ? item.status === null
                : item.status === condition?.value,
            );
            return {
              data: shown,
              meta: { page: 1, pageSize: 20, total: shown.length },
            };
          }
          if (
            call.path === 'visualBuilder/data/tickets/records/1' &&
            call.method === 'PATCH'
          )
            return { data: { ...records[0], status: 'Doing' } };
          throw new Error(`Unexpected ${call.method} ${call.path}`);
        }),
      },
    );

    const open = await screen.findByRole('region', { name: 'Open' });
    expect(await within(open).findByText('Printer')).toBeTruthy();
    const doing = screen.getByRole('region', { name: 'Doing' });
    expect(await within(doing).findByText('Network')).toBeTruthy();
    // No record lacks a status, so that column is not shown.
    expect(screen.queryByRole('region', { name: 'No value' })).toBeNull();

    // A closed ticket is final: its card offers no move.
    const closed = screen.getByRole('region', { name: 'Closed' });
    await within(closed).findByText('Monitor');
    expect(within(closed).queryByRole('combobox')).toBeNull();

    const move = within(open).getByRole('combobox', {
      name: 'Move record 1 to',
    });
    expect(
      within(move)
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toEqual(['Move to…', 'Doing']);
    fireEvent.change(move, { target: { value: 'Doing' } });
    await waitFor(() =>
      expect(
        calls.find(
          (call) =>
            call.method === 'PATCH' &&
            call.path === 'visualBuilder/data/tickets/records/1',
        )?.json,
      ).toEqual({ values: { status: 'Doing' } }),
    );
  });
});
