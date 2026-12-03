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

async function renderPanel(
  table: DataTableView | Response,
  options: {
    readonly manage?: boolean;
    readonly answer?: (call: ApiCall) => unknown;
  } = {},
) {
  const calls: ApiCall[] = [];
  await renderWithApp(
    <QueryClientProvider client={new QueryClient()}>
      <RecordsPanel table='loanRequests' manage={options.manage} />
    </QueryClientProvider>,
    {
      plugins: [plugin()],
      namespace: VISUAL_BUILDER_PACKAGE,
      fetch: answerApi((call) => {
        calls.push(call);
        const answered = options.answer?.(call);
        if (answered !== undefined) return answered as never;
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

  it('empties the table for whoever manages tables, once its name is typed', async () => {
    const { calls } = await renderPanel(
      loans({ create: false, update: false, delete: false }),
      {
        manage: true,
        answer: (call) =>
          call.path === 'visualBuilder/tables/loanRequests/emptyPreview'
            ? { data: { records: 12, linked: [], restartsIds: true } }
            : call.path === 'visualBuilder/tables/loanRequests/empty'
              ? { data: { deleted: 12, idsRestarted: true } }
              : undefined,
      },
    );

    fireEvent.click(await screen.findByRole('button', { name: 'Empty table' }));
    const dialog = await screen.findByRole('dialog');
    expect(
      await within(dialog).findByText('12 records will be deleted.'),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText('The next record gets id 1 again.'),
    ).toBeInTheDocument();
    const confirm = within(dialog).getByRole('button', {
      name: 'Empty permanently',
    });
    expect(confirm).toBeDisabled();
    fireEvent.change(within(dialog).getByRole('textbox'), {
      target: { value: 'Loan requests' },
    });
    expect(confirm).toBeDisabled();
    fireEvent.change(within(dialog).getByRole('textbox'), {
      target: { value: 'loanRequests' },
    });
    fireEvent.click(confirm);

    expect(
      await within(dialog).findByText(/12 records deleted\./),
    ).toBeInTheDocument();
    expect(calls).toContainEqual(
      expect.objectContaining({
        method: 'POST',
        path: 'visualBuilder/tables/loanRequests/empty',
        json: { confirm: 'loanRequests' },
      }),
    );
  });

  it('offers no emptying to whoever does not manage tables, and none while other records link to these', async () => {
    await renderPanel(loans({ create: true, update: false, delete: false }));
    expect(
      await screen.findByRole('button', { name: 'Import CSV' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Empty table' }),
    ).not.toBeInTheDocument();
  });

  it('lists the records of other tables that keep the table from being emptied', async () => {
    await renderPanel(loans({ create: false, update: false, delete: false }), {
      manage: true,
      answer: (call) =>
        call.path === 'visualBuilder/tables/loanRequests/emptyPreview'
          ? {
              data: {
                records: 3,
                linked: [
                  {
                    table: 'returns',
                    tableTitle: 'Returns',
                    field: 'loan',
                    fieldTitle: 'Loan',
                    count: 2,
                  },
                ],
                restartsIds: true,
              },
            }
          : undefined,
    });

    fireEvent.click(await screen.findByRole('button', { name: 'Empty table' }));
    const dialog = await screen.findByRole('dialog');
    expect(
      await within(dialog).findByText('Returns · Loan: 2'),
    ).toBeInTheDocument();
    expect(within(dialog).queryByRole('textbox')).not.toBeInTheDocument();
    expect(
      within(dialog).getByRole('button', { name: 'Empty permanently' }),
    ).toBeDisabled();
  });

  it('replaces the records with an imported file once the table’s name is typed', async () => {
    const result = {
      rows: 2,
      created: 0,
      deleted: 0,
      columns: [{ column: 'Borrower', field: 'borrower' }],
      problems: [],
      problemCount: 0,
    };
    const { calls } = await renderPanel(
      loans({ create: true, update: false, delete: false }),
      {
        manage: true,
        answer: (call) => {
          if (call.path === 'visualBuilder/tables/loanRequests/emptyPreview')
            return { data: { records: 5, linked: [], restartsIds: true } };
          if (call.path === 'visualBuilder/data/loanRequests/records/import')
            return {
              data: (call.json as { dryRun?: boolean }).dryRun
                ? result
                : { ...result, created: 2, deleted: 5 },
            };
          return undefined;
        },
      },
    );

    fireEvent.click(await screen.findByRole('button', { name: 'Import CSV' }));
    const dialog = await screen.findByRole('dialog');
    const input = dialog.querySelector('input[type=file]') as HTMLInputElement;
    fireEvent.change(input, {
      target: {
        files: [new File(['Borrower\nAna\nBia'], 'loans.csv')],
      },
    });
    expect(
      await within(dialog).findByRole('button', { name: 'Import 2 records' }),
    ).toBeEnabled();

    fireEvent.click(
      within(dialog).getByRole('checkbox', {
        name: /Empty the table before importing/,
      }),
    );
    expect(
      await within(dialog).findByText(/5 records will be deleted\./),
    ).toBeInTheDocument();
    const submit = await within(dialog).findByRole('button', {
      name: 'Empty and import 2 records',
    });
    expect(submit).toBeDisabled();
    fireEvent.change(within(dialog).getByRole('textbox'), {
      target: { value: 'loanRequests' },
    });
    await waitFor(() => expect(submit).toBeEnabled());
    fireEvent.click(submit);

    expect(
      await within(dialog).findByText('5 records deleted. 2 records imported.'),
    ).toBeInTheDocument();
    const imports = calls.filter(
      (call) => call.path === 'visualBuilder/data/loanRequests/records/import',
    );
    expect(imports.map((call) => call.json)).toEqual([
      expect.objectContaining({ dryRun: true }),
      expect.objectContaining({ dryRun: true, replace: true }),
      expect.objectContaining({ replace: true, confirm: 'loanRequests' }),
    ]);
    expect(imports[0]?.json).not.toHaveProperty('replace');
    expect(imports[2]?.json).not.toHaveProperty('dryRun');
  });
});
