/**
 * The builder's rules, stored in `visualBuilderRules`. A rule is checked against its table when it is saved: the
 * table exists, the condition compares a field a person fills with a value that field can hold, every `{{field}}` in
 * the message is a field of the table, the page shows the same table, and the roles and people exist. The table may
 * change later; a rule whose condition field is gone then never fires, and a placeholder whose field is gone is left
 * empty.
 */
import { ApiError } from '@nocobase/app-server/router';
import type { DatabaseConnection } from '@nocobase/db';

import { VISUAL_BUILDER_NAMESPACE } from '../../shared/access.js';
import {
  CONDITION_FIELD_KINDS,
  placeholdersOf,
  type ActionValue,
  type RuleAction,
  type RuleCondition,
  type RuleEvent,
  type RuleInput,
  type RuleMessage,
  type RulePatch,
  type RuleRecipients,
  type RuleView,
} from '../../shared/rules.js';
import type { FieldView, TableView } from '../../shared/tables.js';
import type { VisualBuilderPages } from '../pages/service.js';
import { problemOf } from '../tables/records.js';
import type { VisualBuilderTables } from '../tables/service.js';
import type { RecipientDirectory } from './directory.js';

const domain = VISUAL_BUILDER_NAMESPACE;

/** The collection the rules are stored in. */
export const RULES_COLLECTION = 'visualBuilderRules';

const CONDITION_KINDS = new Set(CONDITION_FIELD_KINDS);

interface Violation {
  readonly field: string;
  readonly description: string;
}

function ruleNotFound(name: string): ApiError {
  return new ApiError({
    status: 'NOT_FOUND',
    reason: 'RULE_NOT_FOUND',
    domain,
    message: `The builder has no rule "${name}".`,
  });
}

function ruleExists(name: string): ApiError {
  return new ApiError({
    status: 'ALREADY_EXISTS',
    reason: 'RULE_EXISTS',
    domain,
    message: `The builder already has a rule "${name}".`,
  });
}

function invalidRule(violations: readonly Violation[]): ApiError {
  return new ApiError({
    status: 'INVALID_ARGUMENT',
    reason: 'INVALID_INPUT',
    domain,
    message: 'The rule does not fit its table.',
    fieldViolations: violations.map(({ field, description }) => ({
      field,
      description,
    })),
  });
}

function instant(value: unknown): string {
  return value instanceof Date
    ? value.toISOString()
    : new Date(String(value)).toISOString();
}

function json<T>(value: unknown): T | undefined {
  if (value === null || value === undefined) return undefined;
  return (typeof value === 'string' ? JSON.parse(value) : value) as T;
}

/** The kind a field's values have, a system field's included, for copying them into another field. */
function valueKind(field: FieldView): string {
  if (field.kind !== 'system') return field.kind;
  return field.name === 'id' ? 'integer' : 'datetime';
}

/** Why `field` cannot take the value `to` gives it, in a rule on `source`, or undefined when it can. */
export function actionValueProblem(
  field: FieldView,
  to: ActionValue,
  source: TableView,
  adding: boolean,
): string | undefined {
  if ('value' in to) {
    if (to.value === null)
      return field.required ? 'A value is required.' : undefined;
    return problemOf(field, to.value);
  }
  if ('template' in to) {
    if (field.kind !== 'text' && field.kind !== 'longText')
      return 'Only a text field takes text with placeholders.';
    const fields = new Set(source.fields.map(({ name }) => name));
    const missing = placeholdersOf(to.template).find(
      (name) => !fields.has(name),
    );
    return missing === undefined
      ? undefined
      : `The table has no field "${missing}" to write in {{${missing}}}.`;
  }
  if ('field' in to) {
    const from = source.fields.find(({ name }) => name === to.field);
    if (!from || from.kind === 'attachment')
      return `The table has no field "${to.field}" to copy.`;
    if (valueKind(from) !== valueKind(field))
      return `"${to.field}" holds another kind of value.`;
    if (field.kind === 'link' && from.target !== field.target)
      return `"${to.field}" links to another table.`;
    if (
      field.kind === 'choice' &&
      (from.choices ?? []).some((choice) => !field.choices?.includes(choice))
    )
      return `"${to.field}" has choices this field does not offer.`;
    return undefined;
  }
  if ('now' in to)
    return field.kind === 'datetime'
      ? undefined
      : 'Only a date and time field takes the moment the rule fires.';
  return adding && field.kind === 'link' && field.target === source.name
    ? undefined
    : `Only a link field to "${source.name}" takes the record that set the rule off.`;
}

