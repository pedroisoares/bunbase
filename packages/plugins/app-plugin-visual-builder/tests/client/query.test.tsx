import {
  answerApi,
  renderWithApp,
  type ApiCall,
} from '@nocobase/app-testing/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';

import plugin from '../../client/plugin.js';
import OpenPage from '../../client/pages/open-page.js';
import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import type { DataTableView } from '../../shared/data.js';
import type { OpenPageView } from '../../shared/pages.js';

const system = (name: string) =>
  ({ name, kind: 'system', title: name, required: false }) as const;

const tickets: DataTableView = {
  name: 'tickets',
  collection: 'bbTickets',
  tableName: 'bb_tickets',
  title: 'Tickets',
  permissions: { create: false, update: false, delete: false },
  fields: [
    system('id'),
    { name: 'summary', kind: 'text', title: 'Summary', required: true },
    { name: 'notes', kind: 'longText', title: 'Notes', required: false },
    {
      name: 'status',
      kind: 'choice',
      title: 'Status',
      required: false,
      choices: ['Open', 'Closed'],
    },
    { name: 'due', kind: 'date', title: 'Due', required: false },
    system('createdAt'),
    system('updatedAt'),
  ],
};

const view: OpenPageView = {
  page: {
    name: 'desk',
    title: 'Desk',
    table: 'tickets',
    blocks: [
      {
        kind: 'table',
        title: 'Tickets',
        fields: ['summary', 'notes', 'status'],
        views: [
          {
            title: 'Open ones',
            conditions: [{ field: 'status', op: 'eq', value: 'Open' }],
            sort: { field: 'due', direction: 'asc' },
          },
        ],
      },
    ],
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
  },
  table: tickets,
  related: [],
};

async function renderPage(page: OpenPageView = view) {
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
        if (call.path === 'visualBuilder/pageViews/desk') return { data: page };
        if (call.path === 'visualBuilder/data/tickets/records')
          return {
            data: [
              {
                id: 5,
                summary: 'No network',
                notes: null,
                status: 'Open',
                due: null,
                createdAt: '2026-12-01T10:00:00.000Z',
                updatedAt: '2026-12-01T10:00:00.000Z',
              },
            ],
            meta: { page: 1, pageSize: 20, total: 1, labels: {} },
          };
        throw new Error(`Unexpected ${call.method} ${call.path}`);
      }),
    },
  );
  const last = () =>
    calls
      .filter((call) => call.path === 'visualBuilder/data/tickets/records')
      .at(-1)?.query ?? {};
  return { last };
}

describe('searching, filtering and ordering a table block', () => {
  it('offers the saved views, a search, conditions and an order by column', async () => {
    const { last } = await renderPage();
    const block = (
      await screen.findByRole('heading', { name: 'Tickets' })
    ).closest('section')!;
    await within(block).findByRole('row', { name: /No network/ });
    expect(last().filter).toBeUndefined();

    fireEvent.click(within(block).getByRole('tab', { name: 'Open ones' }));
    await waitFor(() =>
      expect(last()).toMatchObject({
        filter: '[{"field":"status","op":"eq","value":"Open"}]',
        sort: 'due',
      }),
    );

    fireEvent.change(within(block).getByLabelText('Search records'), {
      target: { value: 'network' },
    });
    await waitFor(() => expect(last().search).toBe('network'));

    // Notes is long text, which cannot order the list.
    expect(
      within(block).queryByRole('button', { name: 'Order by Notes' }),
    ).not.toBeInTheDocument();
    fireEvent.click(
      within(block).getByRole('button', { name: 'Order by Summary' }),
    );
    await waitFor(() => expect(last().sort).toBe('summary'));
    fireEvent.click(
      within(block).getByRole('button', { name: 'Order by Summary' }),
    );
    await waitFor(() => expect(last().sort).toBe('-summary'));

    fireEvent.click(within(block).getByRole('button', { name: 'Filter' }));
    fireEvent.change(within(block).getByLabelText('Field'), {
      target: { value: 'notes' },
    });
    expect(
      within(within(block).getByLabelText('Comparison')).getAllByRole('option'),
    ).toHaveLength(4);
    fireEvent.change(within(block).getByLabelText('Value'), {
      target: { value: 'cable' },
    });
    await waitFor(() =>
      expect(JSON.parse(String(last().filter))).toEqual([
        { field: 'status', op: 'eq', value: 'Open' },
        { field: 'notes', op: 'contains', value: 'cable' },
      ]),
    );
    expect(
      within(block).getByRole('button', { name: 'Filter (1)' }),
    ).toBeInTheDocument();

    fireEvent.click(within(block).getByRole('tab', { name: 'All' }));
    await waitFor(() =>
      expect(JSON.parse(String(last().filter))).toEqual([
        { field: 'notes', op: 'contains', value: 'cable' },
      ]),
    );
  });

  it("lists only the records that meet the block's own conditions, whatever view is chosen", async () => {
    const closed = { field: 'status', op: 'eq', value: 'Closed' } as const;
    const { last } = await renderPage({
      ...view,
      page: {
        ...view.page,
        blocks: [{ ...view.page.blocks[0]!, filter: [closed] }],
      },
    });
    const block = (
      await screen.findByRole('heading', { name: 'Tickets' })
    ).closest('section')!;
    await within(block).findByRole('row', { name: /No network/ });
    expect(JSON.parse(String(last().filter))).toEqual([closed]);

    fireEvent.click(within(block).getByRole('tab', { name: 'Open ones' }));
    await waitFor(() =>
      expect(JSON.parse(String(last().filter))).toEqual(
        expect.arrayContaining([
          closed,
          { field: 'status', op: 'eq', value: 'Open' },
        ]),
      ),
    );
  });
});
