import { useTranslation } from '@nocobase/i18n/client';
import { useId, useState, type ReactElement } from 'react';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import { dayIn } from '../../shared/defaults.js';
import { LIMIT_TODAY, limitBreach } from '../../shared/limits.js';
import {
  canonicalFormat,
  MASKED_FORMATS,
  maskAsTyped,
  meetsFormat,
  type TextFormat,
} from '../../shared/formats.js';
import type {
  BuilderRecord,
  DataTableView,
  RecordLabels,
  RecordValues,
} from '../../shared/data.js';
import {
  USER_ME,
  writtenByBuilder,
  type FieldView,
  type TableView,
} from '../../shared/tables.js';
import {
  useLinkOptions,
  usePeopleOptions,
  useRecordAction,
  useRecordFiles,
  useRecordLabels,
  useTableTemplates,
} from '../api.js';
import { errorKey, violatedFields } from '../lib/names.js';
import {
  chosenFields,
  fieldsNow,
  inputOf,
  inputsOf,
  recordValuesOf,
  type InputValue,
} from '../lib/record-values.js';
import { FileField } from './record-files.js';
import { RecordComments } from './record-comments.js';
import { RecordHistory } from './record-history.js';
import { useDiscardGuard } from '../lib/use-discard-guard.js';
import { useUploadQueued, type QueuedFiles } from '../lib/use-upload-queued.js';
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

/**
 * Chooses the person a user field holds: a search by name, user name or e-mail lists them, and the person already
 * chosen stays listed, by the name `current` gives them. Only who may create or change the table's records searches.
 */
