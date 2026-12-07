import { useTranslation } from '@nocobase/i18n/client';
import { Plus, Trash2 } from 'lucide-react';
import type { ReactElement } from 'react';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import {
  MAX_EMAIL_BODY_LENGTH,
  MAX_EMAIL_SUBJECT_LENGTH,
  MAX_RULE_ACTIONS,
  type RuleEvent,
} from '../../shared/rules.js';
import type {
  FieldView,
  TableSummary,
  TableView,
} from '../../shared/tables.js';
import {
  EMPTY_EMAIL,
  EMPTY_VALUE,
  addressFields,
  copyableFields,
  firstValue,
  linkFields,
  linkedTable,
  settableFields,
  sourcesFor,
  typedAddresses,
  type ActionDraft,
  type ValueDraft,
  type ValueSource,
} from '../lib/action-draft.js';
import type { TableOf } from '../lib/rule-draft.js';
import { templateProblems } from '../lib/rule-problems.js';
import { FieldControl } from './record-dialog.js';
import { Button } from './ui/button.js';
import { Input } from './ui/input.js';

const SELECT_CLASS =
  'h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30';
const TEXTAREA_CLASS =
  'min-h-16 w-full rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30';

/** Why the `{{field}}` placeholders of `text` name nothing the record holds, one line each. */
export function PlaceholderProblems(props: {
  readonly text: string;
  readonly table: TableView | undefined;
  readonly tableOf: TableOf;
}): ReactElement | null {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const problems = templateProblems(props.text, props.table, props.tableOf);
  if (!problems.length) return null;
  return (
    <div role='alert' className='grid gap-0.5 text-xs text-destructive'>
      {problems.map((problem) => (
        <p key={`${problem.key}-${problem.values.placeholder}`}>
          {t(`rules.placeholders.${problem.key}`, {
            ...problem.values,
            interpolation: { escapeValue: false },
          })}
        </p>
      ))}
    </div>
  );
}

