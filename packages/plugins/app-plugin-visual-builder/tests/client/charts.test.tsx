import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ChartBlock } from '../../client/components/chart-block.js';
import {
  OTHER,
  chartData,
  chartOption,
  foldSeries,
  slices,
  waterfall,
  type ChartPalette,
} from '../../client/lib/chart.js';
import { newBlock, retypeChart } from '../../client/lib/page-draft.js';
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
    { name: 'hours', kind: 'integer', title: 'Hours', required: false },
    { name: 'urgent', kind: 'boolean', title: 'Urgent', required: false },
    { name: 'dueOn', kind: 'date', title: 'Due', required: false },
    { name: 'createdAt', kind: 'system', title: 'Created', required: true },
  ],
};

const palette: ChartPalette = {
  series: [
    'rgb(1, 1, 1)',
    'rgb(2, 2, 2)',
    'rgb(3, 3, 3)',
    'rgb(4, 4, 4)',
    'rgb(5, 5, 5)',
  ],
  muted: 'rgb(9, 9, 9)',
  text: 'rgb(0, 0, 0)',
  mutedText: 'rgb(8, 8, 8)',
  grid: 'rgb(7, 7, 7)',
  surface: 'rgb(255, 255, 255)',
  tint: 'rgba(1, 1, 1, 0.12)',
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
  it('orders the groups as the field does, an empty choice counting zero', () => {
    expect(
      chartData(
        {
          count: 5,
          totals: {},
          groups: [
            { value: 'Closed', count: 4, totals: { 'count.id': 4 } },
            { value: null, count: 1, totals: { 'count.id': 1 } },
          ],
        },
        'count.id',
        status,
      ),
    ).toEqual({
      categories: ['Open', 'Doing', 'Closed', null],
      series: [{ key: undefined, values: [0, 0, 4, 1] }],
    });
  });

  it('fills the periods without records between the first and the last, and splits by a second field', () => {
    expect(
      chartData(
        {
          count: 4,
          totals: {},
          groups: [
            {
              value: '2026-11',
              series: 'true',
              count: 1,
              totals: { 'sum.amount': 10 },
            },
            {
              value: '2027-01',
              series: 'false',
              count: 2,
              totals: { 'sum.amount': 5 },
            },
            {
              value: '2027-01',
              series: 'true',
              count: 1,
              totals: { 'sum.amount': 1 },
            },
          ],
        },
        'sum.amount',
        { name: 'dueOn', kind: 'date' },
        'month',
        { name: 'urgent', kind: 'boolean' },
      ),
    ).toEqual({
      categories: ['2026-11', '2026-12', '2027-01'],
      series: [
        { key: 'true', values: [10, null, 1] },
        { key: 'false', values: [null, null, 5] },
      ],
    });
  });

  it('ranks the linked records or people a chart groups by, the largest first and the rest as Other', () => {
    const groups = Array.from({ length: 25 }, (_, index) => ({
      value: String(index + 1),
      count: index + 1,
      totals: { 'count.id': index + 1 },
    }));
    const data = chartData(
      {
        count: 325,
        totals: {},
        groups: [
          ...groups,
          { value: '@unreadable', count: 2, totals: { 'count.id': 2 } },
        ],
      },
      'count.id',
      { name: 'place', kind: 'link' },
      undefined,
      undefined,
      true,
    );
    expect(data.categories.slice(0, 3)).toEqual(['25', '24', '23']);
    expect(data.categories).toHaveLength(20);
    expect(data.categories.at(-1)).toBe(OTHER);
    // 1 to 6, and the 2 records of the places the viewer may not read.
    expect(data.series[0]?.values.at(-1)).toBe(21 + 2);
  });

  it('keeps five series, the rest added up as Other when the total adds up', () => {
    const data = {
      categories: ['a'],
      series: [1, 2, 3, 4, 5, 6, 7].map((value) => ({
        key: String(value),
        values: [value],
      })),
    };
    expect(foldSeries(data, true).series.map((item) => item.key)).toEqual([
      '4',
      '5',
      '6',
      '7',
      OTHER,
    ]);
    expect(foldSeries(data, true).series.at(-1)?.values).toEqual([6]);
    expect(foldSeries(data, false)).toMatchObject({ hidden: 2 });
  });

  it('cuts a pie into its largest slices, the rest as Other', () => {
    const categories = 'abcdefghij'.split('');
    expect(
      slices({
        categories,
        series: [{ key: undefined, values: [1, 2, 3, 4, 5, 6, 7, 8, 9, 0] }],
      }),
    ).toEqual([
      { key: 'i', value: 9 },
      { key: 'h', value: 8 },
      { key: 'g', value: 7 },
      { key: 'f', value: 6 },
      { key: 'e', value: 5 },
      { key: 'd', value: 4 },
      { key: 'c', value: 3 },
      { key: OTHER, value: 3 },
    ]);
  });

  it('builds a waterfall of rises, falls and the sum', () => {
    expect(waterfall([10, -4, 3])).toEqual([
      { base: 0, rise: 10, fall: null, total: null },
      { base: 6, rise: null, fall: 4, total: null },
      { base: 6, rise: 3, fall: null, total: null },
      { base: 0, rise: null, fall: null, total: 9 },
    ]);
  });

  it('draws each type with the ECharts series it needs', () => {
    const data = {
      categories: ['Open', 'Closed'],
      series: [
        { key: 'true', values: [2, 3] },
        { key: 'false', values: [1, null] },
      ],
    };
    const option = (type: Parameters<typeof chartOption>[0]['type']) =>
      chartOption({
        type,
        data,
        additive: true,
        palette,
        texts: { measure: 'Count', rise: 'Up', fall: 'Down', total: 'Sum' },
        label: (key) => String(key),
        format: (value) => String(value),
        goal: 10,
      }) as { series: { type: string; stack?: string }[] };
    expect(
      option('columns').series.map((item) => [item.type, item.stack]),
    ).toEqual([
      ['bar', 'total'],
      ['bar', 'total'],
    ]);
    expect(option('line').series.map((item) => item.stack)).toEqual([
      undefined,
      undefined,
    ]);
    expect(option('donut').series[0]?.type).toBe('pie');
    expect(option('funnel').series[0]?.type).toBe('funnel');
    expect(option('treemap').series[0]?.type).toBe('treemap');
    expect(option('heatmap').series[0]?.type).toBe('heatmap');
    expect(option('gauge').series[0]).toMatchObject({ type: 'gauge', max: 10 });
    expect(option('waterfall').series).toHaveLength(4);
  });

  it('changes the type of a chart keeping what still fits', () => {
    const bars: PageBlock = {
      kind: 'chart',
      fields: ['amount'],
      chart: { type: 'bars', total: 'avg', seriesBy: 'urgent' },
      groupBy: 'status',
    };
    // A pie adds up to a whole, so an average gives way to a count, and it splits nothing.
    expect(retypeChart(bars, table, 'pie')).toEqual({
      kind: 'chart',
      fields: ['id'],
      chart: { type: 'pie', total: 'count' },
      groupBy: 'status',
    });
    expect(retypeChart(bars, table, 'line')).toEqual({
      ...bars,
      chart: { type: 'line', total: 'avg', seriesBy: 'urgent' },
    });
    expect(retypeChart(bars, table, 'gauge')).toEqual({
      kind: 'chart',
      fields: ['amount'],
      chart: { type: 'gauge', total: 'avg', goal: 100 },
    });
    expect(retypeChart(bars, table, 'scatter')).toEqual({
      kind: 'chart',
      fields: ['amount', 'hours'],
      chart: { type: 'scatter', total: 'count' },
    });
    expect(
      retypeChart({ ...bars, groupBy: 'createdAt' }, table, 'heatmap'),
    ).toEqual({
      ...bars,
      groupBy: 'createdAt',
      chart: {
        type: 'heatmap',
        total: 'avg',
        bucket: 'month',
        seriesBy: 'urgent',
      },
    });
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

  it('shows a chart by month, split by a second field, with a table of its figures', async () => {
    const seen: unknown[] = [];
    await render(
      {
        kind: 'chart',
        title: 'Orders by month',
        fields: ['id'],
        chart: { type: 'columns', total: 'count', seriesBy: 'urgent' },
        groupBy: 'createdAt',
      },
      {
        count: 3,
        totals: { 'count.id': 3 },
        groups: [
          {
            value: '2026-11',
            series: 'true',
            count: 2,
            totals: { 'count.id': 2 },
          },
          {
            value: '2026-12',
            series: 'false',
            count: 1,
            totals: { 'count.id': 1 },
          },
        ],
      },
      seen,
    );
    expect(
      await screen.findByRole('img', { name: 'Orders by month' }),
    ).toBeTruthy();
    const rows = screen.getAllByRole('row').slice(1);
    expect(rows.map((row) => row.textContent)).toEqual([
      'Nov 202620',
      'Dec 202601',
    ]);
    expect(within(screen.getByRole('table')).getByText('Yes')).toBeTruthy();
    expect(seen).toContainEqual({
      totals: 'count.id',
      groupBy: 'createdAt',
      bucket: 'month',
      seriesBy: 'urgent',
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    });
  });

  it('shows a KPI card with its share of the goal', async () => {
    await render(
      {
        kind: 'chart',
        fields: ['id'],
        chart: { type: 'number', total: 'count', goal: 8 },
      },
      { count: 2, totals: { 'count.id': 2 } },
    );
    expect(await screen.findByText(/25% of the goal of 8/)).toBeTruthy();
  });
});
