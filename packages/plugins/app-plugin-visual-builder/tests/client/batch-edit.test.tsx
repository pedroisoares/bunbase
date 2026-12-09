import {
  answerApi,
  renderWithApp,
  type ApiCall,
} from '@nocobase/app-testing/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { BatchEditDialog } from '../../client/components/batch-edit-dialog.js';
import { batchFields } from '../../client/lib/record-values.js';
import plugin from '../../client/plugin.js';
import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import type { DataTableView } from '../../shared/data.js';

const table: DataTableView = {
  name: 'tickets',
  collection: 'bbTickets',
  tableName: 'bb_tickets',
  title: 'Tickets',
  permissions: { create: true, update: true, delete: true },
  fields: [
    { name: 'id', kind: 'system', title: 'ID', required: true },
    { name: 'summary', kind: 'text', title: 'Summary', required: true },
    {
      name: 'code',
      kind: 'text',
      title: 'Code',
      required: false,
      unique: true,
    },
    {
      name: 'number',
      kind: 'text',
      title: 'Number',
      required: false,
      unique: true,
      sequence: { prefix: 'T-', digits: 4, yearly: false, timeZone: 'UTC' },
    },
    {
      name: 'secret',
      kind: 'text',
      title: 'Secret',
      required: false,
      readOnly: true,
    },
    { name: 'hours', kind: 'integer', title: 'Hours', required: false },
    { name: 'files', kind: 'attachment', title: 'Files', required: false },
  ],
};

describe('batch editing', () => {
  it('offers only the fields several records may take at once', () => {
    expect(batchFields(table.fields, 2).map(({ name }) => name)).toEqual([
      'summary',
      'hours',
    ]);
    // A unique field may be given to a single record.
    expect(batchFields(table.fields, 1).map(({ name }) => name)).toEqual([
      'summary',
      'code',
      'hours',
    ]);
  });

  it('sends the ticked fields and lists the records that refused them', async () => {
    const calls: ApiCall[] = [];
    const updated: number[][] = [];
    await renderWithApp(
      <QueryClientProvider client={new QueryClient()}>
        <BatchEditDialog
          table={table}
          ids={[1, 2]}
          onClose={() => undefined}
          onUpdated={(ids) => updated.push([...ids])}
        />
      </QueryClientProvider>,
      {
        plugins: [plugin()],
        namespace: VISUAL_BUILDER_PACKAGE,
        fetch: answerApi((call) => {
          calls.push(call);
          if (
            call.path === 'visualBuilder/data/tickets/records/batchUpdate' &&
            call.method === 'POST'
          )
            return {
              data: {
                updated: [1],
                failed: [
                  {
                    id: 2,
                    reason: 'NOT_RECORD_OWNER',
                    message: 'Not yours.',
                  },
                ],
              },
            };
          throw new Error(`Unexpected ${call.method} ${call.path}`);
        }),
      },
    );

    expect(await screen.findByText('Edit 2 records')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Apply to 2 records' }));
    expect(
      await screen.findByText('Tick at least one field to change.'),
    ).toBeTruthy();
    fireEvent.click(screen.getByLabelText('Change «Hours»'));
    fireEvent.change(screen.getByLabelText('Hours'), {
      target: { value: '5' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Apply to 2 records' }));
    await waitFor(() => expect(calls).toHaveLength(1));
    expect(calls[0]?.json).toEqual({ ids: [1, 2], values: { hours: 5 } });
    expect(await screen.findByText('1 record changed.')).toBeTruthy();
    expect(screen.getByText('1 record was not changed:')).toBeTruthy();
    expect(
      screen.getByText('You may change only the records you created.'),
    ).toBeTruthy();
    expect(updated).toEqual([[1]]);
  });
});
