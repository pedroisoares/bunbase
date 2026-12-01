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

const permissions = { create: true, update: true, delete: false };

const system = (name: string) =>
  ({ name, kind: 'system', title: name, required: false }) as const;

const places: DataTableView = {
  name: 'places',
  collection: 'bbPlaces',
  tableName: 'bb_places',
  title: 'Places',
  permissions,
  fields: [
    system('id'),
    { name: 'acronym', kind: 'text', title: 'Acronym', required: true },
    system('createdAt'),
    system('updatedAt'),
  ],
};

const tickets: DataTableView = {
  name: 'tickets',
  collection: 'bbTickets',
  tableName: 'bb_tickets',
  title: 'Tickets',
  permissions,
  fields: [
    system('id'),
    { name: 'summary', kind: 'text', title: 'Summary', required: true },
    {
      name: 'place',
      kind: 'link',
      title: 'Place',
      required: true,
      target: 'places',
    },
    system('createdAt'),
    system('updatedAt'),
  ],
};

const view: OpenPageView = {
  page: {
    name: 'placeDesk',
    title: 'Place desk',
    table: 'places',
    blocks: [
      { kind: 'table', fields: ['acronym'] },
      {
        kind: 'related',
        title: 'Tickets here',
        table: 'tickets',
        via: 'place',
        fields: ['summary', 'place'],
      },
    ],
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
  },
  table: places,
  related: [tickets],
};

const stamp = {
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
};

const ticketDesk: OpenPageView = {
  page: {
    name: 'ticketDesk',
    title: 'Ticket desk',
    table: 'tickets',
    blocks: [{ kind: 'form', title: 'Open', fields: ['summary', 'place'] }],
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
  },
  table: tickets,
  related: [],
};

async function renderPage(route = '/pages/placeDesk') {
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
      route,
      fetch: answerApi((call) => {
        calls.push(call);
        if (call.path === 'visualBuilder/pageViews/placeDesk')
          return { data: view };
        if (call.path === 'visualBuilder/pageViews/ticketDesk')
          return { data: ticketDesk };
        if (call.path === 'visualBuilder/data/places/options')
          return {
            data: call.query?.search
              ? [{ id: 4, label: 'HALL' }]
              : [
                  { id: 4, label: 'HALL' },
                  { id: 3, label: 'SALA2' },
                ],
            meta: { limit: 20 },
          };
        if (call.path === 'visualBuilder/data/places/records')
          return {
            data: [{ id: 3, acronym: 'SALA2', ...stamp }],
            meta: { page: 1, pageSize: 20, total: 1, labels: {} },
          };
        if (call.path === 'visualBuilder/data/tickets/records') {
          if (call.method === 'POST')
            return Response.json(
              { data: { id: 9, summary: 'New', place: 3, ...stamp } },
              { status: 201 },
            );
          return {
            data: [{ id: 5, summary: 'No network', place: 3, ...stamp }],
            meta: {
              page: 1,
              pageSize: 20,
              total: 1,
              labels: { place: { '3': 'SALA2' } },
            },
          };
        }
        throw new Error(`Unexpected ${call.method} ${call.path}`);
      }),
    },
  );
  return { calls };
}

describe('links between tables on a page', () => {
  it('lists the records linked to the selected one, by label, and adds one already linked', async () => {
    const { calls } = await renderPage();
    expect(
      await screen.findByText('Select a row in the table to see its details.'),
    ).toBeInTheDocument();
    fireEvent.click(await screen.findByRole('row', { name: 'SALA2' }));

    const block = (
      await screen.findByRole('heading', { name: 'Tickets here' })
    ).closest('section')!;
    expect(
      await within(block).findByRole('row', { name: 'No network SALA2' }),
    ).toBeInTheDocument();
    const listed = calls.find(
      (call) => call.path === 'visualBuilder/data/tickets/records',
    );
    expect(listed?.query?.filter).toBe(
      '[{"field":"place","op":"eq","value":3}]',
    );

    fireEvent.click(within(block).getByRole('button', { name: 'Add' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).queryByText('Place')).not.toBeInTheDocument();
    fireEvent.change(within(dialog).getByLabelText(/Summary/), {
      target: { value: 'New' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(calls.find((call) => call.method === 'POST')?.json).toEqual({
        values: { summary: 'New', place: 3 },
      }),
    );
  });

  it('chooses the linked record by label and sends its id', async () => {
    const { calls } = await renderPage('/pages/ticketDesk');
    const form = (await screen.findByRole('heading', { name: 'Open' })).closest(
      'section',
    )!;
    fireEvent.change(within(form).getByLabelText(/Summary/), {
      target: { value: 'No network' },
    });
    const place = within(form).getByLabelText(/Place/, {
      selector: 'select',
    });
    expect(
      await within(place).findByRole('option', { name: 'SALA2' }),
    ).toBeInTheDocument();
    fireEvent.change(within(form).getByLabelText('Search Place'), {
      target: { value: 'ha' },
    });
    await waitFor(() =>
      expect(
        within(place).queryByRole('option', { name: 'SALA2' }),
      ).not.toBeInTheDocument(),
    );
    fireEvent.change(place, { target: { value: '4' } });
    fireEvent.click(within(form).getByRole('button', { name: 'Add' }));
    await waitFor(() =>
      expect(calls.find((call) => call.method === 'POST')?.json).toEqual({
        values: { summary: 'No network', place: 4 },
      }),
    );
  });
});
