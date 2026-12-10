import { useTranslation } from '@nocobase/i18n/client';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState, type ReactElement } from 'react';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import type { TableView } from '../../shared/tables.js';
import {
  isTemplateName,
  templateFields,
  type TemplateView,
} from '../../shared/templates.js';
import { useTemplateAction, useTemplates } from '../api.js';
import { errorKey, suggestName, violatedFields } from '../lib/names.js';
import {
  inputOf,
  recordValuesOf,
  type InputValue,
} from '../lib/record-values.js';
import { FieldControl } from './record-dialog.js';
import { Button } from './ui/button.js';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './ui/dialog.js';
import { Input } from './ui/input.js';

/**
 * The table page's «Templates» tab: named sets of values a new record of the table may start from, such as a recurring
 * ticket or a standard order.
 */
export function TemplatesPanel(props: {
  readonly table: TableView;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const templates = useTemplates(props.table.name);
  const action = useTemplateAction();
  const [open, setOpen] = useState<TemplateView | 'new'>();
  const titleOf = (name: string) =>
    props.table.fields.find((field) => field.name === name)?.title ?? name;
  return (
    <div className='space-y-3'>
      <div className='flex items-center justify-between gap-2'>
        <h2 className='text-base font-semibold'>{t('templates.title')}</h2>
        <Button size='sm' onClick={() => setOpen('new')}>
          <Plus data-icon='inline-start' />
          {t('templates.new')}
        </Button>
      </div>
      <p className='text-sm text-muted-foreground'>
        {t('templates.description')}
      </p>
      {templates.isError ? (
        <p role='alert' className='text-sm text-destructive'>
          {t(errorKey(templates.error))}
        </p>
      ) : templates.data?.length ? (
        <ul className='divide-y rounded-lg border'>
          {templates.data.map((item) => (
            <li
              key={item.name}
              className='flex items-center justify-between gap-2 px-3 py-2'
            >
              <div className='min-w-0'>
                <p className='font-medium'>{item.title}</p>
                <p className='truncate text-xs text-muted-foreground'>
                  {Object.keys(item.values).map(titleOf).join(', ')}
                </p>
              </div>
              <div className='flex gap-1'>
                <Button
                  size='icon-sm'
                  variant='ghost'
                  aria-label={t('templates.edit', { title: item.title })}
                  onClick={() => setOpen(item)}
                >
                  <Pencil />
                </Button>
                <Button
                  size='icon-sm'
                  variant='ghost'
                  aria-label={t('templates.delete', { title: item.title })}
                  disabled={action.isPending}
                  onClick={() =>
                    action.mutate({ type: 'delete', name: item.name })
                  }
                >
                  <Trash2 />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      ) : templates.data ? (
        <p className='text-sm text-muted-foreground'>{t('templates.empty')}</p>
      ) : null}
      {open ? (
        <TemplateDialog
          table={props.table}
          {...(open === 'new' ? {} : { template: open })}
          onClose={() => setOpen(undefined)}
        />
      ) : null}
    </div>
  );
}

function TemplateDialog(props: {
  readonly table: TableView;
  readonly template?: TemplateView;
  readonly onClose: () => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const action = useTemplateAction();
  const editing = props.template;
  // A template fills fields in without making any of them required.
  const fields = templateFields(props.table.fields).map((field) => ({
    ...field,
    required: false,
  }));
  const [title, setTitle] = useState(editing?.title ?? '');
  const [name, setName] = useState(editing?.name ?? '');
  const [named, setNamed] = useState(false);
  const [chosen, setChosen] = useState<ReadonlySet<string>>(
    () => new Set(Object.keys(editing?.values ?? {})),
  );
  const [inputs, setInputs] = useState<Record<string, InputValue>>(() =>
    Object.fromEntries(
      fields.map((field) => [
        field.name,
        inputOf(field, editing?.values[field.name]),
      ]),
    ),
  );
  const shownName = editing || named ? name : suggestName(title);
  const changing = fields.filter((field) => chosen.has(field.name));
  const { values, invalid } = recordValuesOf(changing, inputs);
  // An empty control leaves the field out rather than keeping an empty value.
  const kept = Object.fromEntries(
    Object.entries(values).filter(
      ([, value]) => value !== null && value !== '',
    ),
  );
  const shown = new Set([...invalid, ...violatedFields(action.error)]);
  const ready =
    title.trim() !== '' &&
    isTemplateName(shownName) &&
    !invalid.length &&
    Object.keys(kept).length > 0;

  const toggle = (field: string, on: boolean) => {
    const next = new Set(chosen);
    if (on) next.add(field);
    else next.delete(field);
    setChosen(next);
  };

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : props.onClose())}>
      <DialogContent className='max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-xl'>
        <DialogHeader>
          <DialogTitle>
            {editing
              ? t('templates.edit', { title: editing.title })
              : t('templates.new')}
          </DialogTitle>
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
        <p className='text-sm text-muted-foreground'>
          {t('templates.fieldsHint')}
        </p>
        <div className='grid gap-3'>
          {fields.map((field) => (
            <div key={field.name} className='grid gap-1'>
              <label className='flex items-center gap-2 text-sm'>
                <input
                  type='checkbox'
                  className='size-4'
                  checked={chosen.has(field.name)}
                  onChange={(event) => toggle(field.name, event.target.checked)}
                />
                {t('templates.fill', { field: field.title })}
              </label>
              {chosen.has(field.name) ? (
                <FieldControl
                  table={props.table.name}
                  field={field}
                  value={inputs[field.name] ?? ''}
                  invalid={shown.has(field.name)}
                  onChange={(value) =>
                    setInputs({ ...inputs, [field.name]: value })
                  }
                />
              ) : null}
            </div>
          ))}
        </div>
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
            onClick={() =>
              action.mutate(
                editing
                  ? {
                      type: 'update',
                      name: editing.name,
                      patch: { title: title.trim(), values: kept },
                    }
                  : {
                      type: 'create',
                      template: {
                        name: shownName,
                        title: title.trim(),
                        table: props.table.name,
                        values: kept,
                      },
                    },
                { onSuccess: props.onClose },
              )
            }
          >
            {t('actions.save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
