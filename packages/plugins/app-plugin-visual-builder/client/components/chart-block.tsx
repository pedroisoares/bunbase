import { useLocale, useTranslation } from '@nocobase/i18n/client';
import type { ReactElement, ReactNode } from 'react';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import type { DataTableView } from '../../shared/data.js';
import { totalKey } from '../../shared/list-format.js';
import type { PageBlock } from '../../shared/pages.js';
import type { FieldView } from '../../shared/tables.js';
import { useRecordTotals } from '../api.js';
import { chartBars, chartValue } from '../lib/chart.js';
import { errorKey } from '../lib/names.js';
import { useBlockFormat, useFieldTitle } from '../lib/block-format.js';
import { BlockCard } from './page-blocks.js';

/**
 * A figure over the page table's records, worked out by the database with the totals of the records API, so it covers
 * every record the block's conditions hold and never a field the person may not read: one number, or a bar per choice
 * of a choice field, in the order of its choices. A page of such blocks side by side is a dashboard.
 */
export function ChartBlock(props: {
  readonly table: DataTableView;
  readonly block: PageBlock;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const { locale } = useLocale();
  const format = useBlockFormat(props.block);
  const title = useFieldTitle();
  const { block, table } = props;
  const field = table.fields.find((item) => item.name === block.fields[0]);
  const group = table.fields.find(
    (item) => item.name === block.groupBy && item.kind === 'choice',
  );
  const chart = block.chart;
  const bars = chart?.type === 'bars';
  const ready = !!field && !!chart && (!bars || !!group);
  const totals = useRecordTotals(
    table.name,
    { conditions: block.filter ?? [] },
    field && chart ? { [field.name]: chart.total } : undefined,
    bars ? group?.name : undefined,
    ready,
  );
  if (!ready)
    return (
      <BlockCard title={block.title}>
        <p className='text-sm text-muted-foreground'>{t('charts.noField')}</p>
      </BlockCard>
    );
  const key = totalKey(field.name, chart.total);
  // A count reads as a whole number; a sum, an average or a range of the field as the field's own values.
  const shown = (value: number | string | null): ReactNode =>
    value === null
      ? '—'
      : chart.total === 'count'
        ? new Intl.NumberFormat(locale).format(Number(value))
        : chart.total === 'avg' && typeof value === 'number'
          ? new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(
              value,
            )
          : format(field, value);
  const measure =
    field.name === 'id'
      ? t('charts.recordCount')
      : t(`charts.totals.${chart.total}`, { field: title(field) });

  return (
    <BlockCard title={block.title}>
      {totals.isError ? (
        <p role='alert' className='text-sm text-destructive'>
          {t(errorKey(totals.error))}
        </p>
      ) : totals.isPending ? (
        <p role='status' className='text-sm text-muted-foreground'>
          {t('page.loading')}
        </p>
      ) : bars ? (
        <Bars
          group={group as FieldView}
          rows={chartBars(group as FieldView, totals.data, key)}
          measure={measure}
          shown={shown}
          noValue={t('kanban.noValue')}
        />
      ) : (
        <figure className='grid gap-1'>
          <span className='text-4xl font-semibold tabular-nums'>
            {shown(chartValue(totals.data, key))}
          </span>
          <figcaption className='text-sm text-muted-foreground'>
            {measure}
          </figcaption>
        </figure>
      )}
    </BlockCard>
  );
}

/**
 * Ranked horizontal bars, one a choice in the order of the choices, in one colour on one baseline: the name on the left,
 * the bar, and its value at its end, so the figure reads without colour or hovering.
 */
function Bars(props: {
  readonly group: FieldView;
  readonly rows: readonly {
    readonly value: string | null;
    readonly total: number | string | null;
    readonly share: number;
  }[];
  readonly measure: string;
  readonly shown: (value: number | string | null) => ReactNode;
  readonly noValue: string;
}): ReactElement {
  return (
    <figure className='grid gap-2'>
      <figcaption className='text-sm text-muted-foreground'>
        {props.measure}
      </figcaption>
      <ul className='grid gap-1.5'>
        {props.rows.map((row) => {
          const name = row.value ?? props.noValue;
          return (
            <li
              key={row.value ?? ''}
              className='grid grid-cols-[minmax(0,8rem)_minmax(0,1fr)] items-center gap-2 text-sm'
              title={`${name}: ${String(row.total ?? '—')}`}
            >
              <span className='truncate'>{name}</span>
              <span className='flex min-w-0 items-center gap-2'>
                <span
                  aria-hidden
                  className='h-4 max-w-full rounded-r bg-primary/70'
                  style={{ width: `${String(Math.round(row.share * 100))}%` }}
                />
                <span className='shrink-0 tabular-nums'>
                  {props.shown(row.total)}
                </span>
              </span>
            </li>
          );
        })}
      </ul>
    </figure>
  );
}
