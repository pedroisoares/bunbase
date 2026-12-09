import { useTranslation } from '@nocobase/i18n/client';
import { ArrowDown, ArrowUp, Filter, Plus, Search, X } from 'lucide-react';
import { useId, useState, type ReactElement, type ReactNode } from 'react';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import {
  isSortable,
  operatorsOf,
  takesValue,
  type ConditionOperator,
  type RecordCondition,
  type RecordSort,
} from '../../shared/data.js';
import { TODAY, TODAY_OPERATORS } from '../../shared/list-format.js';
import { MAX_VIEWS, type SavedView } from '../../shared/pages.js';
import {
  USER_ME,
  type FieldView,
  type TableView,
} from '../../shared/tables.js';
import {
  compareKind,
  conditionsOf,
  draftOf,
  newCondition,
  nextSort,
  withField,
  type ConditionDraft,
} from '../lib/conditions.js';
import { useRecordFormat } from '../lib/record-format.js';
import type { QueryBarProps } from '../lib/use-record-query.js';
import { CONTROL_CLASS, LinkControl, UserControl } from './record-dialog.js';
import { Button } from './ui/button.js';
import { Input } from './ui/input.js';

/** The word a comparison reads as; dates read «before» and «after» rather than «less» and «greater». */
function useOperatorLabel(): (
  field: FieldView,
  op: ConditionOperator,
) => string {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  return (field, op) => {
    const kind = compareKind(field);
    return (kind === 'date' || kind === 'datetime') &&
      ['eq', 'ne', 'gt', 'gte', 'lt', 'lte'].includes(op)
      ? t(`conditions.dateOps.${op}`)
      : t(`conditions.ops.${op}`);
  };
}

/** A condition as one line of text: «Status is Open». */
function useConditionText(): (
  table: TableView,
  condition: RecordCondition,
) => string {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const format = useRecordFormat({
    yes: t('records.yes'),
    no: t('records.no'),
    someone: t('records.someone'),
  });
  const operator = useOperatorLabel();
  return (table, condition) => {
    const field = table.fields.find((item) => item.name === condition.field);
    if (!field) return condition.field;
    const words = `${field.title} ${operator(field, condition.op)}`;
    if (!takesValue(condition.op) || condition.value === undefined)
      return words;
    const kind = compareKind(field);
    const value =
      kind === 'link'
        ? (condition.label ?? `#${String(condition.value)}`)
        : kind === 'user'
          ? condition.value === USER_ME
            ? t('conditions.me')
            : (condition.label ?? t('records.someone'))
          : kind === 'datetime'
            ? format(
                { ...field, kind: 'date' },
                new Date(String(condition.value)).toLocaleDateString('sv'),
              )
            : format({ ...field, kind }, condition.value);
    return `${words} ${value}`;
  };
}

