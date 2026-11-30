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
import TablePage from '../../client/pages/table-page.js';
import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import type { TableView } from '../../shared/tables.js';

const loans: TableView = {
  name: 'loanRequests',
  collection: 'bbLoanRequests',
  tableName: 'bb_loan_requests',
  title: 'Loan requests',
  fields: [
    { name: 'id', kind: 'system', title: 'ID', required: true },
    { name: 'borrower', kind: 'text', title: 'Borrower', required: true },
    {
      name: 'status',
      kind: 'choice',
      title: 'Status',
      required: false,
      choices: ['open', 'closed'],
    },
  ],
};

async function renderTable(manageTables: boolean) {
  const calls: ApiCall[] = [];
  await renderWithApp(
    <QueryClientProvider client={new QueryClient()}>
      <Routes>
        <Route path='/visual-builder/tables/:table' element={<TablePage />} />
        <Route path='/visual-builder' element={<p>Table list</p>} />
      </Routes>
    </QueryClientProvider>,
    {
      plugins: [plugin()],
      namespace: VISUAL_BUILDER_PACKAGE,
      route: '/visual-builder/tables/loanRequests',
      fetch: answerApi((call) => {
        calls.push(call);
        if (call.path === 'visualBuilder/me') return { data: { manageTables } };
        if (
          call.path === 'visualBuilder/tables/loanRequests' &&
          call.method === 'GET'
        )
          return { data: loans };
        if (call.path === 'visualBuilder/previewChange')
          return {
            data: {
              destructive: true,
              affectedRecords: 3,
              sql: [],
              warnings: [],
            },
          };
        if (call.method === 'DELETE')
          return new Response(null, { status: 204 });
        throw new Error(`Unexpected ${call.method} ${call.path}`);
      }),
    },
  );
  await screen.findByRole('heading', { level: 1, name: 'Loan requests' });
  return { calls };
}

describe('visual builder table page', () => {
  it('shows the fields, system ones marked automatic, without changes for a reader', async () => {
    await renderTable(false);

    expect(screen.getByText('Borrower')).toBeInTheDocument();
    expect(screen.getByText('open · closed')).toBeInTheDocument();
    expect(screen.getByText('Automatic')).toBeInTheDocument();
    expect(screen.getByText('Choice')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Add field' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Delete Borrower' }),
    ).not.toBeInTheDocument();
  });

  it('drops a field only after the preview and the typed name', async () => {
    const { calls } = await renderTable(true);

    fireEvent.click(
      await screen.findByRole('button', { name: 'Delete Borrower' }),
    );
    const dialog = await screen.findByRole('dialog');
    expect(
      await within(dialog).findByText('3 records will lose this data.'),
    ).toBeInTheDocument();
    expect(calls).toContainEqual(
      expect.objectContaining({
        path: 'visualBuilder/previewChange',
        json: { type: 'dropField', table: 'loanRequests', field: 'borrower' },
      }),
    );
    const drop = within(dialog).getByRole('button', {
      name: 'Delete permanently',
    });
    expect(drop).toBeDisabled();
    fireEvent.change(within(dialog).getByRole('textbox'), {
      target: { value: 'borrower' },
    });
    fireEvent.click(drop);

    await waitFor(() =>
      expect(calls).toContainEqual(
        expect.objectContaining({
          method: 'DELETE',
          path: 'visualBuilder/tables/loanRequests/fields/borrower',
          query: { confirm: 'borrower' },
        }),
      ),
    );
  });

  it('returns to the list after dropping the table', async () => {
    await renderTable(true);

    fireEvent.click(
      await screen.findByRole('button', { name: 'Delete table' }),
    );
    const dialog = await screen.findByRole('dialog');
    await within(dialog).findByText('3 records will lose this data.');
    fireEvent.change(within(dialog).getByRole('textbox'), {
      target: { value: 'loanRequests' },
    });
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Delete permanently' }),
    );

    expect(await screen.findByText('Table list')).toBeInTheDocument();
  });
});
