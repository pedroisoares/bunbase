import { useLocale, useTranslation } from '@nocobase/i18n/client';
import { RotateCcw } from 'lucide-react';
import { useState, type ReactElement } from 'react';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import type { DataTableView, TrashEntry } from '../../shared/data.js';
import { labelFieldOf } from '../../shared/tables.js';
import { TRASH_PAGE_SIZE, useRestoreRecord, useTrash } from '../api.js';
import { useRecordFormat } from '../lib/record-format.js';
import { errorKey } from '../lib/names.js';
import { Button } from './ui/button.js';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from './ui/dialog.js';

/** How many values of a deleted record the trash shows beside its name. */
const SHOWN_VALUES = 3;

/**
 * The trash of a table: its deleted records, last deleted first, each with who deleted it and when and a few of its
 * values, and a button that brings it back as it was.
 */
export function TrashDialog(props: {
  readonly table: DataTableView;
  readonly onClose: () => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const [page, setPage] = useState(1);
  const trash = useTrash(props.table.name, page);
  const total = trash.data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / TRASH_PAGE_SIZE));
  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : props.onClose())}>
      <DialogContent className='sm:max-w-2xl'>
        <DialogHeader>
          <DialogTitle>
            {t('trash.title', { table: props.table.title })}
          </DialogTitle>
          <DialogDescription>{t('trash.description')}</DialogDescription>
        </DialogHeader>
        {trash.isError ? (
          <p role='alert' className='text-sm text-destructive'>
            {t(errorKey(trash.error))}
          </p>
        ) : !trash.data ? (
          <p role='status' className='text-sm text-muted-foreground'>
            {t('page.loading')}
          </p>
        ) : trash.data.entries.length === 0 ? (
          <p className='py-6 text-center text-sm text-muted-foreground'>
            {t('trash.empty')}
          </p>
        ) : (
          <ul className='grid max-h-[60vh] gap-2 overflow-y-auto'>
            {trash.data.entries.map((entry) => (
              <TrashItem
                key={entry.recordId}
                table={props.table}
                entry={entry}
              />
            ))}
          </ul>
        )}
        {pages > 1 ? (
          <div className='flex items-center justify-end gap-2 text-sm'>
            <Button
              variant='outline'
              size='sm'
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
            >
              {t('records.previous')}
            </Button>
            <span>{t('records.page', { page, pages })}</span>
            <Button
              variant='outline'
              size='sm'
              disabled={page >= pages}
              onClick={() => setPage(page + 1)}
            >
              {t('records.next')}
            </Button>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function TrashItem(props: {
  readonly table: DataTableView;
  readonly entry: TrashEntry;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const { locale } = useLocale();
  const restore = useRestoreRecord(props.table.name);
  const format = useRecordFormat({
    yes: t('records.yes'),
    no: t('records.no'),
    someone: t('records.someone'),
  });
  const { entry } = props;
  const label = labelFieldOf(props.table);
  const name =
    (label && typeof entry.values[label] === 'string'
      ? entry.values[label]
      : '') || `#${String(entry.recordId)}`;
  const shown = props.table.fields
    .filter(
      (field) =>
        field.kind !== 'system' &&
        field.name !== label &&
        entry.values[field.name] !== undefined,
    )
    .slice(0, SHOWN_VALUES);
  const when = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(entry.deletedAt));
  const who = entry.actor
    ? entry.actor.name
    : entry.rule
      ? t('history.byRule', { rule: entry.rule })
      : t('history.bySystem');
  return (
    <li className='flex items-start justify-between gap-3 rounded-lg border p-3 text-sm'>
      <div className='grid min-w-0 gap-1'>
        <p className='font-medium'>
          {name}{' '}
          <span className='font-normal text-muted-foreground'>
            #{entry.recordId}
          </span>
        </p>
        <p className='text-xs text-muted-foreground'>
          {t('trash.deletedBy', { who, when })}
        </p>
        {shown.length ? (
          <p className='truncate text-xs'>
            {shown
              .map(
                (field) =>
                  `${field.title}: ${format(field, entry.values[field.name])}`,
              )
              .join(' · ')}
          </p>
        ) : null}
        {restore.isError ? (
          <p role='alert' className='text-xs text-destructive'>
            {t(errorKey(restore.error))}
          </p>
        ) : null}
        {restore.isSuccess && restore.data.id !== entry.recordId ? (
          <p role='status' className='text-xs text-muted-foreground'>
            {t('trash.newId', { id: restore.data.id })}
          </p>
        ) : null}
      </div>
      <Button
        size='sm'
        variant='outline'
        disabled={restore.isPending}
        onClick={() => restore.mutate(entry.recordId)}
      >
        <RotateCcw data-icon='inline-start' />
        {t('trash.restore')}
      </Button>
    </li>
  );
}
