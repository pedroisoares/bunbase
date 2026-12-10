import { usePageBreadcrumb } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { Pencil, Plus, TextCursorInput, Trash2 } from 'lucide-react';
import { useState, type ReactElement } from 'react';
import { useNavigate, useParams, useResolvedPath } from 'react-router';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import type { FieldView, TableView } from '../../shared/tables.js';
import { useTable, useTables, useVisualBuilderMe } from '../api.js';
import { DropDialog } from '../components/drop-dialog.js';
import { RecordsPanel } from '../components/records-panel.js';
import { DocumentsPanel } from '../components/documents-panel.js';
import { WebhooksPanel } from '../components/webhooks-panel.js';
import { PublicFormsPanel } from '../components/public-forms-panel.js';
import { TemplatesPanel } from '../components/templates-panel.js';
import {
  AddFieldDialog,
  EditDialog,
  RenameFieldDialog,
} from '../components/table-dialogs.js';
import { Badge } from '../components/ui/badge.js';
import { Button } from '../components/ui/button.js';

/** Which dialog is open over the table. */
type Open =
  | { readonly kind: 'editTable' }
  | { readonly kind: 'addField' }
  | { readonly kind: 'dropTable' }
  | { readonly kind: 'editField'; readonly field: FieldView }
  | { readonly kind: 'renameField'; readonly field: FieldView }
  | { readonly kind: 'dropField'; readonly field: FieldView };

