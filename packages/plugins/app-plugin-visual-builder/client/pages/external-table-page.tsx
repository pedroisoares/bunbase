import { usePageBreadcrumb } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { RefreshCw, Trash2, TriangleAlert } from 'lucide-react';
import { useState, type ReactElement } from 'react';
import { useNavigate, useParams, useResolvedPath } from 'react-router';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import type { ExternalTableCheck } from '../../shared/external.js';
import { useVisualBuilderMe } from '../api.js';
import { ExternalFieldRules } from '../components/external-field-rules.js';
import { ExternalDataRecords } from '../components/external-records.js';
import { Badge } from '../components/ui/badge.js';
import { Button } from '../components/ui/button.js';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog.js';
import { Input } from '../components/ui/input.js';
import { useExternalTable, useExternalTableAction } from '../external-api.js';
import { externalErrorKey } from '../lib/external.js';

/** Confirms that the builder stops showing an external table, once its name is typed; the external database keeps it. */
function RemoveDialog(props: {
  readonly table: ExternalTableCheck;
  readonly onClose: () => void;
  readonly onRemoved: () => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const action = useExternalTableAction();
  const [typed, setTyped] = useState('');
  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : props.onClose())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {t('external.remove.title', { title: props.table.title })}
          </DialogTitle>
          <DialogDescription>{t('external.remove.warning')}</DialogDescription>
        </DialogHeader>
        <label className='grid gap-1 text-sm'>
          {t('drop.typeName', { name: props.table.name })}
          <Input
            value={typed}
            autoComplete='off'
            onChange={(event) => setTyped(event.target.value)}
          />
        </label>
        {action.isError ? (
          <p role='alert' className='text-sm text-destructive'>
            {t(externalErrorKey(action.error))}
          </p>
        ) : null}
        <DialogFooter>
          <Button variant='outline' onClick={props.onClose}>
            {t('actions.cancel')}
          </Button>
          <Button
            variant='destructive'
            disabled={typed !== props.table.name || action.isPending}
            onClick={() =>
              action.mutate(
                {
                  type: 'remove',
                  table: props.table.name,
                  confirm: typed,
                },
                { onSuccess: props.onRemoved },
              )
            }
          >
            {t('external.remove.confirm')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function SchemaState(props: {
  readonly table: ExternalTableCheck;
  readonly manage: boolean;
}): ReactElement | null {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const action = useExternalTableAction();
  const [summary, setSummary] = useState<string>();
  if (props.table.schemaState === 'current' && !summary) return null;
  return (
    <div className='flex flex-wrap items-start gap-2 rounded-lg border bg-muted/40 p-3 text-sm'>
      <TriangleAlert aria-hidden className='mt-0.5 size-4 shrink-0' />
      <p className='min-w-0 flex-1'>
        {summary ?? t(`external.schemaState.${props.table.schemaState}`)}
      </p>
      {props.manage && props.table.schemaState === 'changed' ? (
        <Button
          size='sm'
          variant='outline'
          disabled={action.isPending}
          onClick={() =>
            action.mutate(
              { type: 'refresh', table: props.table.name },
              {
                onSuccess: (answer) => {
                  const result = answer as {
                    added: readonly string[];
                    removed: readonly string[];
                  };
                  setSummary(
                    t('external.refreshed', {
                      added: result.added.length,
                      removed: result.removed.length,
                    }),
                  );
                },
              },
            )
          }
        >
          <RefreshCw data-icon='inline-start' />
          {t('external.refresh')}
        </Button>
      ) : null}
      {action.isError ? (
        <p role='alert' className='w-full text-destructive'>
          {t(externalErrorKey(action.error))}
        </p>
      ) : null}
    </div>
  );
}

function FieldsPanel(props: {
  readonly table: ExternalTableCheck;
  readonly manage: boolean;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const action = useExternalTableAction();
  const { table } = props;
  const change = (
    field: string,
    next: { restricted?: boolean; hidden?: boolean },
  ) =>
    action.mutate({
      type: 'update',
      table: table.name,
      patch: { fields: { [field]: next } },
    });
  return (
    <div className='space-y-2'>
      {action.isError ? (
        <p role='alert' className='text-sm text-destructive'>
          {t(externalErrorKey(action.error))}
        </p>
      ) : null}
      <div className='overflow-x-auto'>
        <table className='w-full text-sm'>
          <thead>
            <tr className='border-b text-left text-muted-foreground'>
              <th className='py-2 pr-3 font-medium'>
                {t('external.review.column')}
              </th>
              <th className='py-2 pr-3 font-medium'>
                {t('external.review.rules')}
              </th>
              <th className='py-2 pr-3 font-medium'>
                {t('external.review.restricted')}
              </th>
              <th className='py-2 font-medium'>
                {t('external.review.hidden')}
              </th>
            </tr>
          </thead>
          <tbody>
            {table.fields.map((field) => (
              <tr key={field.name} className='border-b last:border-0'>
                <td className='py-2 pr-3 align-top'>
                  <p className='font-medium'>{field.title}</p>
                  <p className='text-xs text-muted-foreground'>
                    <code>{field.name}</code> · {field.nativeType}
                  </p>
                  {field.description ? (
                    <p className='text-xs text-muted-foreground'>
                      {field.description}
                    </p>
                  ) : null}
                </td>
                <td className='py-2 pr-3 align-top'>
                  <ExternalFieldRules field={field} />
                </td>
                <td className='py-2 pr-3 align-top'>
                  <input
                    type='checkbox'
                    aria-label={t('external.review.restrictedOf', {
                      column: field.title,
                    })}
                    checked={field.restricted}
                    disabled={
                      !props.manage || field.primaryKey || action.isPending
                    }
                    onChange={(event) =>
                      change(field.name, { restricted: event.target.checked })
                    }
                  />
                </td>
                <td className='py-2 align-top'>
                  <input
                    type='checkbox'
                    aria-label={t('external.review.hiddenOf', {
                      column: field.title,
                    })}
                    checked={field.hidden}
                    disabled={
                      !props.manage ||
                      field.primaryKey ||
                      (field.hidden && field.kind === 'other') ||
                      action.isPending
                    }
                    onChange={(event) =>
                      change(field.name, { hidden: event.target.checked })
                    }
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/**
 * Visual builder › an external table: where its records come from, the rules inferred from its schema, whether the
 * schema still matches, and its records, read-only. With «Manage tables» a field is restricted or hidden, the schema
 * refreshed, and the table removed from the builder.
 */
export default function ExternalTablePage(): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const name = useParams().table ?? '';
  const listPath = useResolvedPath('../..', { relative: 'path' }).pathname;
  const navigate = useNavigate();
  const table = useExternalTable(name);
  const me = useVisualBuilderMe();
  const manage = me.data?.manageTables === true;
  const [view, setView] = useState<'fields' | 'records'>('fields');
  const [removing, setRemoving] = useState(false);
  usePageBreadcrumb([
    { label: t('page.title'), to: listPath },
    { label: table.data?.title ?? name },
  ]);

  if (table.isError)
    return (
      <p role='alert' className='p-4 text-sm text-destructive sm:p-6 md:p-8'>
        {t(externalErrorKey(table.error))}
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
  const data = table.data;
  return (
    <section className='w-full max-w-5xl space-y-4 p-4 sm:space-y-6 sm:p-6 md:p-8'>
      <header className='flex flex-wrap items-start justify-between gap-3'>
        <div className='min-w-0'>
          <h1 className='flex flex-wrap items-center gap-2 font-heading text-2xl font-semibold tracking-[-0.035em]'>
            {data.title}
            <Badge variant='outline'>{t('external.readOnlyBadge')}</Badge>
          </h1>
          <p className='mt-1 text-sm text-muted-foreground'>
            <code className='text-xs'>{data.name}</code>
            {' · '}
            {t('external.source', {
              connection: data.connection,
              table: data.tableName,
            })}
          </p>
          {data.readOnlyReason ? (
            <p className='mt-2 text-sm text-muted-foreground'>
              {t(`external.readOnly.${data.readOnlyReason}`)}
            </p>
          ) : null}
        </div>
        {manage ? (
          <Button
            variant='destructive'
            size='sm'
            onClick={() => setRemoving(true)}
          >
            <Trash2 data-icon='inline-start' />
            {t('external.remove.open')}
          </Button>
        ) : null}
      </header>

      <SchemaState table={data} manage={manage} />

      <div role='tablist' className='flex gap-1 border-b'>
        {(['fields', 'records'] as const).map((tab) => (
          <button
            key={tab}
            type='button'
            role='tab'
            id={`external-tab-${tab}`}
            aria-selected={view === tab}
            aria-controls={`external-panel-${tab}`}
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

      <section
        role='tabpanel'
        id={`external-panel-${view}`}
        aria-labelledby={`external-tab-${view}`}
        className='rounded-lg border bg-card p-4 text-card-foreground sm:p-6'
      >
        {view === 'records' ? (
          <ExternalDataRecords name={data.name} />
        ) : (
          <FieldsPanel table={data} manage={manage} />
        )}
      </section>

      {removing ? (
        <RemoveDialog
          table={data}
          onClose={() => setRemoving(false)}
          onRemoved={() => void navigate(listPath)}
        />
      ) : null}
    </section>
  );
}
