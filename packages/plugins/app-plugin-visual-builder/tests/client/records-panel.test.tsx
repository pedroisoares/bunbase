import {
  answerApi,
  renderWithApp,
  type ApiCall,
} from '@nocobase/app-testing/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import plugin from '../../client/plugin.js';
import { RecordsPanel } from '../../client/components/records-panel.js';
import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import type {
  BuilderRecord,
  DataTableView,
  TableDataPermissions,
} from '../../shared/data.js';

const loans = (permissions: TableDataPermissions): DataTableView => ({
  name: 'loanRequests',
  collection: 'bbLoanRequests',
  tableName: 'bb_loan_requests',
  title: 'Loan requests',
  permissions,
  fields: [
    { name: 'id', kind: 'system', title: 'ID', required: true },
    { name: 'borrower', kind: 'text', title: 'Borrower', required: true },
    { name: 'returned', kind: 'boolean', title: 'Returned', required: false },
    {
      name: 'status',
      kind: 'choice',
      title: 'Status',
      required: false,
      choices: ['Open', 'Closed'],
    },
    { name: 'createdAt', kind: 'system', title: 'Created', required: false },
    { name: 'updatedAt', kind: 'system', title: 'Updated', required: false },
  ],
});

const ana: BuilderRecord = {
  id: 7,
  borrower: 'Ana',
  returned: true,
  status: 'Open',
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
};

async function renderPanel(table: DataTableView | Response) {
  const calls: ApiCall[] = [];
  await renderWithApp(
    <QueryClientProvider client={new QueryClient()}>
      <RecordsPanel table='loanRequests' />
    </QueryClientProvider>,
    {
      plugins: [plugin()],
      namespace: VISUAL_BUILDER_PACKAGE,
      fetch: answerApi((call) => {
        calls.push(call);
        if (call.path === 'visualBuilder/data/loanRequests')
          return table instanceof Response ? table : { data: table };
        if (call.path === 'visualBuilder/data/loanRequests/records') {
          if (call.method === 'POST')
            return Response.json({ data: { ...ana, id: 8 } }, { status: 201 });
          return {
            data: [ana],
            meta: { page: 1, pageSize: 20, total: 1 },
          };
        }
        throw new Error(`Unexpected ${call.method} ${call.path}`);
      }),
    },
  );
  return { calls };
}

describe('records of a builder table', () => {
  it('explains that building a table does not grant its data', async () => {
    await renderPanel(
      Response.json(
        { error: { reason: 'AUTHORIZATION_DENIED', message: 'Denied.' } },
        { status: 403 },
      ),
    );
    expect(
      await screen.findByText('Your role cannot see these records'),
    ).toBeInTheDocument();
  });

  it('lists the records and offers only what the role may do', async () => {
    await renderPanel(loans({ create: false, update: true, delete: false }));

    expect(
      await screen.findByRole('cell', { name: 'Ana' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'Yes' })).toBeInTheDocument();
    expect(screen.getByText('1 record')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Edit record 7' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Delete record 7' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'New record' }),
    ).not.toBeInTheDocument();
  });

  it('creates a record only once its required fields are filled', async () => {
    const { calls } = await renderPanel(
      loans({ create: true, update: false, delete: false }),
    );

    fireEvent.click(await screen.findByRole('button', { name: 'New record' }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    expect(within(dialog).getByRole('alert')).toHaveTextContent(
      'Check these fields: Borrower.',
    );

    fireEvent.change(within(dialog).getByRole('textbox'), {
      target: { value: 'Bia' },
    });
    fireEvent.change(within(dialog).getByRole('combobox'), {
      target: { value: 'Closed' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }));

    await waitFor(() =>
      expect(calls).toContainEqual(
        expect.objectContaining({
          method: 'POST',
          path: 'visualBuilder/data/loanRequests/records',
          json: {
            values: { borrower: 'Bia', returned: false, status: 'Closed' },
          },
        }),
      ),
    );
  });
});
