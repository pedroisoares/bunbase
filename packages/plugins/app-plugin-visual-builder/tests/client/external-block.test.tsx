import {
  answerApi,
  renderWithApp,
  type ApiCall,
} from '@nocobase/app-testing/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { screen, waitFor } from '@testing-library/react';
import { Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';

import plugin from '../../client/plugin.js';
import OpenPage from '../../client/pages/open-page.js';
import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import type { BuilderRecord } from '../../shared/data.js';
import type {
  ExternalDataTableView,
  ExternalFieldView,
} from '../../shared/external.js';
import type { OpenPageView } from '../../shared/pages.js';

const column = (
  name: string,
  title: string,
  extra: Partial<ExternalFieldView> = {},
): ExternalFieldView => ({
  name,
  title,
  kind: 'text',
  nativeType: 'varchar(20)',
  required: false,
  nullable: true,
  unique: false,
  primaryKey: false,
  generated: false,
  indexed: false,
  restricted: false,
  hidden: false,
  suggestions: [],
  ...extra,
});

const orders: ExternalDataTableView = {
  name: 'legacyPedidos',
  title: 'Pedidos',
  primaryKey: ['id'],
  fields: [
    column('id', 'Pedido', { kind: 'integer', primaryKey: true }),
    column('Cliente_Codigo', 'Cliente', { indexed: true }),
    column('total', 'Total', { kind: 'decimal' }),
  ],
};

const customer: BuilderRecord = {
  id: 7,
  code: 'C-42',
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
};

const view = (external?: readonly ExternalDataTableView[]): OpenPageView => ({
  page: {
    name: 'customerDesk',
    title: 'Clientes',
    table: 'customers',
    blocks: [
      { kind: 'details', fields: ['code'] },
      {
        kind: 'external',
        title: 'Pedidos no ERP',
        table: 'legacyPedidos',
        via: 'Cliente_Codigo',
        match: 'code',
        fields: ['id', 'total'],
      },
    ],
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
  },
  table: {
    name: 'customers',
    collection: 'bbCustomers',
    tableName: 'bb_customers',
    title: 'Clientes',
    permissions: { create: false, update: false, delete: false },
    fields: [
      { name: 'id', kind: 'system', title: 'ID', required: true },
      { name: 'code', kind: 'text', title: 'Código', required: true },
    ],
  },
  related: [],
  ...(external ? { external } : {}),
});

async function renderPage(answer: OpenPageView) {
  const calls: ApiCall[] = [];
  await renderWithApp(
    <QueryClientProvider client={new QueryClient()}>
      <Routes>
        <Route path='/pages/:page/:record' element={<OpenPage />} />
      </Routes>
    </QueryClientProvider>,
    {
      plugins: [plugin()],
      namespace: VISUAL_BUILDER_PACKAGE,
      route: '/pages/customerDesk/7',
      fetch: answerApi((call) => {
        calls.push(call);
        if (call.path === 'visualBuilder/pageViews/customerDesk')
          return { data: answer };
        if (call.path === 'visualBuilder/data/customers/records/7')
          return { data: customer };
        if (call.path === 'visualBuilder/data/customers/records/7/labels')
          return { data: {} };
        if (call.path === 'visualBuilder/externalData/legacyPedidos/records')
          return {
            data: [{ key: '[31]', values: { id: 31, total: '120.50' } }],
            meta: { labels: {} },
          };
        return Response.json(
          { error: { reason: 'AUTHORIZATION_DENIED', message: 'Denied.' } },
          { status: 403 },
        );
      }),
    },
  );
  return { calls };
}

describe('an external block on a page', () => {
  it('lists the external records whose column equals the field of the record the page shows', async () => {
    const { calls } = await renderPage(view([orders]));

    expect(await screen.findByText('Pedidos no ERP')).toBeInTheDocument();
    expect(await screen.findByText('120.50')).toBeInTheDocument();
    expect(
      screen.getByRole('columnheader', { name: 'Pedido' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('columnheader', { name: 'Cliente' }),
    ).not.toBeInTheDocument();
    const request = calls.find(
      (call) =>
        call.path === 'visualBuilder/externalData/legacyPedidos/records',
    );
    expect(request?.query?.filter).toBe(
      JSON.stringify([
        { field: 'Cliente_Codigo', operator: 'eq', value: 'C-42' },
      ]),
    );
  });

  it('shows nothing to a person who may not read the external table', async () => {
    const { calls } = await renderPage(view());
    await waitFor(() =>
      expect(
        calls.some(
          (call) => call.path === 'visualBuilder/data/customers/records/7',
        ),
      ).toBe(true),
    );
    expect(screen.queryByText('Pedidos no ERP')).not.toBeInTheDocument();
    expect(
      calls.some((call) => call.path.startsWith('visualBuilder/externalData')),
    ).toBe(false);
  });
});
