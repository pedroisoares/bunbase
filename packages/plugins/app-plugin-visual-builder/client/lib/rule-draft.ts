import type { PageView } from '../../shared/pages.js';
import {
  CONDITION_FIELD_KINDS,
  MAX_SCHEDULE_DAYS,
  type DateRelation,
  type RuleEvent,
  type RuleSchedule,
  type SchedulePeriod,
  type RuleInput,
  type RulePatch,
  type RuleView,
} from '../../shared/rules.js';
import { isDateField, isTimeOfDay } from '../../shared/schedule.js';
import type { FieldView, TableView } from '../../shared/tables.js';
import { actionDraftOf, actionOf, type ActionDraft } from './action-draft.js';
import { inputOf, valueOf, type InputValue } from './record-values.js';
import {
  actionHasPlaceholderProblem,
  templateProblems,
} from './rule-problems.js';

/** Finds a table the draft names, once it has loaded. */
export type TableOf = (name: string) => TableView | undefined;

/** A rule as its dialog edits it. */
export interface RuleDraft {
  readonly title: string;
  readonly name: string;
  readonly table: string;
  readonly event: RuleEvent;
  /** Whether the rule fires only when a field holds a value. */
  readonly conditional: boolean;
  readonly conditionField: string;
  readonly conditionInput: InputValue;
  /** When a scheduled rule runs. */
  readonly every: SchedulePeriod;
  readonly at: string;
  readonly weekday: number;
  readonly day: number;
  readonly timezone: string;
  /** Whether a scheduled rule acts only on records whose date meets a condition. */
  readonly dated: boolean;
  readonly dateField: string;
  readonly dateIs: DateRelation;
  readonly dateDays: string;
  /** Whether the rule notifies people; a rule that does not only acts. */
  readonly notify: boolean;
  readonly roles: readonly string[];
  readonly users: readonly string[];
  readonly messageTitle: string;
  readonly messageBody: string;
  readonly page: string;
  readonly actions: readonly ActionDraft[];
  /** Whether the saved actions have been read again with their tables, so their values show in their controls. */
  readonly actionsLoaded: boolean;
  readonly enabled: boolean;
}

/** The time zone of this browser, which a new schedule is in. */
export function localTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

export const EMPTY_RULE: RuleDraft = {
  title: '',
  name: '',
  table: '',
  event: 'created',
  conditional: false,
  conditionField: '',
  conditionInput: '',
  every: 'day',
  at: '08:00',
  weekday: 1,
  day: 1,
  timezone: localTimeZone(),
  dated: false,
  dateField: '',
  dateIs: 'olderThan',
  dateDays: '0',
  notify: true,
  roles: [],
  users: [],
  messageTitle: '',
  messageBody: '',
  page: '',
  actions: [],
  actionsLoaded: true,
  enabled: true,
};

/** The fields a condition may compare. */
export function conditionFields(table: TableView): FieldView[] {
  return table.fields.filter((field) =>
    CONDITION_FIELD_KINDS.includes(field.kind),
  );
}

/** The fields a scheduled rule may compare with the moment it runs. */
export function dateFields(table: TableView): FieldView[] {
  return table.fields.filter(isDateField);
}

/**
 * The draft of a saved rule; `table` is its table, when it still exists, to show the condition value, and `tableOf`
 * finds the tables its actions name, to show their values.
 */
export function draftOf(
  rule: RuleView,
  table?: TableView,
  tableOf?: TableOf,
): RuleDraft {
  const field = rule.condition
    ? table?.fields.find(({ name }) => name === rule.condition?.field)
    : undefined;
  return {
    title: rule.title,
    name: rule.name,
    table: rule.table,
    event: rule.event,
    conditional: !!rule.condition,
    conditionField: rule.condition?.field ?? '',
    conditionInput:
      rule.condition && field
        ? inputOf(field, rule.condition.equals)
        : String(rule.condition?.equals ?? ''),
    every: rule.schedule?.every ?? EMPTY_RULE.every,
    at: rule.schedule?.at ?? EMPTY_RULE.at,
    weekday: rule.schedule?.weekday ?? EMPTY_RULE.weekday,
    day: rule.schedule?.day ?? EMPTY_RULE.day,
    timezone: rule.schedule?.timezone ?? EMPTY_RULE.timezone,
    dated: !!rule.schedule?.date,
    dateField: rule.schedule?.date?.field ?? '',
    dateIs: rule.schedule?.date?.is ?? EMPTY_RULE.dateIs,
    dateDays: String(rule.schedule?.date?.days ?? 0),
    notify: !!rule.message,
    roles: rule.recipients.roles,
    users: rule.recipients.users,
    messageTitle: rule.message?.title ?? '',
    messageBody: rule.message?.body ?? '',
    page: rule.page ?? '',
    actions: (rule.actions ?? []).map((action) =>
      actionDraftOf(action, tableOf ?? (() => undefined), rule.table),
    ),
    actionsLoaded: !!tableOf,
    enabled: rule.enabled,
  };
}

