import {
  answerApi,
  renderWithApp,
  type ApiCall,
} from '@nocobase/app-testing/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';

import OpenPage from '../../client/pages/open-page.js';
import plugin from '../../client/plugin.js';
import { conditionsOf, draftOf } from '../../client/lib/conditions.js';
import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import type { BuilderRecord, DataTableView } from '../../shared/data.js';
import {
  TODAY,
  meetsRecordCondition,
  rowColorOf,
  totalKindsOf,
  type RowColor,
} from '../../shared/list-format.js';
import type { OpenPageView } from '../../shared/pages.js';

const table: DataTableView = {
  name: 'tickets',
  collection: 'bbTickets',
  tableName: 'bb_tickets',
  title: 'Tickets',
  permissions: { create: true, update: true, delete: true, user: 'u-ana' },
  fields: [
    { name: 'id', kind: 'system', title: 'ID', required: true },
    { name: 'summary', kind: 'text', title: 'Summary', required: true },
    {
      name: 'status',
      kind: 'choice',
      title: 'Status',
      required: false,
      choices: ['Open', 'Closed'],
    },
    { name: 'dueOn', kind: 'date', title: 'Due', required: false },
    { name: 'hours', kind: 'integer', title: 'Hours', required: false },
    { name: 'owner', kind: 'user', title: 'Owner', required: false },
    { name: 'createdAt', kind: 'system', title: 'Created', required: false },
  ],
};

const late: RowColor = {
  color: 'red',
  when: [
    { field: 'dueOn', op: 'lt', value: TODAY },
    { field: 'status', op: 'ne', value: 'Closed' },
  ],
};

describe('row colours', () => {
  const context = { today: '2026-12-09', user: 'u-ana' };
  const field = (name: string) =>
    table.fields.find((item) => item.name === name)!;

  it('compares a record as the records API does, and dates with today', () => {
    expect(
      meetsRecordCondition(
        field('summary'),
        'Sem REDE',
        { field: 'summary', op: 'contains', value: 'rede' },
        context,
      ),
    ).toBe(true);
    expect(
      meetsRecordCondition(
        field('status'),
        null,
        { field: 'status', op: 'ne', value: 'Closed' },
        context,
      ),
    ).toBe(true);
    expect(
      meetsRecordCondition(
        field('hours'),
        8,
        { field: 'hours', op: 'gte', value: 8 },
        context,
      ),
    ).toBe(true);
    expect(
      meetsRecordCondition(
        field('owner'),
        'u-ana',
        { field: 'owner', op: 'eq', value: '@me' },
        context,
      ),
    ).toBe(true);
    expect(
      meetsRecordCondition(
        field('dueOn'),
        '2026-12-09',
        { field: 'dueOn', op: 'eq', value: TODAY },
        context,
      ),
    ).toBe(true);
    expect(
      meetsRecordCondition(
        field('dueOn'),
        null,
        { field: 'dueOn', op: 'lt', value: TODAY },
        context,
      ),
    ).toBe(false);
  });

  it('gives a row the first colour whose conditions its record meets', () => {
    const done: RowColor = {
      color: 'green',
      when: [{ field: 'status', op: 'eq', value: 'Closed' }],
    };
    const colors = [late, done];
    expect(
      rowColorOf(
        table.fields,
        colors,
        { dueOn: '2026-12-01', status: 'Open' },
        context,
      ),
    ).toBe('red');
    expect(
      rowColorOf(
        table.fields,
        colors,
        { dueOn: '2026-12-01', status: 'Closed' },
        context,
      ),
    ).toBe('green');
    expect(
      rowColorOf(
        table.fields,
        colors,
        { dueOn: '2026-12-10', status: 'Open' },
        context,
      ),
    ).toBeUndefined();
  });

  it('keeps today in a condition being chosen, only for a date', () => {
    const drafts = late.when.map((condition) => draftOf(table, condition));
    expect(conditionsOf(table, drafts)).toEqual(late.when);
    expect(
      conditionsOf(table, [
        draftOf(table, { field: 'hours', op: 'lt', value: TODAY }),
      ]),
    ).toEqual([]);
    expect(totalKindsOf(field('hours'))).toEqual([
      'sum',
      'avg',
      'min',
      'max',
      'count',
    ]);
    expect(totalKindsOf(field('dueOn'))).toEqual(['min', 'max', 'count']);
    expect(totalKindsOf(field('summary'))).toEqual(['count']);
  });
});

