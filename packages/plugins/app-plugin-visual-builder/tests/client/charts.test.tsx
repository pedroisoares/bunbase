import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ChartBlock } from '../../client/components/chart-block.js';
import { chartBars } from '../../client/lib/chart.js';
import { newBlock } from '../../client/lib/page-draft.js';
import plugin from '../../client/plugin.js';
import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import type { DataTableView } from '../../shared/data.js';
import type { PageBlock } from '../../shared/pages.js';

const status = {
  name: 'status',
  kind: 'choice' as const,
  title: 'Status',
  required: false,
  choices: ['Open', 'Doing', 'Closed'],
};

const table: DataTableView = {
  name: 'orders',
  collection: 'bbOrders',
  tableName: 'bb_orders',
  title: 'Orders',
  permissions: { create: true, update: true, delete: true },
  fields: [
    { name: 'id', kind: 'system', title: 'ID', required: true },
    status,
    { name: 'amount', kind: 'decimal', title: 'Amount', required: false },
  ],
};

function render(block: PageBlock, answer: unknown, seen: unknown[] = []) {
  return renderWithApp(
    <QueryClientProvider client={new QueryClient()}>
      <ChartBlock table={table} block={block} />
    </QueryClientProvider>,
    {
      plugins: [plugin()],
      namespace: VISUAL_BUILDER_PACKAGE,
      fetch: answerApi((call) => {
        seen.push(call.query);
        if (call.path === 'visualBuilder/data/orders/records/totals')
          return { data: answer };
        throw new Error(`Unexpected ${call.method} ${call.path}`);
      }),
    },
  );
}

describe('chart blocks', () => {
  it('makes a bar per choice in their order, an empty choice counting zero', () => {
    expect(
      chartBars(
        status,
        {
          count: 5,
          totals: {},
          groups: [
            { value: 'Closed', count: 4, totals: { 'count.id': 4 } },
            { value: null, count: 1, totals: { 'count.id': 1 } },
          ],
        },
        'count.id',
      ),
    ).toEqual([
      { value: 'Open', total: 0, share: 0 },
      { value: 'Doing', total: 0, share: 0 },
      { value: 'Closed', total: 4, share: 1 },
      { value: null, total: 1, share: 0.25 },
    ]);
  });

  it('starts a new chart counting the records by the first choice field', () => {
    expect(newBlock('chart', table)).toEqual({
      kind: 'chart',
      fields: ['id'],
      chart: { type: 'bars', total: 'count' },
      groupBy: 'status',
    });
  });

  it('shows one number, worked out over the records its conditions hold', async () => {
    const seen: unknown[] = [];
    await render(
      {
        kind: 'chart',
        title: 'Revenue',
        fields: ['amount'],
        chart: { type: 'number', total: 'sum' },
        filter: [{ field: 'status', op: 'eq', value: 'Closed' }],
      },
      { count: 2, totals: { 'sum.amount': 1500 } },
      seen,
    );
    expect(await screen.findByText('Sum of Amount')).toBeTruthy();
    expect(seen).toContainEqual({
      filter: JSON.stringify([{ field: 'status', op: 'eq', value: 'Closed' }]),
      totals: 'sum.amount',
    });
  });

  it('shows a bar per choice with its value', async () => {
    await render(
      {
        kind: 'chart',
        fields: ['id'],
        chart: { type: 'bars', total: 'count' },
        groupBy: 'status',
      },
      {
        count: 3,
        totals: { 'count.id': 3 },
        groups: [
          { value: 'Open', count: 2, totals: { 'count.id': 2 } },
          { value: 'Closed', count: 1, totals: { 'count.id': 1 } },
        ],
      },
    );
    expect(await screen.findByText('Number of records')).toBeTruthy();
    const rows = screen.getAllByRole('listitem');
    expect(rows.map((row) => row.textContent)).toEqual([
      'Open2',
      'Doing0',
      'Closed1',
    ]);
    expect(within(rows[0] as HTMLElement).getByText('2')).toBeTruthy();
  });
});
