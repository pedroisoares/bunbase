import type { PermissionGrant } from '@nocobase/app-plugin-authorization/client';
import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import plugin from '../../client/plugin.js';
import RoleTablesTab from '../../client/components/role-tables-tab.js';
import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';

const table = (id: string, ...actions: string[]): PermissionGrant => ({
  resource: { type: 'visualBuilder.table', id },
  actions: actions.map((action) => ({ action })),
});

async function renderTab(
  value: readonly PermissionGrant[],
  restricted?: readonly { name: string; title: string }[],
) {
  const onChange = vi.fn();
  await renderWithApp(
    <QueryClientProvider client={new QueryClient()}>
      <RoleTablesTab
        target='role'
        editable
        value={value}
        onChange={onChange}
        ceiling={null}
      />
    </QueryClientProvider>,
    {
      plugins: [plugin()],
      namespace: VISUAL_BUILDER_PACKAGE,
      fetch: answerApi(() => ({
        data: [
          {
            name: 'loanRequests',
            collection: 'bbLoanRequests',
            tableName: 'bb_loan_requests',
            title: 'Loan requests',
            ...(restricted ? { restricted } : {}),
          },
        ],
        meta: { total: 1 },
      })),
    },
  );
  await screen.findByText('Loan requests');
  return { onChange };
}

describe('the Builder tables tab of a role', () => {
  it('grants an action on one table, reading included', async () => {
    const { onChange } = await renderTab([]);

    fireEvent.click(
      screen.getByRole('checkbox', { name: 'Loan requests: Create' }),
    );
    expect(onChange).toHaveBeenLastCalledWith(
      [table('loanRequests', 'read', 'create')],
      expect.any(Function),
    );
  });

  it('shows what every table grants, and keeps a grant on a deleted table clearable', async () => {
    const { onChange } = await renderTab([
      table('*', 'read'),
      table('oldTable', 'read', 'update'),
    ]);

    const inherited = screen.getByRole('combobox', {
      name: 'Loan requests: View',
    });
    expect(inherited).toHaveValue('all');
    expect(inherited).toBeDisabled();
    expect(screen.getByText('oldTable (deleted table)')).toBeInTheDocument();

    fireEvent.change(
      screen.getByRole('combobox', { name: 'oldTable (deleted table): View' }),
      { target: { value: 'none' } },
    );
    expect(onChange).toHaveBeenLastCalledWith(
      [table('*', 'read')],
      expect.any(Function),
    );
  });

  it('lets a role change only the records its people created, reading them included', async () => {
    const { onChange } = await renderTab([]);

    fireEvent.change(
      screen.getByRole('combobox', { name: 'Loan requests: Edit' }),
      { target: { value: 'own' } },
    );
    expect(onChange).toHaveBeenLastCalledWith(
      [table('loanRequests', 'readOwn', 'updateOwn')],
      expect.any(Function),
    );
  });

  it('grants the restricted fields apart, changing one including reading it', async () => {
    const { onChange } = await renderTab(
      [table('loanRequests', 'read')],
      [{ name: 'salary', title: 'Salary' }],
    );

    fireEvent.click(
      screen.getByRole('checkbox', { name: 'Loan requests · Salary: Edit' }),
    );
    expect(onChange).toHaveBeenLastCalledWith(
      [
        table('loanRequests', 'read'),
        {
          resource: { type: 'visualBuilder.field', id: 'loanRequests.salary' },
          actions: [{ action: 'read' }, { action: 'update' }],
        },
      ],
      expect.any(Function),
    );
  });
});