/** Every reason the actions do not fit a rule on `source` for `event`; `table` finds any other table. */
export async function actionViolations(
  source: TableView,
  event: RuleEvent,
  actions: readonly RuleAction[],
  table: (name: string) => Promise<TableView | undefined>,
): Promise<Violation[]> {
  const violations: Violation[] = [];
  const settable = (field: FieldView | undefined) =>
    field !== undefined &&
    field.kind !== 'system' &&
    field.kind !== 'attachment';
  for (const [index, action] of actions.entries()) {
    const at = `actions.${index}`;
    if (action.type === 'set') {
      if (event === 'deleted') {
        violations.push({
          field: at,
          description: 'A deleted record has no fields to fill.',
        });
        continue;
      }
      const field = source.fields.find(({ name }) => name === action.field);
      if (!settable(field)) {
        violations.push({
          field: `${at}.field`,
          description: `The table has no field "${action.field}" a rule can fill.`,
        });
        continue;
      }
      const problem = actionValueProblem(field!, action.to, source, false);
      if (problem) violations.push({ field: `${at}.to`, description: problem });
      continue;
    }
    const target = await table(action.table);
    if (!target) {
      violations.push({
        field: `${at}.table`,
        description: `The builder has no table "${action.table}".`,
      });
      continue;
    }
    for (const [name, to] of Object.entries(action.values)) {
      const field = target.fields.find((item) => item.name === name);
      if (!settable(field)) {
        violations.push({
          field: `${at}.values.${name}`,
          description: `The table "${target.name}" has no field "${name}" a rule can fill.`,
        });
        continue;
      }
      const problem = actionValueProblem(field!, to, source, true);
      if (problem)
        violations.push({
          field: `${at}.values.${name}`,
          description: problem,
        });
    }
    for (const field of target.fields)
      if (
        field.required &&
        field.kind !== 'system' &&
        !(field.name in action.values)
      )
        violations.push({
          field: `${at}.values.${field.name}`,
          description: 'A value is required.',
        });
  }
  return violations;
}

/** Every reason the condition and message do not fit `table`. */
export function ruleViolations(
  table: TableView,
  condition: RuleCondition | undefined,
  message: RuleMessage | undefined,
): Violation[] {
  const fields = new Map(table.fields.map((field) => [field.name, field]));
  const violations: Violation[] = [];
  if (condition) {
    const field = fields.get(condition.field);
    if (!field)
      violations.push({
        field: 'condition.field',
        description: `The table has no field "${condition.field}".`,
      });
    else if (!CONDITION_KINDS.has(field.kind))
      violations.push({
        field: 'condition.field',
        description: `A condition cannot compare "${condition.field}": choose a text, choice, number, yes or no, or date field.`,
      });
    else {
      const problem = problemOf(field, condition.equals);
      if (problem)
        violations.push({ field: 'condition.equals', description: problem });
    }
  }
  const check = (template: string, at: string) => {
    for (const name of new Set(placeholdersOf(template)))
      if (!fields.has(name))
        violations.push({
          field: at,
          description: `The table has no field "${name}" to write in {{${name}}}.`,
        });
  };
  if (message) {
    check(message.title, 'message.title');
    if (message.body) check(message.body, 'message.body');
  }
  return violations;
}

export class VisualBuilderRules {
  public constructor(
    private readonly tables: VisualBuilderTables,
    private readonly pages: VisualBuilderPages,
    private readonly directory: () => RecipientDirectory,
    private readonly connection: () => DatabaseConnection,
  ) {}

  /** Every rule, by title. */
  public async list(): Promise<RuleView[]> {
    const rows = await this.repository().findMany({});
    return rows
      .map((row) => this.view(row))
      .sort((a, b) => a.title.localeCompare(b.title));
  }

  /** The switched-on rules of `table` for `event`. */
  public async active(table: string, event: RuleEvent): Promise<RuleView[]> {
    const rows = await this.repository().findMany({
      filter: { builderTable: table, event } as never,
    });
    return rows.map((row) => this.view(row)).filter((rule) => rule.enabled);
  }

  public async get(name: string): Promise<RuleView> {
    const row = await this.find(name);
    if (!row) throw ruleNotFound(name);
    return this.view(row);
  }

  public async create(input: RuleInput): Promise<RuleView> {
    if (await this.find(input.name)) throw ruleExists(input.name);
    await this.check(input);
    const now = new Date();
    const { record } = await this.repository().createOne({
      values: {
        name: input.name,
        title: input.title,
        builderTable: input.table,
        event: input.event,
        condition: input.condition ?? null,
        ...stored(input),
        page: input.page ?? null,
        enabled: input.enabled,
        createdAt: now,
        updatedAt: now,
      } as never,
    });
    return this.view(record);
  }

