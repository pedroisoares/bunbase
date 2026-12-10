import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import type { ExternalDataTableView } from '../../shared/external.js';
import type { PageBlock } from '../../shared/pages.js';
import { useRecord } from '../api.js';
import { useExternalDataTable } from '../external-api.js';
import { externalErrorKey } from '../lib/external.js';
import { ExternalRecords } from './external-records.js';

/** The value a builder record's field holds, as an external column is compared with it: a linked record by its id. */
function matchValue(value: unknown): string | number | boolean | undefined {
  if (
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean'
  )
    return value;
  if (value && typeof value === 'object' && 'id' in value) {
    const id = value.id;
    return typeof id === 'number' || typeof id === 'string' ? id : undefined;
  }
  return undefined;
}

function Frame(props: {
  readonly block: PageBlock;
  readonly title?: string;
  readonly children: ReactElement;
}): ReactElement {
  const heading = props.block.title ?? props.title;
  return (
    <section className='rounded-lg border bg-card p-4 text-card-foreground'>
      {heading ? (
        <h2 className='mb-3 text-base font-semibold'>{heading}</h2>
      ) : null}
      {props.children}
    </section>
  );
}

function Records(props: {
  readonly block: PageBlock;
  readonly table: ExternalDataTableView;
  /** The builder table the page shows, and the record it is on, for a block that matches that record. */
  readonly pageTable: string;
  readonly selected?: number;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const { block } = props;
  const matching = block.via !== undefined && block.match !== undefined;
  const record = useRecord(
    props.pageTable,
    matching ? props.selected : undefined,
  );
  if (!matching)
    return <ExternalRecords table={props.table} fields={block.fields} />;
  if (props.selected === undefined)
    return (
      <p className='text-sm text-muted-foreground'>
        {t('external.block.chooseRecord')}
      </p>
    );
  if (record.isError)
    return (
      <p role='alert' className='text-sm text-destructive'>
        {t('external.block.recordFailed')}
      </p>
    );
  if (record.isPending)
    return (
      <p role='status' className='text-sm text-muted-foreground'>
        {t('page.loading')}
      </p>
    );
  const value = matchValue(record.data[block.match ?? '']);
  if (value === undefined)
    return (
      <p className='text-sm text-muted-foreground'>
        {t('external.block.noValue')}
      </p>
    );
  return (
    <ExternalRecords
      key={`${String(props.selected)}:${String(value)}`}
      table={props.table}
      fields={block.fields}
      fixed={[{ field: block.via ?? '', operator: 'eq', value }]}
    />
  );
}

/** Reads the external table of a block the page does not list yet, as while the page is edited. */
function Unsaved(props: {
  readonly block: PageBlock;
  readonly pageTable: string;
  readonly selected?: number;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const table = useExternalDataTable(props.block.table ?? '');
  if (table.isError)
    return (
      <Frame block={props.block}>
        <p role='alert' className='text-sm text-destructive'>
          {t(externalErrorKey(table.error))}
        </p>
      </Frame>
    );
  if (table.isPending)
    return (
      <Frame block={props.block}>
        <p role='status' className='text-sm text-muted-foreground'>
          {t('page.loading')}
        </p>
      </Frame>
    );
  return (
    <Frame block={props.block} title={table.data.title}>
      <Records {...props} table={table.data} />
    </Frame>
  );
}

/**
 * An external block on a page: the records of an external table, read only, a page at a time; with `via`, only those
 * whose column equals the field `match` of the record the page shows. A block whose table the person may not read
 * shows nothing, as the page lists only the external tables they may read.
 */
export function ExternalBlock(props: {
  readonly block: PageBlock;
  /** The external tables the page lists for the person. */
  readonly tables: readonly ExternalDataTableView[];
  readonly pageTable: string;
  readonly selected?: number;
  readonly preview?: boolean;
}): ReactElement | null {
  const table = props.tables.find((item) => item.name === props.block.table);
  const shown = {
    block: props.block,
    pageTable: props.pageTable,
    ...(props.selected !== undefined ? { selected: props.selected } : {}),
  };
  if (!table) return props.preview ? <Unsaved {...shown} /> : null;
  return (
    <Frame block={props.block} title={table.title}>
      <Records {...shown} table={table} />
    </Frame>
  );
}
