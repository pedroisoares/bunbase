import {
  answerApi,
  renderWithApp,
  type ApiCall,
} from '@nocobase/app-testing/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { WebhooksPanel } from '../../client/components/webhooks-panel.js';
import plugin from '../../client/plugin.js';
import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import type { TableView } from '../../shared/tables.js';
import type { WebhookView } from '../../shared/webhooks.js';

const table: TableView = {
  name: 'tickets',
  collection: 'bbTickets',
  tableName: 'bb_tickets',
  title: 'Tickets',
  fields: [
    { name: 'id', kind: 'system', title: 'ID', required: true },
    { name: 'summary', kind: 'text', title: 'Summary', required: true },
  ],
};

const hook: WebhookView = {
  name: 'toChat',
  title: 'To chat',
  table: 'tickets',
  events: ['created'],
  url: 'https://hooks.example.com/in',
  enabled: true,
  secret: 'a'.repeat(64),
  createdAt: '2026-12-01T12:00:00.000Z',
  updatedAt: '2026-12-01T12:00:00.000Z',
};

async function renderPanel(answer: (call: ApiCall) => unknown) {
  const calls: ApiCall[] = [];
  await renderWithApp(
    <QueryClientProvider client={new QueryClient()}>
      <WebhooksPanel table={table} />
    </QueryClientProvider>,
    {
      plugins: [plugin()],
      namespace: VISUAL_BUILDER_PACKAGE,
      fetch: answerApi((call) => {
        calls.push(call);
        return answer(call);
      }),
    },
  );
  return calls;
}

describe('webhooks', () => {
  it('creates a webhook, and says why an address inside the network is refused', async () => {
    let refuse = true;
    const calls = await renderPanel((call) => {
      if (call.path === 'visualBuilder/webhooks' && call.method === 'GET')
        return { data: [], meta: { total: 0 } };
      if (call.path === 'visualBuilder/webhooks' && call.method === 'POST')
        return refuse
          ? Response.json(
              {
                error: {
                  reason: 'INVALID_INPUT',
                  message: 'Refused.',
                  fieldViolations: [{ field: 'url', description: 'Private.' }],
                },
              },
              { status: 400 },
            )
          : { data: { ...hook, ...(call.json as object) } };
      throw new Error(`Unexpected ${call.method} ${call.path}`);
    });

    expect(await screen.findByText('No webhooks yet.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'New webhook' }));
    fireEvent.change(screen.getByLabelText('Title'), {
      target: { value: 'To chat' },
    });
    fireEvent.change(screen.getByLabelText('Address'), {
      target: { value: 'https://10.0.0.5/in' },
    });
    fireEvent.click(screen.getByLabelText('Record deleted'));
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(
      await screen.findByText(/an address on the server itself/u),
    ).toBeTruthy();
    expect(calls.find((call) => call.method === 'POST')?.json).toEqual({
      name: 'toChat',
      title: 'To chat',
      table: 'tickets',
      url: 'https://10.0.0.5/in',
      events: ['created', 'updated'],
      enabled: true,
    });
    refuse = false;
    fireEvent.change(screen.getByLabelText('Address'), {
      target: { value: 'https://hooks.example.com/in' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(calls.filter((call) => call.method === 'POST')).toHaveLength(2),
    );
  });

  it('sends a test and shows the last deliveries', async () => {
    await renderPanel((call) => {
      if (call.path === 'visualBuilder/webhooks')
        return { data: [hook], meta: { total: 1 } };
      if (call.path === 'visualBuilder/webhooks/toChat/ping')
        return {
          data: {
            id: 3,
            event: 'ping',
            status: 204,
            duration: 42,
            at: '2026-12-01T12:00:00.000Z',
          },
        };
      if (call.path === 'visualBuilder/webhooks/toChat/deliveries')
        return {
          data: [
            {
              id: 2,
              event: 'created',
              recordId: 7,
              error: '"x" resolves to 127.0.0.1',
              duration: 3,
              at: '2026-12-01T11:00:00.000Z',
            },
          ],
          meta: { total: 1 },
        };
      throw new Error(`Unexpected ${call.method} ${call.path}`);
    });

    fireEvent.click(
      await screen.findByRole('button', { name: 'Send a test to «To chat»' }),
    );
    expect(await screen.findByText('Delivered (204)')).toBeTruthy();
    fireEvent.click(
      screen.getByRole('button', { name: 'Last deliveries of «To chat»' }),
    );
    expect(await screen.findByText('Not reached')).toBeTruthy();
    expect(screen.getByText('"x" resolves to 127.0.0.1')).toBeTruthy();
  });
});
