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

async function renderTab(value: readonly PermissionGrant[]) {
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

    const inherited = screen.getByRole('checkbox', {
      name: 'Loan requests: View',
    });
    expect(inherited).toBeChecked();
    expect(inherited).toBeDisabled();
    expect(screen.getByText('oldTable (deleted table)')).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('checkbox', { name: 'oldTable (deleted table): View' }),
    );
    expect(onChange).toHaveBeenLastCalledWith(
      [table('*', 'read')],
      expect.any(Function),
    );
  });
});
