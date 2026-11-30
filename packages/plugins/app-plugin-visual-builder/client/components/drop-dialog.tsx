import { useTranslation } from '@nocobase/i18n/client';
import { useState, type ReactElement } from 'react';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import type { TableChange } from '../../shared/tables.js';
import { useChangePreview, useTableAction } from '../api.js';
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

/**
 * Confirms dropping a table or a field: it shows how many records lose their data, as the server's preview counts
 * them, and drops only once the person types the name of what is dropped.
 */
export function DropDialog(props: {
  readonly change: Extract<TableChange, { type: 'dropTable' | 'dropField' }>;
  readonly title: string;
  readonly onClose: () => void;
  readonly onDropped: () => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const { change } = props;
  const expected = change.type === 'dropTable' ? change.table : change.field;
  const preview = useChangePreview(change);
  const action = useTableAction();
  const [typed, setTyped] = useState('');

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : props.onClose())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {t(
              change.type === 'dropTable'
                ? 'drop.tableTitle'
                : 'drop.fieldTitle',
              {
                title: props.title,
              },
            )}
          </DialogTitle>
          <DialogDescription>
            {t(
              change.type === 'dropTable'
                ? 'drop.tableWarning'
                : 'drop.fieldWarning',
            )}
          </DialogDescription>
        </DialogHeader>
        {preview.isPending ? (
          <p role='status' className='text-sm text-muted-foreground'>
            {t('page.loading')}
          </p>
        ) : preview.isError ? (
          <p role='alert' className='text-sm text-destructive'>
            {t(errorKey(preview.error))}
          </p>
        ) : (
          <p className='text-sm font-medium'>
            {t('drop.records', { count: preview.data.affectedRecords ?? 0 })}
          </p>
        )}
        <label className='grid gap-1 text-sm'>
          {t('drop.typeName', { name: expected })}
          <Input
            value={typed}
            autoComplete='off'
            onChange={(event) => setTyped(event.target.value)}
          />
        </label>
        {action.isError ? (
          <p role='alert' className='text-sm text-destructive'>
            {t(errorKey(action.error))}
          </p>
        ) : null}
        <DialogFooter>
          <Button variant='outline' onClick={props.onClose}>
            {t('actions.cancel')}
          </Button>
          <Button
            variant='destructive'
            disabled={
              typed !== expected || action.isPending || !preview.isSuccess
            }
            onClick={() =>
              action.mutate(
                change.type === 'dropTable'
                  ? { type: 'dropTable', table: change.table, confirm: typed }
                  : {
                      type: 'dropField',
                      table: change.table,
                      field: change.field,
                      confirm: typed,
                    },
                { onSuccess: props.onDropped },
              )
            }
          >
            {t('drop.confirm')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
