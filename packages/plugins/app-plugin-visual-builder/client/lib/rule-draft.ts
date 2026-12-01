import type { PageView } from '../../shared/pages.js';
import {
  CONDITION_FIELD_KINDS,
  type RuleEvent,
  type RuleInput,
  type RulePatch,
  type RuleView,
} from '../../shared/rules.js';
import type { FieldView, TableView } from '../../shared/tables.js';
import { actionDraftOf, actionOf, type ActionDraft } from './action-draft.js';
import { inputOf, valueOf, type InputValue } from './record-values.js';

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

export const EMPTY_RULE: RuleDraft = {
  title: '',
  name: '',
  table: '',
  event: 'created',
  conditional: false,
  conditionField: '',
  conditionInput: '',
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
  if (draft.notify) {
    if (!draft.roles.length && !draft.users.length) problems.push('recipients');
    if (!draft.messageTitle.trim()) problems.push('message');
  } else if (!draft.actions.length) problems.push('nothing');
  if (
    draft.actions.some(
      (action) => actionOf(action, tableOf, draft.table) === undefined,
    )
  )
    problems.push('actions');
  return problems;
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
    message: content.message ?? null,
    actions: content.actions ?? [],
    page: content.page ?? null,
  };
}
