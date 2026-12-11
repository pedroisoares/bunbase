import { ApiClientError } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { Database, Pencil, Plus, Trash2, TriangleAlert } from 'lucide-react';
import { useState, type ReactElement } from 'react';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import {
  EXTERNAL_SOURCE_DIALECTS,
  type ExternalSourceDialect,
  type ExternalSourceInput,
  type ExternalSourceView,
} from '../../shared/external.js';
import {
  useExternalSourceAction,
  useExternalSources,
  useTestExternalSource,
} from '../external-api.js';
import { externalErrorKey } from '../lib/external.js';
import { Badge } from './ui/badge.js';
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
  'h-8 w-full rounded-lg border border-input bg-transparent px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30';

const NAME = /^[A-Za-z_][A-Za-z0-9_-]{0,63}$/;

/** The port each database listens on unless told otherwise, shown as the field's placeholder. */
const DEFAULT_PORTS: Readonly<Record<ExternalSourceDialect, string>> = {
  mysql: '3306',
  postgres: '5432',
  mssql: '1433',
  oracle: '1521',
};

interface Draft {
  name: string;
  title: string;
  dialect: ExternalSourceDialect;
  host: string;
  port: string;
  database: string;
  username: string;
  password: string;
  ssl: boolean;
  encrypt: boolean;
  trustServerCertificate: boolean;
  writable: boolean;
}

function draftOf(source?: ExternalSourceView): Draft {
  return {
    name: source?.name ?? '',
    title: source?.title ?? '',
    dialect: (source?.dialect as ExternalSourceDialect | undefined) ?? 'mysql',
    host: source?.host ?? '',
    port: source?.port === undefined ? '' : String(source.port),
    database: source?.database ?? '',
    username: source?.username ?? '',
    password: '',
    ssl: source?.ssl ?? false,
    encrypt: source?.encrypt ?? false,
    trustServerCertificate: source?.trustServerCertificate ?? false,
    writable: source?.writable ?? false,
  };
}

/** What the form sends; an empty password keeps the saved one. */
function sourceInputOf(draft: Draft): ExternalSourceInput {
  const port = Number(draft.port);
  return {
    name: draft.name.trim(),
    ...(draft.title.trim() ? { title: draft.title.trim() } : {}),
    dialect: draft.dialect,
    host: draft.host.trim(),
    ...(draft.port.trim() && Number.isInteger(port) ? { port } : {}),
    database: draft.database.trim(),
    username: draft.username.trim(),
    ...(draft.password ? { password: draft.password } : {}),
    ...(draft.dialect === 'mssql'
      ? {
          encrypt: draft.encrypt,
          trustServerCertificate: draft.trustServerCertificate,
        }
      : draft.dialect === 'oracle'
        ? {}
        : { ssl: draft.ssl }),
    writable: draft.writable,
  };
}

function ErrorLine(props: { readonly error: unknown }): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const detail =
    props.error instanceof ApiClientError &&
    props.error.reason === 'EXTERNAL_SOURCE_UNREACHABLE'
      ? props.error.message
      : undefined;
  return (
    <div role='alert' className='text-sm text-destructive'>
      <p>{t(externalErrorKey(props.error))}</p>
      {detail ? <p className='mt-1 break-words text-xs'>{detail}</p> : null}
    </div>
  );
}

/**
 * Confirms that a connection may write to its database. It is a critical action: tables of the connection may then be
 * made writable, and the people granted it change another system's records directly.
 */
