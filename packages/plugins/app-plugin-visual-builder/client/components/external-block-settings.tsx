import { useTranslation } from '@nocobase/i18n/client';
import { ArrowDown, ArrowUp } from 'lucide-react';
import type { ReactElement } from 'react';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import { filterable, type ExternalFieldView } from '../../shared/external.js';
import {
  BLOCK_WIDTHS,
  MAX_TAB_LENGTH,
  type BlockWidth,
  type PageBlock,
} from '../../shared/pages.js';
import type { TableView } from '../../shared/tables.js';
import { useExternalTables } from '../external-api.js';
import {
  externalBlockColumns,
  externalErrorKey,
  newExternalBlock,
} from '../lib/external.js';
import { moved } from '../lib/page-draft.js';
import { Button } from './ui/button.js';
import { Input } from './ui/input.js';

const SELECT_CLASS =
  'h-8 w-full rounded-lg border border-input bg-transparent px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30';

/**
 * What an external block shows: the external table, its columns in the order chosen, and optionally the column that
 * equals a field of the record the page shows, so a customer's page lists that customer's orders in another system;
 * then its heading, tab and width.
 */
export function ExternalBlockSettings(props: {
  /** The page's table, whose fields a block may match records by. */
  readonly table?: TableView;
  readonly block: PageBlock;
  readonly onChange: (block: PageBlock) => void;
  readonly tabs?: readonly string[];
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const { block } = props;
  const tables = useExternalTables();
  const external = tables.data?.find((item) => item.name === block.table);
  const columns = external ? externalBlockColumns(external) : [];
  const byName = new Map(columns.map((field) => [field.name, field]));
  const shown = block.fields.flatMap((name) => byName.get(name) ?? []);
  const others = columns.filter((field) => !block.fields.includes(field.name));
  const keys = columns.filter(filterable);
  const matchable = (props.table?.fields ?? []).filter(
    (field) => field.kind !== 'attachment' && field.kind !== 'longText',
  );
  const setFields = (fields: string[]) => props.onChange({ ...block, fields });

  const row = (field: ExternalFieldView, index?: number) => {
    const on = index !== undefined;
    return (
      <li key={field.name} className='flex items-center justify-between gap-2'>
        <label className='flex min-w-0 items-center gap-2 text-sm'>
          <input
            type='checkbox'
            className='size-4 shrink-0'
            checked={on}
            onChange={(event) =>
              setFields(
                event.target.checked
                  ? [...block.fields, field.name]
                  : block.fields.filter((name) => name !== field.name),
              )
            }
          />
          <span className='truncate'>{field.title}</span>
        </label>
        {on ? (
          <span className='flex shrink-0 items-center'>
            <Button
              size='icon-xs'
              variant='ghost'
              disabled={index === 0}
              aria-label={t('blocks.fieldUp', { field: field.title })}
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
              aria-label={t('blocks.fieldDown', { field: field.title })}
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
      <label className='grid gap-1 text-sm'>
        {t('external.block.table')}
        <select
          className={SELECT_CLASS}
          value={block.table ?? ''}
          onChange={(event) => {
            const next = tables.data?.find(
              (item) => item.name === event.target.value,
            );
            if (!next) return;
            const { via: _via, match: _match, ...rest } = block;
            props.onChange({
              ...rest,
              ...newExternalBlock(next),
            });
          }}
        >
          {external ? null : <option value={block.table ?? ''}>—</option>}
          {(tables.data ?? []).map((item) => (
            <option key={item.name} value={item.name}>
              {item.title}
            </option>
          ))}
        </select>
        {tables.isError ? (
          <span role='alert' className='text-xs text-destructive'>
            {t(externalErrorKey(tables.error))}
          </span>
        ) : null}
      </label>
      {external ? (
        <div className='grid grid-cols-2 gap-3'>
          <label className='grid gap-1 text-sm'>
            {t('external.block.via')}
            <select
              className={SELECT_CLASS}
              value={block.via ?? ''}
              onChange={(event) => {
                const { via: _via, match: _match, ...rest } = block;
                const via = event.target.value;
                const [first] = matchable;
                props.onChange(
                  via
                    ? {
                        ...rest,
                        via,
                        match: block.match ?? first?.name ?? 'id',
                      }
                    : rest,
                );
              }}
            >
              <option value=''>{t('external.block.everyRecord')}</option>
              {keys.map((field) => (
                <option key={field.name} value={field.name}>
                  {field.title}
                </option>
              ))}
            </select>
          </label>
          {block.via !== undefined ? (
            <label className='grid gap-1 text-sm'>
              {t('external.block.match')}
              <select
                className={SELECT_CLASS}
                value={block.match ?? ''}
                onChange={(event) =>
                  props.onChange({ ...block, match: event.target.value })
                }
              >
                {matchable.map((field) => (
                  <option key={field.name} value={field.name}>
                    {field.kind === 'system'
                      ? t(`table.systemTitles.${field.name}`)
                      : field.title}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          <p className='col-span-2 text-xs text-muted-foreground'>
            {t('external.block.viaHint')}
          </p>
        </div>
      ) : null}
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
      {props.tabs ? (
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
        </label>
      ) : null}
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
      <fieldset>
        <legend className='text-sm'>{t('blocks.fields')}</legend>
        <ul className='mt-1 grid gap-1'>
          {shown.map((field, index) => row(field, index))}
        </ul>
        {others.length ? (
          <ul
            className='mt-2 grid gap-1 border-t pt-2'
            aria-label={t('blocks.otherFields')}
          >
            {others.map((field) => row(field))}
          </ul>
        ) : null}
      </fieldset>
    </div>
  );
}
