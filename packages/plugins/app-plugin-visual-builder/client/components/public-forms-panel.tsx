import { copyText } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { Check, Copy, ExternalLink, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState, type ReactElement } from 'react';
import { useHref } from 'react-router';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import {
  DEFAULT_DAILY_LIMIT,
  DEFAULT_HOURLY_LIMIT,
  MAX_DAILY_LIMIT,
  MAX_FORM_DESCRIPTION_LENGTH,
  MAX_FORM_MESSAGE_LENGTH,
  MAX_HOURLY_LIMIT,
  PUBLIC_FORMS_PATH,
  isFormName,
  publicFormFields,
  type PublicFormView,
} from '../../shared/public-forms.js';
import type { TableView } from '../../shared/tables.js';
import { usePublicFormAction, usePublicForms } from '../api.js';
import { errorKey, suggestName } from '../lib/names.js';
import { Button } from './ui/button.js';
import { buttonVariants } from './ui/button-variants.js';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './ui/dialog.js';
import { Input } from './ui/input.js';

const TEXTAREA_CLASS =
  'w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30';

/**
 * The table page's «Public forms» tab, for whoever manages tables: forms anyone may fill in without signing in, each
 * adding a record to the table, with the address to share and how many it took in the last day.
 */
export function PublicFormsPanel(props: {
  readonly table: TableView;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const forms = usePublicForms(props.table.name);
  const action = usePublicFormAction();
  const [open, setOpen] = useState<PublicFormView | 'new'>();
  return (
    <div className='space-y-3'>
      <div className='flex items-center justify-between gap-2'>
        <h2 className='text-base font-semibold'>{t('publicForms.title')}</h2>
        <Button size='sm' onClick={() => setOpen('new')}>
          <Plus data-icon='inline-start' />
          {t('publicForms.new')}
        </Button>
      </div>
      <p className='text-sm text-muted-foreground'>
        {t('publicForms.description')}
      </p>
      {forms.isError ? (
        <p role='alert' className='text-sm text-destructive'>
          {t(errorKey(forms.error))}
        </p>
      ) : forms.data?.length ? (
        <ul className='divide-y rounded-lg border'>
          {forms.data.map((form) => (
            <FormRow
              key={form.name}
              form={form}
              busy={action.isPending}
              onEdit={() => setOpen(form)}
              onDelete={() =>
                action.mutate({ type: 'delete', name: form.name })
              }
            />
          ))}
        </ul>
      ) : forms.data ? (
        <p className='text-sm text-muted-foreground'>
          {t('publicForms.empty')}
        </p>
      ) : null}
      {action.isError ? (
        <p role='alert' className='text-sm text-destructive'>
          {t(errorKey(action.error))}
        </p>
      ) : null}
      {open ? (
        <PublicFormDialog
          table={props.table}
          {...(open === 'new' ? {} : { form: open })}
          onClose={() => setOpen(undefined)}
        />
      ) : null}
    </div>
  );
}

function FormRow(props: {
  readonly form: PublicFormView;
  readonly busy: boolean;
  readonly onEdit: () => void;
  readonly onDelete: () => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const { form } = props;
  const href = useHref(`${PUBLIC_FORMS_PATH}/${form.name}`);
  const address = new URL(href, window.location.origin).toString();
  const [copied, setCopied] = useState(false);
  return (
    <li className='flex flex-wrap items-center justify-between gap-2 px-3 py-2'>
      <div className='min-w-0'>
        <p className='font-medium'>
          {form.title}
          {form.enabled ? null : (
            <span className='ml-2 rounded-md bg-muted px-1.5 py-0.5 text-xs font-normal text-muted-foreground'>
              {t('publicForms.off')}
            </span>
          )}
        </p>
        <p className='truncate text-xs text-muted-foreground'>
          <code>{address}</code>
        </p>
        <p className='text-xs text-muted-foreground'>
          {t('publicForms.usage', {
            count: form.submissions,
            daily: form.dailyLimit,
            hourly: form.hourlyLimit,
          })}
        </p>
      </div>
      <div className='flex gap-1'>
        <Button
          size='icon-sm'
          variant='ghost'
          aria-label={t('publicForms.copy', { title: form.title })}
          onClick={() => {
            void copyText(address).then((done) => {
              if (!done) return;
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            });
          }}
        >
          {copied ? <Check /> : <Copy />}
        </Button>
        <a
          href={href}
          target='_blank'
          rel='noreferrer'
          aria-label={t('publicForms.openForm', { title: form.title })}
          className={buttonVariants({ variant: 'ghost', size: 'icon-sm' })}
        >
          <ExternalLink />
        </a>
        <Button
          size='icon-sm'
          variant='ghost'
          aria-label={t('publicForms.edit', { title: form.title })}
          onClick={props.onEdit}
        >
          <Pencil />
        </Button>
        <Button
          size='icon-sm'
          variant='ghost'
          aria-label={t('publicForms.delete', { title: form.title })}
          disabled={props.busy}
          onClick={props.onDelete}
        >
          <Trash2 />
        </Button>
      </div>
    </li>
  );
}

/** Whether `text` is a whole number from 1 to `max`. */
function limitOf(text: string, max: number): number | undefined {
  const value = Number(text);
  return Number.isInteger(value) && value >= 1 && value <= max
    ? value
    : undefined;
}

function PublicFormDialog(props: {
  readonly table: TableView;
  readonly form?: PublicFormView;
  readonly onClose: () => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const action = usePublicFormAction();
  const editing = props.form;
  const offered = publicFormFields(props.table.fields);
  const required = offered
    .filter((field) => field.required && !field.defaultValue)
    .map((field) => field.name);
  const [title, setTitle] = useState(editing?.title ?? '');
  const [name, setName] = useState(editing?.name ?? '');
  const [named, setNamed] = useState(false);
  const [description, setDescription] = useState(editing?.description ?? '');
  const [message, setMessage] = useState(editing?.message ?? '');
  const [fields, setFields] = useState<readonly string[]>(
    () =>
      editing?.fields ??
      offered
        .filter((field) => field.required || !field.defaultValue)
        .map((field) => field.name),
  );
  const [enabled, setEnabled] = useState(editing?.enabled ?? true);
  const [hourly, setHourly] = useState(
    String(editing?.hourlyLimit ?? DEFAULT_HOURLY_LIMIT),
  );
  const [daily, setDaily] = useState(
    String(editing?.dailyLimit ?? DEFAULT_DAILY_LIMIT),
  );
  const shownName = editing || named ? name : suggestName(title);
  const hourlyLimit = limitOf(hourly, MAX_HOURLY_LIMIT);
  const dailyLimit = limitOf(daily, MAX_DAILY_LIMIT);
  // A required field the table has but the form cannot offer, such as a link: no public form can add its records.
  const unreachable = props.table.fields.filter(
    (field) =>
      field.kind !== 'system' &&
      field.required &&
      !field.defaultValue &&
      !field.sequence &&
      !offered.some((candidate) => candidate.name === field.name),
  );
  const ready =
    title.trim() !== '' &&
    isFormName(shownName) &&
    fields.length > 0 &&
    required.every((field) => fields.includes(field)) &&
    hourlyLimit !== undefined &&
    dailyLimit !== undefined &&
    unreachable.length === 0;

  const toggle = (field: string, on: boolean) =>
    setFields(
      on
        ? offered
            .map((candidate) => candidate.name)
            .filter((name) => name === field || fields.includes(name))
        : fields.filter((name) => name !== field),
    );

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : props.onClose())}>
      <DialogContent className='max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-2xl'>
        <DialogHeader>
          <DialogTitle>
            {editing
              ? t('publicForms.edit', { title: editing.title })
              : t('publicForms.new')}
          </DialogTitle>
          <DialogDescription>{t('publicForms.guards')}</DialogDescription>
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
          {t('publicForms.intro')}
          <textarea
            rows={3}
            className={TEXTAREA_CLASS}
            value={description}
            maxLength={MAX_FORM_DESCRIPTION_LENGTH}
            onChange={(event) => setDescription(event.target.value)}
          />
        </label>
        <fieldset className='grid gap-1 text-sm'>
          <legend className='mb-1'>{t('publicForms.fields')}</legend>
          {unreachable.length ? (
            <p role='alert' className='text-destructive'>
              {t('publicForms.unreachable', {
                fields: unreachable.map((field) => field.title).join(', '),
              })}
            </p>
          ) : null}
          {offered.map((field) => (
            <label key={field.name} className='flex items-center gap-2'>
              <input
                type='checkbox'
                className='size-4'
                checked={fields.includes(field.name)}
                disabled={required.includes(field.name)}
                onChange={(event) => toggle(field.name, event.target.checked)}
              />
              {field.title}
              {required.includes(field.name) ? (
                <span className='text-xs text-muted-foreground'>
                  {t('publicForms.required')}
                </span>
              ) : null}
            </label>
          ))}
          <p className='text-xs text-muted-foreground'>
            {t('publicForms.fieldsHint')}
          </p>
        </fieldset>
        <label className='grid gap-1 text-sm'>
          {t('publicForms.message')}
          <Input
            value={message}
            maxLength={MAX_FORM_MESSAGE_LENGTH}
            placeholder={t('publicForms.thanks')}
            onChange={(event) => setMessage(event.target.value)}
          />
        </label>
        <div className='grid gap-3 sm:grid-cols-2'>
          <label className='grid gap-1 text-sm'>
            {t('publicForms.hourly')}
            <Input
              type='number'
              min={1}
              max={MAX_HOURLY_LIMIT}
              value={hourly}
              aria-invalid={hourlyLimit === undefined || undefined}
              onChange={(event) => setHourly(event.target.value)}
            />
          </label>
          <label className='grid gap-1 text-sm'>
            {t('publicForms.daily')}
            <Input
              type='number'
              min={1}
              max={MAX_DAILY_LIMIT}
              value={daily}
              aria-invalid={dailyLimit === undefined || undefined}
              onChange={(event) => setDaily(event.target.value)}
            />
          </label>
        </div>
        <label className='flex items-center gap-2 text-sm'>
          <input
            type='checkbox'
            className='size-4'
            checked={enabled}
            onChange={(event) => setEnabled(event.target.checked)}
          />
          {t('publicForms.enabled')}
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
            disabled={!ready || action.isPending}
            onClick={() => {
              if (hourlyLimit === undefined || dailyLimit === undefined) return;
              const common = {
                title: title.trim(),
                description: description.trim(),
                fields,
                message: message.trim(),
                enabled,
                hourlyLimit,
                dailyLimit,
              };
              action.mutate(
                editing
                  ? { type: 'update', name: editing.name, patch: common }
                  : {
                      type: 'create',
                      form: {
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
