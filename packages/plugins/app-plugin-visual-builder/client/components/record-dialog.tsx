import { useTranslation } from '@nocobase/i18n/client';
import { useId, useState, type ReactElement } from 'react';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import type { BuilderRecord, RecordLabels } from '../../shared/data.js';
import type { FieldView, TableView } from '../../shared/tables.js';
import { useLinkOptions, useRecordAction, useRecordLabels } from '../api.js';
import { errorKey, violatedFields } from '../lib/names.js';
import {
  chosenFields,
  inputsOf,
  recordValuesOf,
  type InputValue,
} from '../lib/record-values.js';
import { Button } from './ui/button.js';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './ui/dialog.js';
import { Input } from './ui/input.js';

export const CONTROL_CLASS =
  'w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive dark:bg-input/30';

/**
 * Chooses a record of a link field's table: a search box narrows the list to the records whose label contains it.
 * The record already chosen stays listed, by the label `current` gives it.
 */
export function LinkControl(props: {
  readonly field: FieldView;
  readonly id: string;
  readonly value: string;
  readonly current?: string;
  readonly invalid: boolean;
  /** The chosen record's id, as text, and its label. */
  readonly onChange: (value: string, label?: string) => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const [search, setSearch] = useState('');
  const options = useLinkOptions(props.field.target ?? '', search.trim());
  const listed = options.data ?? [];
  const chosen =
    props.value !== '' &&
    !listed.some((option) => String(option.id) === props.value)
      ? [{ id: Number(props.value), label: props.current ?? `#${props.value}` }]
      : [];
  return (
    <div className='grid gap-1 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]'>
      <Input
        type='search'
        aria-label={t('records.linkSearch', { field: props.field.title })}
        placeholder={t('records.linkSearchPlaceholder')}
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />
      <select
        id={props.id}
        aria-invalid={props.invalid || undefined}
        aria-required={props.field.required || undefined}
        className={`h-8 ${CONTROL_CLASS}`}
        value={props.value}
        onChange={(event) =>
          props.onChange(
            event.target.value,
            event.target.selectedOptions[0]?.textContent ?? undefined,
          )
        }
      >
        <option value=''>
          {options.isError ? t('records.linkUnavailable') : t('records.none')}
        </option>
        {[...chosen, ...listed].map((option) => (
          <option key={option.id} value={String(option.id)}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

/** The control for one field, by its kind, with its label and description. */
export function FieldControl(props: {
  readonly field: FieldView;
  readonly value: InputValue;
  readonly invalid: boolean;
  readonly onChange: (value: InputValue) => void;
  /** The labels of the records the record's links link to, for a link field's current choice. */
  readonly labels?: RecordLabels;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const id = useId();
  const { field, value, invalid } = props;
  const label = (
    <span>
      {field.title}
      {field.required ? (
        <span className='text-destructive' aria-hidden>
          {' '}
          *
        </span>
      ) : null}
    </span>
  );
  const text = typeof value === 'string' ? value : '';
  const common = {
    id,
    'aria-invalid': invalid || undefined,
    'aria-required': field.required || undefined,
  };

  if (field.kind === 'boolean')
    return (
      <label className='flex items-center gap-2 text-sm'>
        <input
          type='checkbox'
          className='size-4'
          checked={value === true}
          onChange={(event) => props.onChange(event.target.checked)}
        />
        {label}
      </label>
    );

  let control: ReactElement;
  switch (field.kind) {
    case 'link':
      control = (
        <LinkControl
          field={field}
          id={id}
          value={text}
          invalid={invalid}
          onChange={props.onChange}
          {...(text && props.labels?.[field.name]?.[text]
            ? { current: props.labels[field.name]?.[text] }
            : {})}
        />
      );
      break;
    case 'longText':
      control = (
        <textarea
          {...common}
          rows={3}
          className={CONTROL_CLASS}
          value={text}
          onChange={(event) => props.onChange(event.target.value)}
        />
      );
      break;
    case 'choice':
      control = (
        <select
          {...common}
          className={`h-8 ${CONTROL_CLASS}`}
          value={text}
          onChange={(event) => props.onChange(event.target.value)}
        >
          <option value=''>{t('records.none')}</option>
          {(field.choices ?? []).map((choice) => (
            <option key={choice} value={choice}>
              {choice}
            </option>
          ))}
        </select>
      );
      break;
    default:
      control = (
        <Input
          {...common}
          type={
            field.kind === 'integer' || field.kind === 'decimal'
              ? 'number'
              : field.kind === 'date'
                ? 'date'
                : field.kind === 'datetime'
                  ? 'datetime-local'
                  : 'text'
          }
          step={
            field.kind === 'decimal'
              ? '0.01'
              : field.kind === 'integer'
                ? '1'
                : undefined
          }
          maxLength={field.kind === 'text' ? 255 : undefined}
          value={text}
          onChange={(event) => props.onChange(event.target.value)}
        />
      );
  }
  return (
    <div className='grid gap-1 text-sm'>
      <label htmlFor={id}>{label}</label>
      {control}
      {field.description ? (
        <span className='text-xs text-muted-foreground'>
          {field.description}
        </span>
      ) : null}
    </div>
  );
}

/**
 * Creates a record, or changes `record`, with a control for each field of the table, or for the fields `fields`
 * names; a change then leaves the other fields as they are.
 */
export function RecordDialog(props: {
  readonly table: TableView;
  readonly record?: BuilderRecord;
  readonly fields?: readonly string[];
  /** Values a new record starts with and that the form does not show, such as the link a related block adds by. */
  readonly preset?: Readonly<Record<string, number>>;
  readonly onClose: () => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const action = useRecordAction(props.table.name);
  const fields = chosenFields(props.table, props.fields).filter(
    (field) => !(props.preset && field.name in props.preset),
  );
  const links = useRecordLabels(
    props.table.name,
    props.record?.id,
    fields.some((field) => field.kind === 'link'),
  );
  const [inputs, setInputs] = useState(() => inputsOf(fields, props.record));
  const [touched, setTouched] = useState(false);
  const { values, invalid } = recordValuesOf(fields, inputs);
  const refused = violatedFields(action.error);
  const shown = new Set([...(touched ? invalid : []), ...refused]);

  const submit = () => {
    setTouched(true);
    if (invalid.length) return;
    action.mutate(
      props.record
        ? { type: 'update', id: props.record.id, values }
        : { type: 'create', values: { ...values, ...props.preset } },
      { onSuccess: props.onClose },
    );
  };

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : props.onClose())}>
      <DialogContent className='max-h-[90vh] overflow-y-auto sm:max-w-xl'>
        <DialogHeader>
          <DialogTitle>
            {props.record
              ? t('records.editTitle', { id: props.record.id })
              : t('records.newTitle', { table: props.table.title })}
          </DialogTitle>
        </DialogHeader>
        <div className='grid gap-3'>
          {fields.map((field) => (
            <FieldControl
              key={field.name}
              field={field}
              value={inputs[field.name] ?? ''}
              invalid={shown.has(field.name)}
              {...(links.data ? { labels: links.data } : {})}
              onChange={(value) =>
                setInputs({ ...inputs, [field.name]: value })
              }
            />
          ))}
        </div>
        {shown.size ? (
          <p role='alert' className='text-sm text-destructive'>
            {t('records.invalid', {
              fields: fields
                .filter((field) => shown.has(field.name))
                .map((field) => field.title)
                .join(', '),
            })}
          </p>
        ) : action.isError ? (
          <p role='alert' className='text-sm text-destructive'>
            {t(errorKey(action.error))}
          </p>
        ) : null}
        <DialogFooter>
          <Button variant='outline' onClick={props.onClose}>
            {t('actions.cancel')}
          </Button>
          <Button disabled={action.isPending} onClick={submit}>
            {t('actions.save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
