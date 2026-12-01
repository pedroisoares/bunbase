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
import type {
  BuilderRecord,
  DataTableView,
  TableDataPermissions,
} from '../../shared/data.js';
import type { OpenPageView } from '../../shared/pages.js';

const table = (permissions: TableDataPermissions): DataTableView => ({
  name: 'loanRequests',
  collection: 'bbLoanRequests',
  tableName: 'bb_loan_requests',
  title: 'Loan requests',
  permissions,
  fields: [
    { name: 'id', kind: 'system', title: 'ID', required: true },
    { name: 'borrower', kind: 'text', title: 'Borrower', required: true },
    { name: 'notes', kind: 'longText', title: 'Notes', required: false },
    { name: 'createdAt', kind: 'system', title: 'Created', required: false },
    { name: 'updatedAt', kind: 'system', title: 'Updated', required: false },
  ],
});

const view = (permissions: TableDataPermissions): OpenPageView => ({
  page: {
    name: 'loanDesk',
    title: 'Loan desk',
    description: 'Ask for equipment',
    table: 'loanRequests',
    blocks: [
      { kind: 'table', title: 'Requests', fields: ['borrower'] },
      { kind: 'details', fields: ['borrower', 'notes'] },
      { kind: 'form', title: 'Ask', fields: ['borrower', 'notes'] },
    ],
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
  },
  table: table(permissions),
  related: [],
});

const ana: BuilderRecord = {
  id: 7,
  borrower: 'Ana',
  notes: 'Projector',
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
};

async function renderPage(answer: OpenPageView | Response) {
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
      route: '/pages/loanDesk',
      fetch: answerApi((call) => {
        calls.push(call);
        if (call.path === 'visualBuilder/pageViews/loanDesk')
          return answer instanceof Response ? answer : { data: answer };
        if (call.path === 'visualBuilder/data/loanRequests/records') {
          if (call.method === 'POST')
            return Response.json({ data: { ...ana, id: 8 } }, { status: 201 });
          return { data: [ana], meta: { page: 1, pageSize: 20, total: 1 } };
        }
        if (call.path === 'visualBuilder/data/loanRequests/records/7')
          return { data: ana };
        throw new Error(`Unexpected ${call.method} ${call.path}`);
      }),
    },
  );
  return { calls };
}

describe('a builder page as the people who use it see it', () => {
  it('lists the records, shows the selected one and adds one through the form', async () => {
    const { calls } = await renderPage(
      view({ create: true, update: false, delete: false }),
    );

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Loan desk' }),
    ).toBeInTheDocument();
    const row = await screen.findByRole('row', { name: 'Ana' });
    expect(
      screen.getByText('Select a row in the table to see its details.'),
    ).toBeInTheDocument();

    fireEvent.click(row);
    expect(row).toHaveAttribute('aria-selected', 'true');
    expect(await screen.findByText('Projector')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Edit' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Delete' }),
    ).not.toBeInTheDocument();

    const form = screen.getByRole('heading', { name: 'Ask' }).parentElement!
      .parentElement!;
    fireEvent.click(within(form).getByRole('button', { name: 'Add' }));
    expect(within(form).getByRole('alert')).toHaveTextContent(
      'Check these fields: Borrower.',
    );
    fireEvent.change(within(form).getByLabelText(/Borrower/), {
      target: { value: 'Bruno' },
    });
    fireEvent.click(within(form).getByRole('button', { name: 'Add' }));
    expect(await within(form).findByRole('status')).toHaveTextContent(
      'Record 8 added.',
    );
    await waitFor(() =>
      expect(calls.find((call) => call.method === 'POST')?.json).toEqual({
        values: { borrower: 'Bruno', notes: null },
      }),
    );
  });

  it('offers no form, edit or delete without the grants', async () => {
    await renderPage(view({ create: false, update: true, delete: true }));
    fireEvent.click(await screen.findByRole('row', { name: 'Ana' }));
    expect(
      await screen.findByRole('button', { name: 'Edit' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Delete' })).toBeInTheDocument();
    expect(
      screen.getByText('Your role cannot add records here.'),
    ).toBeInTheDocument();
  });

  it('explains a page whose table the role may not read', async () => {
    await renderPage(
      Response.json(
        { error: { reason: 'AUTHORIZATION_DENIED', message: 'Denied.' } },
        { status: 403 },
      ),
    );
    expect(
      await screen.findByText('Your role cannot open this page'),
    ).toBeInTheDocument();
  });
});
