import { useTranslation } from '@nocobase/i18n/client';
import { TriangleAlert } from 'lucide-react';
import { useState, type FormEvent, type ReactElement } from 'react';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import {
  creatable,
  updatable,
  type ExternalFieldView,
  type ExternalRecord,
  type ExternalValue,
  type ExternalWriteAction,
} from '../../shared/external.js';
import {
  useExternalRecordWrite,
  type ExternalDataTable,
} from '../external-api.js';
import {
  externalCell,
  externalErrorKey,
  formProblem,
  formText,
  formValue,
  writeViolations,
} from '../lib/external.js';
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

/** One line of what a write changes: a field, its value before and the value it gets. */
export interface ExternalChangeLine {
  readonly field: ExternalFieldView;
  readonly before?: ExternalValue;
  readonly after?: ExternalValue;
}

/**
 * The critical action alert every write to an external table goes through: it says the write changes another
 * system's database directly, shows what changes, and confirms only once the person ticks that they understand the
 * risks. Nothing is sent before.
 */
export function CriticalActionDialog(props: {
  readonly action: ExternalWriteAction;
  readonly table: string;
  readonly record?: string;
  readonly lines: readonly ExternalChangeLine[];
  readonly pending: boolean;
  readonly error?: unknown;
  readonly onConfirm: () => void;
  readonly onClose: () => void;
}): ReactElement {
  const { t, i18n } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const [understood, setUnderstood] = useState(false);
  const words = { yes: t('external.yes'), no: t('external.no') };
  const shown = (field: ExternalFieldView, value: ExternalValue | undefined) =>
    externalCell(field, value, undefined, words, i18n.language) ||
    t('external.write.empty');
  const violations = Object.values(writeViolations(props.error)).filter(
    Boolean,
  );
  return (
    <Dialog
      open
      onOpenChange={(open) =>
        open || props.pending ? undefined : props.onClose()
      }
    >
      <DialogContent className='max-h-[85vh] overflow-y-auto sm:max-w-xl'>
        <DialogHeader>
          <DialogTitle className='flex items-center gap-2 text-destructive'>
            <TriangleAlert aria-hidden className='size-5 shrink-0' />
            {t('external.write.critical.title')}
          </DialogTitle>
          <DialogDescription>
            {t(`external.write.critical.${props.action}`, {
              table: props.table,
              record: props.record ?? '',
            })}
          </DialogDescription>
        </DialogHeader>
        <div
          role='alert'
          className='rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive'
        >
          {t('external.write.critical.warning')}
        </div>
        {props.lines.length ? (
          <table className='w-full text-sm'>
            <thead>
              <tr className='border-b text-left text-muted-foreground'>
                <th className='py-1.5 pr-3 font-medium'>
                  {t('external.write.critical.field')}
                </th>
                {props.action === 'create' ? null : (
                  <th className='py-1.5 pr-3 font-medium'>
                    {t('external.write.critical.before')}
                  </th>
                )}
                {props.action === 'delete' ? null : (
                  <th className='py-1.5 pr-3 font-medium'>
                    {t('external.write.critical.after')}
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {props.lines.map((line) => (
                <tr
                  key={line.field.name}
                  className='border-b align-top last:border-0'
                >
                  <td className='py-1.5 pr-3 font-medium'>
                    {line.field.title}
                  </td>
                  {props.action === 'create' ? null : (
                    <td className='py-1.5 pr-3 break-words whitespace-pre-wrap text-muted-foreground'>
                      {shown(line.field, line.before)}
                    </td>
                  )}
                  {props.action === 'delete' ? null : (
                    <td className='py-1.5 pr-3 break-words whitespace-pre-wrap'>
                      {shown(line.field, line.after)}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        ) : null}
        <label className='flex items-start gap-2 text-sm font-medium'>
          <input
            type='checkbox'
            className='mt-0.5 size-4'
            checked={understood}
            disabled={props.pending}
            onChange={(event) => setUnderstood(event.target.checked)}
          />
          {t('external.write.critical.acknowledge')}
        </label>
        {props.error ? (
          <div role='alert' className='space-y-1 text-sm text-destructive'>
            <p>{t(externalErrorKey(props.error))}</p>
            {violations.map((violation) => (
              <p key={violation} className='text-xs'>
                {violation}
              </p>
            ))}
          </div>
        ) : null}
        <DialogFooter>
          <Button
            variant='outline'
            disabled={props.pending}
            onClick={props.onClose}
          >
            {t('external.write.cancel')}
          </Button>
          <Button
            variant='destructive'
            disabled={!understood || props.pending}
            onClick={props.onConfirm}
          >
            {t(`external.write.critical.confirm.${props.action}`)}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** The input of one field, as its kind asks. */
function FieldInput(props: {
  readonly field: ExternalFieldView;
  readonly value: string;
  readonly invalid: boolean;
  readonly onChange: (value: string) => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const { field } = props;
  const common = {
    id: `external-field-${field.name}`,
    'aria-invalid': props.invalid || undefined,
  };
  const select = 'h-8 w-full rounded-md border bg-background px-2 text-sm';
  switch (field.kind) {
    case 'boolean':
      return (
        <select
          {...common}
          className={select}
          value={props.value}
          onChange={(event) => props.onChange(event.target.value)}
        >
          <option value=''>{t('external.write.empty')}</option>
          <option value='true'>{t('external.yes')}</option>
          <option value='false'>{t('external.no')}</option>
        </select>
      );
    case 'choice':
      if (field.multiple) {
        const picked = new Set(props.value ? props.value.split(',') : []);
        return (
          <div {...common} className='flex flex-wrap gap-3 text-sm'>
            {(field.choices ?? []).map((choice) => (
              <label key={choice} className='flex items-center gap-1.5'>
                <input
                  type='checkbox'
                  className='size-4'
                  checked={picked.has(choice)}
                  onChange={(event) => {
                    const next = new Set(picked);
                    if (event.target.checked) next.add(choice);
                    else next.delete(choice);
                    props.onChange(
                      (field.choices ?? [])
                        .filter((item) => next.has(item))
                        .join(','),
                    );
                  }}
                />
                {choice}
              </label>
            ))}
          </div>
        );
      }
      return field.choices?.length ? (
        <select
          {...common}
          className={select}
          value={props.value}
          onChange={(event) => props.onChange(event.target.value)}
        >
          <option value=''>{t('external.write.empty')}</option>
          {field.choices.map((choice) => (
            <option key={choice} value={choice}>
              {choice}
            </option>
          ))}
        </select>
      ) : (
        <Input
          {...common}
          value={props.value}
          onChange={(event) => props.onChange(event.target.value)}
        />
      );
    case 'longText':
    case 'json':
      return (
        <textarea
          {...common}
          rows={4}
          className='w-full rounded-md border bg-background px-2 py-1.5 text-sm'
          value={props.value}
          onChange={(event) => props.onChange(event.target.value)}
        />
      );
    default:
      return (
        <Input
          {...common}
          type={
            field.kind === 'date'
              ? 'date'
              : field.kind === 'datetime'
                ? 'datetime-local'
                : 'text'
          }
          inputMode={
            field.kind === 'integer'
              ? 'numeric'
              : field.kind === 'decimal'
                ? 'decimal'
                : undefined
          }
          maxLength={
            field.kind === 'text' ? field.limits?.maxLength : undefined
          }
          value={props.value}
          onChange={(event) => props.onChange(event.target.value)}
        />
      );
  }
}

/**
 * Creating a record of an external table, or editing one: a form of the fields the person may write, checked by the
 * rules inferred from the schema, then the critical action alert, which sends the write only once confirmed.
 */
export function ExternalRecordForm(props: {
  readonly table: ExternalDataTable;
  /** The record edited; without it, a new one is created. */
  readonly record?: ExternalRecord;
  readonly recordTitle?: string;
  readonly onDone: (record: ExternalRecord | undefined) => void;
  readonly onClose: () => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const { table, record } = props;
  const action: ExternalWriteAction = record ? 'update' : 'create';
  // At the own level the owner column is the person's: filled for them on a new record, and never given away.
  const fields = table.fields.filter(
    (field) =>
      (record ? updatable(field) : creatable(field)) &&
      field.name !== table.ownColumn,
  );
  const [texts, setTexts] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      fields.map((field) => [
        field.name,
        record
          ? formText(field, record.values[field.name])
          : formText(field, field.defaultValue?.value ?? null),
      ]),
    ),
  );
  const [problems, setProblems] = useState<Record<string, string>>({});
  const [confirming, setConfirming] =
    useState<readonly { field: ExternalFieldView; value: ExternalValue }[]>();
  const [nothing, setNothing] = useState(false);
  const write = useExternalRecordWrite(table.name);
  const refused = writeViolations(write.error);

  const review = (event: FormEvent) => {
    event.preventDefault();
    const found: Record<string, string> = {};
    const changes: { field: ExternalFieldView; value: ExternalValue }[] = [];
    for (const field of fields) {
      const text = texts[field.name] ?? '';
      const problem = formProblem(field, text);
      if (problem) {
        found[field.name] = t(problem.key, problem.values);
        continue;
      }
      if (record) {
        if (text !== formText(field, record.values[field.name]))
          changes.push({ field, value: formValue(field, text) });
      } else if (text !== '')
        // An empty input of a new record is left to the database's default.
        changes.push({ field, value: formValue(field, text) });
    }
    setProblems(found);
    setNothing(false);
    if (Object.keys(found).length) return;
    if (record && !changes.length) {
      setNothing(true);
      return;
    }
    write.reset();
    setConfirming(changes);
  };

  const confirm = () => {
    if (!confirming) return;
    const values = Object.fromEntries(
      confirming.map(({ field, value }) => [field.name, value]),
    );
    write.mutate(
      record
        ? {
            kind: 'update',
            key: record.key,
            values,
            ...(record.version ? { version: record.version } : {}),
          }
        : { kind: 'create', values },
      {
        onSuccess: (written) => {
          setConfirming(undefined);
          props.onDone(written);
        },
      },
    );
  };

  return (
    <>
      <Dialog
        open={!confirming}
        onOpenChange={(open) => (open ? undefined : props.onClose())}
      >
        <DialogContent className='max-h-[85vh] overflow-y-auto sm:max-w-xl'>
          <DialogHeader>
            <DialogTitle>
              {record
                ? t('external.write.editTitle', {
                    record: props.recordTitle ?? '',
                  })
                : t('external.write.createTitle', { table: table.title })}
            </DialogTitle>
          </DialogHeader>
          <form className='grid gap-3' onSubmit={review} noValidate>
            {fields.map((field) => {
              const problem = problems[field.name] ?? refused[field.name];
              return (
                <div key={field.name} className='grid gap-1'>
                  <label
                    htmlFor={`external-field-${field.name}`}
                    className='text-sm font-medium'
                  >
                    {field.title}
                    {field.required ? (
                      <span className='text-destructive'> *</span>
                    ) : null}
                  </label>
                  <FieldInput
                    field={field}
                    value={texts[field.name] ?? ''}
                    invalid={!!problem}
                    onChange={(value) =>
                      setTexts({ ...texts, [field.name]: value })
                    }
                  />
                  {problem ? (
                    <p className='text-xs text-destructive'>{problem}</p>
                  ) : field.description ? (
                    <p className='text-xs text-muted-foreground'>
                      {field.description}
                    </p>
                  ) : null}
                </div>
              );
            })}
            {nothing ? (
              <p role='status' className='text-sm text-muted-foreground'>
                {t('external.write.noChanges')}
              </p>
            ) : null}
            <DialogFooter>
              <Button type='button' variant='outline' onClick={props.onClose}>
                {t('external.write.cancel')}
              </Button>
              <Button type='submit'>{t('external.write.review')}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      {confirming ? (
        <CriticalActionDialog
          action={action}
          table={table.title}
          {...(props.recordTitle ? { record: props.recordTitle } : {})}
          lines={confirming.map(({ field, value }) => ({
            field,
            ...(record ? { before: record.values[field.name] ?? null } : {}),
            after: value,
          }))}
          pending={write.isPending}
          error={write.error ?? undefined}
          onConfirm={confirm}
          onClose={() => setConfirming(undefined)}
        />
      ) : null}
    </>
  );
}

/** Deleting a record of an external table, through the critical action alert, with every value it loses. */
export function ExternalRecordDelete(props: {
  readonly table: ExternalDataTable;
  readonly record: ExternalRecord;
  readonly recordTitle: string;
  readonly onDone: () => void;
  readonly onClose: () => void;
}): ReactElement {
  const write = useExternalRecordWrite(props.table.name);
  return (
    <CriticalActionDialog
      action='delete'
      table={props.table.title}
      record={props.recordTitle}
      lines={props.table.fields
        .filter((field) => !field.hidden && field.kind !== 'other')
        .map((field) => ({
          field,
          before: props.record.values[field.name] ?? null,
        }))}
      pending={write.isPending}
      error={write.error ?? undefined}
      onConfirm={() =>
        write.mutate(
          {
            kind: 'delete',
            key: props.record.key,
            ...(props.record.version ? { version: props.record.version } : {}),
          },
          { onSuccess: props.onDone },
        )
      }
      onClose={props.onClose}
    />
  );
}
