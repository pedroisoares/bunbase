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
import type { OpenPageView, PageBlock, PageView } from '../../shared/pages.js';

const tickets: DataTableView = {
  name: 'tickets',
  collection: 'bbTickets',
  tableName: 'bb_tickets',
  title: 'Tickets',
  permissions: { create: true, update: true, delete: false },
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

const deskBlocks: PageBlock[] = [
  { kind: 'table', title: 'Queue', fields: ['summary', 'state'] },
];

const ticketBlocks: PageBlock[] = [
  {
    kind: 'details',
    title: 'Information',
    tab: 'Information',
    columns: 3,
    fields: ['summary', 'state', 'notes'],
    editInPlace: true,
    readOnly: ['state'],
    buttons: [{ title: 'Close it', set: { state: 'Closed' }, color: 'green' }],
  },
  { kind: 'table', tab: 'Queue', fields: ['summary'] },
];

function pageOf(name: string, title: string, blocks: PageBlock[]): PageView {
  return {
    name,
    title,
    table: 'tickets',
    blocks,
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
  };
}

function viewOf(page: PageView): OpenPageView {
  return { page, table: tickets, related: [] };
}

async function renderPage(
  route: string,
  { builder = false, desk = deskBlocks } = {},
) {
  const calls: ApiCall[] = [];
  const pages = [
    pageOf('desk', 'Service desk', desk),
    pageOf('ticket', 'Ticket', ticketBlocks),
  ];
  await renderWithApp(
    <QueryClientProvider client={new QueryClient()}>
      <Routes>
        <Route path='/pages/:page' element={<OpenPage />} />
        <Route path='/pages/:page/:record' element={<OpenPage />} />
      </Routes>
    </QueryClientProvider>,
    {
      plugins: [plugin()],
      namespace: VISUAL_BUILDER_PACKAGE,
      route,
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
        if (call.path === 'visualBuilder/pages') return { data: pages };
        if (call.path === 'visualBuilder/tables/tickets') {
          const { permissions: _permissions, ...schema } = tickets;
          return { data: schema };
        }
        for (const page of pages) {
          if (call.path === `visualBuilder/pageViews/${page.name}`)
            return { data: viewOf(page) };
          if (call.path === `visualBuilder/pages/${page.name}`)
            return { data: { ...page, ...(call.json as object) } };
        }
        if (call.path === 'visualBuilder/data/tickets/records')
          return { data: [printer], meta: { page: 1, pageSize: 20, total: 1 } };
        if (call.path === 'visualBuilder/data/tickets/records/3')
          return {
            data:
              call.method === 'PATCH'
                ? { ...printer, ...(call.json as { values: object }).values }
                : printer,
          };
        if (call.path === 'visualBuilder/data/tickets/records/3/changes')
          return { data: [], meta: { page: 1, pageSize: 20, total: 0 } };
        throw new Error(`Unexpected ${call.method} ${call.path}`);
      }),
    },
  );
  return { calls };
}

describe('a page opened on one record', () => {
  it('opens the record page from a row, under the record’s label, and changes the record in place', async () => {
    const { calls } = await renderPage('/pages/desk', {
      desk: [{ ...deskBlocks[0]!, opens: 'ticket' }],
    });
    fireEvent.click(await screen.findByRole('row', { name: /Printer jammed/ }));

    expect(
      await screen.findByRole('heading', { name: 'Printer jammed (#3)' }),
    ).toBeInTheDocument();
    // The details block shows the record the page is opened on, with no row to select.
    expect(await screen.findByText('Second floor')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    const form = await screen.findByRole('form', {
      name: 'Changing record 3',
    });
    // The state is kept by the block: shown, never sent.
    expect(
      within(form).getByRole('textbox', { name: 'State' }),
    ).toHaveAttribute('aria-readonly', 'true');
    fireEvent.change(within(form).getByRole('textbox', { name: /Summary/ }), {
      target: { value: 'Printer fixed' },
    });
    fireEvent.click(within(form).getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(calls.find((call) => call.method === 'PATCH')?.json).toEqual({
        values: { summary: 'Printer fixed', notes: 'Second floor' },
      }),
    );
    await waitFor(() =>
      expect(
        screen.queryByRole('form', { name: 'Changing record 3' }),
      ).not.toBeInTheDocument(),
    );
  });

  it('sets fields of the record with a block’s button', async () => {
    const { calls } = await renderPage('/pages/ticket/3');
    const button = await screen.findByRole('button', { name: 'Close it' });
    expect(button).toHaveClass('bg-green-600');
    fireEvent.click(button);
    await waitFor(() =>
      expect(calls.find((call) => call.method === 'PATCH')?.json).toEqual({
        values: { state: 'Closed' },
      }),
    );
  });

  it('refuses an address whose record is not a number', async () => {
    await renderPage('/pages/ticket/abc');
    expect(
      await screen.findByText('This record address is not valid.'),
    ).toBeInTheDocument();
  });

  it('chooses the page a row opens, a button and the full width while the page is edited', async () => {
    const { calls } = await renderPage('/pages/desk?design=1', {
      builder: true,
    });
    await screen.findByText('Editing this page');
    fireEvent.click(screen.getByRole('checkbox', { name: 'Full width' }));
    fireEvent.click(screen.getByRole('group', { name: 'Block 1: Table' }));
    const panel = screen.getByRole('complementary', {
      name: 'Object inspector',
    });
    const opens = within(panel).getByRole('combobox', {
      name: /Clicking a row opens/,
    });
    await within(opens).findByRole('option', { name: 'Ticket' });
    fireEvent.change(opens, { target: { value: 'ticket' } });

    // A details block added below gets a button that closes the ticket.
    fireEvent.click(
      screen.getAllByRole('button', { name: 'Add a block here' })[1]!,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Details' }));
    fireEvent.click(within(panel).getByRole('button', { name: 'Add button' }));
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
    fireEvent.change(
      within(panel).getByRole('textbox', { name: 'Title of button 1' }),
      { target: { value: 'Close it' } },
    );
    fireEvent.change(
      within(panel).getByRole('combobox', {
        name: 'Value Close it sets State to',
      }),
      { target: { value: 'Closed' } },
    );
    fireEvent.change(
      within(panel).getByRole('combobox', { name: 'Colour of Close it' }),
      { target: { value: 'red' } },
    );
    fireEvent.click(
      within(panel).getByRole('button', {
        name: 'Keep Summary from being changed here',
      }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(calls.find((call) => call.method === 'PATCH')?.json).toEqual({
        title: 'Service desk',
        description: null,
        wide: true,
        blocks: [
          { ...deskBlocks[0], opens: 'ticket' },
          {
            kind: 'details',
            fields: ['summary', 'state', 'notes', 'updatedAt'],
            readOnly: ['summary'],
            buttons: [
              { title: 'Close it', set: { state: 'Closed' }, color: 'red' },
            ],
          },
        ],
      }),
    );
  });
});
