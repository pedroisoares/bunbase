import { useTranslation } from '@nocobase/i18n/client';
import { Plus } from 'lucide-react';
import { useState, type ReactElement } from 'react';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import { TEXT_FORMATS, type TextFormat } from '../../shared/formats.js';
import {
  INDEX_KINDS,
  isFieldName,
  isTableName,
  type FieldView,
  type TableView,
} from '../../shared/tables.js';
import { useRenameField, useTableAction } from '../api.js';
import { errorDetails, errorKey, suggestName } from '../lib/names.js';
import {
  emptyField,
  fieldInputOf,
  isFieldReady,
  type FieldDraft,
} from '../lib/field-draft.js';
import {
  defaultDraftOf,
  defaultOf,
  mayHaveDefault,
  formulaDraftOf,
  formulaOf,
  mayCalculate,
  mayNumber,
  mayRequireWhen,
  sameDefault,
  sameSequence,
  sequenceDraftOf,
  sequenceOf,
  requiredWhenDraftOf,
  requiredWhenOf,
  transitionsOf,
} from '../lib/field-behaviour.js';
import {
  DefaultEditor,
  RequiredWhenEditor,
  FormulaEditor,
  SequenceEditor,
  TransitionsEditor,
} from './field-behaviour.js';
import { FieldEditor } from './field-editor.js';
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
import { LimitsEditor } from './limits-editor.js';
import {
  limitsDraftOf,
  limitsOf,
  mayLimit,
  sameLimits,
} from '../lib/limits-draft.js';
import { useChangedSince, useDiscardGuard } from '../lib/use-discard-guard.js';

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

