import {
  answerApi,
  renderWithApp,
  type ApiCall,
} from '@nocobase/app-testing/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import plugin from '../../client/plugin.js';
import { RecordDialog } from '../../client/components/record-dialog.js';
import { RuleActions } from '../../client/components/rule-actions.js';
import { EditDialog } from '../../client/components/table-dialogs.js';
import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import type { BuilderRecord } from '../../shared/data.js';
import type { TableView } from '../../shared/tables.js';

const system = (name: string) =>
  ({ name, kind: 'system', title: name, required: false }) as const;

const tickets: TableView = {
  name: 'tickets',
  collection: 'bbTickets',
  tableName: 'bb_tickets',
  title: 'Tickets',
  fields: [
    system('id'),
    { name: 'summary', kind: 'text', title: 'Summary', required: true },
    {
      name: 'status',
      kind: 'choice',
      title: 'Status',
      required: false,
      choices: ['Open', 'Waiting', 'Closed'],
      transitions: { Open: ['Closed'], Waiting: ['Open'] },
    },
    {
      name: 'solution',
      kind: 'longText',
      title: 'Solution',
      required: false,
      requiredWhen: { field: 'status', equals: 'Closed' },
    },
    system('createdAt'),
    system('updatedAt'),
  ],
};

const ticket = {
  id: 4,
  summary: 'No network',
  status: 'Open',
  solution: null,
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
} as BuilderRecord;

async function render(element: React.ReactElement) {
  const calls: ApiCall[] = [];
  await renderWithApp(
    <QueryClientProvider client={new QueryClient()}>
      {element}
    </QueryClientProvider>,
    {
      plugins: [plugin()],
      namespace: VISUAL_BUILDER_PACKAGE,
      fetch: answerApi((call) => {
        calls.push(call);
        if (call.path === 'visualBuilder/data/tickets/records/4')
          return {
            data: { ...ticket, ...(call.json as { values: object }).values },
          };
        if (call.path === 'visualBuilder/tables/tickets/fields/status')
          return { data: tickets };
        if (call.path === 'visualBuilder/tables/tickets/fields/solution')
          return (call.json as { title?: string }).title === 'Refused'
            ? Response.json(
                {
                  error: {
                    status: 'INVALID_ARGUMENT',
                    reason: 'INVALID_INPUT',
                    domain: 'visualBuilder',
                    message:
                      'The field’s states or condition do not fit the table.',
                    fieldViolations: [
                      { field: 'requiredWhen.equals', description: 'x' },
                    ],
                  },
                },
                { status: 400 },
              )
            : Response.json(
                {
                  error: {
                    status: 'INTERNAL',
                    reason: 'INTERNAL_ERROR',
                    domain: 'app',
                    message: 'Internal server error.',
                    requestId: 'req-42',
                  },
                },
                { status: 500 },
              );
        throw new Error(`Unexpected ${call.method} ${call.path}`);
      }),
    },
  );
  return calls;
}

describe('states and conditional requirements', () => {
  it('offers only the changes a record’s state allows, and requires a field while the record meets its condition', async () => {
    const calls = await render(
      <RecordDialog
        table={tickets}
        record={ticket}
        onClose={() => undefined}
      />,
    );
    const dialog = await screen.findByRole('dialog');
    const status = within(dialog).getByLabelText('Status');
    expect(
      within(status)
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toEqual(['— None —', 'Open', 'Closed']);
    expect(within(dialog).getByLabelText('Solution')).not.toBeRequired();

    fireEvent.change(status, { target: { value: 'Closed' } });
    expect(within(dialog).getByLabelText(/Solution/)).toHaveAttribute(
      'aria-required',
      'true',
    );
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Solution',
    );
    expect(calls).toEqual([]);

    fireEvent.change(within(dialog).getByLabelText(/Solution/), {
      target: { value: 'Cable replaced' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(calls.at(-1)?.json).toEqual({
        values: {
          summary: 'No network',
          status: 'Closed',
          solution: 'Cable replaced',
        },
      }),
    );
  });

  it('edits the states of a choice field as a grid of allowed changes', async () => {
    const calls = await render(
      <EditDialog
        table={tickets}
        field={tickets.fields[2]!}
        onClose={() => undefined}
      />,
    );
    const dialog = await screen.findByRole('dialog');
    expect(
      within(dialog).getByLabelText('Limit the changes between choices'),
    ).toBeChecked();
    expect(
      within(dialog).getByLabelText('Allow from Open to Closed'),
    ).toBeChecked();
    expect(
      within(dialog).getByRole('rowheader', { name: /Closed/ }),
    ).toHaveTextContent('Closed (final)');
    fireEvent.click(within(dialog).getByLabelText('Allow from Closed to Open'));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(calls.at(-1)?.json).toMatchObject({
        transitions: {
          Open: ['Closed'],
          Waiting: ['Open'],
          Closed: ['Open'],
        },
      }),
    );
  });

  it('says what failed when saving a field does not work', async () => {
    await render(
      <EditDialog
        table={tickets}
        field={tickets.fields[3]!}
        onClose={() => undefined}
      />,
    );
    const dialog = await screen.findByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    const alert = await within(dialog).findByRole('alert');
    expect(alert).toHaveTextContent('Something went wrong. Try again.');
    expect(alert).toHaveTextContent(
      'The server failed unexpectedly (HTTP 500).',
    );
    expect(alert).toHaveTextContent('req-42');

    fireEvent.change(within(dialog).getByDisplayValue('Solution'), {
      target: { value: 'Refused' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(within(dialog).getByRole('alert')).toHaveTextContent(
        'The condition’s value does not fit the field it compares',
      ),
    );
  });
});

describe('rule actions', () => {
  it('says which placeholder of an action names no field', async () => {
    const history: TableView = {
      name: 'history',
      collection: 'bbHistory',
      tableName: 'bb_history',
      title: 'History',
      fields: [
        { name: 'note', kind: 'text', title: 'Note', required: false },
        {
          name: 'ticket',
          kind: 'link',
          title: 'Ticket',
          required: false,
          target: 'tickets',
        },
      ],
    };
    await render(
      <RuleActions
        table={history}
        event='created'
        tables={[]}
        tableOf={(name) => (name === 'tickets' ? tickets : undefined)}
        actions={[
          {
            type: 'set',
            field: 'note',
            to: {
              source: 'template',
              input: '',
              template: '{{item.summary}} {{ticket.summary}} {{ticket.nope}}',
              field: '',
            },
          },
        ]}
        onChange={() => undefined}
      />,
    );
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(
      '{{item.summary}}: «History» has no link field named “item”.',
    );
    expect(alert).toHaveTextContent(
      '{{ticket.nope}}: «Tickets», which «Ticket» links to, has no field named “nope”.',
    );
    expect(alert).not.toHaveTextContent('{{ticket.summary}}');
  });
});