  /** Changes what `patch` names; the rule as it will be is checked against its table. */
  public async update(name: string, patch: RulePatch): Promise<RuleView> {
    const current = await this.get(name);
    const condition =
      patch.condition === null
        ? undefined
        : (patch.condition ?? current.condition);
    const page = patch.page === null ? undefined : (patch.page ?? current.page);
    const message =
      patch.message === null ? undefined : (patch.message ?? current.message);
    const actions = patch.actions ?? current.actions ?? [];
    const next: RuleInput = {
      name,
      title: patch.title ?? current.title,
      table: patch.table ?? current.table,
      event: patch.event ?? current.event,
      ...(condition ? { condition } : {}),
      recipients: patch.recipients ?? current.recipients,
      ...(message ? { message } : {}),
      ...(actions.length ? { actions } : {}),
      ...(page ? { page } : {}),
      enabled: patch.enabled ?? current.enabled,
    };
    await this.check(next);
    const { record } = await this.repository().updateOne({
      filter: { name } as never,
      values: {
        title: next.title,
        builderTable: next.table,
        event: next.event,
        condition: next.condition ?? null,
        ...stored(next),
        page: next.page ?? null,
        enabled: next.enabled,
        updatedAt: new Date(),
      } as never,
    });
    return this.view(record);
  }

  public async delete(name: string): Promise<void> {
    await this.get(name);
    await this.repository().deleteOne({ filter: { name } as never });
  }

  private async check(rule: RuleInput): Promise<void> {
    const table = await this.tables.get(rule.table).catch((error: unknown) => {
      if (error instanceof ApiError && error.reason === 'TABLE_NOT_FOUND')
        throw invalidRule([
          {
            field: 'table',
            description: `The builder has no table "${rule.table}".`,
          },
        ]);
      throw error;
    });
    const violations = ruleViolations(table, rule.condition, rule.message);
    violations.push(
      ...(await actionViolations(
        table,
        rule.event,
        rule.actions ?? [],
        (name) => this.tables.get(name).catch(() => undefined),
      )),
    );
    if (!rule.message && !rule.actions?.length)
      violations.push({
        field: 'message',
        description: 'A rule notifies, acts, or both.',
      });
    if (rule.page) {
      const page = await this.pages.get(rule.page).catch(() => undefined);
      if (!page)
        violations.push({
          field: 'page',
          description: `The builder has no page "${rule.page}".`,
        });
      else if (page.table !== rule.table)
        violations.push({
          field: 'page',
          description: `The page "${rule.page}" shows another table.`,
        });
    }
    if (rule.message)
      violations.push(...(await this.recipientViolations(rule.recipients)));
    if (violations.length) throw invalidRule(violations);
  }

  private async recipientViolations(
    recipients: RuleRecipients,
  ): Promise<Violation[]> {
    if (!recipients.roles.length && !recipients.users.length)
      return [
        {
          field: 'recipients',
          description: 'A rule notifies at least one role or person.',
        },
      ];
    const directory = this.directory();
    const violations: Violation[] = [];
    if (recipients.roles.length) {
      const roles = new Set((await directory.roles()).map(({ id }) => id));
      for (const role of recipients.roles)
        if (!roles.has(role))
          violations.push({
            field: 'recipients.roles',
            description: `There is no role "${role}".`,
          });
    }
    if (recipients.users.length) {
      const users = new Set(
        (await directory.users(recipients.users)).map(({ id }) => id),
      );
      for (const user of recipients.users)
        if (!users.has(user))
          violations.push({
            field: 'recipients.users',
            description: `There is no person "${user}".`,
          });
    }
    return violations;
  }

  private async find(
    name: string,
  ): Promise<Record<string, unknown> | undefined> {
    return (
      (await this.repository().findOne({ filter: { name } as never })) ??
      undefined
    );
  }

  private repository() {
    return this.connection().repository(RULES_COLLECTION);
  }

  private view(row: Record<string, unknown>): RuleView {
    const condition = json<RuleCondition>(row.condition);
    const page = row.page;
    const recipients = json<RuleRecipients>(row.recipients);
    const message = json<RuleMessage>(row.message);
    const actions = json<RuleAction[]>(row.actions) ?? [];
    return {
      name: String(row.name),
      title: String(row.title),
      table: String(row.builderTable),
      event: String(row.event) as RuleEvent,
      ...(condition ? { condition } : {}),
      recipients: {
        roles: recipients?.roles ?? [],
        users: recipients?.users ?? [],
      },
      ...(message?.title ? { message } : {}),
      ...(actions.length ? { actions } : {}),
      ...(typeof page === 'string' && page ? { page } : {}),
      enabled: row.enabled === true || row.enabled === 1 || row.enabled === '1',
      createdAt: instant(row.createdAt),
      updatedAt: instant(row.updatedAt),
    };
  }
}

/** The rule's notification and actions as the columns keep them: a rule that only acts keeps an empty message. */
function stored(rule: RuleInput): Record<string, unknown> {
  return {
    recipients: rule.message ? rule.recipients : { roles: [], users: [] },
    message: rule.message ?? { title: '' },
    actions: rule.actions?.length ? rule.actions : null,
  };
}