/** An e-mail a rule sends: to addresses written or held by the record, with a subject and text. */
function EmailEditor(props: {
  readonly table: TableView | undefined;
  readonly tableOf: TableOf;
  readonly action: Extract<ActionDraft, { type: 'email' }>;
  readonly onChange: (action: ActionDraft) => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const { action } = props;
  // The record's text fields, and those of the records its link fields link to, written `link.field`.
  const fields = props.table
    ? [
        ...addressFields(props.table).map((field) => ({
          name: field.name,
          title: field.title,
        })),
        ...linkFields(props.table).flatMap((link) => {
          const target = link.target ? props.tableOf(link.target) : undefined;
          return (target ? addressFields(target) : []).map((field) => ({
            name: `${link.name}.${field.name}`,
            title: `${link.title} › ${field.title}`,
          }));
        }),
      ]
    : [];
  const { invalid } = typedAddresses(action.addresses);
  return (
    <>
      <label className='grid gap-1 text-sm'>
        {t('ruleActions.emailTo')}
        <Input
          value={action.addresses}
          placeholder='nome@exemplo.com, equipe@exemplo.com'
          aria-invalid={invalid.length ? true : undefined}
          maxLength={2000}
          onChange={(event) =>
            props.onChange({ ...action, addresses: event.target.value })
          }
        />
      </label>
      {invalid.length ? (
        <p role='alert' className='text-xs text-destructive'>
          {t('ruleActions.emailInvalid', { addresses: invalid.join(', ') })}
        </p>
      ) : null}
      {fields.length ? (
        <div className='grid gap-1'>
          <p className='text-xs font-medium'>{t('ruleActions.emailFields')}</p>
          <div className='flex flex-wrap gap-x-4 gap-y-1'>
            {fields.map((field) => (
              <label
                key={field.name}
                className='flex items-center gap-2 text-sm'
              >
                <input
                  type='checkbox'
                  checked={action.fields.includes(field.name)}
                  onChange={(event) =>
                    props.onChange({
                      ...action,
                      fields: event.target.checked
                        ? [...action.fields, field.name]
                        : action.fields.filter((name) => name !== field.name),
                    })
                  }
                />
                {field.title}
              </label>
            ))}
          </div>
        </div>
      ) : null}
      <label className='grid gap-1 text-sm'>
        {t('ruleActions.emailSubject')}
        <Input
          value={action.subject}
          maxLength={MAX_EMAIL_SUBJECT_LENGTH}
          onChange={(event) =>
            props.onChange({ ...action, subject: event.target.value })
          }
        />
      </label>
      <PlaceholderProblems
        text={action.subject}
        table={props.table}
        tableOf={props.tableOf}
      />
      <label className='grid gap-1 text-sm'>
        {t('ruleActions.emailBody')}
        <textarea
          rows={4}
          className={TEXTAREA_CLASS}
          value={action.body}
          maxLength={MAX_EMAIL_BODY_LENGTH}
          onChange={(event) =>
            props.onChange({ ...action, body: event.target.value })
          }
        />
      </label>
      <PlaceholderProblems
        text={action.body}
        table={props.table}
        tableOf={props.tableOf}
      />
    </>
  );
}

/** Where one field takes its value from, and the value. */
function ValueEditor(props: {
  readonly target: FieldView;
  readonly source: TableView;
  /** Finds the tables the source's link fields link to, for `{{link.field}}`. */
  readonly tableOf: TableOf;
  readonly adding: boolean;
  /** For a field of a linked record, which may be kept as it is. */
  readonly changing?: boolean;
  readonly value: ValueDraft;
  readonly onChange: (value: ValueDraft) => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const { target, source, value } = props;
  const sources = sourcesFor(target, source, props.adding, props.changing);
  return (
    <div className='grid gap-2 sm:grid-cols-2'>
      <select
        className={SELECT_CLASS}
        aria-label={t('ruleActions.sourceOf', { field: target.title })}
        value={value.source}
        onChange={(event) =>
          props.onChange({
            ...value,
            source: event.target.value as ValueSource,
          })
        }
      >
        {sources.map((item) => (
          <option key={item} value={item}>
            {props.changing && item === 'skip'
              ? t('ruleActions.sources.keep')
              : t(`ruleActions.sources.${item}`)}
          </option>
        ))}
      </select>
      {value.source === 'value' ? (
        <FieldControl
          field={{
            ...target,
            title: t('ruleActions.valueOf', { field: target.title }),
            description: '',
          }}
          value={value.input}
          invalid={false}
          onChange={(input) => props.onChange({ ...value, input })}
        />
      ) : value.source === 'template' ? (
        <Input
          aria-label={t('ruleActions.valueOf', { field: target.title })}
          placeholder={t('ruleActions.templatePlaceholder', {
            example: `{{${props.source.fields.find(({ kind }) => kind === 'text')?.name ?? 'id'}}}`,
            interpolation: { escapeValue: false },
          })}
          value={value.template}
          maxLength={1000}
          aria-invalid={
            templateProblems(value.template, source, props.tableOf).length
              ? true
              : undefined
          }
          onChange={(event) =>
            props.onChange({ ...value, template: event.target.value })
          }
        />
      ) : value.source === 'field' ? (
        <select
          className={SELECT_CLASS}
          aria-label={t('ruleActions.valueOf', { field: target.title })}
          value={value.field}
          onChange={(event) =>
            props.onChange({ ...value, field: event.target.value })
          }
        >
          <option value=''>{t('rules.chooseField')}</option>
          {copyableFields(source, target).map((field) => (
            <option key={field.name} value={field.name}>
              {field.title}
            </option>
          ))}
        </select>
      ) : null}
      {value.source === 'template' ? (
        <div className='sm:col-span-2'>
          <PlaceholderProblems
            text={value.template}
            table={source}
            tableOf={props.tableOf}
          />
        </div>
      ) : null}
    </div>
  );
}

/**
 * What a rule does to records: fill fields of the record that set it off, as part of the change, add a record to a
 * table or change the record it links to once the change is saved, or send an e-mail.
 */
export function RuleActions(props: {
  readonly table: TableView | undefined;
  readonly event: RuleEvent;
  readonly tables: readonly TableSummary[];
  readonly tableOf: TableOf;
  readonly actions: readonly ActionDraft[];
  readonly onChange: (actions: readonly ActionDraft[]) => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const { table, actions } = props;
  const replace = (index: number, action: ActionDraft) =>
    props.onChange(actions.map((item, at) => (at === index ? action : item)));
  const full = actions.length >= MAX_RULE_ACTIONS;

  return (
    <fieldset className='grid gap-2 rounded-lg border p-3'>
      <legend className='px-1 text-sm font-medium'>
        {t('ruleActions.title')}
      </legend>
      <p className='text-xs text-muted-foreground'>{t('ruleActions.hint')}</p>
      {actions.map((action, index) => {
        const key = `${index}-${action.type}`;
        const remove = (
          <Button
            type='button'
            size='icon-xs'
            variant='ghost'
            aria-label={t('ruleActions.remove')}
            onClick={() =>
              props.onChange(actions.filter((_, at) => at !== index))
            }
          >
            <Trash2 />
          </Button>
        );
        if (action.type === 'set') {
          const target = table?.fields.find(
            ({ name }) => name === action.field,
          );
          return (
            <div key={key} className='grid gap-2 rounded-md bg-muted/40 p-2'>
              <div className='flex items-center justify-between gap-2'>
                <p className='text-sm font-medium'>{t('ruleActions.set')}</p>
                {remove}
              </div>
              {props.event === 'deleted' ? (
                <p role='alert' className='text-xs text-destructive'>
                  {t('ruleActions.deletedHint')}
                </p>
              ) : null}
              <select
                className={SELECT_CLASS}
                aria-label={t('ruleActions.field')}
                value={action.field}
                onChange={(event) => {
                  const field = table?.fields.find(
                    ({ name }) => name === event.target.value,
                  );
                  replace(index, {
                    type: 'set',
                    field: event.target.value,
                    to:
                      field && table
                        ? firstValue(field, table, false)
                        : EMPTY_VALUE,
                  });
                }}
              >
                <option value=''>{t('rules.chooseField')}</option>
                {(table ? settableFields(table) : []).map((field) => (
                  <option key={field.name} value={field.name}>
                    {field.title}
                  </option>
                ))}
              </select>
              {target && table ? (
                <ValueEditor
                  target={target}
                  source={table}
                  tableOf={props.tableOf}
                  adding={false}
                  value={action.to}
                  onChange={(to) => replace(index, { ...action, to })}
                />
              ) : null}
              <p className='text-xs text-muted-foreground'>
                {t(
                  props.event === 'scheduled'
                    ? 'ruleActions.setHintScheduled'
                    : 'ruleActions.setHint',
                )}
              </p>
            </div>
          );
        }
        if (action.type === 'email')
          return (
            <div key={key} className='grid gap-2 rounded-md bg-muted/40 p-2'>
              <div className='flex items-center justify-between gap-2'>
                <p className='text-sm font-medium'>{t('ruleActions.email')}</p>
                {remove}
              </div>
              <EmailEditor
                table={table}
                tableOf={props.tableOf}
                action={action}
                onChange={(next) => replace(index, next)}
              />
              <p className='text-xs text-muted-foreground'>
                {t('ruleActions.emailHint', {
                  example: `{{${table?.fields.find(({ kind }) => kind === 'text')?.name ?? 'id'}}}`,
                  interpolation: { escapeValue: false },
                })}
              </p>
            </div>
          );
        if (action.type === 'update') {
          const linked = linkedTable(table, action.via);
          const target = linked ? props.tableOf(linked) : undefined;
          return (
            <div key={key} className='grid gap-2 rounded-md bg-muted/40 p-2'>
              <div className='flex items-center justify-between gap-2'>
                <p className='text-sm font-medium'>{t('ruleActions.update')}</p>
                {remove}
              </div>
              <select
                className={SELECT_CLASS}
                aria-label={t('ruleActions.via')}
                value={action.via}
                onChange={(event) =>
                  replace(index, {
                    type: 'update',
                    via: event.target.value,
                    values: {},
                  })
                }
              >
                <option value=''>{t('ruleActions.chooseLink')}</option>
                {(table ? linkFields(table) : []).map((field) => (
                  <option key={field.name} value={field.name}>
                    {field.title}
                  </option>
                ))}
              </select>
              {target && table
                ? settableFields(target).map((field) => (
                    <div key={field.name} className='grid gap-1 text-sm'>
                      <span>{field.title}</span>
                      <ValueEditor
                        target={field}
                        source={table}
                        tableOf={props.tableOf}
                        adding={false}
                        changing
                        value={
                          action.values[field.name] ?? {
                            ...EMPTY_VALUE,
                            source: 'skip',
                          }
                        }
                        onChange={(value) =>
                          replace(index, {
                            ...action,
                            values: { ...action.values, [field.name]: value },
                          })
                        }
                      />
                    </div>
                  ))
                : null}
              <p className='text-xs text-muted-foreground'>
                {t('ruleActions.updateHint')}
              </p>
            </div>
          );
        }
        const target = action.table ? props.tableOf(action.table) : undefined;
        return (
          <div key={key} className='grid gap-2 rounded-md bg-muted/40 p-2'>
            <div className='flex items-center justify-between gap-2'>
              <p className='text-sm font-medium'>{t('ruleActions.create')}</p>
              {remove}
            </div>
            <select
              className={SELECT_CLASS}
              aria-label={t('ruleActions.table')}
              value={action.table}
              onChange={(event) =>
                replace(index, {
                  type: 'create',
                  table: event.target.value,
                  values: {},
                })
              }
            >
              <option value=''>{t('pages.chooseTable')}</option>
              {props.tables.map((item) => (
                <option key={item.name} value={item.name}>
                  {item.title}
                </option>
              ))}
            </select>
            {target && table
              ? settableFields(target).map((field) => (
                  <div key={field.name} className='grid gap-1 text-sm'>
                    <span>
                      {field.title}
                      {field.required ? (
                        <span className='text-destructive' aria-hidden>
                          {' '}
                          *
                        </span>
                      ) : null}
                    </span>
                    <ValueEditor
                      target={field}
                      source={table}
                      tableOf={props.tableOf}
                      adding
                      value={
                        action.values[field.name] ??
                        firstValue(field, table, true)
                      }
                      onChange={(value) =>
                        replace(index, {
                          ...action,
                          values: { ...action.values, [field.name]: value },
                        })
                      }
                    />
                  </div>
                ))
              : null}
            <p className='text-xs text-muted-foreground'>
              {t('ruleActions.createHint')}
            </p>
          </div>
        );
      })}
      <div className='flex flex-wrap gap-2'>
        <Button
          type='button'
          size='sm'
          variant='outline'
          disabled={!table || full || props.event === 'deleted'}
          onClick={() =>
            props.onChange([
              ...actions,
              { type: 'set', field: '', to: EMPTY_VALUE },
            ])
          }
        >
          <Plus data-icon='inline-start' />
          {t('ruleActions.addSet')}
        </Button>
        <Button
          type='button'
          size='sm'
          variant='outline'
          disabled={!table || full}
          onClick={() =>
            props.onChange([
              ...actions,
              { type: 'create', table: '', values: {} },
            ])
          }
        >
          <Plus data-icon='inline-start' />
          {t('ruleActions.addCreate')}
        </Button>
        <Button
          type='button'
          size='sm'
          variant='outline'
          disabled={!table || full || !linkFields(table).length}
          onClick={() =>
            props.onChange([
              ...actions,
              { type: 'update', via: '', values: {} },
            ])
          }
        >
          <Plus data-icon='inline-start' />
          {t('ruleActions.addUpdate')}
        </Button>
        <Button
          type='button'
          size='sm'
          variant='outline'
          disabled={!table || full}
          onClick={() => props.onChange([...actions, EMPTY_EMAIL])}
        >
          <Plus data-icon='inline-start' />
          {t('ruleActions.addEmail')}
        </Button>
      </div>
    </fieldset>
  );
}