/** The value control of a condition, by the kind of its field. */
function ValueControl(props: {
  readonly table: string;
  readonly field: FieldView;
  readonly draft: ConditionDraft;
  readonly onChange: (draft: ConditionDraft) => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const id = useId();
  const { field, draft } = props;
  const kind = compareKind(field);
  const label = t('conditions.value');
  const set = (input: string, chosen?: string) =>
    props.onChange({
      key: draft.key,
      field: draft.field,
      op: draft.op,
      input,
      ...(chosen ? { label: chosen } : {}),
    });
  if (
    (kind === 'text' || kind === 'longText') &&
    (draft.op === 'contains' || draft.op === 'notContains')
  )
    return (
      <Input
        aria-label={label}
        value={draft.input}
        maxLength={255}
        onChange={(event) => set(event.target.value)}
      />
    );
  switch (kind) {
    case 'user':
      return (
        <UserControl
          table={props.table}
          field={field}
          id={id}
          value={draft.input}
          invalid={false}
          me={t('conditions.me')}
          {...(draft.label ? { current: draft.label } : {})}
          onChange={(value, chosen) => set(value, chosen)}
        />
      );
    case 'link':
      return (
        <LinkControl
          field={field}
          id={id}
          value={draft.input}
          invalid={false}
          {...(draft.label ? { current: draft.label } : {})}
          onChange={(value, chosen) => set(value, chosen)}
        />
      );
    case 'choice':
      return (
        <select
          aria-label={label}
          className={`h-8 ${CONTROL_CLASS}`}
          value={draft.input}
          onChange={(event) => set(event.target.value)}
        >
          <option value='' disabled>
            {t('conditions.chooseValue')}
          </option>
          {(field.choices ?? []).map((choice) => (
            <option key={choice} value={choice}>
              {choice}
            </option>
          ))}
        </select>
      );
    case 'boolean':
      return (
        <select
          aria-label={label}
          className={`h-8 ${CONTROL_CLASS}`}
          value={draft.input}
          onChange={(event) => set(event.target.value)}
        >
          <option value='true'>{t('records.yes')}</option>
          <option value='false'>{t('records.no')}</option>
        </select>
      );
    default:
      return (
        <Input
          aria-label={label}
          type={
            kind === 'integer' || kind === 'decimal'
              ? 'number'
              : kind === 'date' || kind === 'datetime'
                ? 'date'
                : 'text'
          }
          step={
            kind === 'decimal' ? '0.01' : kind === 'integer' ? '1' : undefined
          }
          maxLength={kind === 'text' ? 255 : undefined}
          value={draft.input}
          onChange={(event) => set(event.target.value)}
        />
      );
  }
}

/** Conditions being chosen, one line each: the field, how it compares and the value. */
export function ConditionsEditor(props: {
  readonly table: TableView;
  readonly drafts: readonly ConditionDraft[];
  readonly onChange: (drafts: ConditionDraft[]) => void;
  /** Whether a date may be compared with today, the day the list is looked at, as a row colour may. */
  readonly today?: boolean;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const operator = useOperatorLabel();
  const { table, drafts } = props;
  const replace = (index: number, draft: ConditionDraft) =>
    props.onChange(drafts.map((item, at) => (at === index ? draft : item)));
  return (
    <div className='grid gap-2'>
      {drafts.map((draft, index) => {
        const field = table.fields.find((item) => item.name === draft.field);
        return (
          <div
            key={draft.key}
            className='grid items-start gap-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,2fr)_minmax(0,3fr)_auto]'
          >
            <select
              aria-label={t('conditions.field')}
              className={`h-8 ${CONTROL_CLASS}`}
              value={draft.field}
              onChange={(event) => {
                const chosen = table.fields.find(
                  (item) => item.name === event.target.value,
                );
                if (chosen) replace(index, withField(draft, chosen));
              }}
            >
              {table.fields
                .filter((item) => operatorsOf(item).length > 0)
                .map((item) => (
                  <option key={item.name} value={item.name}>
                    {item.title}
                  </option>
                ))}
            </select>
            {field ? (
              <select
                aria-label={t('conditions.operator')}
                className={`h-8 ${CONTROL_CLASS}`}
                value={draft.op}
                onChange={(event) =>
                  replace(index, {
                    ...draft,
                    op: event.target.value as ConditionOperator,
                  })
                }
              >
                {operatorsOf(field).map((op) => (
                  <option key={op} value={op}>
                    {operator(field, op)}
                  </option>
                ))}
              </select>
            ) : (
              <span />
            )}
            {field && takesValue(draft.op) ? (
              props.today &&
              (compareKind(field) === 'date' ||
                compareKind(field) === 'datetime') &&
              TODAY_OPERATORS.includes(draft.op) ? (
                <div className='flex items-center gap-2'>
                  {draft.input === TODAY ? null : (
                    <ValueControl
                      table={table.name}
                      field={field}
                      draft={draft}
                      onChange={(changed) => replace(index, changed)}
                    />
                  )}
                  <label className='flex shrink-0 items-center gap-1 text-xs'>
                    <input
                      type='checkbox'
                      className='size-4'
                      checked={draft.input === TODAY}
                      onChange={(event) =>
                        replace(index, {
                          ...draft,
                          input: event.target.checked ? TODAY : '',
                        })
                      }
                    />
                    {t('conditions.today')}
                  </label>
                </div>
              ) : (
                <ValueControl
                  table={table.name}
                  field={field}
                  draft={draft}
                  onChange={(changed) => replace(index, changed)}
                />
              )
            ) : (
              <span />
            )}
            <Button
              type='button'
              variant='ghost'
              size='icon-sm'
              aria-label={t('conditions.remove')}
              onClick={() =>
                props.onChange(drafts.filter((_, at) => at !== index))
              }
            >
              <X />
            </Button>
          </div>
        );
      })}
      <div>
        <Button
          type='button'
          variant='outline'
          size='sm'
          onClick={() => props.onChange([...drafts, newCondition(table)])}
        >
          <Plus />
          {t('conditions.add')}
        </Button>
      </div>
    </div>
  );
}

/** A column header that orders the list by its field when clicked, when the field can order it. */
export function SortHeader(props: {
  readonly field: FieldView;
  readonly sort: RecordSort | undefined;
  readonly onSort: (sort: RecordSort | undefined) => void;
  readonly children: ReactNode;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  if (!isSortable(props.field)) return <>{props.children}</>;
  const direction =
    props.sort?.field === props.field.name ? props.sort.direction : undefined;
  return (
    <button
      type='button'
      className='inline-flex items-center gap-1 font-medium hover:text-foreground'
      aria-label={t('records.sortBy', { field: props.field.title })}
      aria-sort={
        direction === 'asc'
          ? 'ascending'
          : direction === 'desc'
            ? 'descending'
            : undefined
      }
      onClick={() => props.onSort(nextSort(props.sort, props.field.name))}
    >
      {props.children}
      {direction === 'asc' ? (
        <ArrowUp className='size-3.5' />
      ) : direction === 'desc' ? (
        <ArrowDown className='size-3.5' />
      ) : null}
    </button>
  );
}

/** The views offered over a list, a search box, and the person's own conditions with the button that opens them. */
export function QueryBar(
  props: QueryBarProps & {
    /** How many records «All» and each saved view hold, in their order, when the block shows counts. */
    readonly counts?: readonly (number | undefined)[];
  },
): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const text = useConditionText();
  const { table } = props;
  const applied = conditionsOf(table, [...props.drafts]);
  return (
    <div className='mb-3 grid gap-2'>
      {props.views.length ? (
        <div
          role='tablist'
          aria-label={t('views.label')}
          className='flex flex-wrap gap-1'
        >
          {[{ title: t('views.all') }, ...props.views].map((view, index) => {
            const selected = props.view === index - 1;
            return (
              <Button
                key={index === 0 ? 'all' : JSON.stringify(view)}
                type='button'
                role='tab'
                aria-selected={selected}
                size='sm'
                variant={selected ? 'default' : 'outline'}
                onClick={() => props.onView(index - 1)}
              >
                {view.title}
                {props.counts?.[index] !== undefined ? (
                  <span
                    className={`rounded px-1 text-xs tabular-nums ${selected ? 'bg-primary-foreground/20' : 'bg-muted'}`}
                  >
                    {props.counts[index]}
                  </span>
                ) : null}
              </Button>
            );
          })}
        </div>
      ) : null}
      <div className='flex flex-wrap items-center gap-2'>
        <div className='relative min-w-48 flex-1'>
          <Search className='pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground' />
          <Input
            type='search'
            className='pl-8'
            aria-label={t('records.search')}
            placeholder={t('records.searchPlaceholder')}
            value={props.search}
            maxLength={100}
            onChange={(event) => props.onSearch(event.target.value)}
          />
        </div>
        <Button
          type='button'
          size='sm'
          variant={props.open || applied.length ? 'secondary' : 'outline'}
          aria-expanded={props.open}
          onClick={() => {
            if (!props.open && props.drafts.length === 0)
              props.onDrafts([newCondition(table)]);
            props.onOpen(!props.open);
          }}
        >
          <Filter />
          {applied.length
            ? t('conditions.buttonCount', { count: applied.length })
            : t('conditions.button')}
        </Button>
      </div>
      {props.open ? (
        <div className='rounded-lg border p-3'>
          <ConditionsEditor
            table={table}
            drafts={[...props.drafts]}
            onChange={props.onDrafts}
          />
        </div>
      ) : applied.length ? (
        <div className='flex flex-wrap gap-1'>
          {applied.map((condition) => (
            <span
              key={JSON.stringify(condition)}
              className='inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs'
            >
              {text(table, condition)}
            </span>
          ))}
          <Button
            type='button'
            variant='ghost'
            size='sm'
            onClick={() => props.onDrafts([])}
          >
            {t('conditions.clear')}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

interface ViewDraft {
  readonly key: string;
  readonly title: string;
  readonly drafts: readonly ConditionDraft[];
  readonly sort?: RecordSort;
}

let nextView = 0;

function viewDraftOf(table: TableView, view?: SavedView): ViewDraft {
  nextView += 1;
  return {
    key: `view-${nextView}`,
    title: view?.title ?? '',
    drafts: (view?.conditions ?? []).map((condition) =>
      draftOf(table, condition),
    ),
    ...(view?.sort ? { sort: view.sort } : {}),
  };
}

/**
 * The conditions every record a table block lists meets, such as only the open tickets; a condition still being
 * chosen is left out of the block until it is complete.
 */
export function BlockFilterEditor(props: {
  readonly table: TableView;
  readonly filter: readonly RecordCondition[];
  readonly onChange: (filter: RecordCondition[]) => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const { table } = props;
  const [drafts, setDrafts] = useState<ConditionDraft[]>(() =>
    props.filter.map((condition) => draftOf(table, condition)),
  );
  return (
    <fieldset className='mt-3'>
      <legend className='text-sm'>{t('blocks.filter')}</legend>
      <p className='text-xs text-muted-foreground'>{t('blocks.filterHint')}</p>
      <div className='mt-2'>
        <ConditionsEditor
          table={table}
          drafts={drafts}
          onChange={(next) => {
            setDrafts(next);
            props.onChange(conditionsOf(table, next));
          }}
        />
      </div>
    </fieldset>
  );
}

/**
 * The saved views of a table block: each a title, its conditions and an order. A view without a title, and a
 * condition still being chosen, are left out of the block until they are complete.
 */
export function ViewsEditor(props: {
  readonly table: TableView;
  readonly views: readonly SavedView[];
  readonly onChange: (views: SavedView[]) => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const { table } = props;
  const [drafts, setDrafts] = useState<ViewDraft[]>(() =>
    props.views.map((view) => viewDraftOf(table, view)),
  );
  const update = (next: ViewDraft[]) => {
    setDrafts(next);
    props.onChange(
      next.flatMap((draft) =>
        draft.title.trim()
          ? [
              {
                title: draft.title.trim(),
                conditions: conditionsOf(table, [...draft.drafts]),
                ...(draft.sort ? { sort: draft.sort } : {}),
              },
            ]
          : [],
      ),
    );
  };
  const replace = (index: number, draft: ViewDraft) =>
    update(drafts.map((item, at) => (at === index ? draft : item)));
  const sortable = table.fields.filter(isSortable);
  return (
    <fieldset className='mt-3'>
      <legend className='text-sm'>{t('views.title')}</legend>
      <p className='text-xs text-muted-foreground'>{t('views.hint')}</p>
      <div className='mt-2 grid gap-3'>
        {drafts.map((draft, index) => (
          <div key={draft.key} className='grid gap-2 rounded-lg border p-3'>
            <div className='flex items-center gap-2'>
              <Input
                aria-label={t('views.name')}
                placeholder={t('views.namePlaceholder')}
                value={draft.title}
                maxLength={100}
                onChange={(event) =>
                  replace(index, { ...draft, title: event.target.value })
                }
              />
              <Button
                type='button'
                variant='ghost'
                size='icon-sm'
                aria-label={t('views.remove', {
                  title: draft.title || String(index + 1),
                })}
                onClick={() => update(drafts.filter((_, at) => at !== index))}
              >
                <X />
              </Button>
            </div>
            <ConditionsEditor
              table={table}
              drafts={[...draft.drafts]}
              onChange={(next) => replace(index, { ...draft, drafts: next })}
            />
            <div className='grid gap-2 sm:grid-cols-2'>
              <select
                aria-label={t('views.sortField')}
                className={`h-8 ${CONTROL_CLASS}`}
                value={draft.sort?.field ?? ''}
                onChange={(event) => {
                  const { sort: _sort, ...rest } = draft;
                  replace(
                    index,
                    event.target.value
                      ? {
                          ...rest,
                          sort: {
                            field: event.target.value,
                            direction: draft.sort?.direction ?? 'asc',
                          },
                        }
                      : rest,
                  );
                }}
              >
                <option value=''>{t('views.newestFirst')}</option>
                {sortable.map((field) => (
                  <option key={field.name} value={field.name}>
                    {t('views.sortBy', { field: field.title })}
                  </option>
                ))}
              </select>
              {draft.sort ? (
                <select
                  aria-label={t('views.sortDirection')}
                  className={`h-8 ${CONTROL_CLASS}`}
                  value={draft.sort.direction}
                  onChange={(event) =>
                    replace(index, {
                      ...draft,
                      sort: {
                        field: draft.sort!.field,
                        direction: event.target.value as 'asc' | 'desc',
                      },
                    })
                  }
                >
                  <option value='asc'>{t('views.ascending')}</option>
                  <option value='desc'>{t('views.descending')}</option>
                </select>
              ) : null}
            </div>
          </div>
        ))}
        <div>
          <Button
            type='button'
            variant='outline'
            size='sm'
            disabled={drafts.length >= MAX_VIEWS}
            onClick={() => update([...drafts, viewDraftOf(table)])}
          >
            <Plus />
            {t('views.add')}
          </Button>
        </div>
      </div>
    </fieldset>
  );
}
