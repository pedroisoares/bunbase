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
import { RecordsPanel } from '../../client/components/records-panel.js';
import OpenPage from '../../client/pages/open-page.js';
import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import type { DataTableView, ImportResult } from '../../shared/data.js';
import type { OpenPageView } from '../../shared/pages.js';

const system = (name: string) =>
  ({ name, kind: 'system', title: name, required: false }) as const;

const tickets: DataTableView = {
  name: 'tickets',
  collection: 'bbTickets',
  tableName: 'bb_tickets',
  title: 'Tickets',
  permissions: { create: true, update: true, delete: false },
  fields: [
    system('id'),
    { name: 'summary', kind: 'text', title: 'Summary', required: true },
    {
      name: 'evidence',
      kind: 'attachment',
      title: 'Evidence',
      required: false,
    },
    system('createdAt'),
    system('updatedAt'),
  ],
};

const stamp = {
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
};

const view: OpenPageView = {
  page: {
    name: 'ticketDesk',
    title: 'Ticket desk',
    table: 'tickets',
    blocks: [
      { kind: 'form', title: 'Open', fields: ['summary', 'evidence'] },
      { kind: 'table', fields: ['summary', 'evidence'] },
      { kind: 'details', title: 'Ticket', fields: ['summary', 'evidence'] },
    ],
    ...stamp,
  },
  table: tickets,
  related: [],
};

describe('attachment fields', () => {
  it('sends the chosen files after the record is created, counts them, and lists them by name', async () => {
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
        route: '/pages/ticketDesk',
        fetch: answerApi((call) => {
          calls.push(call);
          if (call.path === 'visualBuilder/pageViews/ticketDesk')
            return { data: view };
          if (call.path === 'visualBuilder/data/tickets/records') {
            if (call.method === 'POST')
              return Response.json(
                {
                  data: { id: 9, summary: 'No network', evidence: 0, ...stamp },
                },
                { status: 201 },
              );
            return {
              data: [{ id: 5, summary: 'Printer', evidence: 2, ...stamp }],
              meta: { page: 1, pageSize: 20, total: 1, labels: {} },
            };
          }
          if (
            call.path === 'visualBuilder/data/tickets/records/9/files/evidence'
          )
            return Response.json(
              {
                data: {
                  id: '6f1c',
                  field: 'evidence',
                  filename: 'photo.png',
                  mimeType: 'image/png',
                  size: 3,
                  createdAt: stamp.createdAt,
                  previewable: true,
                },
              },
              { status: 201 },
            );
          if (call.path === 'visualBuilder/data/tickets/records/5')
            return {
              data: { id: 5, summary: 'Printer', evidence: 2, ...stamp },
            };
          if (call.path === 'visualBuilder/data/tickets/records/5/files')
            return {
              data: [
                {
                  id: 'a1',
                  field: 'evidence',
                  filename: 'error.log',
                  mimeType: 'text/plain',
                  size: 2048,
                  createdAt: stamp.createdAt,
                  previewable: false,
                },
              ],
              meta: { total: 1 },
            };
          throw new Error(`Unexpected ${call.method} ${call.path}`);
        }),
      },
    );

    const table = await screen.findByRole('row', { name: 'Printer 2 files' });
    const form = (await screen.findByRole('heading', { name: 'Open' })).closest(
      'section',
    )!;
    fireEvent.change(within(form).getByLabelText(/Summary/), {
      target: { value: 'No network' },
    });
    fireEvent.change(within(form).getByLabelText('Evidence'), {
      target: {
        files: [new File(['png'], 'photo.png', { type: 'image/png' })],
      },
    });
    expect(within(form).getByText('photo.png')).toBeInTheDocument();
    fireEvent.click(within(form).getByRole('button', { name: 'Add' }));
    expect(await within(form).findByRole('status')).toHaveTextContent('9');
    const posted = calls.filter((call) => call.method === 'POST');
    expect(posted.map((call) => call.path)).toEqual([
      'visualBuilder/data/tickets/records',
      'visualBuilder/data/tickets/records/9/files/evidence',
    ]);
    expect(posted[0]?.json).toEqual({ values: { summary: 'No network' } });

    fireEvent.click(table);
    const details = (
      await screen.findByRole('heading', { name: 'Ticket' })
    ).closest('section')!;
    expect(
      await within(details).findByRole('button', { name: 'error.log' }),
    ).toBeInTheDocument();
    expect(within(details).getByText('2 kB')).toBeInTheDocument();
  });
});

describe('importing CSV', () => {
  it('checks the file first, shows the problems, and imports only a file without any', async () => {
    const calls: ApiCall[] = [];
    let problems = true;
    const result = (created: number): ImportResult => ({
      rows: 2,
      created,
      columns: [
        { column: 'Summary', field: 'summary' },
        { column: 'Notes', field: null },
      ],
      problems: problems
        ? [{ row: 3, field: 'summary', code: 'required' }]
        : [],
      problemCount: problems ? 1 : 0,
    });
    await renderWithApp(
      <QueryClientProvider client={new QueryClient()}>
        <RecordsPanel table='tickets' />
      </QueryClientProvider>,
      {
        plugins: [plugin()],
        namespace: VISUAL_BUILDER_PACKAGE,
        fetch: answerApi((call) => {
          calls.push(call);
          if (call.path === 'visualBuilder/data/tickets')
            return { data: tickets };
          if (call.path === 'visualBuilder/data/tickets/records')
            return { data: [], meta: { page: 1, pageSize: 20, total: 0 } };
          if (call.path === 'visualBuilder/data/tickets/records/import') {
            const body = call.json as { dryRun?: boolean };
            return { data: result(body.dryRun ? 0 : 2) };
          }
          throw new Error(`Unexpected ${call.method} ${call.path}`);
        }),
      },
    );

    fireEvent.click(await screen.findByRole('button', { name: 'Import CSV' }));
    const dialog = await screen.findByRole('dialog');
    const choose = (text: string) =>
      fireEvent.change(dialog.querySelector('input[type=file]')!, {
        target: { files: [new File([text], 'tickets.csv')] },
      });
    choose('Summary;Notes\nNo network;x\n;y\n');
    expect(
      await within(dialog).findByText('A value is required.'),
    ).toBeInTheDocument();
    expect(within(dialog).getByText(/ignored/)).toBeInTheDocument();
    expect(
      within(dialog).getByRole('button', { name: 'Import 2 records' }),
    ).toBeDisabled();
    expect(calls.at(-1)?.json).toMatchObject({
      csv: 'Summary;Notes\nNo network;x\n;y\n',
      dryRun: true,
    });

    problems = false;
    choose('Summary;Notes\nNo network;x\nPrinter;y\n');
    const submit = await within(dialog).findByRole('button', {
      name: 'Import 2 records',
    });
    await waitFor(() => expect(submit).toBeEnabled());
    fireEvent.click(submit);
    expect(
      await within(dialog).findByText('2 records imported.'),
    ).toBeInTheDocument();
    const imports = calls.filter((call) => call.path.endsWith('/import'));
    expect(imports.map((call) => call.json)).toMatchObject([
      { dryRun: true },
      { dryRun: true },
      { csv: 'Summary;Notes\nNo network;x\nPrinter;y\n' },
    ]);
    expect(imports.at(-1)?.json).not.toHaveProperty('dryRun');
  });
});
