import { useTranslation } from '@nocobase/i18n/client';
import { useState, type ReactElement } from 'react';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import type { EmptyTablePreview, EmptyTableResult } from '../../shared/data.js';
import { useEmptyPreview, useEmptyTable } from '../api.js';
import { errorKey } from '../lib/names.js';
import { Button } from './ui/button.js';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './ui/dialog.js';
import { Input } from './ui/input.js';

/** The records of other tables that keep a table from being emptied, as the server's preview lists them. */
export function LinkedRecordsNotice(props: {
  readonly preview: EmptyTablePreview;
}): ReactElement | null {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  if (!props.preview.linked.length) return null;
  return (
    <div role='alert' className='grid gap-1 text-sm text-destructive'>
      <p className='font-medium'>{t('empty.linked')}</p>
      <ul className='list-disc pl-5'>
        {props.preview.linked.map((link) => (
          <li key={`${link.table}.${link.field}`}>
            {t('empty.linkedItem', {
              table: link.tableTitle,
              field: link.fieldTitle,
              n: link.count,
            })}
          </li>
        ))}
      </ul>
      <p className='text-muted-foreground'>{t('empty.linkedHint')}</p>
    </div>
  );
}

/** Asks for the table's name, which the person types to confirm that its records are deleted. */
export function ConfirmName(props: {
  readonly name: string;
  readonly value: string;
  readonly onChange: (value: string) => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  return (
    <label className='grid gap-1 text-sm'>
      {t('drop.typeName', { name: props.name })}
      <Input
        value={props.value}
        autoComplete='off'
        onChange={(event) => props.onChange(event.target.value)}
      />
    </label>
  );
}

/**
 * Empties a table: it shows how many records go and whether the ids start again at 1, refuses while records of other
 * tables link to these, and empties only once the person types the table's name.
 */
export function EmptyTableDialog(props: {
  readonly table: string;
  readonly title: string;
  readonly onClose: () => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const preview = useEmptyPreview(props.table);
  const action = useEmptyTable(props.table);
  const [typed, setTyped] = useState('');
  const [done, setDone] = useState<EmptyTableResult>();

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : props.onClose())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('empty.title', { title: props.title })}</DialogTitle>
          <DialogDescription>{t('empty.warning')}</DialogDescription>
        </DialogHeader>
        {done ? (
          <p role='status' className='text-sm font-medium text-primary'>
            {t('empty.done', { count: done.deleted })}{' '}
            {done.idsRestarted ? t('empty.idsRestarted') : t('empty.idsKept')}
          </p>
        ) : preview.isPending ? (
          <p role='status' className='text-sm text-muted-foreground'>
            {t('page.loading')}
          </p>
        ) : preview.isError ? (
          <p role='alert' className='text-sm text-destructive'>
            {t(errorKey(preview.error))}
          </p>
        ) : (
          <>
            <p className='text-sm font-medium'>
              {t('empty.records', { count: preview.data.records })}
            </p>
            <p className='text-sm text-muted-foreground'>
              {preview.data.restartsIds
                ? t('empty.restartsIds')
                : t('empty.keepsIds')}
            </p>
            <LinkedRecordsNotice preview={preview.data} />
            {preview.data.linked.length ? null : (
              <ConfirmName
                name={props.table}
                value={typed}
                onChange={setTyped}
              />
            )}
          </>
        )}
        {action.isError ? (
          <p role='alert' className='text-sm text-destructive'>
            {t(errorKey(action.error))}
          </p>
        ) : null}
        <DialogFooter>
          <Button variant='outline' onClick={props.onClose}>
            {done ? t('import.close') : t('actions.cancel')}
          </Button>
          {done ? null : (
            <Button
              variant='destructive'
              disabled={
                typed !== props.table ||
                action.isPending ||
                !preview.isSuccess ||
                preview.data.linked.length > 0
              }
              onClick={() =>
                action.mutate({ confirm: typed }, { onSuccess: setDone })
              }
            >
              {t('empty.confirm')}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