export function UserControl(props: {
  readonly table: string;
  readonly field: FieldView;
  readonly id: string;
  readonly value: string;
  readonly current?: string;
  readonly invalid: boolean;
  /** When given, the label of a first choice that stands for whoever is signed in, as a filter compares it. */
  readonly me?: string;
  readonly onChange: (value: string, label?: string) => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const [search, setSearch] = useState('');
  const options = usePeopleOptions(props.table, search.trim());
  const listed = options.data ?? [];
  const chosen =
    props.value !== '' &&
    props.value !== USER_ME &&
    !listed.some((option) => option.id === props.value)
      ? [{ id: props.value, label: props.current ?? t('records.someone') }]
      : [];
  return (
    <div className='grid gap-1 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]'>
      <Input
        type='search'
        aria-label={t('records.personSearch', { field: props.field.title })}
        placeholder={t('records.personSearchPlaceholder')}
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
          {options.isError
            ? t('records.peopleUnavailable')
            : t('records.nobody')}
        </option>
        {props.me ? <option value={USER_ME}>{props.me}</option> : null}
        {[...chosen, ...listed].map((option) => (
          <option key={option.id} value={option.id}>
            {'detail' in option && option.detail
              ? `${option.label} (${option.detail})`
              : option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

/** The input a text field of a format is typed in, so that phones offer the right keyboard. */
const FORMAT_INPUT_TYPES: Partial<Record<TextFormat, string>> = {
  email: 'email',
  phone: 'tel',
  url: 'url',
};

const FORMAT_INPUT_MODES: Partial<
  Record<TextFormat, 'email' | 'tel' | 'url' | 'numeric'>
> = {
  email: 'email',
  phone: 'tel',
  url: 'url',
  cpf: 'numeric',
  cep: 'numeric',
};

/**
 * What a field's limits ask of its control: the browser's own `min` and `max` of a number or a day (today as the
 * browser's day), and the most characters a text lets the person type.
 */
function limitBounds(field: FieldView): {
  min?: number | string;
  max?: number | string;
  maxLength?: number;
} {
  const limits = field.limits;
  if (!limits) return {};
  if (field.kind === 'text' || field.kind === 'longText')
    return typeof limits.max === 'number' ? { maxLength: limits.max } : {};
  const end = (value: number | string | undefined) =>
    value === LIMIT_TODAY
      ? dayIn(new Date(), Intl.DateTimeFormat().resolvedOptions().timeZone)
      : value;
  const min = end(limits.min);
  const max = end(limits.max);
  return {
    ...(min === undefined ? {} : { min }),
    ...(max === undefined ? {} : { max }),
  };
}

/** Whether two sets of a form's inputs hold the same values. */
function sameInputs(
  a: Readonly<Record<string, InputValue>>,
  b: Readonly<Record<string, InputValue>>,
): boolean {
  const names = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const name of names)
    if ((a[name] ?? '') !== (b[name] ?? '')) return false;
  return true;
}

/** The hint a masked field shows while empty: the shape its value takes. */
const FORMAT_PLACEHOLDERS: Partial<Record<TextFormat, string>> = {
  cpf: '000.000.000-00',
  cnpj: '00.000.000/0000-00',
  cep: '00000-000',
};

/** The control for one field, by its kind, with its label and description. */
export function FieldControl(props: {
  readonly field: FieldView;
  readonly value: InputValue;
  readonly invalid: boolean;
  readonly onChange: (value: InputValue) => void;
  /** The labels of the records the record's links link to, for a link field's current choice. */
  readonly labels?: RecordLabels;
  /** The table whose record this is, which a user field searches people for. */
  readonly table?: string;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const id = useId();
  const [left, setLeft] = useState(false);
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
  // The value as its limits compare it: a number field's text as a number.
  const numeric = field.kind === 'integer' || field.kind === 'decimal';
  const breach =
    left && field.limits
      ? limitBreach(
          field.kind,
          field.limits,
          numeric && text.trim() !== '' ? Number(text) : text,
        )
      : undefined;
  const bounds = field.limits ? limitBounds(field) : {};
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
    case 'user':
      control = (
        <UserControl
          table={props.table ?? ''}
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
          maxLength={bounds.maxLength}
          onBlur={() => setLeft(true)}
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
                  : field.format
                    ? (FORMAT_INPUT_TYPES[field.format] ?? 'text')
                    : 'text'
          }
          inputMode={
            field.format ? FORMAT_INPUT_MODES[field.format] : undefined
          }
          placeholder={
            field.format ? FORMAT_PLACEHOLDERS[field.format] : undefined
          }
          onBlur={() => {
            setLeft(true);
            // Leaving the field writes it the way it is stored, such as a telephone's area code in brackets.
            if (field.format) {
              const canonical = canonicalFormat(field.format, text);
              if (canonical !== text) props.onChange(canonical);
            }
          }}
          step={
            field.kind === 'decimal'
              ? '0.01'
              : field.kind === 'integer'
                ? '1'
                : undefined
          }
          maxLength={
            field.kind === 'text' ? (bounds.maxLength ?? 255) : undefined
          }
          min={bounds.min}
          max={bounds.max}
          value={text}
          onChange={(event) =>
            props.onChange(
              field.format && MASKED_FORMATS.includes(field.format)
                ? maskAsTyped(field.format, event.target.value)
                : event.target.value,
            )
          }
        />
      );
  }
  const misformatted =
    left &&
    field.kind === 'text' &&
    field.format !== undefined &&
    text.trim() !== '' &&
    !meetsFormat(field.format, text.trim());
  return (
    <div className='grid content-start gap-1 text-sm'>
      <label htmlFor={id}>{label}</label>
      {control}
      {breach ? (
        <span className='text-xs text-destructive' role='alert'>
          {t(`limits.breach.${breach.code}`, {
            bound:
              typeof breach.bound === 'string'
                ? new Date(`${breach.bound}T00:00:00`).toLocaleDateString()
                : breach.bound,
          })}
        </span>
      ) : null}
      {misformatted && field.format ? (
        <span className='text-xs text-destructive' role='alert'>
          {t(`behaviour.formatInvalid.${field.format}`)}
        </span>
      ) : null}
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
  /** Values a new record starts with that the form shows and the person may change, such as the day a calendar adds on. */
  readonly initial?: RecordValues;
  /** Fields shown that are not changed here, such as those a details block keeps from being changed. */
  readonly readOnly?: readonly string[];
  readonly onClose: () => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const action = useRecordAction(props.table.name);
  const uploadQueued = useUploadQueued(props.table.name);
  // Files are uploaded with `update` on the table; a table without grants, in the builder, allows it.
  const mayUpload =
    (props.table as Partial<DataTableView>).permissions?.update ?? true;
  const allFields = chosenFields(props.table, props.fields)
    // A numbered or calculated field is shown on a saved record without being changed, and left out of a new one.
    .map((field) =>
      props.readOnly?.includes(field.name) || writtenByBuilder(field)
        ? { ...field, readOnly: true }
        : field,
    )
    .filter(
      (field) =>
        !(writtenByBuilder(field) && !props.record) &&
        !(props.preset && field.name in props.preset) &&
        (field.kind !== 'attachment' || (mayUpload && !field.readOnly)),
    );
  const links = useRecordLabels(
    props.table.name,
    props.record?.id,
    allFields.some((field) => field.kind === 'link' || field.kind === 'user'),
  );
  // A new record whose files could not all be uploaded stays open as saved, so they can be added again.
  const [saved, setSaved] = useState<number>();
  const recordId = props.record?.id ?? saved;
  const files = useRecordFiles(
    props.table.name,
    recordId,
    allFields.some((field) => field.kind === 'attachment'),
  );
  const [queued, setQueued] = useState<QueuedFiles>({});
  const [opened] = useState(() =>
    inputsOf(allFields, props.record, props.initial),
  );
  const [inputs, setInputs] = useState(opened);
  const fields = fieldsNow(allFields, inputs, props.record);
  const [touched, setTouched] = useState(false);
  const [uploading, setUploading] = useState(false);
  // A new record may start from one of the table's templates, which whoever may create records lists.
  const mayCreate =
    (props.table as Partial<DataTableView>).permissions?.create ?? false;
  const templates = useTableTemplates(
    props.table.name,
    recordId === undefined && mayCreate,
  );
  const [template, setTemplate] = useState('');
  const applyTemplate = (name: string) => {
    setTemplate(name);
    const chosen = templates.data?.find((item) => item.name === name);
    if (!chosen) return;
    const filled = { ...inputs };
    for (const field of allFields)
      if (!field.readOnly && field.name in chosen.values)
        filled[field.name] = inputOf(field, chosen.values[field.name]);
    setInputs(filled);
  };
  // A field the caller may read but not change is shown, and never sent.
  const { values, invalid } = recordValuesOf(
    fields.filter((field) => !field.readOnly),
    inputs,
  );
  const refused = violatedFields(action.error);
  const shown = new Set([...(touched ? invalid : []), ...refused]);

  // Typed values or chosen files nobody saved are not lost to a stray click outside the dialog.
  // A new record saved without all its files is kept: only files chosen again are then unsaved.
  const guard = useDiscardGuard(
    (saved === undefined && !sameInputs(opened, inputs)) ||
      Object.values(queued).some((chosen) => chosen.length > 0),
    props.onClose,
  );

  const submit = () => {
    setTouched(true);
    if (invalid.length) return;
    action.mutate(
      recordId !== undefined
        ? { type: 'update', id: recordId, values }
        : { type: 'create', values: { ...values, ...props.preset } },
      {
        onSuccess: (record) => void afterCreate(record),
      },
    );
  };

  const afterCreate = async (record: BuilderRecord | undefined) => {
    if (recordId !== undefined || !record) {
      props.onClose();
      return;
    }
    setUploading(true);
    const stored = await uploadQueued(record.id, queued);
    setUploading(false);
    if (stored) props.onClose();
    else {
      setQueued({});
      setSaved(record.id);
    }
  };

  return (
    <Dialog
      open
      onOpenChange={(open) => (open ? undefined : guard.requestClose())}
    >
      <DialogContent className='max-h-[90vh] overflow-y-auto sm:max-w-xl'>
        <DialogHeader>
          <DialogTitle>
            {recordId !== undefined
              ? t('records.editTitle', { id: recordId })
              : t('records.newTitle', { table: props.table.title })}
          </DialogTitle>
        </DialogHeader>
        {recordId === undefined && templates.data?.length ? (
          <label className='grid gap-1 text-sm'>
            {t('templates.startFrom')}
            <select
              className={`h-8 ${CONTROL_CLASS}`}
              value={template}
              onChange={(event) => applyTemplate(event.target.value)}
            >
              <option value=''>{t('templates.none')}</option>
              {templates.data.map((item) => (
                <option key={item.name} value={item.name}>
                  {item.title}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <div className='grid gap-3'>
          {fields.map((field) =>
            field.kind === 'attachment' ? (
              <FileField
                key={field.name}
                table={props.table.name}
                field={field}
                {...(recordId === undefined
                  ? {
                      queued: queued[field.name] ?? [],
                      onQueue: (chosen) =>
                        setQueued({ ...queued, [field.name]: chosen }),
                    }
                  : {
                      record: recordId,
                      files: (files.data ?? []).filter(
                        (file) => file.field === field.name,
                      ),
                    })}
              />
            ) : (
              <fieldset
                key={field.name}
                disabled={field.readOnly}
                className='contents'
              >
                <FieldControl
                  table={props.table.name}
                  field={field}
                  value={inputs[field.name] ?? ''}
                  invalid={shown.has(field.name)}
                  {...(links.data ? { labels: links.data } : {})}
                  onChange={(value) =>
                    setInputs({ ...inputs, [field.name]: value })
                  }
                />
              </fieldset>
            ),
          )}
        </div>
        {props.record ? (
          <RecordComments table={props.table} record={props.record.id} />
        ) : null}
        {props.record ? (
          <RecordHistory table={props.table} record={props.record.id} />
        ) : null}
        {saved !== undefined ? (
          <p role='alert' className='text-sm text-destructive'>
            {t('files.notAllStored', { id: saved })}
          </p>
        ) : null}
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
        {guard.prompt}
        <DialogFooter>
          <Button variant='outline' onClick={guard.requestClose}>
            {t('actions.cancel')}
          </Button>
          <Button disabled={action.isPending || uploading} onClick={submit}>
            {uploading ? t('files.uploading') : t('actions.save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
