import { copyText } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { Check, Copy, History, Pencil, Plus, Send, Trash2 } from 'lucide-react';
import { useState, type ReactElement } from 'react';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import type { TableView } from '../../shared/tables.js';
import {
  MAX_WEBHOOK_URL_LENGTH,
  WEBHOOK_EVENTS,
  WEBHOOK_SIGNATURE_HEADER,
  delivered,
  isWebhookName,
  type WebhookDelivery,
  type WebhookEvent,
  type WebhookView,
} from '../../shared/webhooks.js';
import {
  usePingWebhook,
  useWebhookAction,
  useWebhookDeliveries,
  useWebhooks,
} from '../api.js';
import { errorDetails, errorKey, suggestName } from '../lib/names.js';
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

function ErrorLine(props: { readonly error: unknown }): ReactElement | null {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  return props.error ? (
    <div role='alert' className='grid gap-1 text-sm text-destructive'>
      <p>{t(errorKey(props.error))}</p>
      {errorDetails(props.error).map(({ key, values }) => (
        <p key={key} className='text-xs'>
          {t(key, values)}
        </p>
      ))}
    </div>
  ) : null;
}

/**
 * The table page's «Webhooks» tab, for whoever manages tables: the addresses the table's record changes are sent to,
 * each with a test delivery and its last deliveries.
 */