/** The pages a rule on `table` may open: those that show the same table. */
export function pagesOf(pages: readonly PageView[], table: string): PageView[] {
  return pages.filter((page) => page.table === table);
}

/** What is missing or wrong in the draft, as translation keys under `rules.missing`; empty when it can be saved. */
export function draftProblems(
  draft: RuleDraft,
  table: TableView | undefined,
  tableOf: TableOf = () => undefined,
): string[] {
  const problems: string[] = [];
  if (!draft.title.trim()) problems.push('title');
  if (!draft.table || !table) problems.push('table');
  if (draft.conditional && table) {
    const field = conditionFields(table).find(
      ({ name }) => name === draft.conditionField,
    );
    const value = field ? valueOf(field, draft.conditionInput) : undefined;
    if (value === undefined || value === null) problems.push('condition');
  }
  if (draft.event === 'scheduled') {
    if (!isTimeOfDay(draft.at)) problems.push('schedule');
    if (draft.dated && (draftDays(draft) === undefined || !draft.dateField))
      problems.push('date');
  }
  if (draft.notify) {
    if (!draft.roles.length && !draft.users.length) problems.push('recipients');
    if (!draft.messageTitle.trim()) problems.push('message');
    else if (
      templateProblems(draft.messageTitle, table, tableOf).length ||
      templateProblems(draft.messageBody, table, tableOf).length
    )
      problems.push('placeholders');
  } else if (!draft.actions.length) problems.push('nothing');
  if (
    draft.actions.some(
      (action) => actionOf(action, tableOf, draft.table) === undefined,
    )
  )
    problems.push('actions');
  else if (
    draft.actions.some((action) =>
      actionHasPlaceholderProblem(action, table, tableOf),
    )
  )
    problems.push('placeholders');
  return problems;
}

/** The days of the draft's date condition, or undefined while they are not a whole number in range. */
function draftDays(draft: RuleDraft): number | undefined {
  const days = Number(draft.dateDays);
  return /^\d+$/.test(draft.dateDays.trim()) && days <= MAX_SCHEDULE_DAYS
    ? days
    : undefined;
}

/** The schedule the draft describes. */
export function scheduleOf(draft: RuleDraft): RuleSchedule {
  const days = draftDays(draft);
  return {
    every: draft.every,
    at: draft.at,
    ...(draft.every === 'week' ? { weekday: draft.weekday } : {}),
    ...(draft.every === 'month' ? { day: draft.day } : {}),
    timezone: draft.timezone,
    ...(draft.dated && draft.dateField && days !== undefined
      ? { date: { field: draft.dateField, is: draft.dateIs, days } }
      : {}),
  };
}

/** The rule the draft describes, without its name; undefined while it has problems. */
function contentOf(
  draft: RuleDraft,
  table: TableView,
  tableOf: TableOf,
): Omit<RuleInput, 'name'> | undefined {
  if (draftProblems(draft, table, tableOf).length) return undefined;
  const field = conditionFields(table).find(
    ({ name }) => name === draft.conditionField,
  );
  const equals = field ? valueOf(field, draft.conditionInput) : undefined;
  const body = draft.messageBody.trim();
  return {
    title: draft.title.trim(),
    table: draft.table,
    event: draft.event,
    ...(draft.conditional && field && equals !== undefined && equals !== null
      ? { condition: { field: field.name, equals } }
      : {}),
    ...(draft.event === 'scheduled' ? { schedule: scheduleOf(draft) } : {}),
    recipients: draft.notify
      ? { roles: [...draft.roles], users: [...draft.users] }
      : { roles: [], users: [] },
    ...(draft.notify
      ? {
          message: {
            title: draft.messageTitle.trim(),
            ...(body ? { body } : {}),
          },
        }
      : {}),
    ...(draft.actions.length
      ? {
          actions: draft.actions.flatMap(
            (action) => actionOf(action, tableOf, draft.table) ?? [],
          ),
        }
      : {}),
    ...(draft.notify && draft.page ? { page: draft.page } : {}),
    enabled: draft.enabled,
  };
}

export function ruleInputOf(
  draft: RuleDraft,
  table: TableView,
  tableOf: TableOf,
): RuleInput | undefined {
  const content = contentOf(draft, table, tableOf);
  return content ? { name: draft.name, ...content } : undefined;
}

/** The whole rule as a change, clearing a condition, message or page the draft dropped. */
export function rulePatchOf(
  draft: RuleDraft,
  table: TableView,
  tableOf: TableOf,
): RulePatch | undefined {
  const content = contentOf(draft, table, tableOf);
  if (!content) return undefined;
  return {
    ...content,
    condition: content.condition ?? null,
    schedule: content.schedule ?? null,
    message: content.message ?? null,
    actions: content.actions ?? [],
    page: content.page ?? null,
  };
}