/** Creates a table: its title, name, description and first fields. */
export function CreateTableDialog(props: {
  readonly onClose: () => void;
  readonly onCreated: (table: TableView) => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const action = useTableAction();
  const [title, setTitle] = useState('');
  const [name, setName] = useState('');
  const [nameEdited, setNameEdited] = useState(false);
  const [description, setDescription] = useState('');
  const [fields, setFields] = useState<FieldDraft[]>(() => [emptyField()]);
  const names = fields.map((field) => field.name);
  const ready =
    title.trim() !== '' &&
    isTableName(name) &&
    fields.every(isFieldReady) &&
    new Set(names).size === names.length;
  const guard = useDiscardGuard(
    useChangedSince([title, name, description, fields]),
    props.onClose,
  );

  return (
    <Dialog
      open
      onOpenChange={(open) => (open ? undefined : guard.requestClose())}
    >
      <DialogContent className='max-h-[90vh] overflow-y-auto sm:max-w-2xl'>
        <DialogHeader>
          <DialogTitle>{t('create.title')}</DialogTitle>
          <DialogDescription>{t('create.description')}</DialogDescription>
        </DialogHeader>
        <div className='grid gap-3 sm:grid-cols-2'>
          <label className='grid gap-1 text-sm'>
            {t('tables.tableTitle')}
            <Input
              value={title}
              maxLength={100}
              onChange={(event) => {
                setTitle(event.target.value);
                if (!nameEdited) setName(suggestName(event.target.value));
              }}
            />
          </label>
          <label className='grid gap-1 text-sm'>
            {t('tables.tableName')}
            <Input
              value={name}
              maxLength={40}
              aria-invalid={(name !== '' && !isTableName(name)) || undefined}
              onChange={(event) => {
                setName(event.target.value);
                setNameEdited(true);
              }}
            />
            <span className='text-xs text-muted-foreground'>
              {t('fields.nameHint')}
            </span>
          </label>
          <label className='grid gap-1 text-sm sm:col-span-2'>
            {t('tables.description')}
            <Input
              value={description}
              maxLength={500}
              onChange={(event) => setDescription(event.target.value)}
            />
          </label>
        </div>
        <div className='space-y-2'>
          <h3 className='text-sm font-semibold'>{t('create.fields')}</h3>
          <p className='text-xs text-muted-foreground'>
            {t('create.systemFields')}
          </p>
          {fields.map((field, index) => (
            <FieldEditor
              key={field.key}
              draft={field}
              allowRequired
              onChange={(draft) =>
                setFields(
                  fields.map((item, at) => (at === index ? draft : item)),
                )
              }
              onRemove={
                fields.length > 1
                  ? () => setFields(fields.filter((_, at) => at !== index))
                  : undefined
              }
            />
          ))}
          <Button
            type='button'
            variant='outline'
            size='sm'
            onClick={() => setFields([...fields, emptyField()])}
          >
            <Plus />
            {t('create.addField')}
          </Button>
        </div>
        <ErrorLine error={action.error} />
        {guard.prompt}
        <DialogFooter>
          <Button variant='outline' onClick={guard.requestClose}>
            {t('actions.cancel')}
          </Button>
          <Button
            disabled={!ready || action.isPending}
            onClick={() =>
              action.mutate(
                {
                  type: 'createTable',
                  change: {
                    type: 'createTable',
                    name,
                    title: title.trim(),
                    ...(description.trim()
                      ? { description: description.trim() }
                      : {}),
                    fields: fields.map(fieldInputOf),
                  },
                },
                { onSuccess: (table) => table && props.onCreated(table) },
              )
            }
          >
            {t('create.submit')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Adds one field to an existing table; it is always optional. */
export function AddFieldDialog(props: {
  readonly table: TableView;
  readonly onClose: () => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const action = useTableAction();
  const [draft, setDraft] = useState<FieldDraft>(emptyField);
  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : props.onClose())}>
      <DialogContent className='sm:max-w-2xl'>
        <DialogHeader>
          <DialogTitle>
            {t('addField.title', { table: props.table.title })}
          </DialogTitle>
        </DialogHeader>
        <FieldEditor draft={draft} onChange={setDraft} allowRequired={false} />
        <ErrorLine error={action.error} />
        <DialogFooter>
          <Button variant='outline' onClick={props.onClose}>
            {t('actions.cancel')}
          </Button>
          <Button
            disabled={!isFieldReady(draft) || action.isPending}
            onClick={() =>
              action.mutate(
                {
                  type: 'addField',
                  table: props.table.name,
                  field: fieldInputOf(draft),
                },
                { onSuccess: props.onClose },
              )
            }
          >
            {t('addField.submit')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Edits a table's or a field's title and description, and a choice field's choices (added, never removed). */
export function EditDialog(props: {
  readonly table: TableView;
  readonly field?: FieldView;
  readonly onClose: () => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const action = useTableAction();
  const subject = props.field ?? props.table;
  const [title, setTitle] = useState(subject.title);
  const [description, setDescription] = useState(subject.description ?? '');
  const [choices, setChoices] = useState(
    (props.field?.choices ?? []).join('\n'),
  );
  const [indexed, setIndexed] = useState(!!props.field?.indexed);
  const [restricted, setRestricted] = useState(!!props.field?.restricted);
  const [format, setFormat] = useState<TextFormat | ''>(
    props.field?.format ?? '',
  );
  const restrictable =
    props.field !== undefined && props.field.kind !== 'system';
  const [transitions, setTransitions] = useState(props.field?.transitions);
  const [requiredWhen, setRequiredWhen] = useState(() =>
    props.field
      ? requiredWhenDraftOf(props.table, props.field)
      : { on: false, field: '', input: '' },
  );
  const [sequenceDraft, setSequenceDraft] = useState(() =>
    props.field ? sequenceDraftOf(props.field) : undefined,
  );
  const numberable = props.field !== undefined && mayNumber(props.field);
  const sequence =
    numberable && props.field && sequenceDraft
      ? sequenceOf(props.field, sequenceDraft)
      : null;
  const [formulaDraft, setFormulaDraft] = useState(() =>
    props.field ? formulaDraftOf(props.field) : undefined,
  );
  const calculable =
    props.field !== undefined && mayCalculate(props.field) && sequence === null;
  const { formula, check: formulaCheck } =
    calculable && props.field && formulaDraft
      ? formulaOf(props.table, props.field, formulaDraft)
      : { formula: null, check: undefined };
  // A numbered or calculated field's values are the builder's: it takes no format or default.
  const numbered = sequence !== null || formula !== null;
  const [defaultDraft, setDefaultDraft] = useState(() =>
    props.field ? defaultDraftOf(props.field) : undefined,
  );
  const defaultable =
    props.field !== undefined && mayHaveDefault(props.field) && !numbered;
  const [limitsDraft, setLimitsDraft] = useState(() =>
    props.field ? limitsDraftOf(props.field) : undefined,
  );
  const limitable =
    props.field !== undefined && mayLimit(props.field) && !numbered;
  const limits =
    limitable && props.field && limitsDraft
      ? limitsOf(props.field, limitsDraft)
      : null;
  // The default is checked against the format chosen in this dialog.
  const fieldNow =
    props.field && props.field.kind === 'text'
      ? (() => {
          const { format: _, ...rest } = props.field;
          return format ? { ...rest, format } : rest;
        })()
      : props.field;
  const fieldDefault =
    defaultable && fieldNow && defaultDraft
      ? defaultOf(fieldNow, defaultDraft)
      : null;
  const conditional = props.field !== undefined && mayRequireWhen(props.field);
  const condition = requiredWhenOf(props.table, requiredWhen);
  const indexable =
    props.field !== undefined &&
    props.field.kind !== 'system' &&
    INDEX_KINDS.includes(props.field.kind) &&
    !props.field.unique;
  const choiceList = choices
    .split('\n')
    .map((choice) => choice.trim())
    .filter(Boolean);
  const kept = (props.field?.choices ?? []).every((choice) =>
    choiceList.includes(choice),
  );
  const ready =
    title.trim() !== '' &&
    (props.field?.kind !== 'choice' || kept) &&
    (!conditional || condition !== undefined) &&
    fieldDefault !== undefined &&
    sequence !== undefined &&
    formula !== undefined &&
    limits !== undefined;
  const guard = useDiscardGuard(
    useChangedSince([
      title,
      description,
      choices,
      indexed,
      restricted,
      format,
      transitions ?? null,
      requiredWhen,
      sequenceDraft ?? null,
      formulaDraft ?? null,
      defaultDraft ?? null,
      limitsDraft ?? null,
    ]),
    props.onClose,
  );

  return (
    <Dialog
      open
      onOpenChange={(open) => (open ? undefined : guard.requestClose())}
    >
      <DialogContent className='max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-xl'>
        <DialogHeader>
          <DialogTitle>{t('edit.title', { title: subject.title })}</DialogTitle>
        </DialogHeader>
        <label className='grid gap-1 text-sm'>
          {t('fields.title')}
          <Input
            value={title}
            maxLength={100}
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>
        <label className='grid gap-1 text-sm'>
          {t('tables.description')}
          <Input
            value={description}
            maxLength={500}
            onChange={(e) => setDescription(e.target.value)}
          />
        </label>
        {props.field?.kind === 'choice' ? (
          <label className='grid gap-1 text-sm'>
            {t('fields.choices')}
            <textarea
              rows={4}
              className='w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30'
              value={choices}
              onChange={(e) => setChoices(e.target.value)}
            />
            <span
              className={
                kept
                  ? 'text-xs text-muted-foreground'
                  : 'text-xs text-destructive'
              }
            >
              {t('edit.choicesKept')}
            </span>
          </label>
        ) : null}
        {props.field?.kind === 'choice' ? (
          <TransitionsEditor
            choices={choiceList}
            value={transitions}
            onChange={setTransitions}
          />
        ) : null}
        {conditional && props.field ? (
          <RequiredWhenEditor
            table={props.table}
            field={props.field}
            value={requiredWhen}
            invalid={requiredWhen.field !== '' && condition === undefined}
            onChange={setRequiredWhen}
          />
        ) : null}
        {numberable && sequenceDraft ? (
          <SequenceEditor
            value={sequenceDraft}
            sequence={sequence}
            onChange={setSequenceDraft}
          />
        ) : null}
        {calculable && props.field && formulaDraft ? (
          <FormulaEditor
            table={props.table}
            field={props.field}
            value={formulaDraft}
            check={formulaCheck}
            onChange={setFormulaDraft}
          />
        ) : null}
        {limitable && props.field && limitsDraft ? (
          <LimitsEditor
            field={props.field}
            value={limitsDraft}
            valid={limits !== undefined}
            onChange={setLimitsDraft}
          />
        ) : null}
        {props.field?.kind === 'text' && !numbered ? (
          <label className='grid gap-1 text-sm'>
            {t('behaviour.format')}
            <select
              className='h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30'
              value={format}
              onChange={(e) => setFormat(e.target.value as TextFormat | '')}
            >
              <option value=''>{t('behaviour.formatAny')}</option>
              {TEXT_FORMATS.map((item) => (
                <option key={item} value={item}>
                  {t(`behaviour.formats.${item}`)}
                </option>
              ))}
            </select>
            <span className='text-xs text-muted-foreground'>
              {t('behaviour.formatHint')}
            </span>
          </label>
        ) : null}
        {defaultable && fieldNow && defaultDraft ? (
          <DefaultEditor
            field={fieldNow}
            value={defaultDraft}
            invalid={fieldDefault === undefined}
            onChange={setDefaultDraft}
          />
        ) : null}
        {indexable ? (
          <label className='grid gap-1 text-sm'>
            <span className='flex items-center gap-2'>
              <input
                type='checkbox'
                checked={indexed}
                onChange={(e) => setIndexed(e.target.checked)}
              />
              {t('fields.indexed')}
            </span>
            <span className='text-xs text-muted-foreground'>
              {t('fields.indexedHint')}
            </span>
          </label>
        ) : null}
        {restrictable ? (
          <label className='grid gap-1 text-sm'>
            <span className='flex items-center gap-2'>
              <input
                type='checkbox'
                checked={restricted}
                onChange={(e) => setRestricted(e.target.checked)}
              />
              {t('fields.restricted')}
            </span>
            <span className='text-xs text-muted-foreground'>
              {t('fields.restrictedHint')}
            </span>
          </label>
        ) : null}
        <ErrorLine error={action.error} />
        {guard.prompt}
        <DialogFooter>
          <Button variant='outline' onClick={guard.requestClose}>
            {t('actions.cancel')}
          </Button>
          <Button
            disabled={!ready || action.isPending}
            onClick={() => {
              const patch = {
                title: title.trim(),
                description: description.trim() || null,
              };
              action.mutate(
                props.field
                  ? {
                      type: 'updateField',
                      table: props.table.name,
                      field: props.field.name,
                      patch: {
                        ...patch,
                        ...(props.field.kind === 'choice'
                          ? {
                              choices: choiceList,
                              transitions: transitionsOf(
                                transitions,
                                choiceList,
                              ),
                            }
                          : {}),
                        ...(conditional && condition !== undefined
                          ? { requiredWhen: condition }
                          : {}),
                        ...(numberable &&
                        sequence !== undefined &&
                        !sameSequence(sequence, props.field.sequence)
                          ? { sequence }
                          : {}),
                        ...(calculable &&
                        formula !== undefined &&
                        (formula?.expression ?? null) !==
                          (props.field.formula?.expression ?? null)
                          ? { formula }
                          : {}),
                        ...(numbered && props.field.format
                          ? { format: null }
                          : props.field.kind === 'text' &&
                              !numbered &&
                              format !== (props.field.format ?? '')
                            ? { format: format || null }
                            : {}),
                        ...(numbered && props.field.limits
                          ? { limits: null }
                          : limitable &&
                              limits !== undefined &&
                              !sameLimits(limits, props.field.limits)
                            ? { limits }
                            : {}),
                        ...(numbered && props.field.defaultValue
                          ? { defaultValue: null }
                          : {}),
                        ...(defaultable &&
                        fieldDefault !== undefined &&
                        !sameDefault(fieldDefault, props.field.defaultValue)
                          ? { defaultValue: fieldDefault }
                          : {}),
                        ...(indexable && indexed !== !!props.field.indexed
                          ? { indexed }
                          : {}),
                        ...(restrictable &&
                        restricted !== !!props.field.restricted
                          ? { restricted }
                          : {}),
                      },
                    }
                  : { type: 'updateTable', table: props.table.name, patch },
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

/**
 * Renames a field's internal name, for root in an application under development that switches it on. The field keeps
 * its values, and the builder's pages, rules and documents that name it follow; what lies outside the builder is
 * listed once it is done.
 */
export function RenameFieldDialog(props: {
  readonly table: TableView;
  readonly field: FieldView;
  readonly onClose: () => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const rename = useRenameField();
  const [name, setName] = useState(props.field.name);
  const taken = props.table.fields.some(
    (field) => field.name === name && field.name !== props.field.name,
  );
  const ready = isFieldName(name) && !taken && name !== props.field.name;
  const done = rename.data;

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : props.onClose())}>
      <DialogContent className='max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-xl'>
        <DialogHeader>
          <DialogTitle>
            {t('rename.title', { title: props.field.title })}
          </DialogTitle>
          <DialogDescription>{t('rename.description')}</DialogDescription>
        </DialogHeader>
        {done ? (
          <div role='status' className='grid gap-2 text-sm'>
            <p className='font-medium'>{t('rename.done', { name })}</p>
            <p>{t('rename.updated', done.updated)}</p>
            <p>{t('rename.notUpdated')}</p>
            <ul className='list-disc pl-5'>
              {done.notUpdated.map((item) => (
                <li key={item}>{t(`rename.leftovers.${item}`)}</li>
              ))}
            </ul>
          </div>
        ) : (
          <>
            <p className='text-sm'>
              {t('rename.current')}{' '}
              <code className='text-xs'>{props.field.name}</code>
            </p>
            <label className='grid gap-1 text-sm'>
              {t('rename.name')}
              <Input
                value={name}
                maxLength={40}
                aria-invalid={
                  (name !== '' && !isFieldName(name)) || taken || undefined
                }
                onChange={(e) => setName(e.target.value.trim())}
              />
              <span className='text-xs text-muted-foreground'>
                {t('fields.nameHint')}
              </span>
            </label>
            <p className='text-xs text-muted-foreground'>
              {t('rename.warning')}
            </p>
          </>
        )}
        <ErrorLine error={rename.error} />
        <DialogFooter>
          {done ? (
            <Button onClick={props.onClose}>{t('rename.close')}</Button>
          ) : (
            <>
              <Button variant='outline' onClick={props.onClose}>
                {t('actions.cancel')}
              </Button>
              <Button
                disabled={!ready || rename.isPending}
                onClick={() =>
                  rename.mutate({
                    table: props.table.name,
                    field: props.field.name,
                    name,
                  })
                }
              >
                {t('rename.save')}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
