import { useTranslation } from '@nocobase/i18n/client';
import { X } from 'lucide-react';
import { useState, type ReactElement, type ReactNode } from 'react';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import {
  RULE_EVENTS,
  isRuleName,
  type RecipientOption,
  type RuleView,
} from '../../shared/rules.js';
import {
  usePages,
  useRecipients,
  useRuleAction,
  useTable,
  useTableViews,
  useTables,
} from '../api.js';
import { errorKey, suggestName } from '../lib/names.js';
import {
  EMPTY_RULE,
  conditionFields,
  draftOf,
  draftProblems,
  pagesOf,
  ruleInputOf,
  rulePatchOf,
  type RuleDraft,
} from '../lib/rule-draft.js';
import { FieldControl } from './record-dialog.js';
import { RuleActions } from './rule-actions.js';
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

/**
 * Creates a rule, or edits `rule`: when a record of a table is created, changed or deleted, and optionally only when
 * a field holds a value, notify roles and people with a message that can show the record's values, and act on
 * records: fill fields of the record, or add a record to a table.
 */
export function RuleDialog(props: {
  readonly rule?: RuleView;
  readonly onClose: () => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const action = useRuleAction();
  const tables = useTables();
  const pages = usePages();
  const [draft, setDraft] = useState<RuleDraft>(() =>
    props.rule ? draftOf(props.rule) : EMPTY_RULE,
  );
  const [nameEdited, setNameEdited] = useState(!!props.rule);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [lastText, setLastText] = useState<'title' | 'body'>('body');
  const table = useTable(draft.table, draft.table !== '');
  const named = [
    ...new Set(
      [
        draft.table,
        ...draft.actions.map((action) =>
          action.type === 'create' ? action.table : '',
        ),
        ...(props.rule?.actions ?? []).map((action) =>
          action.type === 'create' ? action.table : '',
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
  const editing = !!props.rule;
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
    <Dialog open onOpenChange={(open) => (open ? undefined : props.onClose())}>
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
          <p role='alert' className='text-sm text-destructive'>
            {t(errorKey(action.error))}
          </p>
        ) : null}
        {confirmDelete ? (
          <p role='alert' className='text-sm text-destructive'>
            {t('rules.deleteWarning')}
          </p>
        ) : null}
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
            <Button variant='outline' onClick={props.onClose}>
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
