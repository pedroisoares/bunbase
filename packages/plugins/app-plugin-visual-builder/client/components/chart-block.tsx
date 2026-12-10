import { useLocale, useTranslation } from '@nocobase/i18n/client';
import { useMemo, type ReactElement, type ReactNode } from 'react';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import {
  UNREADABLE_GROUP,
  isChartSeries,
  isRankedGroup,
  isTimeField,
  resolveChartGroup,
  type ChartGroup,
} from '../../shared/charts.js';
import type { DataTableView } from '../../shared/data.js';
import { totalKey } from '../../shared/list-format.js';
import {
  chartHasGroups,
  type BlockChart,
  type DateBucket,
  type PageBlock,
} from '../../shared/pages.js';
import type { FieldView } from '../../shared/tables.js';
import { useChartPoints, useDataTable, useRecordTotals } from '../api.js';
import {
  OTHER,
  chartData,
  chartOption,
  chartValue,
  foldSeries,
  isAdditive,
  type ChartData,
} from '../lib/chart.js';
import { errorKey } from '../lib/names.js';
import { useBlockFormat, useFieldTitle } from '../lib/block-format.js';
import { usePalette } from '../lib/chart-palette.js';
import { EChart } from './echart.js';
import { BlockCard } from './page-blocks.js';

/** The viewer's time zone, which the periods of a date and time are counted in. */
function viewerTimeZone(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return undefined;
  }
}

/** A period's key as the person reads it: `10 de dez. de 2026`, `dez. de 2026`, `T4 2026`, `2026`. */
function usePeriodName(): (key: string, bucket: DateBucket) => string {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const { locale } = useLocale();
  return (key, bucket) => {
    if (bucket === 'year') return key;
    if (bucket === 'quarter') {
      const [year, quarter] = key.split('-Q');
      return t('charts.quarter', { quarter, year });
    }
    const date = new Date(
      `${bucket === 'month' ? `${key}-01` : key}T12:00:00Z`,
    );
    if (Number.isNaN(date.getTime())) return key;
    return new Intl.DateTimeFormat(locale, {
      timeZone: 'UTC',
      ...(bucket === 'month'
        ? { month: 'short', year: 'numeric' }
        : { day: 'numeric', month: 'short', year: '2-digit' }),
    }).format(date);
  };
}

/**
 * A figure over the page table's records, worked out by the database with the totals of the records API, so it covers
 * every record the block's conditions hold and never a field the person may not read: a KPI card, a dial, or a chart
 * with a mark per group of a choice, yes or no, or date field, drawn with ECharts, each with a table of its figures for
 * screen readers. A page of such blocks side by side is a dashboard.
 */
