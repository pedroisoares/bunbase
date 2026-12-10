import {
  answerApi,
  renderWithApp,
  type ApiCall,
} from '@nocobase/app-testing/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';

import { PublicFormsPanel } from '../../client/components/public-forms-panel.js';
import PublicFormPage from '../../client/pages/public-form-page.js';
import plugin from '../../client/plugin.js';
import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import {
  answers,
  type FormSubmission,
  type OpenPublicForm,
} from '../../shared/public-forms.js';
import type { TableView } from '../../shared/tables.js';

const table: TableView = {
  name: 'tickets',
  collection: 'bbTickets',
  tableName: 'bb_tickets',
  title: 'Tickets',
  fields: [
    { name: 'id', kind: 'system', title: 'ID', required: true },
    { name: 'summary', kind: 'text', title: 'Summary', required: true },
    { name: 'hours', kind: 'integer', title: 'Hours', required: false },
    {
      name: 'secret',
      kind: 'text',
      title: 'Secret',
      required: false,
      restricted: true,
    },
    { name: 'owner', kind: 'user', title: 'Owner', required: false },
  ],
};

const open = (salt: string): OpenPublicForm => ({
  name: 'support',
  title: 'Support',
  description: 'Tell us what happened.',
  fields: table.fields.filter(({ name }) =>
    ['summary', 'hours'].includes(name),
  ),
  challenge: {
    salt,
    difficulty: 4,
    expires: Date.now() + 60_000,
    signature: 'f'.repeat(64),
  },
});

describe('a public form', () => {
  it('lets someone who manages tables create one from the fields a visitor may fill in', async () => {
    const calls: ApiCall[] = [];
    await renderWithApp(
      <QueryClientProvider client={new QueryClient()}>
        <PublicFormsPanel table={table} />
      </QueryClientProvider>,
      {
        plugins: [plugin()],
        namespace: VISUAL_BUILDER_PACKAGE,
        fetch: answerApi((call) => {
          calls.push(call);
          if (
            call.path === 'visualBuilder/publicForms' &&
            call.method === 'GET'
          )
            return { data: [], meta: { total: 0 } };
          if (
            call.path === 'visualBuilder/publicForms' &&
            call.method === 'POST'
          )
            return { data: { ...(call.json as object), submissions: 0 } };
          throw new Error(`Unexpected ${call.method} ${call.path}`);
        }),
      },
    );

    expect(await screen.findByText('No public forms yet.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'New public form' }));
    expect(screen.getByLabelText(/^Summary/u)).toHaveProperty('disabled', true);
    expect(screen.queryByLabelText('Secret')).toBeNull();
    expect(screen.queryByLabelText('Owner')).toBeNull();
    fireEvent.change(screen.getByLabelText('Title'), {
      target: { value: 'Support request' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(calls.some((call) => call.method === 'POST')).toBe(true),
    );
    expect(calls.find((call) => call.method === 'POST')?.json).toEqual({
      name: 'supportRequest',
      title: 'Support request',
      description: '',
      table: 'tickets',
      fields: ['summary', 'hours'],
      message: '',
      enabled: true,
      hourlyLimit: 5,
      dailyLimit: 200,
    });
  });

  it('is filled in without signing in, with the challenge answered, and thanks the visitor', async () => {
    const sent: FormSubmission[] = [];
    await renderWithApp(
      <QueryClientProvider client={new QueryClient()}>
        <Routes>
          <Route path='/forms/:form' element={<PublicFormPage />} />
        </Routes>
      </QueryClientProvider>,
      {
        plugins: [plugin()],
        namespace: VISUAL_BUILDER_PACKAGE,
        route: '/forms/support',
        fetch: answerApi((call) => {
          if (call.path === 'visualBuilder/forms/support')
            return { data: open('a'.repeat(32)) };
          if (call.path === 'visualBuilder/forms/support/submit') {
            sent.push(call.json as FormSubmission);
            return { data: { message: 'We will call you back.' } };
          }
          throw new Error(`Unexpected ${call.method} ${call.path}`);
        }),
      },
    );

    expect(await screen.findByText('Tell us what happened.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(
      await screen.findByText('Fill in the highlighted fields.'),
    ).toBeTruthy();
    fireEvent.change(screen.getByLabelText(/^Summary/u), {
      target: { value: 'The printer is down' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(await screen.findByText('We will call you back.')).toBeTruthy();
    expect(sent).toHaveLength(1);
    expect(sent[0]?.values).toEqual({
      summary: 'The printer is down',
      hours: null,
    });
    expect(sent[0]).not.toHaveProperty('website');
    expect(await answers(sent[0]!.challenge, sent[0]!.nonce)).toBe(true);
  });

  it('says a closed form is not available', async () => {
    await renderWithApp(
      <QueryClientProvider client={new QueryClient()}>
        <Routes>
          <Route path='/forms/:form' element={<PublicFormPage />} />
        </Routes>
      </QueryClientProvider>,
      {
        plugins: [plugin()],
        namespace: VISUAL_BUILDER_PACKAGE,
        route: '/forms/closed',
        fetch: answerApi(() =>
          Response.json(
            { error: { reason: 'FORM_NOT_FOUND', message: 'No form.' } },
            { status: 404 },
          ),
        ),
      },
    );
    expect(await screen.findByText('This form is not available.')).toBeTruthy();
  });
});
