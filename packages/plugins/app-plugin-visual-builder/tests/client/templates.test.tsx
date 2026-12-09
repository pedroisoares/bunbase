import {
  answerApi,
  renderWithApp,
  type ApiCall,
} from '@nocobase/app-testing/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { RecordDialog } from '../../client/components/record-dialog.js';
import { TemplatesPanel } from '../../client/components/templates-panel.js';
import plugin from '../../client/plugin.js';
import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import type { DataTableView } from '../../shared/data.js';
import type { TemplateView } from '../../shared/templates.js';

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
    { name: 'hours', kind: 'integer', title: 'Hours', required: false },
  ],
};

const printer: TemplateView = {
  name: 'printer',
  title: 'Printer down',
  table: 'tickets',
  values: { summary: 'The printer is down', hours: 2 },
  createdAt: '2026-12-09T10:00:00.000Z',
  updatedAt: '2026-12-09T10:00:00.000Z',
};

describe('record templates', () => {
  it('fills a new record in from the template chosen', async () => {
    const calls: ApiCall[] = [];
    await renderWithApp(
      <QueryClientProvider client={new QueryClient()}>
        <RecordDialog table={table} onClose={() => undefined} />
      </QueryClientProvider>,
      {
        plugins: [plugin()],
        namespace: VISUAL_BUILDER_PACKAGE,
        fetch: answerApi((call) => {
          calls.push(call);
          if (call.path === 'visualBuilder/data/tickets/templates')
            return { data: [printer], meta: { total: 1 } };
          if (
            call.path === 'visualBuilder/data/tickets/records' &&
            call.method === 'POST'
          )
            return { data: { id: 1, ...(call.json as object) } };
          throw new Error(`Unexpected ${call.method} ${call.path}`);
        }),
      },
    );

    fireEvent.change(await screen.findByLabelText('Start from template'), {
      target: { value: 'printer' },
    });
    expect((screen.getByLabelText(/^Summary/u) as HTMLInputElement).value).toBe(
      'The printer is down',
    );
    fireEvent.change(screen.getByLabelText('Code'), {
      target: { value: 'P-1' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(calls.some((call) => call.method === 'POST')).toBe(true),
    );
    expect(calls.find((call) => call.method === 'POST')?.json).toEqual({
      values: { summary: 'The printer is down', code: 'P-1', hours: 2 },
    });
  });

  it('saves a template with the fields ticked, never a unique one', async () => {
    const calls: ApiCall[] = [];
    await renderWithApp(
      <QueryClientProvider client={new QueryClient()}>
        <TemplatesPanel table={table} />
      </QueryClientProvider>,
      {
        plugins: [plugin()],
        namespace: VISUAL_BUILDER_PACKAGE,
        fetch: answerApi((call) => {
          calls.push(call);
          if (call.path === 'visualBuilder/templates' && call.method === 'GET')
            return { data: [], meta: { total: 0 } };
          if (call.path === 'visualBuilder/templates' && call.method === 'POST')
            return { data: printer };
          throw new Error(`Unexpected ${call.method} ${call.path}`);
        }),
      },
    );

    expect(await screen.findByText('No templates yet.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'New template' }));
    expect(screen.queryByLabelText('Fill in «Code»')).toBeNull();
    fireEvent.change(screen.getByLabelText('Title'), {
      target: { value: 'Printer down' },
    });
    fireEvent.click(screen.getByLabelText('Fill in «Hours»'));
    fireEvent.change(screen.getByLabelText('Hours'), {
      target: { value: '2' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(calls.find((call) => call.method === 'POST')?.json).toEqual({
        name: 'printerDown',
        title: 'Printer down',
        table: 'tickets',
        values: { hours: 2 },
      }),
    );
  });
});
