import { useTranslation } from '@nocobase/i18n/client';
import { X } from 'lucide-react';
import { useState, type ReactElement, type ReactNode } from 'react';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import {
  DATE_RELATIONS,
  MAX_SCHEDULE_DAYS,
  RULE_EVENTS,
  SCHEDULE_PERIODS,
  isRuleName,
  type RecipientOption,
  type RuleEvent,
  type RuleView,
} from '../../shared/rules.js';
import { isTimeOfDay, nextDue } from '../../shared/schedule.js';
import {
  usePages,
  useRecipients,
  useRuleAction,
  useRunRule,
  useTable,
  useTableViews,
  useTables,
} from '../api.js';
import { linkedTable } from '../lib/action-draft.js';
import { errorKey, suggestName } from '../lib/names.js';
import { ruleViolations } from '../lib/rule-problems.js';
import {
  EMPTY_RULE,
  conditionFields,
  dateFields,
  draftOf,
  draftProblems,
  pagesOf,
  ruleInputOf,
  rulePatchOf,
  scheduleOf,
  type RuleDraft,
} from '../lib/rule-draft.js';
import { FieldControl } from './record-dialog.js';
import { PlaceholderProblems, RuleActions } from './rule-actions.js';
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
import type { TableView } from '../../shared/tables.js';
import { useDiscardGuard } from '../lib/use-discard-guard.js';

const SELECT_CLASS =
  'h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30';
const TEXTAREA_CLASS =
  'min-h-16 w-full rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30';

/** A role or person as the dialog names them. */
function useOptionTitle(): (option: RecipientOption) => string {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  return (option) =>
    typeof option.title === 'string'
      ? option.title
      : t(option.title.key, { ns: option.title.ns, defaultValue: option.id });
}

function Section(props: {
  readonly title: string;
  readonly hint?: string;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <fieldset className='grid gap-2 rounded-lg border p-3'>
      <legend className='px-1 text-sm font-medium'>{props.title}</legend>
      {props.hint ? (
        <p className='text-xs text-muted-foreground'>{props.hint}</p>
      ) : null}
      {props.children}
    </fieldset>
  );
}

