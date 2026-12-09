import { useTranslation } from '@nocobase/i18n/client';
import { useState, type ReactElement } from 'react';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import type {
  FieldTransitions,
  FieldView,
  TableView,
} from '../../shared/tables.js';
import type {
  DefaultDraft,
  FormulaDraft,
  RequiredWhenDraft,
  SequenceDraft,
} from '../lib/field-behaviour.js';
import {
  FORMULA_FUNCTIONS,
  MAX_FORMULA_LENGTH,
  checkFormula,
  type FormulaCheck,
} from '../../shared/formulas.js';
import {
  MAX_SEQUENCE_DIGITS,
  MAX_SEQUENCE_PREFIX,
  MIN_SEQUENCE_DIGITS,
  sequencePeriod,
  sequenceValue,
  type FieldSequence,
} from '../../shared/sequences.js';
import { Input } from './ui/input.js';
import { conditionFields } from '../lib/rule-draft.js';
import { FieldControl } from './record-dialog.js';

const SELECT_CLASS =
  'h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30';

/**
 * The states of a choice field: when limited, a grid with a row for each choice a record holds and a column for each
 * choice it may change to. A row with nothing ticked is a final choice.
 */
export function TransitionsEditor(props: {
  readonly choices: readonly string[];
  readonly value: FieldTransitions | undefined;
  readonly onChange: (value: FieldTransitions | undefined) => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const { choices, value } = props;
  const toggle = (from: string, to: string, on: boolean) => {
    const next = new Set(value?.[from] ?? []);
    if (on) next.add(to);
    else next.delete(to);
    props.onChange({
      ...value,
      [from]: choices.filter((choice) => next.has(choice)),
    });
  };
  return (
    <fieldset className='grid gap-2 rounded-lg border p-3 text-sm'>
      <legend className='px-1 font-medium'>{t('behaviour.states')}</legend>
      <label className='flex items-center gap-2'>
        <input
          type='checkbox'
          checked={value !== undefined}
          onChange={(event) =>
            props.onChange(
              event.target.checked
                ? Object.fromEntries(
                    choices.map((from) => [
                      from,
                      choices.filter((to) => to !== from),
                    ]),
                  )
                : undefined,
            )
          }
        />
        {t('behaviour.limitChanges')}
      </label>
      {value ? (
        <>
          <p className='text-xs text-muted-foreground'>
            {t('behaviour.statesHint')}
          </p>
          <div className='overflow-x-auto'>
            <table className='text-left text-xs'>
              <thead>
                <tr>
                  <th className='py-1 pr-3 font-medium text-muted-foreground'>
                    {t('behaviour.from')}
                  </th>
                  {choices.map((to) => (
                    <th
                      key={to}
                      scope='col'
                      className='px-2 py-1 text-center font-medium'
                    >
                      {to}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {choices.map((from) => (
                  <tr key={from} className='border-t'>
                    <th scope='row' className='py-1 pr-3 font-medium'>
                      {from}
                      {(value[from] ?? []).length ? null : (
                        <span className='font-normal text-muted-foreground'>
                          {' '}
                          ({t('behaviour.final')})
                        </span>
                      )}
                    </th>
                    {choices.map((to) => (
                      <td key={to} className='px-2 py-1 text-center'>
                        {from === to ? (
                          <span className='text-muted-foreground'>—</span>
                        ) : (
                          <input
                            type='checkbox'
                            aria-label={t('behaviour.allow', { from, to })}
                            checked={(value[from] ?? []).includes(to)}
                            onChange={(event) =>
                              toggle(from, to, event.target.checked)
                            }
                          />
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : null}
    </fieldset>
  );
}

/** When a field that is not always required must have a value: while another field holds one. */
export function RequiredWhenEditor(props: {
  readonly table: TableView;
  readonly field: FieldView;
  readonly value: RequiredWhenDraft;
  readonly invalid: boolean;
  readonly onChange: (value: RequiredWhenDraft) => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const { value } = props;
  const fields = conditionFields(props.table).filter(
    ({ name }) => name !== props.field.name,
  );
  const source = fields.find(({ name }) => name === value.field);
  return (
    <fieldset className='grid gap-2 rounded-lg border p-3 text-sm'>
      <legend className='px-1 font-medium'>
        {t('behaviour.requiredWhen')}
      </legend>
      <label className='flex items-center gap-2'>
        <input
          type='checkbox'
          checked={value.on}
          disabled={!fields.length}
          onChange={(event) =>
            props.onChange({ ...value, on: event.target.checked })
          }
        />
        {t('behaviour.onlyWhen')}
      </label>
      {value.on ? (
        <div className='grid gap-3 sm:grid-cols-2'>
          <label className='grid content-start gap-1'>
            {t('rules.conditionField')}
            <select
              className={SELECT_CLASS}
              value={value.field}
              onChange={(event) =>
                props.onChange({
                  ...value,
                  field: event.target.value,
                  input: '',
                })
              }
            >
              <option value=''>{t('rules.chooseField')}</option>
              {fields.map((field) => (
                <option key={field.name} value={field.name}>
                  {field.title}
                </option>
              ))}
            </select>
          </label>
          {source ? (
            <FieldControl
              field={{
                ...source,
                title: t('rules.conditionValue'),
                required: false,
                description: '',
              }}
              value={value.input}
              invalid={props.invalid}
              onChange={(input) => props.onChange({ ...value, input })}
            />
          ) : null}
        </div>
      ) : null}
    </fieldset>
  );
}

/**
 * The value a new record starts with: a fixed value of the field's kind, or for a date the day the record is created
 * and for a date and time the instant.
 */
export function DefaultEditor(props: {
  readonly field: FieldView;
  readonly value: DefaultDraft;
  readonly invalid: boolean;
  readonly onChange: (value: DefaultDraft) => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const { field, value } = props;
  const moment =
    field.kind === 'date' ? 'today' : field.kind === 'datetime' ? 'now' : null;
  return (
    <fieldset className='grid gap-2 rounded-lg border p-3 text-sm'>
      <legend className='px-1 font-medium'>
        {t('behaviour.defaultValue')}
      </legend>
      <label className='flex items-center gap-2'>
        <input
          type='checkbox'
          checked={value.on}
          onChange={(event) =>
            props.onChange({ ...value, on: event.target.checked })
          }
        />
        {t('behaviour.defaultOn')}
      </label>
      {value.on ? (
        <>
          {moment ? (
            <div className='flex flex-wrap gap-4'>
              <label className='flex items-center gap-2'>
                <input
                  type='radio'
                  checked={value.mode === moment}
                  onChange={() => props.onChange({ ...value, mode: moment })}
                />
                {t(`behaviour.default_${moment}`)}
              </label>
              <label className='flex items-center gap-2'>
                <input
                  type='radio'
                  checked={value.mode === 'value'}
                  onChange={() => props.onChange({ ...value, mode: 'value' })}
                />
                {t('behaviour.defaultFixed')}
              </label>
            </div>
          ) : null}
          {value.mode === 'value' ? (
            <FieldControl
              field={{
                ...field,
                title: t('behaviour.defaultFixed'),
                required: false,
                description: '',
              }}
              value={value.input}
              invalid={props.invalid}
              onChange={(input) => props.onChange({ ...value, input })}
            />
          ) : null}
          <p className='text-xs text-muted-foreground'>
            {t('behaviour.defaultHint')}
          </p>
        </>
      ) : null}
    </fieldset>
  );
}

/** The numbering of a unique text field: a prefix, the year when it starts again each year, and the digits. */
export function SequenceEditor(props: {
  readonly value: SequenceDraft;
  readonly sequence: FieldSequence | null | undefined;
  readonly onChange: (value: SequenceDraft) => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const { value, sequence } = props;
  const [today] = useState(() => new Date());
  const example = sequence
    ? sequenceValue(sequence, sequencePeriod(sequence, today), 1)
    : undefined;
  return (
    <fieldset className='grid gap-2 rounded-lg border p-3 text-sm'>
      <legend className='px-1 font-medium'>{t('behaviour.sequence')}</legend>
      <label className='flex items-center gap-2'>
        <input
          type='checkbox'
          checked={value.on}
          onChange={(event) =>
            props.onChange({ ...value, on: event.target.checked })
          }
        />
        {t('behaviour.sequenceOn')}
      </label>
      {value.on ? (
        <>
          <div className='grid gap-3 sm:grid-cols-2'>
            <label className='grid content-start gap-1'>
              {t('behaviour.sequencePrefix')}
              <Input
                value={value.prefix}
                maxLength={MAX_SEQUENCE_PREFIX}
                aria-invalid={sequence === undefined || undefined}
                onChange={(event) =>
                  props.onChange({ ...value, prefix: event.target.value })
                }
              />
            </label>
            <label className='grid content-start gap-1'>
              {t('behaviour.sequenceDigits')}
              <Input
                type='number'
                min={MIN_SEQUENCE_DIGITS}
                max={MAX_SEQUENCE_DIGITS}
                step={1}
                value={value.digits}
                onChange={(event) =>
                  props.onChange({ ...value, digits: event.target.value })
                }
              />
            </label>
          </div>
          <label className='flex items-center gap-2'>
            <input
              type='checkbox'
              checked={value.yearly}
              onChange={(event) =>
                props.onChange({ ...value, yearly: event.target.checked })
              }
            />
            {t('behaviour.sequenceYearly')}
          </label>
          {example ? (
            <p className='text-sm'>
              {t('behaviour.sequenceExample')} <code>{example}</code>
            </p>
          ) : (
            <p className='text-xs text-destructive'>
              {t('errors.violations.sequence')}
            </p>
          )}
          <p className='text-xs text-muted-foreground'>
            {t('behaviour.sequenceHint')}
          </p>
        </>
      ) : null}
    </fieldset>
  );
}

/**
 * The formula of a calculated field: the expression, buttons that write in the fields it may read, the functions it may
 * call, and whether it can be used, with why not.
 */
export function FormulaEditor(props: {
  readonly table: TableView;
  readonly field: FieldView;
  readonly value: FormulaDraft;
  readonly check: FormulaCheck | undefined;
  readonly onChange: (value: FormulaDraft) => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const { value, check } = props;
  const readable = props.table.fields.filter(
    (field) =>
      field.name !== props.field.name &&
      checkFormula(`{${field.name}}`, props.table.fields).ok,
  );
  const insert = (text: string) =>
    props.onChange({
      ...value,
      expression: `${value.expression}${value.expression && !/\s$/u.test(value.expression) ? ' ' : ''}${text}`,
    });
  const title = (field: FieldView) =>
    field.kind === 'system'
      ? t(`table.systemTitles.${field.name}`)
      : field.title;
  return (
    <fieldset className='grid gap-2 rounded-lg border p-3 text-sm'>
      <legend className='px-1 font-medium'>{t('behaviour.formula')}</legend>
      <label className='flex items-center gap-2'>
        <input
          type='checkbox'
          checked={value.on}
          onChange={(event) =>
            props.onChange({ ...value, on: event.target.checked })
          }
        />
        {t('behaviour.formulaOn')}
      </label>
      {value.on ? (
        <>
          <textarea
            rows={3}
            spellCheck={false}
            aria-label={t('behaviour.formulaExpression')}
            aria-invalid={check?.ok === false || undefined}
            maxLength={MAX_FORMULA_LENGTH}
            placeholder='{quantity} * {unitPrice}'
            className={`font-mono ${SELECT_CLASS} h-auto`}
            value={value.expression}
            onChange={(event) =>
              props.onChange({ ...value, expression: event.target.value })
            }
          />
          <div
            role='group'
            aria-label={t('behaviour.formulaFields')}
            className='flex flex-wrap gap-1'
          >
            {readable.map((field) => (
              <button
                key={field.name}
                type='button'
                className='rounded border px-1.5 py-0.5 text-xs hover:bg-muted'
                title={`{${field.name}}`}
                onClick={() => insert(`{${field.name}}`)}
              >
                {title(field)}
              </button>
            ))}
          </div>
          {check?.ok === false ? (
            <p role='alert' className='text-xs text-destructive'>
              {t('behaviour.formulaInvalid')} <code>{check.message}</code>
            </p>
          ) : check?.ok ? (
            <p role='status' className='text-xs text-muted-foreground'>
              {t('behaviour.formulaValid', {
                type: t(`behaviour.formulaTypes.${check.type}`),
              })}
            </p>
          ) : null}
          <details className='text-xs text-muted-foreground'>
            <summary className='cursor-pointer'>
              {t('behaviour.formulaHelp')}
            </summary>
            <p className='mt-1'>{t('behaviour.formulaSyntax')}</p>
            <p className='mt-1 font-mono'>{FORMULA_FUNCTIONS.join(', ')}</p>
          </details>
          <p className='text-xs text-muted-foreground'>
            {t('behaviour.formulaHint')}
          </p>
        </>
      ) : null}
    </fieldset>
  );
}
