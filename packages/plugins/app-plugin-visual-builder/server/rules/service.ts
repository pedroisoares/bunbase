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
  type RuleCondition,
  type RuleEvent,
  type RuleInput,
  type RuleMessage,
  type RulePatch,
  type RuleRecipients,
  type RuleView,
} from '../../shared/rules.js';
import type { TableView } from '../../shared/tables.js';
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

/** Every reason the condition and message do not fit `table`. */
export function ruleViolations(
  table: TableView,
  condition: RuleCondition | undefined,
  message: RuleMessage,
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
  check(message.title, 'message.title');
  if (message.body) check(message.body, 'message.body');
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
        recipients: input.recipients,
        message: input.message,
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
    const next: RuleInput = {
      name,
      title: patch.title ?? current.title,
      table: patch.table ?? current.table,
      event: patch.event ?? current.event,
      ...(condition ? { condition } : {}),
      recipients: patch.recipients ?? current.recipients,
      message: patch.message ?? current.message,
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
        recipients: next.recipients,
        message: next.message,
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
      message: json<RuleMessage>(row.message) ?? { title: '' },
      ...(typeof page === 'string' && page ? { page } : {}),
      enabled: row.enabled === true || row.enabled === 1 || row.enabled === '1',
      createdAt: instant(row.createdAt),
      updatedAt: instant(row.updatedAt),
    };
  }
}
