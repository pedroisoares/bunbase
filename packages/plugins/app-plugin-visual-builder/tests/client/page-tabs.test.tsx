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
import type { BuilderRecord, DataTableView } from '../../shared/data.js';
import type { OpenPageView, PageBlock } from '../../shared/pages.js';

const tickets: DataTableView = {
  name: 'tickets',
  collection: 'bbTickets',
  tableName: 'bb_tickets',
  title: 'Tickets',
  permissions: { create: true, update: false, delete: false },
  fields: [
    { name: 'id', kind: 'system', title: 'ID', required: true },
    { name: 'summary', kind: 'text', title: 'Summary', required: true },
    {
      name: 'state',
      kind: 'choice',
      title: 'State',
      required: false,
      choices: ['Open', 'Closed'],
    },
    { name: 'notes', kind: 'longText', title: 'Notes', required: false },
    { name: 'createdAt', kind: 'system', title: 'Created', required: false },
    { name: 'updatedAt', kind: 'system', title: 'Updated', required: false },
  ],
};

const printer: BuilderRecord = {
  id: 3,
  summary: 'Printer jammed',
  state: 'Open',
  notes: 'Second floor',
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
};

const blocks: PageBlock[] = [
  {
    kind: 'table',
    title: 'Queue',
    fields: ['summary', 'state'],
    views: [
      {
        title: 'Open',
        conditions: [{ field: 'state', op: 'eq', value: 'Open' }],
      },
    ],
    counts: true,
    colors: { state: { Open: 'yellow' } },
  },
  {
    kind: 'details',
    title: 'Ticket',
    tab: 'Information',
    columns: 3,
    spans: { notes: 3 },
    fields: ['summary', 'state', 'notes'],
  },
  {
    kind: 'form',
    title: 'New ticket',
    tab: 'Open a ticket',
    fields: ['summary'],
  },
];

const view: OpenPageView = {
  page: {
    name: 'desk',
    title: 'Service desk',
    table: 'tickets',
    blocks,
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
  },
  table: tickets,
  related: [],
};

async function renderPage(builder: boolean) {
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
          return builder
            ? { data: { manageTables: false } }
            : Response.json(
                { error: { reason: 'AUTHORIZATION_DENIED', message: 'No.' } },
                { status: 403 },
              );
        if (call.path === 'visualBuilder/tables') return { data: [] };
        if (call.path === 'visualBuilder/tables/tickets') {
          const { permissions: _permissions, ...schema } = tickets;
          return { data: schema };
        }
        if (call.path === 'visualBuilder/pageViews/desk') return { data: view };
        if (call.path === 'visualBuilder/pages/desk')
          return { data: { ...view.page, ...(call.json as object) } };
        if (call.path === 'visualBuilder/data/tickets/records') {
          // A count asks for a page of one record: 7 tickets in all, 4 of them open.
          if (call.query?.pageSize === '1')
            return {
              data: [printer],
              meta: {
                page: 1,
                pageSize: 1,
                total: call.query.filter ? 4 : 7,
              },
            };
          return { data: [printer], meta: { page: 1, pageSize: 20, total: 1 } };
        }
        if (call.path === 'visualBuilder/data/tickets/records/3')
          return { data: printer };
        throw new Error(`Unexpected ${call.method} ${call.path}`);
      }),
    },
  );
  return { calls };
}

