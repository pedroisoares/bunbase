import {
  answerApi,
  renderWithApp,
  type ApiCall,
} from '@nocobase/app-testing/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import plugin from '../../client/plugin.js';
import VisualBuilderPage from '../../client/pages/visual-builder-page.js';
import {
  VISUAL_BUILDER_PACKAGE,
  type VisualBuilderMe,
} from '../../shared/access.js';
import type { PageView } from '../../shared/pages.js';
import type { RuleView } from '../../shared/rules.js';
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

const status: FieldView = {
  name: 'status',
  kind: 'choice',
  title: 'Status',
  required: false,
  choices: ['Requested', 'Approved'],
};

const approved: RuleView = {
  name: 'approvedLoans',
  title: 'Approved loans',
  table: 'loanRequests',
  event: 'updated',
  condition: { field: 'status', equals: 'Approved' },
  recipients: { roles: ['loans'], users: [] },
  message: { title: 'Approved: {{borrower}}' },
  enabled: false,
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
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
  readonly rules?: readonly RuleView[];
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
          return { data: { ...loans, fields: [borrower, status] } };
        if (call.path === 'visualBuilder/rules' && call.method === 'GET')
          return {
            data: options.rules ?? [],
            meta: { total: options.rules?.length ?? 0 },
          };
        if (call.path === 'visualBuilder/recipients')
          return {
            data: {
              roles: [
                { id: 'loans', title: 'Loan team', detail: 'loans' },
                { id: 'root', title: 'Root', detail: 'root' },
              ],
              users:
                call.query?.search === 'ana'
                  ? [{ id: 'u-ana', title: 'Ana', detail: 'ana@example.com' }]
                  : [],
            },
          };
        if (call.path === 'visualBuilder/rules' && call.method === 'POST')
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
        if (call.path === 'visualBuilder/exportCode')
          return {
            data: {
              files: [{ path: 'EXPORT-front-desk.md', content: '# Export' }],
              warnings: [{ code: 'rulesLeftOut', rules: 1 }],
            },
          };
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
          { kind: 'table', fields: ['borrower', 'status'] },
          { kind: 'form', fields: ['borrower', 'status'] },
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

  it('lists the rules and creates one that notifies a role and a person', async () => {
    const { calls } = await renderPage({
      me: { manageTables: false },
      tables: [loans],
      pages: [desk],
      rules: [approved],
    });

    const listed = await screen.findByRole('button', {
      name: /Approved loans.*When a record of Loan requests is changed.*Off/,
    });
    expect(listed).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'New rule' }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('Title'), {
      target: { value: 'Approved request' },
    });
    expect(within(dialog).getByLabelText('Name')).toHaveValue(
      'approvedRequest',
    );
    fireEvent.change(within(dialog).getByLabelText('Table'), {
      target: { value: 'loanRequests' },
    });
    fireEvent.change(within(dialog).getByLabelText('A record is'), {
      target: { value: 'updated' },
    });
    const only = within(dialog).getByLabelText('Only when a field has a value');
    await waitFor(() => expect(only).toBeEnabled());
    fireEvent.click(only);
    fireEvent.change(within(dialog).getByLabelText('Field'), {
      target: { value: 'status' },
    });
    fireEvent.change(within(dialog).getByLabelText('Value'), {
      target: { value: 'Approved' },
    });
    expect(
      within(dialog).getByText(/when the record comes to have this value/),
    ).toBeInTheDocument();

    fireEvent.click(await within(dialog).findByLabelText('Loan team'));
    fireEvent.change(
      within(dialog).getByLabelText('Search people by name or email'),
      { target: { value: 'ana' } },
    );
    fireEvent.click(await within(dialog).findByRole('button', { name: /Ana/ }));
    expect(
      within(dialog).getByRole('button', { name: 'Remove Ana' }),
    ).toBeInTheDocument();

    const title = within(dialog).getByLabelText('Notification title');
    fireEvent.focus(title);
    fireEvent.change(title, { target: { value: 'Approved: ' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Borrower' }));
    expect(title).toHaveValue('Approved: {{borrower}}');
    fireEvent.change(
      within(dialog).getByLabelText('Page the notification opens'),
      {
        target: { value: 'loanDesk' },
      },
    );

    const create = within(dialog).getByRole('button', { name: 'Create rule' });
    await waitFor(() => expect(create).toBeEnabled());
    fireEvent.click(create);
    await waitFor(() =>
      expect(
        calls.find(
          (call) =>
            call.path === 'visualBuilder/rules' && call.method === 'POST',
        )?.json,
      ).toEqual({
        name: 'approvedRequest',
        title: 'Approved request',
        table: 'loanRequests',
        event: 'updated',
        condition: { field: 'status', equals: 'Approved' },
        recipients: { roles: ['loans'], users: ['u-ana'] },
        message: { title: 'Approved: {{borrower}}' },
        page: 'loanDesk',
        enabled: true,
      }),
    );
  });

  it('creates a rule that notifies nobody and fills a field of the record', async () => {
    const { calls } = await renderPage({
      me: { manageTables: false },
      tables: [loans],
      pages: [desk],
      rules: [],
    });
    fireEvent.click(await screen.findByRole('button', { name: 'New rule' }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('Title'), {
      target: { value: 'Start requested' },
    });
    fireEvent.change(within(dialog).getByLabelText('Table'), {
      target: { value: 'loanRequests' },
    });
    fireEvent.click(within(dialog).getByLabelText('Notify people'));
    expect(
      within(dialog).queryByLabelText('Notification title'),
    ).not.toBeInTheDocument();
    const create = within(dialog).getByRole('button', { name: 'Create rule' });
    expect(create).toBeDisabled();

    const fill = within(dialog).getByRole('button', { name: 'Fill a field' });
    await waitFor(() => expect(fill).toBeEnabled());
    fireEvent.click(fill);
    fireEvent.change(within(dialog).getByLabelText('Field to fill'), {
      target: { value: 'status' },
    });
    expect(
      within(dialog).getByLabelText('Where Status takes its value from'),
    ).toHaveValue('value');
    fireEvent.change(within(dialog).getByLabelText('Value of Status'), {
      target: { value: 'Requested' },
    });
    await waitFor(() => expect(create).toBeEnabled());
    fireEvent.click(create);
    await waitFor(() =>
      expect(
        calls.find(
          (call) =>
            call.path === 'visualBuilder/rules' && call.method === 'POST',
        )?.json,
      ).toEqual({
        name: 'startRequested',
        title: 'Start requested',
        table: 'loanRequests',
        event: 'created',
        recipients: { roles: [], users: [] },
        actions: [{ type: 'set', field: 'status', to: { value: 'Requested' } }],
        enabled: true,
      }),
    );
  });

  it('creates a weekly rule that e-mails the addresses a record holds', async () => {
    const { calls } = await renderPage({
      me: { manageTables: false },
      tables: [loans],
      pages: [desk],
      rules: [],
    });
    fireEvent.click(await screen.findByRole('button', { name: 'New rule' }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('Title'), {
      target: { value: 'Weekly reminder' },
    });
    fireEvent.change(within(dialog).getByLabelText('Table'), {
      target: { value: 'loanRequests' },
    });
    fireEvent.change(within(dialog).getByLabelText('A record is'), {
      target: { value: 'scheduled' },
    });
    fireEvent.change(within(dialog).getByLabelText('Repeat'), {
      target: { value: 'week' },
    });
    fireEvent.change(within(dialog).getByLabelText('On'), {
      target: { value: '1' },
    });
    fireEvent.change(within(dialog).getByLabelText('At'), {
      target: { value: '07:30' },
    });
    expect(within(dialog).getByText(/Next run:/)).toBeInTheDocument();
    fireEvent.click(within(dialog).getByLabelText('Notify people'));

    const email = within(dialog).getByRole('button', {
      name: 'Send an e-mail',
    });
    await waitFor(() => expect(email).toBeEnabled());
    fireEvent.click(email);
    fireEvent.change(within(dialog).getByLabelText('To'), {
      target: { value: 'team@example.com, nope' },
    });
    expect(
      within(dialog).getByText('Not e-mail addresses: nope'),
    ).toBeInTheDocument();
    fireEvent.change(within(dialog).getByLabelText('To'), {
      target: { value: 'team@example.com' },
    });
    fireEvent.click(within(dialog).getByLabelText('Borrower'));
    fireEvent.change(within(dialog).getByLabelText('Subject'), {
      target: { value: 'Still waiting: {{borrower}}' },
    });
    const create = within(dialog).getByRole('button', { name: 'Create rule' });
    await waitFor(() => expect(create).toBeEnabled());
    fireEvent.click(create);
    await waitFor(() =>
      expect(
        calls.find(
          (call) =>
            call.path === 'visualBuilder/rules' && call.method === 'POST',
        )?.json,
      ).toEqual({
        name: 'weeklyReminder',
        title: 'Weekly reminder',
        table: 'loanRequests',
        event: 'scheduled',
        schedule: {
          every: 'week',
          at: '07:30',
          weekday: 1,
          timezone: expect.any(String),
        },
        recipients: { roles: [], users: [] },
        actions: [
          {
            type: 'email',
            to: { addresses: ['team@example.com'], fields: ['borrower'] },
            subject: 'Still waiting: {{borrower}}',
            body: '',
          },
        ],
        enabled: true,
      }),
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

  it('exports the chosen tables to code as a download for a holder of «Manage tables»', async () => {
    const created: Blob[] = [];
    const createObjectURL = vi.fn((blob: Blob) => {
      created.push(blob);
      return 'blob:export';
    });
    const revokeObjectURL = vi.fn();
    vi.stubGlobal(
      'URL',
      Object.assign(URL, { createObjectURL, revokeObjectURL }),
    );
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined);
    const { calls } = await renderPage({
      me: { manageTables: true },
      tables: [loans, { ...loans, name: 'assets', title: 'Assets' }],
    });

    fireEvent.click(await screen.findByRole('button', { name: 'Export…' }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('Section title'), {
      target: { value: 'Front desk' },
    });
    expect(within(dialog).getByLabelText('Module name')).toHaveValue(
      'frontDesk',
    );
    fireEvent.click(within(dialog).getByRole('checkbox', { name: /Assets/ }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Download' }));

    expect(
      await within(dialog).findByText('1 files downloaded as frontDesk.zip.'),
    ).toBeInTheDocument();
    expect(
      calls.find((call) => call.path === 'visualBuilder/exportCode')?.json,
    ).toEqual({
      module: 'frontDesk',
      title: 'Front desk',
      tables: ['loanRequests'],
    });
    expect(click).toHaveBeenCalledOnce();
    expect(created[0]?.type).toBe('application/zip');
    expect(
      within(dialog).getByText(/follow EXPORT-front-desk\.md/),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(/1 rule\(s\) on these tables are not exported/),
    ).toBeInTheDocument();
    click.mockRestore();
    vi.unstubAllGlobals();
  });

  it('offers no export without «Manage tables»', async () => {
    await renderPage({ me: { manageTables: false }, tables: [loans] });
    await screen.findByRole('link', { name: /Loan requests/ });
    expect(screen.queryByRole('button', { name: 'Export…' })).toBeNull();
  });
});
