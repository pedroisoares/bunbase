import { useTranslation } from '@nocobase/i18n/client';
import { ApiClientError } from '@nocobase/app-client';
import {
  ArchiveRestore,
  Eraser,
  FileUp,
  ListChecks,
  Lock,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { useState, type ReactElement } from 'react';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import {
  mayChange,
  type BuilderRecord,
  type DataTableView,
} from '../../shared/data.js';
import {
  RECORDS_PAGE_SIZE,
  useDataTable,
  useRecordAction,
  useRecords,
} from '../api.js';
import { errorKey } from '../lib/names.js';
import { PrintButton } from './document-print.js';
import { EmptyTableDialog } from './empty-dialog.js';
import { useRecordFormat } from '../lib/record-format.js';
import { editableFields } from '../lib/record-values.js';
import { ExportCsvButton } from './export-csv-button.js';
import { ImportDialog } from './import-dialog.js';
import { TrashDialog } from './trash-dialog.js';
import { BatchEditDialog } from './batch-edit-dialog.js';
import { RecordDialog } from './record-dialog.js';
import { useRecordQuery } from '../lib/use-record-query.js';
import { QueryBar, SortHeader } from './record-query.js';
import { Button } from './ui/button.js';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './ui/dialog.js';

/** Asks before deleting a record, which cannot be undone. */
export function DeleteRecordDialog(props: {
  readonly table: string;
  readonly record: BuilderRecord;
  readonly onClose: () => void;
  readonly onDeleted?: () => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const action = useRecordAction(props.table);
  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : props.onClose())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {t('records.deleteTitle', { id: props.record.id })}
          </DialogTitle>
          <DialogDescription>{t('records.deleteWarning')}</DialogDescription>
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
                { type: 'delete', id: props.record.id },
                {
                  onSuccess: () => {
                    props.onClose();
                    props.onDeleted?.();
                  },
                },
              )
            }
          >
            {t('records.delete')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

type Open =
  | { readonly kind: 'create' }
  | { readonly kind: 'import' }
  | { readonly kind: 'empty' }
  | { readonly kind: 'trash' }
  | { readonly kind: 'batch'; readonly ids: readonly number[] }
  | { readonly kind: 'edit'; readonly record: BuilderRecord }
  | { readonly kind: 'delete'; readonly record: BuilderRecord };

/**
 * The records of a builder table, as the person's role allows: reading needs «read» on the table, and the buttons to
 * add, change and delete appear only with the matching grant. Building the table grants none of them; whoever manages
 * the builder's tables (`manage`) may also empty it, or replace its records with an imported file.
 */
export function RecordsPanel(props: {
  readonly table: string;
  readonly manage?: boolean;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const table = useDataTable(props.table);

  if (table.isError)
    return table.error instanceof ApiClientError &&
      table.error.status === 403 ? (
      <div className='flex flex-col items-center gap-2 py-6 text-center'>
        <Lock aria-hidden className='size-6 text-muted-foreground' />
        <p className='text-sm font-medium'>{t('records.noAccess')}</p>
        <p className='max-w-md text-sm text-muted-foreground'>
          {t('records.noAccessDescription')}
        </p>
      </div>
    ) : (
      <p role='alert' className='text-sm text-destructive'>
        {t('records.loadFailed')}
      </p>
    );
  if (table.isPending)
    return (
      <p role='status' className='text-sm text-muted-foreground'>
        {t('page.loading')}
      </p>
    );

  return <RecordsList view={table.data} manage={props.manage === true} />;
}

/** The records of a table the person may read, with a search, conditions and an order. */
function RecordsList(props: {
  readonly view: DataTableView;
  readonly manage: boolean;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const { view } = props;
  const [open, setOpen] = useState<Open>();
  const state = useRecordQuery(view);
  const { page, setPage } = state;
  const records = useRecords(view.name, page, true, state.query);
  const format = useRecordFormat({
    yes: t('records.yes'),
    someone: t('records.someone'),
    no: t('records.no'),
    files: (count) => t('files.count', { count }),
  });
  const columns = editableFields(view.fields);
  const id = view.fields.find((field) => field.name === 'id');
  const updatedAt = view.fields.find((field) => field.name === 'updatedAt');
  const { permissions } = view;
  const total = records.data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / RECORDS_PAGE_SIZE));
  const close = () => setOpen(undefined);
  const [selected, setSelected] = useState<ReadonlySet<number>>(
    () => new Set(),
  );
  // Only the records shown that the person may change can be chosen, so a selection never outlives its page.
  const selectable = (records.data?.records ?? []).filter((record) =>
    mayChange(permissions, 'update', record),
  );
  const chosen = selectable
    .filter((record) => selected.has(record.id))
    .map((record) => record.id);
  const select = (ids: readonly number[], on: boolean) => {
    const next = new Set(selected);
    for (const id of ids) {
      if (on) next.add(id);
      else next.delete(id);
    }
    setSelected(next);
  };
  const selecting = permissions.update && selectable.length > 0;

  return (
    <div className='space-y-3'>
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <p className='text-sm text-muted-foreground'>
          {records.isSuccess ? t('records.count', { count: total }) : ''}
        </p>
        <div className='flex flex-wrap gap-2'>
          <ExportCsvButton
            table={view.name}
            query={state.query}
            disabled={!records.isSuccess || total === 0}
          />
          {permissions.create &&
          (permissions.reach?.read ?? 'all') === 'all' ? (
            <Button
              size='sm'
              variant='outline'
              onClick={() => setOpen({ kind: 'trash' })}
            >
              <ArchiveRestore data-icon='inline-start' />
              {t('trash.button')}
            </Button>
          ) : null}
          {props.manage ? (
            <Button
              size='sm'
              variant='outline'
              className='text-destructive'
              onClick={() => setOpen({ kind: 'empty' })}
            >
              <Eraser data-icon='inline-start' />
              {t('empty.button')}
            </Button>
          ) : null}
          {permissions.create ? (
            <>
              <Button
                size='sm'
                variant='outline'
                onClick={() => setOpen({ kind: 'import' })}
              >
                <FileUp data-icon='inline-start' />
                {t('import.button')}
              </Button>
              <Button size='sm' onClick={() => setOpen({ kind: 'create' })}>
                <Plus data-icon='inline-start' />
                {t('records.new')}
              </Button>
            </>
          ) : null}
        </div>
      </div>
      <QueryBar {...state.bar} />
      {chosen.length ? (
        <div className='flex flex-wrap items-center gap-2 rounded-lg border bg-muted/40 px-3 py-2 text-sm'>
          <span role='status'>
            {t('batch.selected', { count: chosen.length })}
          </span>
          <Button
            size='sm'
            onClick={() => setOpen({ kind: 'batch', ids: chosen })}
          >
            <ListChecks data-icon='inline-start' />
            {t('batch.edit')}
          </Button>
          <Button
            size='sm'
            variant='ghost'
            onClick={() => setSelected(new Set())}
          >
            {t('batch.clear')}
          </Button>
        </div>
      ) : null}
      {records.isError ? (
        <p role='alert' className='text-sm text-destructive'>
          {t('records.loadFailed')}
        </p>
      ) : records.isPending ? (
        <p role='status' className='text-sm text-muted-foreground'>
          {t('page.loading')}
        </p>
      ) : records.data.records.length === 0 ? (
        <p className='py-6 text-center text-sm text-muted-foreground'>
          {t('records.empty')}
        </p>
      ) : (
        <div className='overflow-x-auto'>
          <table className='w-full text-sm'>
            <thead>
              <tr className='border-b text-left text-muted-foreground'>
                {selecting ? (
                  <th className='w-8 py-2 pr-2'>
                    <input
                      type='checkbox'
                      className='size-4'
                      aria-label={t('batch.selectPage')}
                      checked={chosen.length === selectable.length}
                      onChange={(event) =>
                        select(
                          selectable.map((record) => record.id),
                          event.target.checked,
                        )
                      }
                    />
                  </th>
                ) : null}
                <th className='py-2 pr-3 font-medium'>
                  {id ? (
                    <SortHeader
                      field={id}
                      sort={state.sort}
                      onSort={state.setSort}
                    >
                      #
                    </SortHeader>
                  ) : (
                    '#'
                  )}
                </th>
                {columns.map((field) => (
                  <th key={field.name} className='py-2 pr-3 font-medium'>
                    <SortHeader
                      field={field}
                      sort={state.sort}
                      onSort={state.setSort}
                    >
                      {field.title}
                    </SortHeader>
                  </th>
                ))}
                <th className='py-2 pr-3 font-medium'>
                  {updatedAt ? (
                    <SortHeader
                      field={updatedAt}
                      sort={state.sort}
                      onSort={state.setSort}
                    >
                      {t('table.systemTitles.updatedAt')}
                    </SortHeader>
                  ) : (
                    t('table.systemTitles.updatedAt')
                  )}
                </th>
                <th className='py-2'>
                  <span className='sr-only'>{t('table.actions')}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {records.data.records.map((record) => (
                <tr key={record.id} className='border-b last:border-0'>
                  {selecting ? (
                    <td className='py-2 pr-2 align-top'>
                      {mayChange(permissions, 'update', record) ? (
                        <input
                          type='checkbox'
                          className='size-4'
                          aria-label={t('batch.select', { id: record.id })}
                          checked={selected.has(record.id)}
                          onChange={(event) =>
                            select([record.id], event.target.checked)
                          }
                        />
                      ) : null}
                    </td>
                  ) : null}
                  <td className='py-2 pr-3 align-top text-muted-foreground'>
                    {record.id}
                  </td>
                  {columns.map((field) => (
                    <td key={field.name} className='py-2 pr-3 align-top'>
                      {format(field, record[field.name], records.data.labels)}
                    </td>
                  ))}
                  <td className='py-2 pr-3 align-top whitespace-nowrap text-muted-foreground'>
                    {updatedAt ? format(updatedAt, record.updatedAt) : ''}
                  </td>
                  <td className='py-2 text-right align-top'>
                    <div className='flex justify-end gap-1'>
                      <PrintButton
                        table={view}
                        record={record}
                        labels={records.data.labels}
                        size='icon-sm'
                      />
                      {mayChange(permissions, 'update', record) ? (
                        <Button
                          size='icon-sm'
                          variant='ghost'
                          aria-label={t('records.editTitle', {
                            id: record.id,
                          })}
                          onClick={() => setOpen({ kind: 'edit', record })}
                        >
                          <Pencil />
                        </Button>
                      ) : null}
                      {mayChange(permissions, 'delete', record) ? (
                        <Button
                          size='icon-sm'
                          variant='ghost'
                          aria-label={t('records.deleteTitle', {
                            id: record.id,
                          })}
                          onClick={() => setOpen({ kind: 'delete', record })}
                        >
                          <Trash2 />
                        </Button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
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
      {open?.kind === 'create' ? (
        <RecordDialog table={view} onClose={close} />
      ) : null}
      {open?.kind === 'import' ? (
        <ImportDialog table={view} replace={props.manage} onClose={close} />
      ) : null}
      {open?.kind === 'batch' ? (
        <BatchEditDialog
          table={view}
          ids={open.ids}
          onClose={close}
          onUpdated={(ids) => select(ids, false)}
        />
      ) : null}
      {open?.kind === 'trash' ? (
        <TrashDialog table={view} onClose={close} />
      ) : null}
      {open?.kind === 'empty' ? (
        <EmptyTableDialog
          table={view.name}
          title={view.title}
          onClose={close}
        />
      ) : null}
      {open?.kind === 'edit' ? (
        <RecordDialog table={view} record={open.record} onClose={close} />
      ) : null}
      {open?.kind === 'delete' ? (
        <DeleteRecordDialog
          table={view.name}
          record={open.record}
          onClose={close}
        />
      ) : null}
    </div>
  );
}