const records: BuilderRecord[] = [
  {
    id: 1,
    summary: 'Printer',
    status: 'Open',
    dueOn: '2020-01-01',
    hours: 2,
    createdAt: '2026-12-01T10:00:00.000Z',
  },
  {
    id: 2,
    summary: 'Network',
    status: 'Open',
    dueOn: '2999-01-01',
    hours: 3,
    createdAt: '2026-12-01T10:00:00.000Z',
  },
  {
    id: 3,
    summary: 'Monitor',
    status: 'Closed',
    dueOn: '2020-01-01',
    hours: 5,
    createdAt: '2026-12-01T10:00:00.000Z',
  },
];

const view: OpenPageView = {
  page: {
    name: 'desk',
    title: 'Desk',
    table: 'tickets',
    blocks: [
      {
        kind: 'table',
        title: 'Tickets',
        fields: ['summary', 'hours'],
        groupBy: 'status',
        totals: { hours: 'sum' },
        rowColors: [late],
      },
    ],
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
  },
  table,
  related: [],
};

describe('a table block with groups, totals and row colours', () => {
  it('lists each group with its count and totals, and colours the late rows', async () => {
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
        route: '/pages/desk',
        fetch: answerApi((call) => {
          calls.push(call);
          if (call.path === 'visualBuilder/me')
            return Response.json(
              { error: { reason: 'AUTHORIZATION_DENIED', message: 'No.' } },
              { status: 403 },
            );
          if (call.path === 'visualBuilder/pageViews/desk')
            return { data: view };
          if (call.path === 'visualBuilder/data/tickets/records/totals')
            return {
              data: {
                count: 3,
                totals: { 'sum.hours': 10 },
                groups: [
                  { value: 'Closed', count: 1, totals: { 'sum.hours': 5 } },
                  { value: 'Open', count: 2, totals: { 'sum.hours': 5 } },
                ],
              },
            };
          if (call.path === 'visualBuilder/data/tickets/records') {
            const [condition] = (
              JSON.parse(String(call.query?.filter)) as { value?: string }[]
            ).slice(-1);
            const shown = records.filter(
              (item) => item.status === condition?.value,
            );
            return {
              data: shown,
              meta: { page: 1, pageSize: 20, total: shown.length },
            };
          }
          throw new Error(`Unexpected ${call.method} ${call.path}`);
        }),
      },
    );

    const open = await screen.findByRole('region', { name: 'Open' });
    const closed = screen.getByRole('region', { name: 'Closed' });
    // The groups follow the order of the choices.
    expect(
      open.compareDocumentPosition(closed) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(within(open).getByText('2 records')).toBeTruthy();
    const printer = (await within(open).findByText('Printer')).closest('tr')!;
    const network = within(open).getByText('Network').closest('tr')!;
    expect(printer.className).toContain('bg-red-50');
    expect(network.className).not.toContain('bg-red-50');
    // A closed ticket past its date is not late.
    const monitor = (await within(closed).findByText('Monitor')).closest('tr')!;
    expect(monitor.className).not.toContain('bg-red-50');
    expect(within(open).getByText('Σ 5')).toBeTruthy();
    expect(screen.getByText('All groups')).toBeTruthy();
    expect(screen.getByText('Hours: Σ 10')).toBeTruthy();
    expect(
      calls.find(
        (call) => call.path === 'visualBuilder/data/tickets/records/totals',
      )?.query,
    ).toMatchObject({ totals: 'sum.hours', groupBy: 'status' });

    // A group folds away.
    fireEvent.click(within(open).getByRole('button', { name: /Open/u }));
    await waitFor(() => expect(within(open).queryByText('Printer')).toBeNull());
  });
});