function AllowWritingDialog(props: {
  readonly name: string;
  readonly onConfirm: () => void;
  readonly onClose: () => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const [understood, setUnderstood] = useState(false);
  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : props.onClose())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className='flex items-center gap-2 text-destructive'>
            <TriangleAlert aria-hidden className='size-5 shrink-0' />
            {t('external.sources.writing.confirmTitle', {
              name: props.name || '—',
            })}
          </DialogTitle>
          <DialogDescription>
            {t('external.sources.writing.confirmDescription')}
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
        <DialogFooter>
          <Button variant='outline' onClick={props.onClose}>
            {t('external.write.cancel')}
          </Button>
          <Button
            variant='destructive'
            disabled={!understood}
            onClick={props.onConfirm}
          >
            {t('external.sources.writing.confirm')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Check(props: {
  readonly label: string;
  readonly hint?: string;
  readonly checked: boolean;
  readonly onChange: (checked: boolean) => void;
}): ReactElement {
  return (
    <label className='flex items-start gap-2 text-sm'>
      <input
        type='checkbox'
        className='mt-0.5 size-4'
        checked={props.checked}
        onChange={(event) => props.onChange(event.target.checked)}
      />
      <span>
        {props.label}
        {props.hint ? (
          <span className='block text-xs text-muted-foreground'>
            {props.hint}
          </span>
        ) : null}
      </span>
    </label>
  );
}

/** Registers a connection, or changes one registered on screen. Testing it saves nothing. */
export function ExternalSourceDialog(props: {
  readonly source?: ExternalSourceView;
  readonly onClose: () => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const editing = props.source !== undefined;
  const [draft, setDraft] = useState<Draft>(() => draftOf(props.source));
  const [confirmingWrites, setConfirmingWrites] = useState(false);
  const test = useTestExternalSource();
  const action = useExternalSourceAction();
  const set = <K extends keyof Draft>(field: K, value: Draft[K]) => {
    test.reset();
    setDraft((current) => ({ ...current, [field]: value }));
  };
  const complete =
    NAME.test(draft.name.trim()) &&
    draft.host.trim() !== '' &&
    draft.database.trim() !== '' &&
    draft.username.trim() !== '' &&
    (editing || draft.password !== '') &&
    (draft.port.trim() === '' || /^\d{1,5}$/.test(draft.port.trim()));
  const input = sourceInputOf(draft);
  const busy = test.isPending || action.isPending;
  const save = () => {
    const { name, ...patch } = input;
    action.mutate(
      editing ? { type: 'update', name, patch } : { type: 'create', input },
      { onSuccess: props.onClose },
    );
  };
  return (
    <Dialog
      open
      onOpenChange={(open) => (open || busy ? undefined : props.onClose())}
    >
      <DialogContent className='sm:max-w-lg'>
        <DialogHeader>
          <DialogTitle>
            {editing
              ? t('external.sources.form.editTitle', {
                  name: props.source?.name,
                })
              : t('external.sources.form.createTitle')}
          </DialogTitle>
          <DialogDescription>
            {t('external.sources.form.description')}
          </DialogDescription>
        </DialogHeader>
        <div className='grid max-h-[60vh] gap-3 overflow-y-auto pr-1'>
          <div className='grid gap-3 sm:grid-cols-2'>
            <label className='grid gap-1 text-sm'>
              {t('external.sources.form.name')}
              <Input
                value={draft.name}
                disabled={editing}
                autoComplete='off'
                aria-invalid={draft.name !== '' && !NAME.test(draft.name)}
                onChange={(event) => set('name', event.target.value)}
              />
              {editing ? null : (
                <span className='text-xs text-muted-foreground'>
                  {t('external.sources.form.nameHint')}
                </span>
              )}
            </label>
            <label className='grid content-start gap-1 text-sm'>
              {t('external.sources.form.title')}
              <Input
                value={draft.title}
                onChange={(event) => set('title', event.target.value)}
              />
            </label>
          </div>
          <label className='grid gap-1 text-sm'>
            {t('external.sources.form.dialect')}
            <select
              className={SELECT_CLASS}
              value={draft.dialect}
              onChange={(event) =>
                set('dialect', event.target.value as ExternalSourceDialect)
              }
            >
              {EXTERNAL_SOURCE_DIALECTS.map((dialect) => (
                <option key={dialect} value={dialect}>
                  {t(`external.sources.dialects.${dialect}`)}
                </option>
              ))}
            </select>
          </label>
          <div className='grid gap-3 sm:grid-cols-[1fr_7rem]'>
            <label className='grid gap-1 text-sm'>
              {t('external.sources.form.host')}
              <Input
                value={draft.host}
                autoComplete='off'
                onChange={(event) => set('host', event.target.value)}
              />
            </label>
            <label className='grid gap-1 text-sm'>
              {t('external.sources.form.port')}
              <Input
                value={draft.port}
                inputMode='numeric'
                placeholder={DEFAULT_PORTS[draft.dialect]}
                onChange={(event) => set('port', event.target.value)}
              />
            </label>
          </div>
          <label className='grid gap-1 text-sm'>
            {t(
              draft.dialect === 'oracle'
                ? 'external.sources.form.serviceName'
                : 'external.sources.form.database',
            )}
            <Input
              value={draft.database}
              autoComplete='off'
              onChange={(event) => set('database', event.target.value)}
            />
          </label>
          <div className='grid gap-3 sm:grid-cols-2'>
            <label className='grid content-start gap-1 text-sm'>
              {t('external.sources.form.username')}
              <Input
                value={draft.username}
                autoComplete='off'
                onChange={(event) => set('username', event.target.value)}
              />
            </label>
            <label className='grid content-start gap-1 text-sm'>
              {t('external.sources.form.password')}
              <Input
                type='password'
                value={draft.password}
                autoComplete='new-password'
                onChange={(event) => set('password', event.target.value)}
              />
              {editing ? (
                <span className='text-xs text-muted-foreground'>
                  {t('external.sources.form.passwordKeep')}
                </span>
              ) : null}
            </label>
          </div>
          {draft.dialect === 'mssql' ? (
            <div className='grid gap-2'>
              <Check
                label={t('external.sources.form.encrypt')}
                checked={draft.encrypt}
                onChange={(checked) => set('encrypt', checked)}
              />
              <Check
                label={t('external.sources.form.trustServerCertificate')}
                checked={draft.trustServerCertificate}
                onChange={(checked) => set('trustServerCertificate', checked)}
              />
            </div>
          ) : draft.dialect === 'oracle' ? null : (
            <Check
              label={t('external.sources.form.ssl')}
              checked={draft.ssl}
              onChange={(checked) => set('ssl', checked)}
            />
          )}
          <div className='rounded-md border p-3'>
            <Check
              label={t('external.sources.form.writable')}
              hint={t('external.sources.form.writableHint')}
              checked={draft.writable}
              onChange={(checked) =>
                checked ? setConfirmingWrites(true) : set('writable', false)
              }
            />
          </div>
          {test.isSuccess ? (
            <p role='status' className='text-sm text-emerald-700'>
              {t('external.sources.form.tested')}
            </p>
          ) : null}
          {test.isError ? <ErrorLine error={test.error} /> : null}
          {action.isError ? <ErrorLine error={action.error} /> : null}
        </div>
        <DialogFooter>
          <Button variant='outline' disabled={busy} onClick={props.onClose}>
            {t('external.sources.form.cancel')}
          </Button>
          <Button
            variant='outline'
            disabled={!complete || busy}
            onClick={() => test.mutate(input)}
          >
            {test.isPending
              ? t('external.sources.form.testing')
              : t('external.sources.form.test')}
          </Button>
          <Button disabled={!complete || busy} onClick={save}>
            {t('external.sources.form.save')}
          </Button>
        </DialogFooter>
      </DialogContent>
      {confirmingWrites ? (
        <AllowWritingDialog
          name={draft.name.trim()}
          onClose={() => setConfirmingWrites(false)}
          onConfirm={() => {
            set('writable', true);
            setConfirmingWrites(false);
          }}
        />
      ) : null}
    </Dialog>
  );
}

/** Forgets a connection registered on screen, once its name is typed; the external database is not touched. */
function RemoveSourceDialog(props: {
  readonly source: ExternalSourceView;
  readonly onClose: () => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const action = useExternalSourceAction();
  const [typed, setTyped] = useState('');
  const { name } = props.source;
  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : props.onClose())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {t('external.sources.remove.title', { name })}
          </DialogTitle>
          <DialogDescription>
            {t('external.sources.remove.warning')}
          </DialogDescription>
        </DialogHeader>
        <label className='grid gap-1 text-sm'>
          {t('drop.typeName', { name })}
          <Input
            value={typed}
            autoComplete='off'
            onChange={(event) => setTyped(event.target.value)}
          />
        </label>
        {action.isError ? <ErrorLine error={action.error} /> : null}
        <DialogFooter>
          <Button variant='outline' onClick={props.onClose}>
            {t('actions.cancel')}
          </Button>
          <Button
            variant='destructive'
            disabled={typed !== name || action.isPending}
            onClick={() =>
              action.mutate(
                { type: 'remove', name },
                { onSuccess: props.onClose },
              )
            }
          >
            {t('external.sources.remove.confirm')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/**
 * The external connections, for whoever holds «Manage tables»: those of the configuration file, shown as they are,
 * and those registered on screen, which can be added, changed and removed here.
 */
export function ExternalSourcesPanel(): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const sources = useExternalSources();
  const [editing, setEditing] = useState<ExternalSourceView | 'new'>();
  const [removing, setRemoving] = useState<ExternalSourceView>();
  if (sources.isError) return <ErrorLine error={sources.error} />;
  if (sources.isPending)
    return (
      <p role='status' className='text-sm text-muted-foreground'>
        {t('page.loading')}
      </p>
    );
  const { state } = sources.data;
  return (
    <div className='grid gap-3'>
      <div className='flex flex-wrap items-start justify-between gap-2'>
        <p className='min-w-0 flex-1 text-sm text-muted-foreground'>
          {state.enabled
            ? t('external.sources.hosts', { hosts: state.hosts.join(', ') })
            : t(`external.sources.disabled.${state.reason ?? 'noHosts'}`)}
        </p>
        <Button
          size='sm'
          disabled={!state.enabled}
          onClick={() => setEditing('new')}
        >
          <Plus data-icon='inline-start' />
          {t('external.sources.add')}
        </Button>
      </div>
      {sources.data.sources.length === 0 ? (
        <p className='text-sm text-muted-foreground'>
          {t('external.sources.empty')}
        </p>
      ) : (
        <ul className='divide-y'>
          {sources.data.sources.map((source) => (
            <li
              key={source.name}
              className='flex flex-wrap items-center gap-3 py-3'
            >
              <Database
                aria-hidden
                className='size-4 shrink-0 text-muted-foreground'
              />
              <div className='min-w-0 flex-1'>
                <p className='text-sm font-medium'>
                  {source.title ?? source.name}
                </p>
                <p className='truncate text-sm text-muted-foreground'>
                  <code className='text-xs'>{source.name}</code>
                  {' · '}
                  {EXTERNAL_SOURCE_DIALECTS.includes(
                    source.dialect as ExternalSourceDialect,
                  )
                    ? t(`external.sources.dialects.${source.dialect}`)
                    : source.dialect}
                  {source.host
                    ? ` · ${source.host}${source.port ? `:${source.port}` : ''}`
                    : ''}
                  {source.database ? ` / ${source.database}` : ''}
                </p>
              </div>
              <Badge variant='outline'>
                {t(
                  source.origin === 'config'
                    ? 'external.sources.configBadge'
                    : 'external.sources.screenBadge',
                )}
              </Badge>
              {source.writable ? (
                <Badge variant='destructive'>
                  {t('external.sources.writableBadge')}
                </Badge>
              ) : null}
              {source.origin === 'screen' ? (
                <div className='flex gap-1'>
                  <Button
                    size='sm'
                    variant='ghost'
                    aria-label={t('external.sources.edit', {
                      name: source.name,
                    })}
                    disabled={!state.enabled}
                    onClick={() => setEditing(source)}
                  >
                    <Pencil aria-hidden />
                  </Button>
                  <Button
                    size='sm'
                    variant='ghost'
                    aria-label={t('external.sources.removeOpen', {
                      name: source.name,
                    })}
                    onClick={() => setRemoving(source)}
                  >
                    <Trash2 aria-hidden />
                  </Button>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      {editing ? (
        <ExternalSourceDialog
          {...(editing === 'new' ? {} : { source: editing })}
          onClose={() => setEditing(undefined)}
        />
      ) : null}
      {removing ? (
        <RemoveSourceDialog
          source={removing}
          onClose={() => setRemoving(undefined)}
        />
      ) : null}
    </div>
  );
}
