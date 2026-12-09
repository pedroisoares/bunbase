import {
  answerApi,
  renderWithApp,
  type ApiCall,
} from '@nocobase/app-testing/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { TrashDialog } from '../../client/components/trash-dialog.js';
import plugin from '../../client/plugin.js';
import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import type { DataTableView, TrashEntry } from '../../shared/data.js';

const table: DataTableView = {
  name: 'tickets',
  collection: 'bbTickets',
  tableName: 'bb_tickets',
  title: 'Tickets',
  permissions: { create: true, update: true, delete: true },
  fields: [
    { name: 'id', kind: 'system', title: 'ID', required: true },
    { name: 'summary', kind: 'text', title: 'Summary', required: true },
    { name: 'hours', kind: 'integer', title: 'Hours', required: false },
  ],
};

describe('the trash', () => {
  it('lists the deleted records and restores one', async () => {
    const calls: ApiCall[] = [];
    let entries: TrashEntry[] = [
      {
        recordId: 7,
        deletedAt: '2026-12-09T10:00:00.000Z',
        actor: { id: 'u-ana', name: 'Ana' },
        values: { summary: 'Printer', hours: 2 },
      },
    ];
    await renderWithApp(
      <QueryClientProvider client={new QueryClient()}>
        <TrashDialog table={table} onClose={() => undefined} />
      </QueryClientProvider>,
      {
        plugins: [plugin()],
        namespace: VISUAL_BUILDER_PACKAGE,
        fetch: answerApi((call) => {
          calls.push(call);
          if (call.path === 'visualBuilder/data/tickets/trash')
            return {
              data: entries,
              meta: { page: 1, pageSize: 20, total: entries.length },
            };
          if (
            call.path === 'visualBuilder/data/tickets/trash/7/restore' &&
            call.method === 'POST'
          ) {
            entries = [];
            return { data: { id: 7, summary: 'Printer', hours: 2 } };
          }
          throw new Error(`Unexpected ${call.method} ${call.path}`);
        }),
      },
    );

    expect(await screen.findByText('Printer')).toBeTruthy();
    expect(screen.getByText(/Deleted by Ana/u)).toBeTruthy();
    expect(screen.getByText('Hours: 2')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Restore' }));
    await waitFor(() =>
      expect(
        calls.some(
          (call) =>
            call.method === 'POST' &&
            call.path === 'visualBuilder/data/tickets/trash/7/restore',
        ),
      ).toBe(true),
    );
    expect(await screen.findByText('The trash is empty.')).toBeTruthy();
  });
});