/** Whom the rule notifies: roles to tick, and people found by name. */
function Recipients(props: {
  readonly draft: RuleDraft;
  readonly onChange: (draft: RuleDraft) => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const title = useOptionTitle();
  const { draft } = props;
  const [search, setSearch] = useState('');
  const options = useRecipients(search.trim(), draft.users);
  const people = new Map(
    (options.data?.users ?? []).map((user) => [user.id, user]),
  );
  const found = (options.data?.users ?? []).filter(
    (user) => !draft.users.includes(user.id),
  );
  return (
    <Section title={t('rules.recipients')} hint={t('rules.recipientsHint')}>
      <p className='text-xs font-medium'>{t('rules.roles')}</p>
      <div className='flex flex-wrap gap-x-4 gap-y-1'>
        {(options.data?.roles ?? []).map((role) => (
          <label key={role.id} className='flex items-center gap-2 text-sm'>
            <input
              type='checkbox'
              checked={draft.roles.includes(role.id)}
              onChange={(event) =>
                props.onChange({
                  ...draft,
                  roles: event.target.checked
                    ? [...draft.roles, role.id]
                    : draft.roles.filter((id) => id !== role.id),
                })
              }
            />
            {title(role)}
          </label>
        ))}
      </div>
      <p className='mt-1 text-xs font-medium'>{t('rules.people')}</p>
      {draft.users.length ? (
        <ul className='flex flex-wrap gap-1'>
          {draft.users.map((id) => {
            const person = people.get(id);
            const name = person ? title(person) : id;
            return (
              <li
                key={id}
                className='flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs'
              >
                {name}
                <button
                  type='button'
                  aria-label={t('rules.removePerson', { name })}
                  className='rounded-full text-muted-foreground hover:text-foreground'
                  onClick={() =>
                    props.onChange({
                      ...draft,
                      users: draft.users.filter((user) => user !== id),
                    })
                  }
                >
                  <X aria-hidden className='size-3' />
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
      <Input
        value={search}
        aria-label={t('rules.searchPeople')}
        placeholder={t('rules.searchPeople')}
        maxLength={100}
        onChange={(event) => setSearch(event.target.value)}
      />
      {search.trim() && found.length ? (
        <ul className='divide-y rounded-lg border'>
          {found.map((user) => (
            <li key={user.id}>
              <button
                type='button'
                className='flex w-full items-center justify-between gap-2 px-2.5 py-1.5 text-left text-sm hover:bg-muted/50'
                onClick={() => {
                  props.onChange({
                    ...draft,
                    users: [...draft.users, user.id],
                  });
                  setSearch('');
                }}
              >
                <span>{title(user)}</span>
                {user.detail ? (
                  <span className='truncate text-xs text-muted-foreground'>
                    {user.detail}
                  </span>
                ) : null}
              </button>
            </li>
          ))}
        </ul>
      ) : search.trim() && options.isSuccess ? (
        <p className='text-xs text-muted-foreground'>{t('rules.noPeople')}</p>
      ) : null}
    </Section>
  );
}

/** A moment as this browser shows it, to the minute. */
function shown(instant: Date | string, locale: string): string {
  return new Date(instant).toLocaleString(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

/** When a scheduled rule runs, and which records it acts on by one of their dates. */
function ScheduleEditor(props: {
  readonly draft: RuleDraft;
  readonly table: TableView | undefined;
  readonly lastRunAt?: string;
  readonly onChange: (draft: RuleDraft) => void;
}): ReactElement {
  const { t, i18n } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const { draft } = props;
  const set = (change: Partial<RuleDraft>) =>
    props.onChange({ ...draft, ...change });
  const fields = props.table ? dateFields(props.table) : [];
  const weekdays = Array.from({ length: 7 }, (_, day) =>
    new Date(Date.UTC(2026, 10, 1 + day)).toLocaleDateString(i18n.language, {
      weekday: 'long',
      timeZone: 'UTC',
    }),
  );
  // The next run counts from when the dialog opened.
  const [opened] = useState(() => new Date());
  const next = isTimeOfDay(draft.at)
    ? nextDue(scheduleOf(draft), opened)
    : undefined;
  return (
    <div className='grid gap-3'>
      <div className='grid gap-3 sm:grid-cols-3'>
        <label className='grid gap-1 text-sm'>
          {t('schedule.every')}
          <select
            className={SELECT_CLASS}
            value={draft.every}
            onChange={(event) =>
              set({ every: event.target.value as RuleDraft['every'] })
            }
          >
            {SCHEDULE_PERIODS.map((period) => (
              <option key={period} value={period}>
                {t(`schedule.periods.${period}`)}
              </option>
            ))}
          </select>
        </label>
        {draft.every === 'week' ? (
          <label className='grid gap-1 text-sm'>
            {t('schedule.weekday')}
            <select
              className={SELECT_CLASS}
              value={draft.weekday}
              onChange={(event) => set({ weekday: Number(event.target.value) })}
            >
              {weekdays.map((name, day) => (
                <option key={name} value={day}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        {draft.every === 'month' ? (
          <label className='grid gap-1 text-sm'>
            {t('schedule.day')}
            <select
              className={SELECT_CLASS}
              value={draft.day}
              onChange={(event) => set({ day: Number(event.target.value) })}
            >
              {Array.from({ length: 28 }, (_, index) => index + 1).map(
                (day) => (
                  <option key={day} value={day}>
                    {day}
                  </option>
                ),
              )}
            </select>
          </label>
        ) : null}
        {draft.every === 'hour' ? (
          <label className='grid gap-1 text-sm'>
            {t('schedule.minute')}
            <Input
              type='number'
              min={0}
              max={59}
              value={Number(draft.at.slice(3, 5)) || 0}
              onChange={(event) => {
                const minute = Math.min(
                  59,
                  Math.max(0, Math.trunc(Number(event.target.value) || 0)),
                );
                set({ at: `00:${String(minute).padStart(2, '0')}` });
              }}
            />
          </label>
        ) : (
          <label className='grid gap-1 text-sm'>
            {t('schedule.at')}
            <Input
              type='time'
              value={draft.at}
              aria-invalid={isTimeOfDay(draft.at) ? undefined : true}
              onChange={(event) => set({ at: event.target.value })}
            />
          </label>
        )}
      </div>
      <p className='text-xs text-muted-foreground'>
        {t('schedule.timezone', { timezone: draft.timezone })}
        {next
          ? ` ${t('schedule.next', { at: shown(next, i18n.language) })}`
          : ''}
        {props.lastRunAt
          ? ` ${t('schedule.last', { at: shown(props.lastRunAt, i18n.language) })}`
          : ''}
      </p>
      <label className='flex items-center gap-2 text-sm'>
        <input
          type='checkbox'
          checked={draft.dated}
          disabled={!fields.length}
          onChange={(event) => set({ dated: event.target.checked })}
        />
        {t('schedule.dated')}
      </label>
      {draft.dated ? (
        <div className='grid gap-3 sm:grid-cols-3'>
          <label className='grid gap-1 text-sm'>
            {t('schedule.dateField')}
            <select
              className={SELECT_CLASS}
              value={draft.dateField}
              onChange={(event) => set({ dateField: event.target.value })}
            >
              <option value=''>{t('rules.chooseField')}</option>
              {fields.map((field) => (
                <option key={field.name} value={field.name}>
                  {field.title}
                </option>
              ))}
            </select>
          </label>
          <label className='grid gap-1 text-sm'>
            {t('schedule.dateIs')}
            <select
              className={SELECT_CLASS}
              value={draft.dateIs}
              onChange={(event) =>
                set({ dateIs: event.target.value as RuleDraft['dateIs'] })
              }
            >
              {DATE_RELATIONS.map((relation) => (
                <option key={relation} value={relation}>
                  {t(`schedule.relations.${relation}`)}
                </option>
              ))}
            </select>
          </label>
          <label className='grid gap-1 text-sm'>
            {t('schedule.days')}
            <Input
              type='number'
              min={0}
              max={MAX_SCHEDULE_DAYS}
              value={draft.dateDays}
              onChange={(event) => set({ dateDays: event.target.value })}
            />
          </label>
          <p className='text-xs text-muted-foreground sm:col-span-3'>
            {t(`schedule.dateHints.${draft.dateIs}`)}
          </p>
        </div>
      ) : null}
      <p className='text-xs text-muted-foreground'>{t('schedule.hint')}</p>
    </div>
  );
}

/**
 * Creates a rule, or edits `rule`: when a record of a table is created, changed or deleted, and optionally only when
 * a field holds a value, notify roles and people with a message that can show the record's values, and act on
 * records: fill fields of the record, or add a record to a table.
 */
export function RuleDialog(props: {
  readonly rule?: RuleView;
  /** For a new rule: the table and the event it starts with, as the page editor's events offer it. */
  readonly preset?: { readonly table: string; readonly event: RuleEvent };
  readonly onClose: () => void;
}): ReactElement {
  const empty: RuleDraft = props.preset
    ? { ...EMPTY_RULE, ...props.preset }
    : EMPTY_RULE;
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const action = useRuleAction();
  const run = useRunRule();
  const tables = useTables();
  const pages = usePages();
  const [draft, setDraft] = useState<RuleDraft>(() =>
    props.rule ? draftOf(props.rule) : empty,
  );
  const [nameEdited, setNameEdited] = useState(!!props.rule);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [lastText, setLastText] = useState<'title' | 'body'>('body');
  const table = useTable(draft.table, draft.table !== '');
  const named = [
    ...new Set(
      [
        draft.table,
        // The tables its link fields link to, for the fields of linked records its texts can show.
        ...(table.data?.fields ?? []).map((field) =>
          field.kind === 'link' ? (field.target ?? '') : '',
        ),
        ...[...draft.actions, ...(props.rule?.actions ?? [])].map((action) =>
          action.type === 'create'
            ? action.table
            : action.type === 'update'
              ? (linkedTable(table.data, action.via) ?? '')
              : '',
        ),
      ].filter(Boolean),
    ),
  ];
  const views = useTableViews(named);
  const tableOf = (name: string) =>
    views.find((view) => view.name === name) ??
    (table.data?.name === name ? table.data : undefined);
  const [loadedCondition, setLoadedCondition] = useState(false);
  // The saved condition value is shown as its field's control holds it once the table has loaded.
  if (props.rule && table.data && !loadedCondition) {
    setLoadedCondition(true);
    setDraft({
      ...draft,
      conditionInput: draftOf(props.rule, table.data).conditionInput,
    });
  }
  // So are the saved actions' values, once every table they name has loaded.
  if (
    props.rule &&
    !draft.actionsLoaded &&
    named.every((name) => tableOf(name) !== undefined)
  )
    setDraft({
      ...draft,
      actions: draftOf(props.rule, table.data, tableOf).actions,
      actionsLoaded: true,
    });
  // The rule as it opened, once its saved condition and actions are shown, to tell whether anything changed since.
  const [baseline, setBaseline] = useState(() =>
    props.rule ? undefined : JSON.stringify(empty),
  );
  if (baseline === undefined && loadedCondition && draft.actionsLoaded)
    setBaseline(JSON.stringify(draft));
  const guard = useDiscardGuard(
    baseline !== undefined && JSON.stringify(draft) !== baseline,
    props.onClose,
  );
  const editing = !!props.rule;
  // The actions the failed save sent are the draft's, numbered as the dialog shows them.
  const violations = action.isError
    ? ruleViolations(action.error, draft.actions, table.data, tableOf)
    : [];
  const problems = draftProblems(draft, table.data, tableOf);
  const ready =
    problems.length === 0 &&
    (editing || isRuleName(draft.name)) &&
    !!table.data;
  const fields = table.data ? conditionFields(table.data) : [];
  const conditionField = fields.find(
    ({ name }) => name === draft.conditionField,
  );
  const insert = (name: string) => {
    const token = `{{${name}}}`;
    if (lastText === 'title')
      setDraft({ ...draft, messageTitle: `${draft.messageTitle}${token}` });
    else setDraft({ ...draft, messageBody: `${draft.messageBody}${token}` });
  };

  return (
    <Dialog
      open
      onOpenChange={(open) => (open ? undefined : guard.requestClose())}
    >
      <DialogContent className='max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-2xl'>
        <DialogHeader>
          <DialogTitle>
            {editing
              ? t('rules.editTitle', { title: props.rule?.title })
              : t('rules.createTitle')}
          </DialogTitle>
          <DialogDescription>{t('rules.createDescription')}</DialogDescription>
        </DialogHeader>

        <div className='grid gap-3 sm:grid-cols-2'>
          <label className='grid gap-1 text-sm'>
            {t('rules.ruleTitle')}
            <Input
              value={draft.title}
              maxLength={100}
              onChange={(event) =>
                setDraft({
                  ...draft,
                  title: event.target.value,
                  ...(nameEdited
                    ? {}
                    : { name: suggestName(event.target.value) }),
                })
              }
            />
          </label>
          <label className='grid gap-1 text-sm'>
            {t('rules.ruleName')}
            <Input
              value={draft.name}
              maxLength={40}
              disabled={editing}
              aria-invalid={
                (!editing && draft.name !== '' && !isRuleName(draft.name)) ||
                undefined
              }
              onChange={(event) => {
                setDraft({ ...draft, name: event.target.value });
                setNameEdited(true);
              }}
            />
          </label>
        </div>

        <Section title={t('rules.when')}>
          <div className='grid gap-3 sm:grid-cols-2'>
            <label className='grid gap-1 text-sm'>
              {t('rules.table')}
              <select
                className={SELECT_CLASS}
                value={draft.table}
                onChange={(event) =>
                  setDraft({
                    ...draft,
                    table: event.target.value,
                    conditionField: '',
                    conditionInput: '',
                    page: '',
                    actions: [],
                  })
                }
              >
                <option value=''>{t('pages.chooseTable')}</option>
                {(tables.data ?? []).map((item) => (
                  <option key={item.name} value={item.name}>
                    {item.title}
                  </option>
                ))}
              </select>
            </label>
            <label className='grid gap-1 text-sm'>
              {t('rules.event')}
              <select
                className={SELECT_CLASS}
                value={draft.event}
                onChange={(event) =>
                  setDraft({
                    ...draft,
                    event: event.target.value as RuleDraft['event'],
                  })
                }
              >
                {RULE_EVENTS.map((event) => (
                  <option key={event} value={event}>
                    {t(`rules.events.${event}`)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {draft.event === 'scheduled' ? (
            <ScheduleEditor
              draft={draft}
              table={table.data}
              {...(props.rule?.lastRunAt
                ? { lastRunAt: props.rule.lastRunAt }
                : {})}
              onChange={setDraft}
            />
          ) : null}
          <label className='flex items-center gap-2 text-sm'>
            <input
              type='checkbox'
              checked={draft.conditional}
              disabled={!table.data}
              onChange={(event) =>
                setDraft({ ...draft, conditional: event.target.checked })
              }
            />
            {t('rules.onlyWhen')}
          </label>
          {draft.conditional && table.data ? (
            <div className='grid gap-3 sm:grid-cols-2'>
              <label className='grid gap-1 text-sm'>
                {t('rules.conditionField')}
                <select
                  className={SELECT_CLASS}
                  value={draft.conditionField}
                  onChange={(event) =>
                    setDraft({
                      ...draft,
                      conditionField: event.target.value,
                      conditionInput: '',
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
              {conditionField ? (
                <FieldControl
                  field={{
                    ...conditionField,
                    title: t('rules.conditionValue'),
                    required: false,
                  }}
                  value={draft.conditionInput}
                  invalid={problems.includes('condition')}
                  onChange={(value) =>
                    setDraft({ ...draft, conditionInput: value })
                  }
                />
              ) : null}
              {draft.event === 'updated' ? (
                <p className='text-xs text-muted-foreground sm:col-span-2'>
                  {t('rules.becomesHint')}
                </p>
              ) : null}
            </div>
          ) : null}
        </Section>

        <label className='flex items-center gap-2 text-sm'>
          <input
            type='checkbox'
            checked={draft.notify}
            onChange={(event) =>
              setDraft({ ...draft, notify: event.target.checked })
            }
          />
          {t('rules.notify')}
        </label>

        {draft.notify ? <Recipients draft={draft} onChange={setDraft} /> : null}

        {draft.notify ? (
          <Section
            title={t('rules.message')}
            hint={t('rules.messageHint', {
              example: `{{${table.data?.fields.find(({ kind }) => kind !== 'system')?.name ?? 'id'}}}`,
              interpolation: { escapeValue: false },
            })}
          >
            <label className='grid gap-1 text-sm'>
              {t('rules.messageTitle')}
              <Input
                value={draft.messageTitle}
                maxLength={200}
                onFocus={() => setLastText('title')}
                onChange={(event) =>
                  setDraft({ ...draft, messageTitle: event.target.value })
                }
              />
            </label>
            <label className='grid gap-1 text-sm'>
              {t('rules.messageBody')}
              <textarea
                rows={3}
                className={TEXTAREA_CLASS}
                value={draft.messageBody}
                maxLength={1000}
                onFocus={() => setLastText('body')}
                onChange={(event) =>
                  setDraft({ ...draft, messageBody: event.target.value })
                }
              />
            </label>
            <PlaceholderProblems
              text={`${draft.messageTitle} ${draft.messageBody}`}
              table={table.data}
              tableOf={tableOf}
            />
            {table.data ? (
              <div className='flex flex-wrap items-center gap-1'>
                <span className='text-xs text-muted-foreground'>
                  {t('rules.insertField')}
                </span>
                {table.data.fields.map((field) => (
                  <button
                    key={field.name}
                    type='button'
                    className='rounded-full border px-2 py-0.5 text-xs hover:bg-muted'
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => insert(field.name)}
                  >
                    {field.title}
                  </button>
                ))}
                {table.data.fields.flatMap((link) =>
                  link.kind === 'link' && link.target
                    ? (tableOf(link.target)?.fields ?? [])
                        .filter((field) => field.kind !== 'attachment')
                        .map((field) => (
                          <button
                            key={`${link.name}.${field.name}`}
                            type='button'
                            className='rounded-full border border-dashed px-2 py-0.5 text-xs hover:bg-muted'
                            onMouseDown={(event) => event.preventDefault()}
                            onClick={() => insert(`${link.name}.${field.name}`)}
                          >
                            {`${link.title} › ${field.title}`}
                          </button>
                        ))
                    : [],
                )}
              </div>
            ) : null}
            <label className='grid gap-1 text-sm'>
              {t('rules.page')}
              <select
                className={SELECT_CLASS}
                value={draft.page}
                disabled={!draft.table}
                onChange={(event) =>
                  setDraft({ ...draft, page: event.target.value })
                }
              >
                <option value=''>{t('rules.noPage')}</option>
                {pagesOf(pages.data ?? [], draft.table).map((page) => (
                  <option key={page.name} value={page.name}>
                    {page.title}
                  </option>
                ))}
              </select>
            </label>
          </Section>
        ) : null}

        <RuleActions
          table={table.data}
          event={draft.event}
          tables={tables.data ?? []}
          tableOf={tableOf}
          actions={draft.actions}
          onChange={(actions) => setDraft({ ...draft, actions })}
        />

        <label className='flex items-center gap-2 text-sm'>
          <input
            type='checkbox'
            checked={draft.enabled}
            onChange={(event) =>
              setDraft({ ...draft, enabled: event.target.checked })
            }
          />
          {t('rules.enabled')}
        </label>

        {action.isError ? (
          <div role='alert' className='grid gap-1 text-sm text-destructive'>
            <p>{t(errorKey(action.error))}</p>
            {violations.length ? (
              <ul className='grid list-disc gap-0.5 pl-5 text-xs'>
                {violations.map((violation) => (
                  <li key={`${violation.path}-${violation.description}`}>
                    {t('rules.where.line', {
                      where: t(violation.where.key, {
                        ...violation.where.values,
                        ...(violation.where.values?.kind
                          ? { kind: t(String(violation.where.values.kind)) }
                          : {}),
                        interpolation: { escapeValue: false },
                      }),
                      description: violation.description,
                      interpolation: { escapeValue: false },
                    })}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}
        {props.rule?.event === 'scheduled' ? (
          <div className='flex flex-wrap items-center gap-2'>
            <Button
              type='button'
              size='sm'
              variant='outline'
              disabled={run.isPending}
              onClick={() => {
                if (props.rule) run.mutate(props.rule.name);
              }}
            >
              {t('schedule.runNow')}
            </Button>
            {run.isSuccess ? (
              <p role='status' className='text-sm text-muted-foreground'>
                {t('schedule.ran', { count: run.data.records })}
              </p>
            ) : run.isError ? (
              <p role='alert' className='text-sm text-destructive'>
                {t(errorKey(run.error))}
              </p>
            ) : (
              <p className='text-xs text-muted-foreground'>
                {t('schedule.runNowHint')}
              </p>
            )}
          </div>
        ) : null}
        {confirmDelete ? (
          <p role='alert' className='text-sm text-destructive'>
            {t('rules.deleteWarning')}
          </p>
        ) : null}
        {guard.prompt}
        <DialogFooter className='sm:justify-between'>
          {editing && props.rule ? (
            <Button
              variant='destructive'
              disabled={action.isPending}
              onClick={() => {
                if (!confirmDelete) {
                  setConfirmDelete(true);
                  return;
                }
                if (props.rule)
                  action.mutate(
                    { type: 'delete', name: props.rule.name },
                    { onSuccess: props.onClose },
                  );
              }}
            >
              {confirmDelete ? t('rules.confirmDelete') : t('rules.delete')}
            </Button>
          ) : (
            <span />
          )}
          <div className='flex flex-col-reverse gap-2 sm:flex-row'>
            <Button variant='outline' onClick={guard.requestClose}>
              {t('actions.cancel')}
            </Button>
            <Button
              disabled={!ready || action.isPending}
              onClick={() => {
                if (!table.data) return;
                if (props.rule) {
                  const patch = rulePatchOf(draft, table.data, tableOf);
                  if (patch)
                    action.mutate(
                      { type: 'update', name: props.rule.name, patch },
                      { onSuccess: props.onClose },
                    );
                  return;
                }
                const rule = ruleInputOf(draft, table.data, tableOf);
                if (rule)
                  action.mutate(
                    { type: 'create', rule },
                    { onSuccess: props.onClose },
                  );
              }}
            >
              {editing ? t('rules.save') : t('rules.create')}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