describe('a page in tabs, with badges, counts and wide fields', () => {
  it('shows the blocks of the chosen tab, keeping the selected row across tabs', async () => {
    await renderPage(false);
    const row = await screen.findByRole('row', { name: /Printer jammed/ });
    // The table has no tab, so it shows above the tabs; its views count their records.
    expect(
      await screen.findByRole('tab', { name: /^All\s*7$/ }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole('tab', { name: /^Open\s*4$/ }),
    ).toBeInTheDocument();
    // A coloured value is a badge.
    expect(within(row).getByText('Open').closest('span')).toHaveClass(
      'bg-yellow-100',
    );

    const tabs = screen.getByRole('tablist', { name: 'Page tabs' });
    expect(
      within(tabs).getByRole('tab', { name: 'Information' }),
    ).toHaveAttribute('aria-selected', 'true');
    fireEvent.click(row);
    expect(await screen.findByText('Second floor')).toBeInTheDocument();
    // The notes take the details block's three columns.
    expect(screen.getByText('Second floor').closest('div')).toHaveClass(
      'lg:col-span-3',
    );
    expect(
      screen.queryByRole('heading', { name: 'New ticket' }),
    ).not.toBeInTheDocument();

    fireEvent.click(within(tabs).getByRole('tab', { name: 'Open a ticket' }));
    expect(
      screen.getByRole('heading', { name: 'New ticket' }),
    ).toBeInTheDocument();
    expect(screen.queryByText('Second floor')).not.toBeInTheDocument();
    fireEvent.click(within(tabs).getByRole('tab', { name: 'Information' }));
    expect(await screen.findByText('Second floor')).toBeInTheDocument();
  });

  it('adds a tab, puts a block on it and colours a value while the page is edited', async () => {
    const { calls } = await renderPage(true);
    fireEvent.click(await screen.findByRole('button', { name: 'Edit page' }));
    await screen.findByText('Editing this page');

    fireEvent.click(screen.getByRole('button', { name: 'New tab' }));
    expect(screen.getByRole('tab', { name: 'Tab 3' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    fireEvent.change(screen.getByRole('textbox', { name: 'Rename this tab' }), {
      target: { value: 'History' },
    });
    expect(screen.getByText('This tab has no blocks yet.')).toBeInTheDocument();
    const empty = screen.getByRole('tabpanel', { name: 'History' });
    fireEvent.click(
      within(empty).getByRole('button', { name: 'Add a block here' }),
    );
    fireEvent.click(within(empty).getByRole('button', { name: 'Details' }));
    expect(
      screen.getByRole('group', { name: 'Block 4: Details' }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('group', { name: 'Block 1: Table' }));
    const panel = screen.getByRole('complementary', {
      name: 'Object inspector',
    });
    fireEvent.click(within(panel).getByText('Colours of State'));
    fireEvent.change(
      within(panel).getByRole('combobox', {
        name: 'Colour of Closed in State',
      }),
      { target: { value: 'green' } },
    );

    // A block on another tab is reached through its tab.
    fireEvent.click(screen.getByRole('tab', { name: 'Information' }));
    fireEvent.click(screen.getByRole('group', { name: 'Block 2: Details' }));
    fireEvent.change(
      within(panel).getByRole('combobox', { name: 'Columns Summary takes' }),
      { target: { value: '2' } },
    );

    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(
        (
          calls.find((call) => call.method === 'PATCH')?.json as {
            blocks: PageBlock[];
          }
        ).blocks,
      ).toEqual([
        {
          ...blocks[0],
          colors: { state: { Open: 'yellow', Closed: 'green' } },
        },
        { ...blocks[1], spans: { notes: 3, summary: 2 } },
        blocks[2],
        {
          kind: 'details',
          tab: 'History',
          fields: ['summary', 'state', 'notes', 'updatedAt'],
        },
      ]),
    );
  });

  it('reorders the tabs by dragging one onto another, or with the arrows beside them', async () => {
    const { calls } = await renderPage(true);
    fireEvent.click(await screen.findByRole('button', { name: 'Edit page' }));
    await screen.findByText('Editing this page');
    const tabNames = () =>
      within(screen.getByRole('tablist', { name: 'Page tabs' }))
        .getAllByRole('tab')
        .map((tab) => tab.textContent);
    await waitFor(() =>
      expect(tabNames()).toEqual(['Information', 'Open a ticket']),
    );

    const tab = (name: string) => screen.getByRole('tab', { name });
    fireEvent.dragStart(tab('Open a ticket'), {
      dataTransfer: { setData: () => undefined, effectAllowed: 'move' },
    });
    fireEvent.dragOver(tab('Information'));
    fireEvent.drop(tab('Information'));
    expect(tabNames()).toEqual(['Open a ticket', 'Information']);

    // The arrows move the tab shown.
    fireEvent.click(tab('Open a ticket'));
    fireEvent.click(
      screen.getByRole('button', { name: 'Move this tab right' }),
    );
    expect(tabNames()).toEqual(['Information', 'Open a ticket']);
    fireEvent.click(screen.getByRole('button', { name: 'Move this tab left' }));
    expect(tabNames()).toEqual(['Open a ticket', 'Information']);
    expect(
      screen.getByRole('button', { name: 'Move this tab left' }),
    ).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(
        (
          calls.find((call) => call.method === 'PATCH')?.json as {
            blocks: PageBlock[];
          }
        ).blocks.map((block) => block.tab ?? null),
      ).toEqual([null, 'Open a ticket', 'Information']),
    );
  });
});
