import { ApiClientError } from '@nocobase/app-client';

import { placeholderPath, placeholdersOf } from '../../shared/rules.js';
import type { TableView } from '../../shared/tables.js';
import type { ActionDraft } from './action-draft.js';
import type { TableOf } from './rule-draft.js';

/** A `{{field}}` of a text that names nothing its record holds: a translation key under `rules.placeholders` and its values. */
export interface PlaceholderProblem {
  readonly key: 'noField' | 'noLink' | 'noLinkedField';
  readonly values: Readonly<Record<string, string>>;
}

/**
 * Why each `{{field}}` of `template` names no field of `table`, nor, as `{{link.field}}`, a field of the record one
 * of its link fields links to, as the server checks it. A linked table that has not loaded yet is not judged.
 */
export function templateProblems(
  template: string,
  table: TableView | undefined,
  tableOf: TableOf,
): PlaceholderProblem[] {
  if (!table) return [];
  const problems: PlaceholderProblem[] = [];
  for (const name of new Set(placeholdersOf(template))) {
    const path = placeholderPath(name);
    const field = table.fields.find((item) => item.name === path.field);
    const placeholder = `{{${name}}}`;
    if (path.linked === undefined) {
      if (!field || field.kind === 'attachment')
        problems.push({
          key: 'noField',
          values: { placeholder, table: table.title, field: path.field },
        });
      continue;
    }
    if (field?.kind !== 'link' || !field.target) {
      problems.push({
        key: 'noLink',
        values: { placeholder, table: table.title, field: path.field },
      });
      continue;
    }
    const target = tableOf(field.target);
    if (
      target &&
      !target.fields.some(
        (item) => item.name === path.linked && item.kind !== 'attachment',
      )
    )
      problems.push({
        key: 'noLinkedField',
        values: {
          placeholder,
          table: target.title,
          link: field.title,
          field: path.linked,
        },
      });
  }
  return problems;
}

/** The texts with `{{field}}` an action holds: its templates, and an e-mail's subject and text. */
function actionTexts(action: ActionDraft): string[] {
  if (action.type === 'email') return [action.subject, action.body];
  const values =
    action.type === 'set' ? [action.to] : Object.values(action.values);
  return values.flatMap((value) =>
    value.source === 'template' ? [value.template] : [],
  );
}

/** Whether a text of an action names a field its record does not hold. */
export function actionHasPlaceholderProblem(
  action: ActionDraft,
  table: TableView | undefined,
  tableOf: TableOf,
): boolean {
  return actionTexts(action).some(
    (text) => templateProblems(text, table, tableOf).length > 0,
  );
}

/** One part of a rule the server refused, and why: where, as a translation key and its values, and the server's reason. */
export interface RuleViolation {
  /** The part of the rule as the server names it, such as `actions.1.to`. */
  readonly path: string;
  readonly where: {
    readonly key: string;
    readonly values?: Readonly<Record<string, string | number>>;
  };
  readonly description: string;
}

/** The translation key under `rules.where` of an action's kind. */
const ACTION_KEYS: Readonly<Record<ActionDraft['type'], string>> = {
  set: 'ruleActions.set',
  create: 'ruleActions.create',
  update: 'ruleActions.update',
  email: 'ruleActions.email',
};

/** The parts of a rule outside its actions a refusal can name, by the first part of `fieldViolations[].field`. */
const PART_KEYS: Readonly<Record<string, string>> = {
  name: 'rules.ruleName',
  title: 'rules.ruleTitle',
  table: 'rules.table',
  event: 'rules.event',
  condition: 'rules.where.condition',
  schedule: 'rules.where.schedule',
  recipients: 'rules.where.recipients',
  message: 'rules.where.message',
  page: 'rules.where.page',
  actions: 'ruleActions.title',
};

/**
 * Each part of the rule a refused save names, with where it is in the dialog: the action by its number, kind and
 * field title, or the part of the rule, and the server's reason.
 */
export function ruleViolations(
  error: unknown,
  actions: readonly ActionDraft[],
  table: TableView | undefined,
  tableOf: TableOf,
): RuleViolation[] {
  if (!(error instanceof ApiClientError)) return [];
  const body = error.payload as {
    error?: {
      fieldViolations?: readonly { field?: unknown; description?: unknown }[];
    };
  } | null;
  return (body?.error?.fieldViolations ?? []).map(({ field, description }) => {
    const path = typeof field === 'string' ? field : '';
    const text = typeof description === 'string' ? description : '';
    return {
      path,
      where: whereOf(path, actions, table, tableOf),
      description: text,
    };
  });
}

/** Where in the dialog the part a violation names is. */
function whereOf(
  path: string,
  actions: readonly ActionDraft[],
  table: TableView | undefined,
  tableOf: TableOf,
): RuleViolation['where'] {
  const parts = path.split('.');
  const index = parts[0] === 'actions' ? Number(parts[1]) : Number.NaN;
  const action = Number.isInteger(index) ? actions[index] : undefined;
  if (!action) {
    const key = PART_KEYS[parts[0] ?? ''];
    return key ? { key } : { key: 'rules.where.other', values: { path } };
  }
  const kind = ACTION_KEYS[action.type];
  const number = index + 1;
  const fieldTitle = (() => {
    if (action.type === 'set')
      return table?.fields.find(({ name }) => name === action.field)?.title;
    if (parts[2] !== 'values' || !parts[3]) return undefined;
    const target =
      action.type === 'create'
        ? tableOf(action.table)
        : action.type === 'update'
          ? (() => {
              const link = table?.fields.find(
                ({ name }) => name === action.via,
              );
              return link?.target ? tableOf(link.target) : undefined;
            })()
          : undefined;
    return (
      target?.fields.find(({ name }) => name === parts[3])?.title ?? parts[3]
    );
  })();
  return fieldTitle
    ? {
        key: 'rules.where.actionField',
        values: { number, kind, field: fieldTitle },
      }
    : { key: 'rules.where.action', values: { number, kind } };
}
