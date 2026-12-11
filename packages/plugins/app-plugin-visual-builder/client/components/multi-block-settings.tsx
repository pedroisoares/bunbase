import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import {
  BLOCK_WIDTHS,
  COLUMN_KINDS,
  FIELD_COLUMNS,
  MAX_TAB_LENGTH,
  type BlockWidth,
  type FieldColumns,
  type PageBlock,
} from '../../shared/pages.js';
import { Input } from './ui/input.js';

const SELECT_CLASS =
  'h-8 w-full rounded-lg border border-input bg-transparent px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30';

/** The value every one of `values` holds, or nothing when they differ. */
function shared<T>(values: readonly T[]): T | undefined {
  const [first] = values;
  return values.every((value) => value === first) ? first : undefined;
}

/**
 * The properties several selected blocks share, as an IDE's object inspector shows a multiple selection: the tab they
 * sit on, their width and, when every one is a form or details block, the columns of their fields. A property the
 * blocks hold differently shows «Mixed» until it is set, and a change applies to every one of them.
 */
export function MultiBlockSettings(props: {
  readonly blocks: readonly PageBlock[];
  /** The page's tabs, offered for the blocks' own. */
  readonly tabs: readonly string[];
  readonly onChange: (change: (block: PageBlock) => PageBlock) => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const { blocks } = props;
  const width = shared(blocks.map((block) => block.width ?? 12));
  const tab = shared(blocks.map((block) => block.tab ?? ''));
  const columned = blocks.every((block) => COLUMN_KINDS.includes(block.kind));
  const columns = shared(blocks.map((block) => block.columns ?? 2));
  const mixed = t('inspector.multi.mixed');
  return (
    <div className='grid gap-2 px-3 py-3 text-sm [&_label.grid]:grid-cols-[minmax(0,7rem)_minmax(0,1fr)] [&_label.grid]:items-center [&_label.grid]:gap-x-2 [&_label.grid>span]:col-span-2'>
      <p className='text-xs text-muted-foreground'>
        {t('inspector.multi.hint')}
      </p>
      <label className='grid gap-1 text-sm'>
        {t('tabs.blockTab')}
        <Input
          list='visual-builder-multi-tabs'
          value={tab ?? ''}
          maxLength={MAX_TAB_LENGTH}
          placeholder={tab === undefined ? mixed : t('tabs.noTab')}
          onChange={(event) => {
            const value = event.target.value.trimStart();
            props.onChange((block) => {
              const { tab: _tab, ...rest } = block;
              return value ? { ...rest, tab: value } : rest;
            });
          }}
        />
      </label>
      <datalist id='visual-builder-multi-tabs'>
        {props.tabs.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>
      <label className='grid gap-1 text-sm'>
        {t('blocks.width')}
        <select
          className={SELECT_CLASS}
          value={width === undefined ? '' : String(width)}
          onChange={(event) => {
            if (!event.target.value) return;
            const value = Number(event.target.value) as BlockWidth;
            props.onChange((block) => {
              const { width: _width, ...rest } = block;
              return value === 12 ? rest : { ...rest, width: value };
            });
          }}
        >
          {width === undefined ? <option value=''>{mixed}</option> : null}
          {BLOCK_WIDTHS.map((value) => (
            <option key={value} value={value}>
              {t(`blocks.widths.w${String(value)}`)}
            </option>
          ))}
        </select>
      </label>
      {columned ? (
        <label className='grid gap-1 text-sm'>
          {t('blocks.columns')}
          <select
            className={SELECT_CLASS}
            value={columns === undefined ? '' : String(columns)}
            onChange={(event) => {
              if (!event.target.value) return;
              const value = Number(event.target.value) as FieldColumns;
              props.onChange((block) => {
                const { columns: _columns, ...rest } = block;
                return value === 2 ? rest : { ...rest, columns: value };
              });
            }}
          >
            {columns === undefined ? <option value=''>{mixed}</option> : null}
            {FIELD_COLUMNS.map((value) => (
              <option key={value} value={value}>
                {t(`blocks.columnCounts.c${String(value)}`)}
              </option>
            ))}
          </select>
        </label>
      ) : null}
    </div>
  );
}
