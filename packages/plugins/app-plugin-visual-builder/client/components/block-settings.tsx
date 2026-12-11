import { useTranslation } from '@nocobase/i18n/client';
import { ArrowDown, ArrowUp, Lock, LockOpen } from 'lucide-react';
import type { ReactElement } from 'react';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import {
  BADGE_COLORS,
  BLOCK_WIDTHS,
  CHART_TYPES,
  DATE_BUCKETS,
  SERIES_CHART_TYPES,
  SINGLE_CHART_TYPES,
  chartHasGroups,
  type BlockChart,
  type DateBucket,
  COLOR_KINDS,
  COLUMN_KINDS,
  FILTER_KINDS,
  LIST_KINDS,
  FIELD_COLUMNS,
  MAX_TAB_LENGTH,
  type BadgeColor,
  type BlockWidth,
  type ChartType,
  type FieldColumns,
  type PageBlock,
} from '../../shared/pages.js';
import { isTimeField } from '../../shared/charts.js';
import { totalKindsOf, type TotalKind } from '../../shared/list-format.js';
import type { FieldView, TableView } from '../../shared/tables.js';
import {
  blockFieldOptions,
  canChart,
  chartGroupOptions,
  chartMeasures,
  chartNumberFields,
  chartSeriesFields,
  DEFAULT_GOAL,
  retypeChart,
  dateFields,
  groupFields,
  moved,
  relinkedBlock,
  toggledField,
  type IncomingLink,
} from '../lib/page-draft.js';
import { useTableViews } from '../api.js';
import type { SettingsSection } from '../lib/inspector.js';
import { ButtonsEditor } from './buttons-editor.js';
import { ExternalBlockSettings } from './external-block-settings.js';
import { RowColorsEditor } from './row-colors-editor.js';
import { BlockFilterEditor, ViewsEditor } from './record-query.js';
import { Button } from './ui/button.js';
import { Input } from './ui/input.js';

const SELECT_CLASS =
  'h-8 w-full rounded-lg border border-input bg-transparent px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30';

function fieldTitle(field: FieldView, t: (key: string) => string): string {
  return field.kind === 'system'
    ? t(`table.systemTitles.${field.name}`)
    : field.title;
}

/**
 * What a block shows and how: for a related block the table it lists, its heading, its width in the page's row and,
 * for a form or details block, the columns of its fields, its fields in the order chosen (the shown
 * ones first, each movable, then the ones the table also offers) and, for a table block, its saved views. The page
 * editor and the page's own editing mode both use it.
 */
export function BlockSettings(props: BlockSettingsProps): ReactElement {
  // An external block keeps all its settings in its general group.
  if (
    props.block.kind === 'external' &&
    props.section !== undefined &&
    props.section !== 'general'
  )
    return <></>;
  return props.block.kind === 'external' ? (
    <ExternalBlockSettings
      {...(props.table ? { table: props.table } : {})}
      block={props.block}
      onChange={props.onChange}
      {...(props.tabs ? { tabs: props.tabs } : {})}
    />
  ) : (
    <BuilderBlockSettings {...props} />
  );
}

interface BlockSettingsProps {
  /** The table the block shows fields from; missing while a related block's table loads. */
  readonly table?: TableView;
  /** For a related block, the links it may list by. */
  readonly links: readonly IncomingLink[];
  readonly block: PageBlock;
  readonly invalid: boolean;
  readonly onChange: (block: PageBlock) => void;
  /** The page's tabs, offered for the block's own; without them the block has no tab setting. */
  readonly tabs?: readonly string[];
  /** The pages of the same table a table block may open on a record; without them, it has no such setting. */
  readonly pages?: readonly { readonly name: string; readonly title: string }[];
  /** The one group of settings to show, as the object inspector lists them; without it, all of them. */
  readonly section?: SettingsSection;
}