export function WebhooksPanel(props: {
  readonly table: TableView;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const hooks = useWebhooks(props.table.name);
  const action = useWebhookAction();
  const [open, setOpen] = useState<WebhookView | 'new'>();
  return (
    <div className='space-y-3'>
      <div className='flex items-center justify-between gap-2'>
        <h2 className='text-base font-semibold'>{t('webhooks.title')}</h2>
        <Button size='sm' onClick={() => setOpen('new')}>
          <Plus data-icon='inline-start' />
          {t('webhooks.new')}
        </Button>
      </div>
      <p className='text-sm text-muted-foreground'>
        {t('webhooks.description')}
      </p>
      {hooks.isError ? (
        <ErrorLine error={hooks.error} />
      ) : hooks.data?.length ? (
        <ul className='divide-y rounded-lg border'>
          {hooks.data.map((hook) => (
            <WebhookRow
              key={hook.name}
              hook={hook}
              busy={action.isPending}
              onEdit={() => setOpen(hook)}
              onDelete={() =>
                action.mutate({ type: 'delete', name: hook.name })
              }
            />
          ))}
        </ul>
      ) : hooks.data ? (
        <p className='text-sm text-muted-foreground'>{t('webhooks.empty')}</p>
      ) : null}
      <ErrorLine error={action.error} />
      {open ? (
        <WebhookDialog
          table={props.table}
          {...(open === 'new' ? {} : { hook: open })}
          onClose={() => setOpen(undefined)}
        />
      ) : null}
    </div>
  );
}

function DeliveryLine(props: {
  readonly delivery: WebhookDelivery;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const { delivery } = props;
  const ok = delivered(delivery.status);
  return (
    <li className='flex flex-wrap items-baseline gap-x-2 text-xs'>
      <span className={ok ? 'font-medium' : 'font-medium text-destructive'}>
        {ok
          ? t('webhooks.delivered', { status: delivery.status })
          : delivery.status === undefined
            ? t('webhooks.unreached')
            : t('webhooks.refused', { status: delivery.status })}
      </span>
      <span className='text-muted-foreground'>
        {t(`webhooks.events.${delivery.event}`)}
        {delivery.recordId === undefined
          ? ''
          : ` #${String(delivery.recordId)}`}
        {' · '}
        {new Date(delivery.at).toLocaleString()}
        {' · '}
        {t('webhooks.duration', { duration: delivery.duration })}
      </span>
      {delivery.error ? (
        <span className='basis-full break-words text-muted-foreground'>
          {delivery.error}
        </span>
      ) : null}
    </li>
  );
}

function WebhookRow(props: {
  readonly hook: WebhookView;
  readonly busy: boolean;
  readonly onEdit: () => void;
  readonly onDelete: () => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const { hook } = props;
  const ping = usePingWebhook();
  const [showHistory, setShowHistory] = useState(false);
  const deliveries = useWebhookDeliveries(hook.name, showHistory);
  return (
    <li className='space-y-2 px-3 py-2'>
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <div className='min-w-0'>
          <p className='font-medium'>
            {hook.title}
            {hook.enabled ? null : (
              <span className='ml-2 rounded-md bg-muted px-1.5 py-0.5 text-xs font-normal text-muted-foreground'>
                {t('webhooks.off')}
              </span>
            )}
          </p>
          <p className='truncate text-xs text-muted-foreground'>
            <code>{hook.url}</code>
          </p>
          <p className='text-xs text-muted-foreground'>
            {hook.events
              .map((event) => t(`webhooks.events.${event}`))
              .join(', ')}
          </p>
        </div>
        <div className='flex gap-1'>
          <Button
            size='icon-sm'
            variant='ghost'
            aria-label={t('webhooks.ping', { title: hook.title })}
            disabled={ping.isPending}
            onClick={() => ping.mutate(hook.name)}
          >
            <Send />
          </Button>
          <Button
            size='icon-sm'
            variant='ghost'
            aria-label={t('webhooks.history', { title: hook.title })}
            aria-pressed={showHistory}
            onClick={() => setShowHistory(!showHistory)}
          >
            <History />
          </Button>
          <Button
            size='icon-sm'
            variant='ghost'
            aria-label={t('webhooks.edit', { title: hook.title })}
            onClick={props.onEdit}
          >
            <Pencil />
          </Button>
          <Button
            size='icon-sm'
            variant='ghost'
            aria-label={t('webhooks.delete', { title: hook.title })}
            disabled={props.busy}
            onClick={props.onDelete}
          >
            <Trash2 />
          </Button>
        </div>
      </div>
      {ping.data ? (
        <ul aria-live='polite'>
          <DeliveryLine delivery={ping.data} />
        </ul>
      ) : null}
      <ErrorLine error={ping.error} />
      {showHistory ? (
        deliveries.data?.length ? (
          <ul className='space-y-1 rounded-md bg-muted/50 p-2'>
            {deliveries.data.map((delivery) => (
              <DeliveryLine key={delivery.id} delivery={delivery} />
            ))}
          </ul>
        ) : deliveries.data ? (
          <p className='text-xs text-muted-foreground'>
            {t('webhooks.noDeliveries')}
          </p>
        ) : null
      ) : null}
    </li>
  );
}

function WebhookDialog(props: {
  readonly table: TableView;
  readonly hook?: WebhookView;
  readonly onClose: () => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const action = useWebhookAction();
  const rotate = useWebhookAction();
  const editing = props.hook;
  const [title, setTitle] = useState(editing?.title ?? '');
  const [name, setName] = useState(editing?.name ?? '');
  const [named, setNamed] = useState(false);
  const [url, setUrl] = useState(editing?.url ?? 'https://');
  const [events, setEvents] = useState<readonly WebhookEvent[]>(
    editing?.events ?? WEBHOOK_EVENTS,
  );
  const [enabled, setEnabled] = useState(editing?.enabled ?? true);
  const [copied, setCopied] = useState(false);
  const secret = rotate.data?.secret ?? editing?.secret;
  const shownName = editing || named ? name : suggestName(title);
  const ready =
    title.trim() !== '' &&
    isWebhookName(shownName) &&
    /^https?:\/\/[^/\s]+/u.test(url.trim()) &&
    events.length > 0;

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : props.onClose())}>
      <DialogContent className='max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-2xl'>
        <DialogHeader>
          <DialogTitle>
            {editing
              ? t('webhooks.edit', { title: editing.title })
              : t('webhooks.new')}
          </DialogTitle>
          <DialogDescription>{t('webhooks.safety')}</DialogDescription>
        </DialogHeader>
        <div className='grid gap-3 sm:grid-cols-2'>
          <label className='grid gap-1 text-sm'>
            {t('fields.title')}
            <Input
              value={title}
              maxLength={100}
              onChange={(event) => setTitle(event.target.value)}
            />
          </label>
          <label className='grid gap-1 text-sm'>
            {t('fields.name')}
            <Input
              value={shownName}
              disabled={!!editing}
              maxLength={40}
              onChange={(event) => {
                setNamed(true);
                setName(event.target.value);
              }}
            />
          </label>
        </div>
        <label className='grid gap-1 text-sm'>
          {t('webhooks.url')}
          <Input
            type='url'
            value={url}
            maxLength={MAX_WEBHOOK_URL_LENGTH}
            onChange={(event) => setUrl(event.target.value)}
          />
        </label>
        <fieldset className='grid gap-1 text-sm'>
          <legend className='mb-1'>{t('webhooks.sends')}</legend>
          {WEBHOOK_EVENTS.map((event) => (
            <label key={event} className='flex items-center gap-2'>
              <input
                type='checkbox'
                className='size-4'
                checked={events.includes(event)}
                onChange={(change) =>
                  setEvents(
                    WEBHOOK_EVENTS.filter((candidate) =>
                      candidate === event
                        ? change.target.checked
                        : events.includes(candidate),
                    ),
                  )
                }
              />
              {t(`webhooks.events.${event}`)}
            </label>
          ))}
        </fieldset>
        <label className='flex items-center gap-2 text-sm'>
          <input
            type='checkbox'
            className='size-4'
            checked={enabled}
            onChange={(event) => setEnabled(event.target.checked)}
          />
          {t('webhooks.enabled')}
        </label>
        {secret && editing ? (
          <div className='grid gap-1 text-sm'>
            <span>{t('webhooks.secret')}</span>
            <div className='flex items-center gap-1'>
              <code className='min-w-0 flex-1 truncate rounded-md bg-muted px-2 py-1 text-xs'>
                {secret}
              </code>
              <Button
                size='icon-sm'
                variant='ghost'
                aria-label={t('webhooks.copySecret')}
                onClick={() => {
                  void copyText(secret).then((done) => {
                    if (!done) return;
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1500);
                  });
                }}
              >
                {copied ? <Check /> : <Copy />}
              </Button>
              <Button
                size='sm'
                variant='outline'
                disabled={rotate.isPending}
                onClick={() =>
                  rotate.mutate({ type: 'rotateSecret', name: editing.name })
                }
              >
                {t('webhooks.rotate')}
              </Button>
            </div>
            <p className='text-xs text-muted-foreground'>
              {t('webhooks.signature', { header: WEBHOOK_SIGNATURE_HEADER })}
            </p>
          </div>
        ) : null}
        <ErrorLine error={action.error ?? rotate.error} />
        <DialogFooter>
          <Button variant='outline' onClick={props.onClose}>
            {t('actions.cancel')}
          </Button>
          <Button
            disabled={!ready || action.isPending}
            onClick={() => {
              const common = {
                title: title.trim(),
                url: url.trim(),
                events,
                enabled,
              };
              action.mutate(
                editing
                  ? { type: 'update', name: editing.name, patch: common }
                  : {
                      type: 'create',
                      webhook: {
                        ...common,
                        name: shownName,
                        table: props.table.name,
                      },
                    },
                { onSuccess: props.onClose },
              );
            }}
          >
            {t('actions.save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
