import {
  answerApi,
  renderWithApp,
  type ApiCall,
} from '@nocobase/app-testing/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ExternalSourcesPanel } from '../../client/components/external-sources-panel.js';
import plugin from '../../client/plugin.js';
import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import type {
  ExternalSourcesState,
  ExternalSourceView,
} from '../../shared/external.js';

const configured: ExternalSourceView = {
  name: 'legacy',
  origin: 'config',
  dialect: 'mysql',
  database: 'erp',
  writable: false,
};

const screenSource: ExternalSourceView = {
  name: 'crm',
  origin: 'screen',
  title: 'CRM',
  dialect: 'postgres',
  host: 'db1.crm.internal',
  port: 5432,
  database: 'crm',
  username: 'reader',
  ssl: true,
  writable: false,
};

const enabled: ExternalSourcesState = {
  enabled: true,
  hosts: ['*.crm.internal'],
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });

function render(handler: (call: ApiCall) => unknown) {
  return renderWithApp(
    <QueryClientProvider client={new QueryClient()}>
      <ExternalSourcesPanel />
    </QueryClientProvider>,
    {
      plugins: [plugin()],
      namespace: VISUAL_BUILDER_PACKAGE,
      fetch: answerApi(handler),
    },
  );
}

const list =
  (sources: readonly ExternalSourceView[], state: ExternalSourcesState) =>
  () => ({
    data: sources,
    meta: { total: sources.length, ...state },
  });

describe('the external connections', () => {
  it('explain why none can be registered until the configuration lists the servers', async () => {
    await render(
      list([configured], { enabled: false, reason: 'noHosts', hosts: [] }),
    );
    expect(
      await screen.findByText(/visualBuilder\.externalHosts/),
    ).toBeInTheDocument();
    expect(screen.getByText('Configuration file')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'New connection' }),
    ).toBeDisabled();
    // A connection of the configuration file is changed there, not here.
    expect(
      screen.queryByRole('button', { name: 'Edit legacy' }),
    ).not.toBeInTheDocument();
  });

  it('are tested, and allowed to write only after the critical action is acknowledged', async () => {
    const calls: ApiCall[] = [];
    await render((call) => {
      calls.push(call);
      if (call.path === 'visualBuilder/externalSources/test')
        return new Response(null, { status: 204 });
      if (call.method === 'POST')
        return json({ data: { ...screenSource, name: 'erp' } }, 201);
      return list([configured], enabled)();
    });
    fireEvent.click(
      await screen.findByRole('button', { name: 'New connection' }),
    );
    const dialog = await screen.findByRole('dialog');
    const field = (name: string, value: string) =>
      fireEvent.change(within(dialog).getByLabelText(new RegExp(`^${name}`)), {
        target: { value },
      });
    field('Name', 'erp');
    field('Server', 'db1.crm.internal');
    field('Database name', 'erp');
    field('User', 'reader');
    field('Password', 's3cret');
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Test connection' }),
    );
    expect(
      await within(dialog).findByText('The database answered.'),
    ).toBeInTheDocument();
    expect(calls.at(-1)?.json).toMatchObject({
      name: 'erp',
      dialect: 'mysql',
      host: 'db1.crm.internal',
      password: 's3cret',
      writable: false,
    });

    fireEvent.click(
      within(dialog).getByRole('checkbox', {
        name: /Allow writing to its tables/,
      }),
    );
    const alert = await screen.findByRole('dialog', {
      name: 'Allow writing through erp?',
    });
    const allow = within(alert).getByRole('button', { name: 'Allow writing' });
    expect(allow).toBeDisabled();
    fireEvent.click(within(alert).getByRole('checkbox'));
    fireEvent.click(allow);
    await waitFor(() =>
      expect(
        within(dialog).getByRole('checkbox', {
          name: /Allow writing to its tables/,
        }),
      ).toBeChecked(),
    );

    fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(
        calls.find(
          (call) =>
            call.method === 'POST' &&
            call.path === 'visualBuilder/externalSources',
        )?.json,
      ).toMatchObject({ name: 'erp', writable: true }),
    );
  });

  it('show what the database said when it cannot be reached', async () => {
    await render((call) =>
      call.path === 'visualBuilder/externalSources/test'
        ? json(
            {
              error: {
                status: 400,
                reason: 'EXTERNAL_SOURCE_UNREACHABLE',
                domain: 'visualBuilder',
                message:
                  'The database could not be reached: Access denied for user',
              },
            },
            400,
          )
        : list([screenSource], enabled)(),
    );
    fireEvent.click(await screen.findByRole('button', { name: 'Edit crm' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByLabelText('Name')).toBeDisabled();
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Test connection' }),
    );
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Access denied for user',
    );
  });

  it('are removed once their name is typed', async () => {
    const calls: ApiCall[] = [];
    await render((call) => {
      calls.push(call);
      if (call.method === 'DELETE') return new Response(null, { status: 204 });
      return list([screenSource], enabled)();
    });
    fireEvent.click(await screen.findByRole('button', { name: 'Remove crm' }));
    const dialog = await screen.findByRole('dialog');
    const remove = within(dialog).getByRole('button', { name: 'Remove' });
    expect(remove).toBeDisabled();
    fireEvent.change(within(dialog).getByRole('textbox'), {
      target: { value: 'crm' },
    });
    fireEvent.click(remove);
    await waitFor(() =>
      expect(calls.find((call) => call.method === 'DELETE')).toMatchObject({
        path: 'visualBuilder/externalSources/crm',
        query: { confirm: 'crm' },
      }),
    );
  });

  it('ask an Oracle database for its service name, without SSL', async () => {
    const calls: ApiCall[] = [];
    await render((call) => {
      calls.push(call);
      if (call.path === 'visualBuilder/externalSources/test')
        return new Response(null, { status: 204 });
      return list([], enabled)();
    });
    fireEvent.click(
      await screen.findByRole('button', { name: 'New connection' }),
    );
    const dialog = await screen.findByRole('dialog');
    fireEvent.change(within(dialog).getByRole('combobox'), {
      target: { value: 'oracle' },
    });
    expect(within(dialog).getByLabelText('Service name')).toBeInTheDocument();
    expect(within(dialog).getByLabelText(/^Port/)).toHaveAttribute(
      'placeholder',
      '1521',
    );
    expect(
      within(dialog).queryByRole('checkbox', { name: 'Connect over SSL' }),
    ).not.toBeInTheDocument();
    const field = (name: RegExp, value: string) =>
      fireEvent.change(within(dialog).getByLabelText(name), {
        target: { value },
      });
    field(/^Name/, 'erp');
    field(/^Server/, 'db1.crm.internal');
    field(/^Service name/, 'FREEPDB1');
    field(/^User/, 'reader');
    field(/^Password/, 's3cret');
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Test connection' }),
    );
    await waitFor(() =>
      expect(calls.at(-1)?.json).toEqual({
        name: 'erp',
        dialect: 'oracle',
        host: 'db1.crm.internal',
        database: 'FREEPDB1',
        username: 'reader',
        password: 's3cret',
        writable: false,
      }),
    );
  });
});