function BuilderBlockSettings(props: BlockSettingsProps): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const { block, table } = props;
  const show = (section: SettingsSection) =>
    props.section === undefined || props.section === section;
  const options = table ? blockFieldOptions(block.kind, table) : [];
  const byName = new Map(options.map((field) => [field.name, field]));
  const shown = block.fields.flatMap((name) => byName.get(name) ?? []);
  const others = options.filter((field) => !block.fields.includes(field.name));
  const setFields = (fields: string[]) => {
    // A field that leaves the block takes the columns it was given, and its being read only, with it.
    const spans = Object.fromEntries(
      Object.entries(block.spans ?? {}).filter(([name]) =>
        fields.includes(name),
      ),
    );
    const readOnly = (block.readOnly ?? []).filter((name) =>
      fields.includes(name),
    );
    const totals = Object.fromEntries(
      Object.entries(block.totals ?? {}).filter(([name]) =>
        fields.includes(name),
      ),
    );
    const {
      spans: _spans,
      readOnly: _readOnly,
      totals: _totals,
      ...rest
    } = block;
    props.onChange({
      ...rest,
      fields,
      ...(Object.keys(spans).length ? { spans } : {}),
      ...(readOnly.length ? { readOnly } : {}),
      ...(Object.keys(totals).length ? { totals } : {}),
    });
  };
  const setReadOnly = (name: string, on: boolean) => {
    const others = (block.readOnly ?? []).filter((other) => other !== name);
    const readOnly = on ? [...others, name] : others;
    const { readOnly: _readOnly, ...rest } = block;
    props.onChange(readOnly.length ? { ...rest, readOnly } : rest);
  };
  const columns = COLUMN_KINDS.includes(block.kind) ? (block.columns ?? 2) : 1;
  const setSpan = (name: string, span: FieldColumns) => {
    const { [name]: _old, ...others } = block.spans ?? {};
    const spans = span === 1 ? others : { ...others, [name]: span };
    const { spans: _spans, ...rest } = block;
    props.onChange(Object.keys(spans).length ? { ...rest, spans } : rest);
  };
  const setColor = (name: string, value: string, color: BadgeColor | '') => {
    const { [name]: field = {}, ...otherFields } = block.colors ?? {};
    const { [value]: _old, ...otherValues } = field;
    const values = color ? { ...otherValues, [value]: color } : otherValues;
    const colors = Object.keys(values).length
      ? { ...otherFields, [name]: values }
      : otherFields;
    const { colors: _colors, ...rest } = block;
    props.onChange(Object.keys(colors).length ? { ...rest, colors } : rest);
  };
  const group =
    block.kind === 'kanban' || block.kind === 'table'
      ? options.find((field) => field.name === block.groupBy)
      : undefined;
  const setTotal = (name: string, kind: TotalKind | '') => {
    const { [name]: _old, ...others } = block.totals ?? {};
    const totals = kind ? { ...others, [name]: kind } : others;
    const { totals: _totals, ...rest } = block;
    props.onChange(Object.keys(totals).length ? { ...rest, totals } : rest);
  };
  const choiceFields = COLOR_KINDS.includes(block.kind)
    ? [
        ...(group && !block.fields.includes(group.name) ? [group] : []),
        ...shown.filter((field) => field.kind === 'choice'),
      ]
    : [];

  const fieldRow = (field: FieldView, index?: number) => {
    const on = index !== undefined;
    const locked =
      block.kind === 'form' && field.kind !== 'system' && field.required;
    const label = fieldTitle(field, t);
    return (
      <li key={field.name} className='flex items-center justify-between gap-2'>
        <label className='flex min-w-0 items-center gap-2 text-sm'>
          <input
            type='checkbox'
            className='size-4 shrink-0'
            checked={on}
            disabled={locked}
            onChange={(event) =>
              setFields(
                toggledField(
                  table ?? { fields: [] },
                  block.fields,
                  field.name,
                  event.target.checked,
                ),
              )
            }
          />
          <span className='truncate'>{label}</span>
          {locked ? (
            <span className='text-xs text-muted-foreground'>
              {t('blocks.required')}
            </span>
          ) : null}
        </label>
        {on ? (
          <span className='flex shrink-0 items-center'>
            {block.kind === 'details' && field.kind !== 'system' ? (
              <Button
                size='icon-xs'
                variant='ghost'
                aria-pressed={block.readOnly?.includes(field.name) ?? false}
                aria-label={t('blocks.readOnly', { field: label })}
                title={t('blocks.readOnly', { field: label })}
                className={
                  block.readOnly?.includes(field.name)
                    ? 'text-primary'
                    : 'text-muted-foreground'
                }
                onClick={() =>
                  setReadOnly(
                    field.name,
                    !(block.readOnly?.includes(field.name) ?? false),
                  )
                }
              >
                {block.readOnly?.includes(field.name) ? <Lock /> : <LockOpen />}
              </Button>
            ) : null}
            {columns > 1 ? (
              <select
                className='h-6 rounded border border-input bg-transparent px-1 text-xs'
                aria-label={t('blocks.fieldSpan', { field: label })}
                title={t('blocks.fieldSpan', { field: label })}
                value={Math.min(block.spans?.[field.name] ?? 1, columns)}
                onChange={(event) =>
                  setSpan(
                    field.name,
                    Number(event.target.value) as FieldColumns,
                  )
                }
              >
                {FIELD_COLUMNS.filter((span) => span <= columns).map((span) => (
                  <option key={span} value={span}>
                    {t(`blocks.spanCounts.s${String(span)}`)}
                  </option>
                ))}
              </select>
            ) : null}
            <Button
              size='icon-xs'
              variant='ghost'
              disabled={index === 0}
              aria-label={t('blocks.fieldUp', { field: label })}
              onClick={() =>
                setFields(
                  moved(
                    shown.map((item) => item.name),
                    index,
                    -1,
                  ),
                )
              }
            >
              <ArrowUp />
            </Button>
            <Button
              size='icon-xs'
              variant='ghost'
              disabled={index === shown.length - 1}
              aria-label={t('blocks.fieldDown', { field: label })}
              onClick={() =>
                setFields(
                  moved(
                    shown.map((item) => item.name),
                    index,
                    1,
                  ),
                )
              }
            >
              <ArrowDown />
            </Button>
          </span>
        ) : null}
      </li>
    );
  };

  return (
    <div className='grid gap-3'>
      {show('data') && block.kind === 'related' ? (
        <label className='grid gap-1 text-sm'>
          {t('blocks.relatedVia')}
          <select
            className={SELECT_CLASS}
            value={`${block.table ?? ''}.${block.via ?? ''}`}
            onChange={(event) => {
              const link = props.links.find(
                (item) =>
                  `${item.table.name}.${item.via.name}` === event.target.value,
              );
              if (link) props.onChange(relinkedBlock(block, link));
            }}
          >
            {props.links.map((link) => (
              <option
                key={`${link.table.name}.${link.via.name}`}
                value={`${link.table.name}.${link.via.name}`}
              >
                {t('blocks.relatedOption', {
                  table: link.table.title,
                  field: link.via.title,
                })}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      {show('data') && block.kind === 'kanban' && table ? (
        <label className='grid gap-1 text-sm'>
          {t('blocks.groupBy')}
          <select
            className={SELECT_CLASS}
            value={block.groupBy ?? ''}
            onChange={(event) => {
              const groupBy = event.target.value;
              props.onChange({
                ...block,
                groupBy,
                fields: block.fields.filter((name) => name !== groupBy),
              });
            }}
          >
            {groupFields(table).map((field) => (
              <option key={field.name} value={field.name}>
                {field.title}
              </option>
            ))}
          </select>
          <span className='text-xs text-muted-foreground'>
            {t('blocks.groupByHint')}
          </span>
        </label>
      ) : null}
      {show('data') && block.kind === 'calendar' && table ? (
        <label className='grid gap-1 text-sm'>
          {t('blocks.dateField')}
          <select
            className={SELECT_CLASS}
            value={block.dateField ?? ''}
            onChange={(event) =>
              props.onChange({ ...block, dateField: event.target.value })
            }
          >
            {dateFields(table).map((field) => (
              <option key={field.name} value={field.name}>
                {field.title}
              </option>
            ))}
          </select>
          <span className='text-xs text-muted-foreground'>
            {t('blocks.dateFieldHint')}
          </span>
        </label>
      ) : null}
      {show('data') &&
      block.kind === 'table' &&
      table &&
      groupFields(table).length ? (
        <label className='grid gap-1 text-sm'>
          {t('blocks.groupRows')}
          <select
            className={SELECT_CLASS}
            value={block.groupBy ?? ''}
            onChange={(event) => {
              const { groupBy: _groupBy, ...rest } = block;
              props.onChange(
                event.target.value
                  ? { ...rest, groupBy: event.target.value }
                  : rest,
              );
            }}
          >
            <option value=''>{t('blocks.noGroups')}</option>
            {groupFields(table).map((field) => (
              <option key={field.name} value={field.name}>
                {field.title}
              </option>
            ))}
          </select>
          <span className='text-xs text-muted-foreground'>
            {t('blocks.groupRowsHint')}
          </span>
        </label>
      ) : null}
      {show('general') ? (
        <label className='grid gap-1 text-sm'>
          {t('blocks.title')}
          <Input
            value={block.title ?? ''}
            maxLength={100}
            placeholder={t('blocks.titlePlaceholder')}
            onChange={(event) => {
              const { title: _title, ...rest } = block;
              props.onChange(
                event.target.value
                  ? { ...rest, title: event.target.value }
                  : rest,
              );
            }}
          />
        </label>
      ) : null}
      {show('general') && props.tabs ? (
        <label className='grid gap-1 text-sm'>
          {t('tabs.blockTab')}
          <Input
            list='visual-builder-page-tabs'
            value={block.tab ?? ''}
            maxLength={MAX_TAB_LENGTH}
            placeholder={t('tabs.noTab')}
            onChange={(event) => {
              const { tab: _tab, ...rest } = block;
              const tab = event.target.value.trimStart();
              props.onChange(tab ? { ...rest, tab } : rest);
            }}
          />
          <datalist id='visual-builder-page-tabs'>
            {props.tabs.map((tab) => (
              <option key={tab} value={tab} />
            ))}
          </datalist>
          <span className='text-xs text-muted-foreground'>
            {t('tabs.blockTabHint')}
          </span>
        </label>
      ) : null}
      {show('general') ? (
        <div className='grid grid-cols-2 gap-3'>
          <label className='grid gap-1 text-sm'>
            {t('blocks.width')}
            <select
              className={SELECT_CLASS}
              value={block.width ?? 12}
              onChange={(event) => {
                const { width: _width, ...rest } = block;
                const width = Number(event.target.value) as BlockWidth;
                props.onChange(width === 12 ? rest : { ...rest, width });
              }}
            >
              {BLOCK_WIDTHS.map((width) => (
                <option key={width} value={width}>
                  {t(`blocks.widths.w${String(width)}`)}
                </option>
              ))}
            </select>
          </label>
          {COLUMN_KINDS.includes(block.kind) ? (
            <label className='grid gap-1 text-sm'>
              {t('blocks.columns')}
              <select
                className={SELECT_CLASS}
                value={block.columns ?? 2}
                onChange={(event) => {
                  const { columns: _columns, ...rest } = block;
                  const columns = Number(event.target.value) as FieldColumns;
                  props.onChange(columns === 2 ? rest : { ...rest, columns });
                }}
              >
                {FIELD_COLUMNS.map((columns) => (
                  <option key={columns} value={columns}>
                    {t(`blocks.columnCounts.c${String(columns)}`)}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
        </div>
      ) : null}
      {show('data') && block.kind === 'chart' && table ? (
        <ChartSettings block={block} table={table} onChange={props.onChange} />
      ) : null}
      {show('data') ? (
        <fieldset hidden={block.kind === 'chart'}>
          <legend className='text-sm'>{t('blocks.fields')}</legend>
          <p className='text-xs text-muted-foreground'>
            {t('blocks.fieldsHint')}
          </p>
          <ul className='mt-1 grid gap-1'>
            {shown.map((field, index) => fieldRow(field, index))}
          </ul>
          {others.length ? (
            <ul
              className='mt-2 grid gap-1 border-t pt-2'
              aria-label={t('blocks.otherFields')}
            >
              {others.map((field) => fieldRow(field))}
            </ul>
          ) : null}
        </fieldset>
      ) : null}
      {show('appearance') &&
        choiceFields.map((field) => (
          <details key={field.name} className='rounded-lg border p-2'>
            <summary className='cursor-pointer text-sm'>
              {t('blocks.colorsOf', { field: fieldTitle(field, t) })}
            </summary>
            <div className='mt-2 grid gap-1'>
              {(field.choices ?? []).map((choice) => (
                <label
                  key={choice}
                  className='flex items-center justify-between gap-2 text-sm'
                >
                  <span className='truncate'>{choice}</span>
                  <select
                    className='h-7 rounded border border-input bg-transparent px-1 text-xs'
                    aria-label={t('blocks.colorOf', {
                      field: fieldTitle(field, t),
                      value: choice,
                    })}
                    value={block.colors?.[field.name]?.[choice] ?? ''}
                    onChange={(event) =>
                      setColor(
                        field.name,
                        choice,
                        event.target.value as BadgeColor | '',
                      )
                    }
                  >
                    <option value=''>{t('blocks.noColor')}</option>
                    {BADGE_COLORS.map((color) => (
                      <option key={color} value={color}>
                        {t(`blocks.colorNames.${color}`)}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
          </details>
        ))}
      {show('appearance') &&
      block.kind === 'table' &&
      (block.views ?? []).length > 0 ? (
        <label className='flex items-center gap-2 text-sm'>
          <input
            type='checkbox'
            className='size-4'
            checked={block.counts === true}
            onChange={(event) => {
              const { counts: _counts, ...rest } = block;
              props.onChange(
                event.target.checked ? { ...rest, counts: true } : rest,
              );
            }}
          />
          {t('blocks.counts')}
        </label>
      ) : null}
      {show('behaviour') && LIST_KINDS.includes(block.kind) && props.pages ? (
        <label className='grid gap-1 text-sm'>
          {t('blocks.opens')}
          <select
            className={SELECT_CLASS}
            value={block.opens ?? ''}
            onChange={(event) => {
              const { opens: _opens, ...rest } = block;
              props.onChange(
                event.target.value
                  ? { ...rest, opens: event.target.value }
                  : rest,
              );
            }}
          >
            <option value=''>{t('blocks.opensNothing')}</option>
            {props.pages.map((page) => (
              <option key={page.name} value={page.name}>
                {page.title}
              </option>
            ))}
          </select>
          <span className='text-xs text-muted-foreground'>
            {t('blocks.opensHint')}
          </span>
        </label>
      ) : null}
      {show('behaviour') && block.kind === 'details' ? (
        <label className='flex items-center gap-2 text-sm'>
          <input
            type='checkbox'
            className='size-4'
            checked={block.editInPlace === true}
            onChange={(event) => {
              const { editInPlace: _editInPlace, ...rest } = block;
              props.onChange(
                event.target.checked ? { ...rest, editInPlace: true } : rest,
              );
            }}
          />
          {t('blocks.editInPlace')}
        </label>
      ) : null}
      {show('behaviour') && block.kind === 'details' && table ? (
        <ButtonsEditor
          table={table}
          buttons={block.buttons ?? []}
          onChange={(buttons) => {
            const { buttons: _buttons, ...rest } = block;
            props.onChange(buttons.length ? { ...rest, buttons } : rest);
          }}
        />
      ) : null}
      {show('data') &&
      block.kind === 'table' &&
      shown.some((field) => totalKindsOf(field).length) ? (
        <details className='rounded-lg border p-2'>
          <summary className='cursor-pointer text-sm'>
            {t('totals.title')}
          </summary>
          <p className='mt-1 text-xs text-muted-foreground'>
            {t('totals.hint')}
          </p>
          <div className='mt-2 grid gap-1'>
            {shown
              .filter((field) => totalKindsOf(field).length)
              .map((field) => (
                <label
                  key={field.name}
                  className='flex items-center justify-between gap-2 text-sm'
                >
                  <span className='truncate'>{fieldTitle(field, t)}</span>
                  <select
                    className='h-7 rounded border border-input bg-transparent px-1 text-xs'
                    aria-label={t('totals.of', {
                      field: fieldTitle(field, t),
                    })}
                    value={block.totals?.[field.name] ?? ''}
                    onChange={(event) =>
                      setTotal(field.name, event.target.value as TotalKind | '')
                    }
                  >
                    <option value=''>{t('totals.none')}</option>
                    {totalKindsOf(field).map((kind) => (
                      <option key={kind} value={kind}>
                        {t(`totals.names.${kind}`)}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
          </div>
        </details>
      ) : null}
      {show('appearance') && block.kind === 'table' && table ? (
        <RowColorsEditor
          table={table}
          colors={block.rowColors ?? []}
          onChange={(rowColors) => {
            const { rowColors: _rowColors, ...rest } = block;
            props.onChange(rowColors.length ? { ...rest, rowColors } : rest);
          }}
        />
      ) : null}
      {show('data') && FILTER_KINDS.includes(block.kind) && table ? (
        <BlockFilterEditor
          table={table}
          filter={block.filter ?? []}
          onChange={(filter) => {
            const { filter: _filter, ...rest } = block;
            props.onChange(filter.length ? { ...rest, filter } : rest);
          }}
        />
      ) : null}
      {show('data') && block.kind === 'table' && table ? (
        <ViewsEditor
          table={table}
          views={block.views ?? []}
          onChange={(views) => {
            const { views: _views, ...rest } = block;
            props.onChange(views.length ? { ...rest, views } : rest);
          }}
        />
      ) : null}
      {show('data') && props.invalid ? (
        <p role='alert' className='text-sm text-destructive'>
          {t(
            block.fields.length === 0
              ? 'blocks.noFields'
              : block.kind === 'form'
                ? 'blocks.missingRequired'
                : 'buttons.untitledProblem',
          )}
        </p>
      ) : null}
    </div>
  );
}

/**
 * What a chart block shows: its type, its total, picked among the totals each field has that fit the type, counting
 * the records first, the field it groups the records by and, for a date, the period of each group, the field that
 * splits each group, and the goal of a KPI card or gauge; a scatter chart its two number fields instead. Changing the
 * type keeps what fits it, so the block is always one the server accepts.
 */
function ChartSettings(props: {
  readonly block: PageBlock;
  readonly table: TableView;
  readonly onChange: (block: PageBlock) => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const { block, table } = props;
  const chart: BlockChart = block.chart ?? { type: 'number', total: 'count' };
  const measures = chartMeasures(table, chart.type);
  // The tables the link fields link to, whose fields a chart may also group by: tickets by the city of their place.
  const linked = useTableViews([
    ...new Set(
      table.fields.flatMap((field) =>
        field.kind === 'link' && field.target ? [field.target] : [],
      ),
    ),
  ]);
  const groups = chartGroupOptions(table, linked);
  const group = groups.find((option) => option.value === block.groupBy)?.field;
  const seriesOptions = chartSeriesFields(table, block.groupBy);
  const numbers = chartNumberFields(table);
  const label = (field: FieldView, total: TotalKind) =>
    field.name === 'id'
      ? t('charts.recordCount')
      : t(`charts.totals.${total}`, { field: fieldTitle(field, t) });
  const setChart = (change: Partial<BlockChart>) => {
    const next = { ...chart, ...change };
    for (const key of Object.keys(change) as (keyof BlockChart)[])
      if (change[key] === undefined)
        delete (next as Record<string, unknown>)[key];
    props.onChange({ ...block, chart: next });
  };
  return (
    <div className='grid gap-3'>
      <label className='grid gap-1 text-sm'>
        {t('charts.type')}
        <select
          className={SELECT_CLASS}
          value={chart.type}
          onChange={(event) =>
            props.onChange(
              retypeChart(
                block,
                table,
                event.target.value as ChartType,
                linked,
              ),
            )
          }
        >
          {CHART_TYPES.map((type) => (
            <option key={type} value={type} disabled={!canChart(table, type)}>
              {t(`charts.types.${type}`)}
            </option>
          ))}
        </select>
      </label>
      {chart.type === 'scatter' ? (
        (['x', 'y'] as const).map((axis, index) => (
          <label key={axis} className='grid gap-1 text-sm'>
            {t(`charts.${axis}Axis`)}
            <select
              className={SELECT_CLASS}
              value={block.fields[index] ?? ''}
              onChange={(event) => {
                const fields = [...block.fields];
                fields[index] = event.target.value;
                props.onChange({ ...block, fields });
              }}
            >
              {numbers.map((field) => (
                <option key={field.name} value={field.name}>
                  {field.title}
                </option>
              ))}
            </select>
          </label>
        ))
      ) : (
        <label className='grid gap-1 text-sm'>
          {t('charts.measure')}
          <select
            className={SELECT_CLASS}
            value={`${chart.total}.${block.fields[0] ?? 'id'}`}
            onChange={(event) => {
              const [total, field] = event.target.value.split('.') as [
                TotalKind,
                string,
              ];
              props.onChange({
                ...block,
                fields: [field],
                chart: { ...chart, total },
              });
            }}
          >
            {measures.map(({ field, total }) => (
              <option
                key={`${total}.${field.name}`}
                value={`${total}.${field.name}`}
              >
                {label(field, total)}
              </option>
            ))}
          </select>
        </label>
      )}
      {chartHasGroups(chart.type) ? (
        <label className='grid gap-1 text-sm'>
          {t('charts.groupBy')}
          <select
            className={SELECT_CLASS}
            value={block.groupBy ?? ''}
            onChange={(event) =>
              props.onChange(
                retypeChart(
                  { ...block, groupBy: event.target.value },
                  table,
                  chart.type,
                  linked,
                ),
              )
            }
          >
            {groups
              .filter((option) => !option.link)
              .map(({ value, field }) => (
                <option key={value} value={value}>
                  {fieldTitle(field, t)}
                </option>
              ))}
            {table.fields
              .filter((link) => groups.some((option) => option.link === link))
              .map((link) => (
                <optgroup
                  key={link.name}
                  label={t('charts.linkedGroup', { link: link.title })}
                >
                  {groups
                    .filter((option) => option.link === link)
                    .map(({ value, field }) => (
                      <option key={value} value={value}>
                        {`${link.title} › ${fieldTitle(field, t)}`}
                      </option>
                    ))}
                </optgroup>
              ))}
          </select>
        </label>
      ) : null}
      {group && isTimeField(group) ? (
        <label className='grid gap-1 text-sm'>
          {t('charts.bucket')}
          <select
            className={SELECT_CLASS}
            value={chart.bucket ?? 'month'}
            onChange={(event) =>
              setChart({ bucket: event.target.value as DateBucket })
            }
          >
            {DATE_BUCKETS.map((bucket) => (
              <option key={bucket} value={bucket}>
                {t(`charts.buckets.${bucket}`)}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      {SERIES_CHART_TYPES.includes(chart.type) ? (
        <label className='grid gap-1 text-sm'>
          {t(chart.type === 'heatmap' ? 'charts.rowsBy' : 'charts.seriesBy')}
          <select
            className={SELECT_CLASS}
            value={chart.seriesBy ?? ''}
            onChange={(event) =>
              setChart({ seriesBy: event.target.value || undefined })
            }
          >
            {chart.type === 'heatmap' ? null : (
              <option value=''>{t('charts.noSeries')}</option>
            )}
            {seriesOptions.map((field) => (
              <option key={field.name} value={field.name}>
                {field.title}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      {SINGLE_CHART_TYPES.includes(chart.type) ? (
        <label className='grid gap-1 text-sm'>
          {t(chart.type === 'gauge' ? 'charts.gaugeGoal' : 'charts.goal')}
          <Input
            type='number'
            min={0}
            step='any'
            required={chart.type === 'gauge'}
            value={chart.goal ?? ''}
            onChange={(event) => {
              const goal = Number(event.target.value);
              setChart({
                goal:
                  event.target.value !== '' && Number.isFinite(goal) && goal > 0
                    ? goal
                    : chart.type === 'gauge'
                      ? (chart.goal ?? DEFAULT_GOAL)
                      : undefined,
              });
            }}
          />
        </label>
      ) : null}
    </div>
  );
}
