import { usePageBreadcrumb } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { RefreshCw, Trash2, TriangleAlert } from 'lucide-react';
import { useState, type ReactElement } from 'react';
import { useNavigate, useParams, useResolvedPath } from 'react-router';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import {
  EXTERNAL_OWNER_KEYS,
  type ExternalFieldView,
  type ExternalOwnerKey,
  type ExternalTableCheck,
} from '../../shared/external.js';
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
import {
  useExternalChanges,
  useExternalConnections,
  useExternalTable,
  useExternalTableAction,
} from '../external-api.js';
import { externalCell, externalErrorKey } from '../lib/external.js';

/**
 * Whether the table's records may be written. Allowing it goes through a critical action alert: roles granted
 * create, edit or delete then change another system's database directly.
 */
function WritingPanel(props: {
  readonly table: ExternalTableCheck;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const action = useExternalTableAction();
  const connections = useExternalConnections();
  const [confirming, setConfirming] = useState(false);
  const [understood, setUnderstood] = useState(false);
  const { table } = props;
  const connection = connections.data?.find(
    (candidate) => candidate.name === table.connection,
  );
  const connectionWritable = connection?.writable === true;
  const set = (writable: boolean) =>
    action.mutate(
      { type: 'update', table: table.name, patch: { writable } },
      { onSuccess: () => setConfirming(false) },
    );
  return (
    <div className='space-y-2 rounded-lg border p-3 text-sm'>
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <div className='min-w-0'>
          <p className='font-medium'>{t('external.writing.title')}</p>
          <p className='text-muted-foreground'>
            {table.readOnlyReason
              ? t(`external.readOnly.${table.readOnlyReason}`)
              : connections.isSuccess && !connectionWritable
                ? t(
                    connection?.origin === 'screen'
                      ? 'external.writing.sourceBlocked'
                      : 'external.writing.connectionBlocked',
                    { connection: table.connection },
                  )
                : t(
                    table.writable
                      ? 'external.writing.on'
                      : 'external.writing.off',
                  )}
          </p>
        </div>
        {table.writable ? (
          <Button
            size='sm'
            variant='outline'
            disabled={action.isPending}
            onClick={() => set(false)}
          >
            {t('external.writing.disable')}
          </Button>
        ) : (
          <Button
            size='sm'
            variant='destructive'
            disabled={
              action.isPending || !!table.readOnlyReason || !connectionWritable
            }
            onClick={() => {
              setUnderstood(false);
              setConfirming(true);
            }}
          >
            {t('external.writing.enable')}
          </Button>
        )}
      </div>
      {action.isError && !confirming ? (
        <p role='alert' className='text-destructive'>
          {t(externalErrorKey(action.error))}
        </p>
      ) : null}
      {confirming ? (
        <Dialog
          open
          onOpenChange={(open) =>
            open || action.isPending ? undefined : setConfirming(false)
          }
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle className='flex items-center gap-2 text-destructive'>
                <TriangleAlert aria-hidden className='size-5 shrink-0' />
                {t('external.writing.confirmTitle', { title: table.title })}
              </DialogTitle>
              <DialogDescription>
                {t('external.writing.confirmDescription')}
              </DialogDescription>
            </DialogHeader>
            <div
              role='alert'
              className='rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive'
            >
              {t('external.write.critical.warning')}
            </div>
            <label className='flex items-start gap-2 text-sm font-medium'>
              <input
                type='checkbox'
                className='mt-0.5 size-4'
                checked={understood}
                onChange={(event) => setUnderstood(event.target.checked)}
              />
              {t('external.write.critical.acknowledge')}
            </label>
            {action.isError ? (
              <p role='alert' className='text-sm text-destructive'>
                {t(externalErrorKey(action.error))}
              </p>
            ) : null}
            <DialogFooter>
              <Button
                variant='outline'
                disabled={action.isPending}
                onClick={() => setConfirming(false)}
              >
                {t('external.write.cancel')}
              </Button>
              <Button
                variant='destructive'
                disabled={!understood || action.isPending}
                onClick={() => set(true)}
              >
                {t('external.writing.enable')}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ) : null}
    </div>
  );
}

/** The table's history of writes, newest first: who created, changed or deleted which record, and the values. */
const OWNER_KINDS: ReadonlySet<string> = new Set([
  'text',
  'longText',
  'integer',
  'choice',
]);

/**
 * The column naming whom each record belongs to. With it, a role can be granted reading, editing or deleting only the
 * records that name the person, and a record they create names them.
 */
function OwnerPanel(props: {
  readonly table: ExternalTableCheck;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const action = useExternalTableAction();
  const { table } = props;
  const [column, setColumn] = useState(table.owner?.column ?? '');
  const [by, setBy] = useState<ExternalOwnerKey>(table.owner?.by ?? 'id');
  const candidates = table.fields.filter(
    (field) => OWNER_KINDS.has(field.kind) && !field.hidden,
  );
  const changed =
    column !== (table.owner?.column ?? '') ||
    (column !== '' && by !== table.owner?.by);
  return (
    <div className='space-y-2 rounded-lg border p-3 text-sm'>
      <div>
        <p className='font-medium'>{t('external.owner.title')}</p>
        <p className='text-muted-foreground'>
          {table.owner
            ? t('external.owner.on', {
                column:
                  table.fields.find(
                    (field) => field.name === table.owner?.column,
                  )?.title ?? table.owner.column,
                by: t(`external.owner.by.${table.owner.by}`),
              })
            : t('external.owner.off')}
        </p>
      </div>
      <div className='flex flex-wrap items-end gap-2'>
        <label className='grid gap-1'>
          {t('external.owner.column')}
          <select
            className='h-8 rounded-md border bg-background px-2 text-sm'
            value={column}
            onChange={(event) => setColumn(event.target.value)}
          >
            <option value=''>{t('external.owner.none')}</option>
            {candidates.map((field) => (
              <option key={field.name} value={field.name}>
                {field.title}
              </option>
            ))}
          </select>
        </label>
        <label className='grid gap-1'>
          {t('external.owner.holds')}
          <select
            className='h-8 rounded-md border bg-background px-2 text-sm'
            value={by}
            disabled={column === ''}
            onChange={(event) => setBy(event.target.value as ExternalOwnerKey)}
          >
            {EXTERNAL_OWNER_KEYS.map((key) => (
              <option key={key} value={key}>
                {t(`external.owner.by.${key}`)}
              </option>
            ))}
          </select>
        </label>
        <Button
          size='sm'
          disabled={!changed || action.isPending}
          onClick={() =>
            action.mutate({
              type: 'update',
              table: table.name,
              patch: { owner: column === '' ? null : { column, by } },
            })
          }
        >
          {t('external.owner.save')}
        </Button>
      </div>
      {action.isError ? (
        <p role='alert' className='text-destructive'>
          {t(externalErrorKey(action.error))}
        </p>
      ) : null}
    </div>
  );
}

function HistoryPanel(props: {
  readonly table: ExternalTableCheck;
}): ReactElement {
  const { t, i18n } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const [pages, setPages] = useState<readonly number[]>([]);
  const changes = useExternalChanges(props.table.name, pages.at(-1));
  const fields = new Map<string, ExternalFieldView>(
    props.table.fields.map((field) => [field.name, field]),
  );
  const words = { yes: t('external.yes'), no: t('external.no') };
  const shown = (name: string, value: unknown) => {
    const field = fields.get(name);
    const text = field
      ? externalCell(field, value as never, undefined, words, i18n.language)
      : typeof value === 'string'
        ? value
        : (JSON.stringify(value) ?? '');
    return text || t('external.write.empty');
  };
  if (changes.isError)
    return (
      <p role='alert' className='text-sm text-destructive'>
        {t(externalErrorKey(changes.error))}
      </p>
    );
  if (changes.isPending)
    return (
      <p role='status' className='text-sm text-muted-foreground'>
        {t('page.loading')}
      </p>
    );
  if (!changes.data.changes.length)
    return (
      <p className='py-6 text-center text-sm text-muted-foreground'>
        {t('external.history.empty')}
      </p>
    );
  return (
    <div className='space-y-3'>
      <ul className='divide-y text-sm'>
        {changes.data.changes.map((change) => {
          const names = [
            ...new Set([
              ...Object.keys(change.before ?? {}),
              ...Object.keys(change.after ?? {}),
            ]),
          ];
          return (
            <li key={change.id} className='space-y-1 py-2'>
              <p>
                <span className='font-medium'>
                  {t(`external.history.actions.${change.action}`, {
                    key: change.key,
                  })}
                </span>
                <span className='text-muted-foreground'>
                  {' · '}
                  {new Date(change.at).toLocaleString(i18n.language)}
                  {change.actor
                    ? ` · ${t('external.history.by', { actor: change.actor })}`
                    : ''}
                </span>
              </p>
              <ul className='text-xs text-muted-foreground'>
                {names.map((name) => (
                  <li key={name}>
                    <span className='font-medium text-foreground'>
                      {fields.get(name)?.title ?? name}
                    </span>
                    {': '}
                    {change.action === 'create'
                      ? shown(name, change.after?.[name])
                      : change.action === 'delete'
                        ? shown(name, change.before?.[name])
                        : `${shown(name, change.before?.[name])} → ${shown(name, change.after?.[name])}`}
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ul>
      <div className='flex justify-end gap-2'>
        <Button
          size='sm'
          variant='outline'
          disabled={!pages.length}
          onClick={() => setPages(pages.slice(0, -1))}
        >
          {t('external.records.previous')}
        </Button>
        <Button
          size='sm'
          variant='outline'
          disabled={changes.data.next === undefined || changes.isFetching}
          onClick={() => {
            const next = changes.data.next;
            if (next !== undefined) setPages([...pages, next]);
          }}
        >
          {t('external.records.next')}
        </Button>
      </div>
    </div>
  );
}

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
 * schema still matches, and its records. With «Manage tables» a field is restricted or hidden, writing allowed after
 * a critical action alert, the history of writes read, the schema refreshed, and the table removed from the builder.
 */
export default function ExternalTablePage(): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const name = useParams().table ?? '';
  const listPath = useResolvedPath('../..', { relative: 'path' }).pathname;
  const navigate = useNavigate();
  const table = useExternalTable(name);
  const me = useVisualBuilderMe();
  const manage = me.data?.manageTables === true;
  const [view, setView] = useState<'fields' | 'records' | 'history'>('fields');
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
            {data.writable ? (
              <Badge variant='destructive'>{t('external.writableBadge')}</Badge>
            ) : (
              <Badge variant='outline'>{t('external.readOnlyBadge')}</Badge>
            )}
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

      {manage ? <WritingPanel table={data} /> : null}

      {manage ? <OwnerPanel table={data} /> : null}

      <div role='tablist' className='flex gap-1 border-b'>
        {(manage
          ? (['fields', 'records', 'history'] as const)
          : (['fields', 'records'] as const)
        ).map((tab) => (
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
            {tab === 'history'
              ? t('external.history.tab')
              : t(`table.tabs.${tab}`)}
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
        ) : view === 'history' ? (
          <HistoryPanel table={data} />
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