function FieldRow(props: {
  readonly field: FieldView;
  /** The title of the table a link field links to. */
  readonly targetTitle?: string;
  readonly manage: boolean;
  readonly onEdit: () => void;
  readonly onDrop: () => void;
  /** Renames the field; absent where the caller may not rename fields. */
  readonly onRename?: () => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const { field } = props;
  const system = field.kind === 'system';
  return (
    <tr className='border-b last:border-0'>
      <td className='py-2 pr-3 align-top'>
        <p className='font-medium'>
          {system ? t(`table.systemTitles.${field.name}`) : field.title}
        </p>
        {field.description ? (
          <p className='text-muted-foreground'>{field.description}</p>
        ) : null}
        {field.choices?.length ? (
          <p className='text-xs text-muted-foreground'>
            {field.choices.join(' · ')}
          </p>
        ) : null}
        {field.target ? (
          <p className='text-xs text-muted-foreground'>
            {t('table.linksTo', { table: props.targetTitle ?? field.target })}
          </p>
        ) : null}
      </td>
      <td className='py-2 pr-3 align-top'>
        <code className='text-xs'>{field.name}</code>
      </td>
      <td className='py-2 pr-3 align-top'>
        <div className='flex flex-wrap gap-1'>
          <Badge variant={system ? 'outline' : 'secondary'}>
            {system ? t('table.system') : t(`kinds.${field.kind}`)}
          </Badge>
          {field.required ? (
            <Badge variant='outline'>{t('fields.required')}</Badge>
          ) : null}
          {field.unique ? (
            <Badge variant='outline'>{t('fields.unique')}</Badge>
          ) : null}
          {field.indexed ? (
            <Badge variant='outline'>{t('fields.indexed')}</Badge>
          ) : null}
        </div>
      </td>
      <td className='py-2 text-right align-top'>
        {props.manage && !system ? (
          <div className='flex justify-end gap-1'>
            <Button
              size='icon-sm'
              variant='ghost'
              aria-label={t('table.editField', { title: field.title })}
              onClick={props.onEdit}
            >
              <Pencil />
            </Button>
            {props.onRename ? (
              <Button
                size='icon-sm'
                variant='ghost'
                aria-label={t('table.renameField', { title: field.title })}
                onClick={props.onRename}
              >
                <TextCursorInput />
              </Button>
            ) : null}
            <Button
              size='icon-sm'
              variant='ghost'
              aria-label={t('table.dropField', { title: field.title })}
              onClick={props.onDrop}
            >
              <Trash2 />
            </Button>
          </div>
        ) : null}
      </td>
    </tr>
  );
}

function TableDetail(props: {
  readonly table: TableView;
  readonly manage: boolean;
  /** Whether the caller may rename fields: root, where the application switches it on outside production. */
  readonly renameFields?: boolean;
  readonly listPath: string;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const tables = useTables();
  const navigate = useNavigate();
  const [open, setOpen] = useState<Open>();
  const [view, setView] = useState<
    'fields' | 'records' | 'documents' | 'templates' | 'forms' | 'webhooks'
  >('fields');
  const { table, manage } = props;
  const close = () => setOpen(undefined);

  return (
    <section className='w-full max-w-4xl space-y-4 p-4 sm:space-y-6 sm:p-6 md:p-8'>
      <header className='flex flex-wrap items-start justify-between gap-3'>
        <div className='min-w-0'>
          <h1 className='font-heading text-2xl font-semibold tracking-[-0.035em]'>
            {table.title}
          </h1>
          <p className='mt-1 text-sm text-muted-foreground'>
            <code className='text-xs'>{table.name}</code>
            {' · '}
            {t('table.physical', { tableName: table.tableName })}
          </p>
          {table.description ? (
            <p className='mt-2 max-w-3xl text-sm leading-6'>
              {table.description}
            </p>
          ) : null}
        </div>
        {manage ? (
          <div className='flex flex-wrap gap-2'>
            <Button
              variant='outline'
              size='sm'
              onClick={() => setOpen({ kind: 'editTable' })}
            >
              <Pencil data-icon='inline-start' />
              {t('table.edit')}
            </Button>
            <Button
              variant='destructive'
              size='sm'
              onClick={() => setOpen({ kind: 'dropTable' })}
            >
              <Trash2 data-icon='inline-start' />
              {t('table.drop')}
            </Button>
          </div>
        ) : null}
      </header>

      <div role='tablist' className='flex gap-1 border-b'>
        {(
          [
            'fields',
            'records',
            'documents',
            'templates',
            ...(manage ? (['forms', 'webhooks'] as const) : []),
          ] as const
        ).map((tab) => (
          <button
            key={tab}
            type='button'
            role='tab'
            id={`table-tab-${tab}`}
            aria-selected={view === tab}
            aria-controls={`table-panel-${tab}`}
            className={
              view === tab
                ? '-mb-px border-b-2 border-primary px-3 py-2 text-sm font-medium'
                : '-mb-px border-b-2 border-transparent px-3 py-2 text-sm text-muted-foreground hover:text-foreground'
            }
            onClick={() => setView(tab)}
          >
            {t(`table.tabs.${tab}`)}
          </button>
        ))}
      </div>

      {view === 'webhooks' && manage ? (
        <section
          role='tabpanel'
          id='table-panel-webhooks'
          aria-labelledby='table-tab-webhooks'
          className='rounded-lg border bg-card p-4 text-card-foreground sm:p-6'
        >
          <WebhooksPanel table={table} />
        </section>
      ) : view === 'forms' && manage ? (
        <section
          role='tabpanel'
          id='table-panel-forms'
          aria-labelledby='table-tab-forms'
          className='rounded-lg border bg-card p-4 text-card-foreground sm:p-6'
        >
          <PublicFormsPanel table={table} />
        </section>
      ) : view === 'templates' ? (
        <section
          role='tabpanel'
          id='table-panel-templates'
          aria-labelledby='table-tab-templates'
          className='rounded-lg border bg-card p-4 text-card-foreground sm:p-6'
        >
          <TemplatesPanel table={table} />
        </section>
      ) : view === 'documents' ? (
        <section
          role='tabpanel'
          id='table-panel-documents'
          aria-labelledby='table-tab-documents'
          className='rounded-lg border bg-card p-4 text-card-foreground sm:p-6'
        >
          <DocumentsPanel table={table} />
        </section>
      ) : view === 'records' ? (
        <section
          role='tabpanel'
          id='table-panel-records'
          aria-labelledby='table-tab-records'
          className='rounded-lg border bg-card p-4 text-card-foreground sm:p-6'
        >
          <RecordsPanel table={table.name} manage={manage} />
        </section>
      ) : (
        <section
          role='tabpanel'
          id='table-panel-fields'
          aria-labelledby='table-tab-fields'
          className='rounded-lg border bg-card p-4 text-card-foreground sm:p-6'
        >
          <div className='flex items-center justify-between gap-2'>
            <h2 className='text-base font-semibold'>{t('table.fields')}</h2>
            {manage ? (
              <Button size='sm' onClick={() => setOpen({ kind: 'addField' })}>
                <Plus data-icon='inline-start' />
                {t('table.addField')}
              </Button>
            ) : null}
          </div>
          <div className='mt-3 overflow-x-auto'>
            <table className='w-full text-sm'>
              <thead>
                <tr className='border-b text-left text-muted-foreground'>
                  <th className='py-2 pr-3 font-medium'>{t('fields.title')}</th>
                  <th className='py-2 pr-3 font-medium'>{t('fields.name')}</th>
                  <th className='py-2 pr-3 font-medium'>{t('fields.kind')}</th>
                  <th className='py-2'>
                    <span className='sr-only'>{t('table.actions')}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {table.fields.map((field) => (
                  <FieldRow
                    key={field.name}
                    field={field}
                    {...(field.target
                      ? {
                          targetTitle: tables.data?.find(
                            (item) => item.name === field.target,
                          )?.title,
                        }
                      : {})}
                    manage={manage}
                    onEdit={() => setOpen({ kind: 'editField', field })}
                    onDrop={() => setOpen({ kind: 'dropField', field })}
                    {...(props.renameFields
                      ? {
                          onRename: () =>
                            setOpen({ kind: 'renameField', field }),
                        }
                      : {})}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {open?.kind === 'editTable' ? (
        <EditDialog table={table} onClose={close} />
      ) : null}
      {open?.kind === 'editField' ? (
        <EditDialog table={table} field={open.field} onClose={close} />
      ) : null}
      {open?.kind === 'renameField' ? (
        <RenameFieldDialog table={table} field={open.field} onClose={close} />
      ) : null}
      {open?.kind === 'addField' ? (
        <AddFieldDialog table={table} onClose={close} />
      ) : null}
      {open?.kind === 'dropTable' ? (
        <DropDialog
          change={{ type: 'dropTable', table: table.name }}
          title={table.title}
          onClose={close}
          onDropped={() => void navigate(props.listPath)}
        />
      ) : null}
      {open?.kind === 'dropField' ? (
        <DropDialog
          change={{
            type: 'dropField',
            table: table.name,
            field: open.field.name,
          }}
          title={open.field.title}
          onClose={close}
          onDropped={close}
        />
      ) : null}
    </section>
  );
}

/**
 * Visual builder › a table: its fields, and with «Manage tables» changing its titles, adding, changing and dropping
 * fields and dropping the table, each drop after a preview of the records that lose data.
 */
export default function TablePage(): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const name = useParams().table ?? '';
  const listPath = useResolvedPath('../..', { relative: 'path' }).pathname;
  const table = useTable(name);
  const me = useVisualBuilderMe();
  usePageBreadcrumb([
    { label: t('page.title'), to: listPath },
    { label: table.data?.title ?? name },
  ]);

  if (table.isError)
    return (
      <p role='alert' className='p-4 text-sm text-destructive sm:p-6 md:p-8'>
        {t('table.loadFailed')}
      </p>
    );
  if (table.isPending)
    return (
      <p
        role='status'
        className='p-4 text-sm text-muted-foreground sm:p-6 md:p-8'
      >
        {t('page.loading')}
      </p>
    );
  return (
    <TableDetail
      table={table.data}
      manage={me.data?.manageTables === true}
      renameFields={me.data?.renameFields === true}
      listPath={listPath}
    />
  );
}
