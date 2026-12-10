import type { PermissionGrant } from '@nocobase/app-plugin-authorization/client';
import {
  answerApi,
  renderWithApp,
  type ApiCall,
} from '@nocobase/app-testing/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import plugin from '../../client/plugin.js';
import { ExternalAddDialog } from '../../client/components/external-add-dialog.js';
import { ExternalRecords } from '../../client/components/external-records.js';
import ExternalRoleTab from '../../client/components/external-role-tab.js';
import { BlockSettings } from '../../client/components/block-settings.js';
import type { TableView } from '../../shared/tables.js';
import type { ExternalDataTable } from '../../client/external-api.js';
import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import type {
  ExternalFieldView,
  ExternalTableDraft,
  ExternalTableView,
} from '../../shared/external.js';

const field = (
  name: string,
  title: string,
  extra: Partial<ExternalFieldView> = {},
): ExternalFieldView => ({
  name,
  title,
  kind: 'text',
  nativeType: 'varchar(100)',
  required: false,
  nullable: true,
  unique: false,
  primaryKey: false,
  generated: false,
  indexed: false,
  restricted: false,
  hidden: false,
  suggestions: [],
  ...extra,
});

const idField = field('id', 'Id', {
  kind: 'integer',
  nativeType: 'int',
  primaryKey: true,
  nullable: false,
  generated: true,
});

const customers: ExternalDataTable = {
  name: 'legacyClientes',
  title: 'Clientes',
  primaryKey: ['id'],
  fields: [
    idField,
    field('nome', 'Nome', { indexed: true, nullable: false, required: true }),
    field('ativo', 'Ativo', { kind: 'boolean', nativeType: 'tinyint(1)' }),
  ],
};

function render(ui: React.ReactElement, handler: (call: ApiCall) => unknown) {
  return renderWithApp(
    <QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>,
    {
      plugins: [plugin()],
      namespace: VISUAL_BUILDER_PACKAGE,
      fetch: answerApi(handler),
    },
  );
}

