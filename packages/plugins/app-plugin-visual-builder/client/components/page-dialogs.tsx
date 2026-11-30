import { useTranslation } from '@nocobase/i18n/client';
import { useState, type ReactElement } from 'react';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import { isPageName, type PageView } from '../../shared/pages.js';
import { usePageAction, useTable, useTables } from '../api.js';
import { errorKey, suggestName } from '../lib/names.js';
import { defaultBlocks } from '../lib/page-draft.js';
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

const SELECT_CLASS =
  'h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30';

/** Creates a page on a table, starting with the table's records and a form that adds one. */
export function CreatePageDialog(props: {
  readonly onClose: () => void;
  readonly onCreated: (page: PageView) => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const action = usePageAction();
  const tables = useTables();
  const [title, setTitle] = useState('');
  const [name, setName] = useState('');
  const [nameEdited, setNameEdited] = useState(false);
  const [description, setDescription] = useState('');
  const [tableName, setTableName] = useState('');
  const table = useTable(tableName, tableName !== '');
  const ready =
    title.trim() !== '' && isPageName(name) && table.isSuccess && !!tableName;

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : props.onClose())}>
      <DialogContent className='sm:max-w-xl'>
        <DialogHeader>
          <DialogTitle>{t('pages.createTitle')}</DialogTitle>
          <DialogDescription>{t('pages.createDescription')}</DialogDescription>
        </DialogHeader>
        <div className='grid gap-3 sm:grid-cols-2'>
          <label className='grid gap-1 text-sm'>
            {t('pages.pageTitle')}
            <Input
              value={title}
              maxLength={100}
              onChange={(event) => {
                setTitle(event.target.value);
                if (!nameEdited) setName(suggestName(event.target.value));
              }}
            />
          </label>
          <label className='grid gap-1 text-sm'>
            {t('pages.pageName')}
            <Input
              value={name}
              maxLength={40}
              aria-invalid={(name !== '' && !isPageName(name)) || undefined}
              onChange={(event) => {
                setName(event.target.value);
                setNameEdited(true);
              }}
            />
            <span className='text-xs text-muted-foreground'>
              {t('pages.nameHint')}
            </span>
          </label>
          <label className='grid gap-1 text-sm sm:col-span-2'>
            {t('pages.table')}
            <select
              className={SELECT_CLASS}
              value={tableName}
              onChange={(event) => setTableName(event.target.value)}
            >
              <option value=''>{t('pages.chooseTable')}</option>
              {(tables.data ?? []).map((item) => (
                <option key={item.name} value={item.name}>
                  {item.title}
                </option>
              ))}
            </select>
          </label>
          <label className='grid gap-1 text-sm sm:col-span-2'>
            {t('tables.description')}
            <Input
              value={description}
              maxLength={500}
              onChange={(event) => setDescription(event.target.value)}
            />
          </label>
        </div>
        {tables.isSuccess && tables.data.length === 0 ? (
          <p className='text-sm text-muted-foreground'>{t('pages.noTables')}</p>
        ) : null}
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
            disabled={!ready || action.isPending}
            onClick={() => {
              if (!table.data) return;
              action.mutate(
                {
                  type: 'create',
                  page: {
                    name,
                    title: title.trim(),
                    ...(description.trim()
                      ? { description: description.trim() }
                      : {}),
                    table: tableName,
                    blocks: defaultBlocks(table.data),
                  },
                },
                { onSuccess: (page) => page && props.onCreated(page) },
              );
            }}
          >
            {t('pages.create')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Asks before deleting a page; its table and records stay. */
export function DeletePageDialog(props: {
  readonly page: PageView;
  readonly onClose: () => void;
  readonly onDeleted: () => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const action = usePageAction();
  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : props.onClose())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {t('pages.deleteTitle', { title: props.page.title })}
          </DialogTitle>
          <DialogDescription>{t('pages.deleteWarning')}</DialogDescription>
        </DialogHeader>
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
            disabled={action.isPending}
            onClick={() =>
              action.mutate(
                { type: 'delete', name: props.page.name },
                { onSuccess: props.onDeleted },
              )
            }
          >
            {t('pages.delete')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
