import {
  answerApi,
  renderWithApp,
  type ApiCall,
} from '@nocobase/app-testing/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import plugin from '../../client/plugin.js';
import VisualBuilderPage from '../../client/pages/visual-builder-page.js';
import {
  VISUAL_BUILDER_PACKAGE,
  type VisualBuilderMe,
} from '../../shared/access.js';
import type { PageView } from '../../shared/pages.js';
import type { FieldView, TableSummary } from '../../shared/tables.js';

const loans: TableSummary = {
  name: 'loanRequests',
  collection: 'bbLoanRequests',
  tableName: 'bb_loan_requests',
  title: 'Loan requests',
  description: 'Requests to borrow equipment',
};

const borrower: FieldView = {
  name: 'borrower',
  kind: 'text',
  title: 'Borrower',
  required: true,
};

const desk: PageView = {
  name: 'loanDesk',
  title: 'Loan desk',
  table: 'loanRequests',
  blocks: [{ kind: 'table', fields: ['borrower'] }],
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
};

async function renderPage(options: {
  readonly me: VisualBuilderMe | Response;
  readonly tables?: readonly TableSummary[];
  readonly pages?: readonly PageView[];
}) {
  const calls: ApiCall[] = [];
  await renderWithApp(
    <QueryClientProvider client={new QueryClient()}>
      <VisualBuilderPage />
    </QueryClientProvider>,
    {
      plugins: [plugin()],
      namespace: VISUAL_BUILDER_PACKAGE,
      fetch: answerApi((call) => {
        calls.push(call);
        if (call.path === 'visualBuilder/me')
          return options.me instanceof Response
            ? options.me
            : { data: options.me };
        if (call.path === 'visualBuilder/tables' && call.method === 'GET')
          return {
            data: options.tables ?? [],
            meta: { total: options.tables?.length ?? 0 },
          };
        if (call.path === 'visualBuilder/tables' && call.method === 'POST')
          return Response.json(
            { data: { ...loans, fields: [] } },
            { status: 201 },
          );
        if (call.path === 'visualBuilder/pages' && call.method === 'GET')
          return {
            data: options.pages ?? [],
            meta: { total: options.pages?.length ?? 0 },
          };
        if (call.path === 'visualBuilder/tables/loanRequests')
          return { data: { ...loans, fields: [borrower] } };
        if (call.path === 'visualBuilder/pages' && call.method === 'POST')
          return Response.json(
            {
              data: {
                ...(call.json as object),
                createdAt: '2026-12-01T10:00:00.000Z',
                updatedAt: '2026-12-01T10:00:00.000Z',
              },
            },
            { status: 201 },
          );
        throw new Error(`Unexpected ${call.method} ${call.path}`);
      }),
    },
  );
  await screen.findByRole('heading', { level: 1, name: 'Visual builder' });
  return { calls };
}

describe('visual builder page', () => {
  it('lists the pages and creates one on a table with a holder of «Use»', async () => {
    const { calls } = await renderPage({
      me: { manageTables: false },
      tables: [loans],
      pages: [desk],
    });

    expect(
      await screen.findByRole('link', {
        name: /Loan desk.*shows Loan requests/,
      }),
    ).toHaveAttribute('href', expect.stringMatching(/pages\/loanDesk$/));

    fireEvent.click(screen.getByRole('button', { name: 'New page' }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('Title'), {
      target: { value: 'Front desk' },
    });
    expect(within(dialog).getByLabelText(/^Name/)).toHaveValue('frontDesk');
    fireEvent.change(within(dialog).getByLabelText('Table'), {
      target: { value: 'loanRequests' },
    });
    const create = within(dialog).getByRole('button', { name: 'Create page' });
    await waitFor(() => expect(create).toBeEnabled());
    fireEvent.click(create);
    await waitFor(() =>
      expect(
        calls.find(
          (call) =>
            call.path === 'visualBuilder/pages' && call.method === 'POST',
        )?.json,
      ).toEqual({
        name: 'frontDesk',
        title: 'Front desk',
        table: 'loanRequests',
        blocks: [
          { kind: 'table', fields: ['borrower'] },
          { kind: 'form', fields: ['borrower'] },
        ],
      }),
    );
  });

  it('lists the builder’s tables but offers no changes without «Manage tables»', async () => {
    await renderPage({ me: { manageTables: false }, tables: [loans] });

    const link = await screen.findByRole('link', { name: /Loan requests/ });
    expect(link).toHaveAttribute(
      'href',
      expect.stringMatching(/tables\/loanRequests$/),
    );
    expect(
      await screen.findByText(
        /You can see the builder’s tables but not change them/,
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'New table' }),
    ).not.toBeInTheDocument();
  });

  it('says there are no tables yet', async () => {
    await renderPage({ me: { manageTables: false } });

    expect(await screen.findByText('No tables yet')).toBeInTheDocument();
  });

  it('creates a table with its first field for a holder of «Manage tables»', async () => {
    const { calls } = await renderPage({ me: { manageTables: true } });

    fireEvent.click(await screen.findByRole('button', { name: 'New table' }));
    const dialog = await screen.findByRole('dialog');
    const [tableTitle, tableName, , fieldTitle, fieldName] =
      within(dialog).getAllByRole('textbox');
    fireEvent.change(tableTitle!, {
      target: { value: 'Solicitações de empréstimo' },
    });
    expect(tableName).toHaveValue('solicitacoesDeEmprestimo');
    fireEvent.change(fieldTitle!, { target: { value: 'Borrower' } });
    expect(fieldName).toHaveValue('borrower');
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Create table' }),
    );

    await waitFor(() =>
      expect(calls).toContainEqual(
        expect.objectContaining({
          method: 'POST',
          path: 'visualBuilder/tables',
          json: {
            name: 'solicitacoesDeEmprestimo',
            title: 'Solicitações de empréstimo',
            fields: [{ name: 'borrower', kind: 'text', title: 'Borrower' }],
          },
        }),
      ),
    );
  });

  it('says so when the permissions cannot be read', async () => {
    await renderPage({
      me: Response.json({ error: { message: 'Denied.' } }, { status: 403 }),
    });

    expect(
      await screen.findByText('Your permissions could not be loaded.'),
    ).toBeInTheDocument();
  });
});