describe('the records of an external table', () => {
  it('pages with the cursor the server returns, filters by an indexed field and opens a record', async () => {
    const calls: ApiCall[] = [];
    await render(<ExternalRecords table={customers} />, (call) => {
      calls.push(call);
      const cursor = call.query?.cursor;
      return cursor === 'page2'
        ? {
            data: [
              { key: '[2]', values: { id: 2, nome: 'Bia', ativo: false } },
            ],
            meta: { labels: {} },
          }
        : {
            data: [{ key: '[1]', values: { id: 1, nome: 'Ana', ativo: true } }],
            meta: { nextCursor: 'page2', labels: {} },
          };
    });

    expect(await screen.findByText('Ana')).toBeInTheDocument();
    expect(calls[0]?.path).toBe(
      'visualBuilder/externalData/legacyClientes/records',
    );

    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(await screen.findByText('Bia')).toBeInTheDocument();
    expect(calls.at(-1)?.query?.cursor).toBe('page2');

    // Only indexed fields and the primary key are offered to filter by.
    const filterBy = screen.getByRole('combobox', { name: 'Filter by' });
    expect(
      within(filterBy)
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toEqual(['Id', 'Nome']);
    fireEvent.change(filterBy, { target: { value: 'nome' } });
    fireEvent.change(screen.getByRole('textbox', { name: 'Value' }), {
      target: { value: 'Ana' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Filter' }));
    await waitFor(() =>
      expect(calls.at(-1)?.query).toEqual({
        filter: JSON.stringify([
          { field: 'nome', operator: 'eq', value: 'Ana' },
        ]),
      }),
    );

    fireEvent.click(await screen.findByText('Ana'));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Yes')).toBeInTheDocument();
  });

  it('explains a timeout of the external database', async () => {
    await render(
      <ExternalRecords table={customers} />,
      () =>
        new Response(
          JSON.stringify({
            error: {
              status: 504,
              reason: 'EXTERNAL_QUERY_TIMEOUT',
              domain: 'visualBuilder',
              message: 'Too slow.',
            },
          }),
          { status: 504, headers: { 'content-type': 'application/json' } },
        ),
    );
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'took too long to answer',
    );
  });
});

describe('adding external tables', () => {
  it('chooses a connection and a table, reviews what was inferred and registers the choices', async () => {
    const draft: ExternalTableDraft = {
      connection: 'legacy',
      schema: 'legacy_db',
      tableName: 'Clientes',
      kind: 'table',
      title: 'Clientes',
      primaryKey: ['id'],
      fields: [
        idField,
        field('email', 'Email', {
          suggestions: [{ kind: 'format', format: 'email' }],
        }),
        field('senha', 'Senha', { restricted: true }),
      ],
      gaps: [],
      fingerprint: 'f',
    };
    const posted: unknown[] = [];
    const onAdded = vi.fn();
    await render(
      <ExternalAddDialog onClose={vi.fn()} onAdded={onAdded} />,
      (call) => {
        if (call.path === 'visualBuilder/externalConnections')
          return {
            data: [
              { name: 'legacy', dialect: 'mysql', databaseName: 'legacy_db' },
            ],
          };
        if (call.path === 'visualBuilder/externalConnections/legacy/tables')
          return {
            data: [
              { schema: 'legacy_db', tableName: 'Clientes', kind: 'table' },
            ],
            meta: { truncated: false },
          };
        if (call.path === 'visualBuilder/externalConnections/legacy/inspect')
          return { data: draft };
        if (
          call.path === 'visualBuilder/externalTables' &&
          call.method === 'POST'
        ) {
          posted.push(call.json);
          return Response.json(
            {
              data: [
                {
                  ...draft,
                  name: 'legacyClientes',
                  createdAt: '',
                  updatedAt: '',
                },
              ] satisfies ExternalTableView[],
            },
            { status: 201 },
          );
        }
        return new Response(null, { status: 404 });
      },
    );

    fireEvent.click(await screen.findByRole('radio', { name: /legacy/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    fireEvent.click(await screen.findByRole('checkbox', { name: /Clientes/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));

    // A column named like a password starts restricted.
    expect(
      await screen.findByRole('checkbox', { name: 'Restrict senha' }),
    ).toBeChecked();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Check as E-mail' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add 1 table' }));

    await waitFor(() => expect(onAdded).toHaveBeenCalled());
    expect(posted[0]).toMatchObject({
      connection: 'legacy',
      tables: [
        {
          schema: 'legacy_db',
          tableName: 'Clientes',
          fields: { email: { accept: ['format'] } },
        },
      ],
    });
  });
});

describe('the External tables tab of a role', () => {
  const read = (type: string, id: string): PermissionGrant => ({
    resource: { type, id },
    actions: [{ action: 'read' }],
  });

  it('grants reading a table and a restricted column, and shows what every table grants', async () => {
    const onChange = vi.fn();
    const table: ExternalTableView = {
      name: 'legacyClientes',
      connection: 'legacy',
      schema: 'legacy_db',
      tableName: 'Clientes',
      kind: 'table',
      title: 'Clientes',
      primaryKey: ['id'],
      fields: [idField, field('cpf', 'CPF', { restricted: true })],
      gaps: [],
      fingerprint: 'f',
      createdAt: '',
      updatedAt: '',
    };
    const props = {
      target: 'role' as const,
      editable: true,
      onChange,
      ceiling: null,
    };
    const { rerender } = await render(
      <ExternalRoleTab {...props} value={[]} />,
      () => ({ data: [table] }),
    );

    fireEvent.click(
      await screen.findByRole('checkbox', { name: 'Clientes: View' }),
    );
    expect(onChange).toHaveBeenLastCalledWith(
      [read('visualBuilder.externalTable', 'legacyClientes')],
      expect.any(Function),
    );
    fireEvent.click(
      screen.getByRole('checkbox', { name: 'Clientes · CPF: View' }),
    );
    expect(onChange).toHaveBeenLastCalledWith(
      [read('visualBuilder.externalField', 'legacyClientes.cpf')],
      expect.any(Function),
    );

    rerender(
      <QueryClientProvider client={new QueryClient()}>
        <ExternalRoleTab
          {...props}
          value={[read('visualBuilder.externalTable', '*')]}
        />
      </QueryClientProvider>,
    );
    const inherited = await screen.findByRole('checkbox', {
      name: 'Clientes: View',
    });
    expect(inherited).toBeChecked();
    expect(inherited).toBeDisabled();
  });
});

describe('the settings of an external block', () => {
  it('chooses the columns, and the column that equals a field of the record the page shows', async () => {
    const onChange = vi.fn();
    const table: ExternalTableView = {
      name: 'legacyClientes',
      connection: 'legacy',
      schema: 'erp',
      tableName: 'Clientes',
      kind: 'table',
      title: 'Clientes',
      primaryKey: ['id'],
      fields: [
        idField,
        field('codigo', 'Código', { indexed: true }),
        field('obs', 'Observações'),
      ],
      gaps: [],
      fingerprint: 'f',
      createdAt: '',
      updatedAt: '',
    };
    const page = {
      name: 'customers',
      title: 'Customers',
      fields: [
        { name: 'id', kind: 'system', title: 'ID', required: true },
        { name: 'code', kind: 'text', title: 'Code', required: true },
      ],
    } as unknown as TableView;
    const block = {
      kind: 'external' as const,
      table: 'legacyClientes',
      fields: ['id'],
    };
    await render(
      <BlockSettings
        table={page}
        links={[]}
        block={block}
        invalid={false}
        onChange={onChange}
      />,
      () => ({ data: [table] }),
    );

    const via = await screen.findByRole('combobox', {
      name: 'List only the records whose',
    });
    // Only the primary key and indexed columns can look records up.
    expect(
      within(via)
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toEqual(['Every record', 'Id', 'Código']);
    fireEvent.change(via, { target: { value: 'codigo' } });
    expect(onChange).toHaveBeenLastCalledWith({
      ...block,
      via: 'codigo',
      match: 'id',
    });

    fireEvent.click(screen.getByRole('checkbox', { name: 'Observações' }));
    expect(onChange).toHaveBeenLastCalledWith({
      ...block,
      fields: ['id', 'obs'],
    });
  });
});