export function ChartBlock(props: {
  readonly table: DataTableView;
  readonly block: PageBlock;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const { block, table } = props;
  const chart = block.chart;
  const find = (name: string | undefined) =>
    table.fields.find((item) => item.name === name);
  const missing = (
    <BlockCard title={block.title}>
      <p className='text-sm text-muted-foreground'>{t('charts.noField')}</p>
    </BlockCard>
  );
  if (!chart) return missing;
  if (chart.type === 'scatter') {
    const [x, y] = block.fields.map(find);
    return x && y ? (
      <Scatter table={table} block={block} x={x} y={y} />
    ) : (
      missing
    );
  }
  return (
    <Grouped table={table} block={block} chart={chart} missing={missing} />
  );
}

/**
 * A chart of totals once its group is known: a field of the page's table, or of the table a link field links to,
 * read as the viewer may read it, so a field of a linked table they may not read leaves the chart blank.
 */
function Grouped(props: {
  readonly table: DataTableView;
  readonly block: PageBlock;
  readonly chart: BlockChart;
  readonly missing: ReactElement;
}): ReactElement {
  const { block, chart, table } = props;
  const [linkName, inner] = block.groupBy?.split('.') ?? [];
  const target =
    inner === undefined
      ? undefined
      : table.fields.find((item) => item.name === linkName)?.target;
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const linked = useDataTable(target ?? '', target !== undefined);
  if (target !== undefined && linked.isPending)
    return (
      <BlockCard title={block.title}>
        <p role='status' className='text-sm text-muted-foreground'>
          {t('page.loading')}
        </p>
      </BlockCard>
    );
  const find = (name: string | undefined) =>
    table.fields.find((item) => item.name === name);
  const field = find(block.fields[0]);
  const resolved =
    block.groupBy === undefined
      ? undefined
      : resolveChartGroup(table, block.groupBy, (name) =>
          name === target ? linked.data : undefined,
        );
  const group = typeof resolved === 'object' ? resolved : undefined;
  const series =
    chart.seriesBy === undefined ? undefined : find(chart.seriesBy);
  const ready =
    !!field &&
    (!chartHasGroups(chart.type) || !!group) &&
    (chart.seriesBy === undefined || (!!series && isChartSeries(series)));
  if (!ready) return props.missing;
  return (
    <Totals
      table={table}
      block={block}
      chart={chart}
      field={field}
      group={chartHasGroups(chart.type) ? group : undefined}
      series={series}
    />
  );
}

/** A chart of the totals of one field: one total, or one per group and series. */
function Totals(props: {
  readonly table: DataTableView;
  readonly block: PageBlock;
  readonly chart: BlockChart;
  readonly field: FieldView;
  readonly group: ChartGroup | undefined;
  readonly series: FieldView | undefined;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const { locale } = useLocale();
  const format = useBlockFormat(props.block);
  const title = useFieldTitle();
  const palette = usePalette();
  const periodName = usePeriodName();
  const { block, chart, field, series, table } = props;
  const group = props.group?.field;
  const bucket =
    group && isTimeField(group) ? (chart.bucket ?? 'month') : undefined;
  const totals = useRecordTotals(
    table.name,
    { conditions: block.filter ?? [] },
    { [field.name]: chart.total },
    props.group ? block.groupBy : undefined,
    true,
    {
      ...(bucket ? { bucket } : {}),
      ...(series ? { seriesBy: series.name } : {}),
      ...(bucket && group && group.kind !== 'date'
        ? { timeZone: viewerTimeZone() }
        : {}),
    },
  );
  const key = totalKey(field.name, chart.total);
  const measure =
    field.name === 'id'
      ? t('charts.recordCount')
      : t(`charts.totals.${chart.total}`, { field: title(field) });
  const number = useMemo(
    () =>
      new Intl.NumberFormat(locale, {
        maximumFractionDigits: chart.total === 'count' ? 0 : 2,
      }),
    [locale, chart.total],
  );
  // A count reads as a whole number; a sum, an average or a range of the field as the field's own values.
  const shown = (value: number | string | null): ReactNode =>
    value === null
      ? '—'
      : chart.total === 'count'
        ? number.format(Number(value))
        : chart.total === 'avg' && typeof value === 'number'
          ? number.format(value)
          : format(field, value);
  const label = (key: string | null | undefined, role: 'group' | 'series') => {
    const of = role === 'group' ? group : series;
    if (key === OTHER) return t('charts.other');
    if (key === UNREADABLE_GROUP) return t('charts.unreadable');
    if (key === null || key === undefined) return t('kanban.noValue');
    if (role === 'group' && totals.data?.labels?.[key] !== undefined)
      return totals.data.labels[key];
    if (of?.kind === 'boolean')
      return t(key === 'true' ? 'records.yes' : 'records.no');
    if (role === 'group' && bucket) return periodName(key, bucket);
    return key;
  };

  const body = (): ReactNode => {
    if (totals.isError)
      return (
        <p role='alert' className='text-sm text-destructive'>
          {t(errorKey(totals.error))}
        </p>
      );
    if (totals.isPending)
      return (
        <p role='status' className='text-sm text-muted-foreground'>
          {t('page.loading')}
        </p>
      );
    if (chart.type === 'number' || chart.type === 'gauge') {
      const value = chartValue(totals.data, key);
      const share =
        chart.goal && typeof value === 'number'
          ? value / chart.goal
          : undefined;
      if (chart.type === 'number')
        return (
          <figure className='grid gap-1'>
            <span className='text-4xl font-semibold tabular-nums'>
              {shown(value)}
            </span>
            <figcaption className='text-sm text-muted-foreground'>
              {measure}
              {share === undefined ? null : (
                <>
                  {' · '}
                  {t('charts.ofGoal', {
                    share: new Intl.NumberFormat(locale, {
                      style: 'percent',
                    }).format(share),
                    goal: number.format(chart.goal ?? 0),
                  })}
                </>
              )}
            </figcaption>
          </figure>
        );
      const data: ChartData = {
        categories: [null],
        series: [
          { key: undefined, values: [typeof value === 'number' ? value : 0] },
        ],
      };
      return (
        <figure className='grid gap-1'>
          <EChart
            label={`${measure}: ${typeof value === 'number' ? number.format(value) : (value ?? '—')}`}
            height={200}
            option={chartOption({
              type: 'gauge',
              data,
              additive: true,
              palette,
              texts: { measure, rise: '', fall: '', total: '' },
              label,
              format: (shownValue) => number.format(shownValue),
              ...(chart.goal ? { goal: chart.goal } : {}),
            })}
          />
          <figcaption className='text-center text-sm text-muted-foreground'>
            {measure}
            {share === undefined
              ? null
              : ` · ${t('charts.ofGoal', {
                  share: new Intl.NumberFormat(locale, {
                    style: 'percent',
                  }).format(share),
                  goal: number.format(chart.goal ?? 0),
                })}`}
          </figcaption>
        </figure>
      );
    }
    if (!group) return null;
    const additive = isAdditive(chart.total);
    const folded = foldSeries(
      chartData(
        totals.data,
        key,
        group,
        bucket,
        series,
        props.group ? isRankedGroup(props.group) : false,
      ),
      additive,
    );
    const table = (
      <FiguresTable
        data={folded}
        label={label}
        shown={shown}
        measure={measure}
      />
    );
    if (chart.type === 'table')
      return <div className='max-h-96 overflow-auto'>{table}</div>;
    return (
      <figure className='grid gap-2'>
        <figcaption className='text-sm text-muted-foreground'>
          {measure}
          {folded.hidden
            ? ` · ${t('charts.hiddenSeries', { hidden: folded.hidden })}`
            : null}
        </figcaption>
        <EChart
          label={`${block.title ?? measure}`}
          height={
            chart.type === 'bars'
              ? Math.max(200, folded.categories.length * 28 + 60)
              : 280
          }
          option={chartOption({
            type: chart.type,
            data: folded,
            additive,
            palette,
            texts: {
              measure,
              rise: t('charts.rise'),
              fall: t('charts.fall'),
              total: t('charts.sum'),
            },
            label,
            format: (value) => number.format(value),
          })}
        />
        <div className='sr-only'>{table}</div>
      </figure>
    );
  };
  return <BlockCard title={block.title}>{body()}</BlockCard>;
}

/** The figures of a chart as a table: a row per group, a column per series, so they read without the drawing. */
function FiguresTable(props: {
  readonly data: ChartData;
  readonly label: (
    key: string | null | undefined,
    role: 'group' | 'series',
  ) => string;
  readonly shown: (value: number | null) => ReactNode;
  readonly measure: string;
}): ReactElement {
  const { data, label, shown } = props;
  const named = data.series.length > 1 || data.series[0]?.key !== undefined;
  return (
    <table className='w-full text-sm'>
      <thead>
        <tr className='border-b text-left text-muted-foreground'>
          <th scope='col' className='py-1.5 pr-3 font-medium'>
            <span className='sr-only'>{props.measure}</span>
          </th>
          {named ? (
            data.series.map((item) => (
              <th
                key={String(item.key)}
                scope='col'
                className='py-1.5 pr-3 text-right font-medium'
              >
                {label(item.key, 'series')}
              </th>
            ))
          ) : (
            <th scope='col' className='py-1.5 pr-3 text-right font-medium'>
              {props.measure}
            </th>
          )}
        </tr>
      </thead>
      <tbody>
        {data.categories.map((key, row) => (
          <tr key={String(key)} className='border-b last:border-0'>
            <th scope='row' className='py-1.5 pr-3 text-left font-normal'>
              {label(key, 'group')}
            </th>
            {data.series.map((item) => (
              <td
                key={String(item.key)}
                className='py-1.5 pr-3 text-right tabular-nums'
              >
                {shown(item.values[row] ?? null)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** A point per record at the values of two number fields, the most recent records first. */
function Scatter(props: {
  readonly table: DataTableView;
  readonly block: PageBlock;
  readonly x: FieldView;
  readonly y: FieldView;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const { locale } = useLocale();
  const title = useFieldTitle();
  const palette = usePalette();
  const { block, table, x, y } = props;
  const points = useChartPoints(
    table.name,
    { conditions: block.filter ?? [] },
    x.name,
    y.name,
  );
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const axes = [title(x), title(y)] as const;
  return (
    <BlockCard title={block.title}>
      {points.isError ? (
        <p role='alert' className='text-sm text-destructive'>
          {t(errorKey(points.error))}
        </p>
      ) : points.isPending ? (
        <p role='status' className='text-sm text-muted-foreground'>
          {t('page.loading')}
        </p>
      ) : (
        <figure className='grid gap-2'>
          <figcaption className='text-sm text-muted-foreground'>
            {t('charts.points', {
              x: axes[0],
              y: axes[1],
              shown: points.data.points.length,
              total: points.data.total,
            })}
          </figcaption>
          <EChart
            label={`${axes[0]} × ${axes[1]}`}
            option={chartOption({
              type: 'scatter',
              data: { categories: [], series: [] },
              additive: false,
              palette,
              texts: { measure: '', rise: '', fall: '', total: '' },
              label: () => '',
              format: (value) => number.format(value),
              axes,
              points: points.data.points,
            })}
          />
        </figure>
      )}
    </BlockCard>
  );
}
