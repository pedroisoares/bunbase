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
import PageEditorPage from '../../client/pages/page-editor.js';
import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import type { PageView } from '../../shared/pages.js';
import type { TableView } from '../../shared/tables.js';

const loans: TableView = {
  name: 'loanRequests',
  collection: 'bbLoanRequests',
  tableName: 'bb_loan_requests',
  title: 'Loan requests',
  fields: [
    { name: 'id', kind: 'system', title: 'ID', required: true },
    { name: 'borrower', kind: 'text', title: 'Borrower', required: true },
    { name: 'notes', kind: 'longText', title: 'Notes', required: false },
    { name: 'createdAt', kind: 'system', title: 'Created', required: false },
    { name: 'updatedAt', kind: 'system', title: 'Updated', required: false },
  ],
};

const desk: PageView = {
  name: 'loanDesk',
  title: 'Loan desk',
  table: 'loanRequests',
  blocks: [
    // `gone` was a field the table no longer has: the editor drops it.
    { kind: 'table', fields: ['borrower', 'gone'] },
    { kind: 'form', fields: ['borrower', 'notes'] },
  ],
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
};

async function renderEditor() {
  const calls: ApiCall[] = [];
  await renderWithApp(
    <QueryClientProvider client={new QueryClient()}>
      <Routes>
        <Route
          path='/visual-builder/pages/:page'
          element={<PageEditorPage />}
        />
      </Routes>
    </QueryClientProvider>,
    {
      plugins: [plugin()],
      namespace: VISUAL_BUILDER_PACKAGE,
      route: '/visual-builder/pages/loanDesk',
      fetch: answerApi((call) => {
        calls.push(call);
        if (call.path === 'visualBuilder/pages/loanDesk')
          return call.method === 'PATCH'
            ? { data: { ...desk, ...(call.json as object) } }
            : { data: desk };
        if (call.path === 'visualBuilder/tables/loanRequests')
          return { data: loans };
        throw new Error(`Unexpected ${call.method} ${call.path}`);
      }),
    },
  );
  await screen.findByRole('heading', { level: 1, name: 'Loan desk' });
  return { calls };
}

describe('the page editor', () => {
  it('adds, changes and orders blocks, and saves them', async () => {
    const { calls } = await renderEditor();
    const form = screen.getByRole('listitem', { name: 'Block 2: Form' });
    // A form keeps every required field.
    expect(
      within(form).getByRole('checkbox', { name: /Borrower/ }),
    ).toBeDisabled();
    expect(
      within(form).queryByRole('checkbox', { name: 'Updated' }),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Details' }));
    const details = screen.getByRole('listitem', { name: 'Block 3: Details' });
    fireEvent.click(within(details).getByRole('checkbox', { name: 'ID' }));
    // A field turned on joins the end, and the arrows move it to where it should show.
    for (let step = 0; step < 3; step++)
      fireEvent.click(
        within(details).getByRole('button', { name: 'Move ID up' }),
      );
    expect(
      within(details).getByRole('button', { name: 'Move ID up' }),
    ).toBeDisabled();
    fireEvent.click(
      screen.getByRole('button', { name: 'Move the Details block up' }),
    );
    expect(
      screen.getByRole('listitem', { name: 'Block 2: Details' }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(calls.find((call) => call.method === 'PATCH')?.json).toEqual({
        title: 'Loan desk',
        description: null,
        blocks: [
          { kind: 'table', fields: ['borrower'] },
          { kind: 'details', fields: ['id', 'borrower', 'notes', 'updatedAt'] },
          { kind: 'form', fields: ['borrower', 'notes'] },
        ],
      }),
    );
  });

  it('will not save a block without fields', async () => {
    await renderEditor();
    const table = screen.getByRole('listitem', { name: 'Block 1: Table' });
    fireEvent.click(within(table).getByRole('checkbox', { name: 'Borrower' }));
    expect(within(table).getByRole('alert')).toHaveTextContent(
      'Choose at least one field.',
    );
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
  });

  it('lists only the records that meet the conditions a table block is given', async () => {
    const { calls } = await renderEditor();
    const table = screen.getByRole('listitem', { name: 'Block 1: Table' });
    const filter = within(table).getByRole('group', {
      name: 'Show only the records that',
    });
    fireEvent.click(
      within(filter).getByRole('button', { name: 'Add condition' }),
    );
    fireEvent.change(within(filter).getByLabelText('Field'), {
      target: { value: 'borrower' },
    });
    fireEvent.change(within(filter).getByLabelText('Value'), {
      target: { value: 'Ana' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(
        (
          calls.find((call) => call.method === 'PATCH')?.json as {
            blocks: unknown[];
          }
        ).blocks[0],
      ).toEqual({
        kind: 'table',
        fields: ['borrower'],
        filter: [{ field: 'borrower', op: 'contains', value: 'Ana' }],
      }),
    );
  });
});
