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
  MAX_EMAIL_ADDRESSES,
  MAX_SCHEDULE_DAYS,
  isEmailAddress,
  placeholderPath,
  placeholderProblem,
  placeholdersOf,
  type ActionValue,
  type RuleAction,
  type RuleCondition,
  type RuleEvent,
  type RuleInput,
  type RuleMessage,
  type RulePatch,
  type RuleRecipients,
  type RuleSchedule,
  type RuleView,
} from '../../shared/rules.js';
import { isDateField, isTimeOfDay, isTimeZone } from '../../shared/schedule.js';
import {
  writtenByBuilder,
  type FieldView,
  type TableView,
} from '../../shared/tables.js';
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

/** The tables the link fields of `table` link to, read once, for the placeholders that reach into them. */
export async function linkedTables(
  table: TableView,
  get: (name: string) => Promise<TableView | undefined>,
): Promise<(name: string) => TableView | undefined> {
  const found = new Map<string, TableView>();
  for (const field of table.fields)
    if (field.kind === 'link' && field.target && !found.has(field.target)) {
      const target = await get(field.target);
      if (target) found.set(field.target, target);
    }
  return (name) => found.get(name);
}

/** The field `name` names in `table`, or, as `link.field`, in the table one of its link fields links to. */
function fieldAt(
  table: TableView,
  name: string,
  linked: (table: string) => TableView | undefined,
): FieldView | undefined {
  const path = placeholderPath(name);
  const field = table.fields.find((item) => item.name === path.field);
  if (path.linked === undefined) return field;
  if (field?.kind !== 'link' || !field.target) return undefined;
  return linked(field.target)?.fields.find((item) => item.name === path.linked);
}

/** Why `field` cannot take the value `to` gives it, in a rule on `source`, or undefined when it can. */
export function actionValueProblem(
  field: FieldView,
  to: ActionValue,
  source: TableView,
  adding: boolean,
  linked: (table: string) => TableView | undefined = () => undefined,
): string | undefined {
  if ('value' in to) {
    if (to.value === null)
      return field.required ? 'A value is required.' : undefined;
    return problemOf(field, to.value);
  }
  if ('template' in to) {
    if (field.kind !== 'text' && field.kind !== 'longText')
      return 'Only a text field takes text with placeholders.';
    for (const name of placeholdersOf(to.template)) {
      const problem = placeholderProblem(source, name, linked);
      if (problem) return problem;
    }
    return undefined;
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
  linked: (table: string) => TableView | undefined = () => undefined,
): Promise<Violation[]> {
  const violations: Violation[] = [];
  // A user field is chosen by a person, whom a rule cannot check, and the builder writes numbered and calculated
  // fields itself: rules leave them alone.
  const settable = (field: FieldView | undefined) =>
    field !== undefined &&
    field.kind !== 'system' &&
    field.kind !== 'attachment' &&
    field.kind !== 'user' &&
    !writtenByBuilder(field);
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
      const problem = actionValueProblem(
        field!,
        action.to,
        source,
        false,
        linked,
      );
      if (problem) violations.push({ field: `${at}.to`, description: problem });
      continue;
    }
    if (action.type === 'email') {
      violations.push(...emailViolations(source, action, at, linked));
      continue;
    }
    if (action.type === 'update') {
      violations.push(
        ...(await updateViolations(source, action, at, table, linked)),
      );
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
      const problem = actionValueProblem(field!, to, source, true, linked);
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

/** Why an update action does not fit a rule on `source`. */
async function updateViolations(
  source: TableView,
  action: Extract<RuleAction, { type: 'update' }>,
  at: string,
  table: (name: string) => Promise<TableView | undefined>,
  linked: (table: string) => TableView | undefined,
): Promise<Violation[]> {
  const link = source.fields.find(({ name }) => name === action.via);
  if (link?.kind !== 'link' || !link.target)
    return [
      {
        field: `${at}.via`,
        description: `The table has no link field "${action.via}".`,
      },
    ];
  const target = await table(link.target);
  if (!target)
    return [
      {
        field: `${at}.via`,
        description: `The builder has no table "${link.target}".`,
      },
    ];
  const violations: Violation[] = [];
  for (const [name, to] of Object.entries(action.values)) {
    const field = target.fields.find((item) => item.name === name);
    if (!field || field.kind === 'system' || field.kind === 'attachment') {
      violations.push({
        field: `${at}.values.${name}`,
        description: `The table "${target.name}" has no field "${name}" a rule can fill.`,
      });
      continue;
    }
    const problem = actionValueProblem(field, to, source, false, linked);
    if (problem)
      violations.push({ field: `${at}.values.${name}`, description: problem });
  }
  return violations;
}

/** The placeholders of `template` that name no field of `table` or of a record it links to, as violations at `at`. */
function placeholderViolations(
  table: TableView,
  template: string,
  at: string,
  linked: (table: string) => TableView | undefined,
): Violation[] {
  return [...new Set(placeholdersOf(template))].flatMap((name) => {
    const problem = placeholderProblem(table, name, linked);
    return problem ? [{ field: at, description: problem }] : [];
  });
}

/** Why an e-mail action does not fit a rule on `source`. */
function emailViolations(
  source: TableView,
  action: Extract<RuleAction, { type: 'email' }>,
  at: string,
  linked: (table: string) => TableView | undefined,
): Violation[] {
  const violations: Violation[] = [];
  for (const address of action.to.addresses)
    if (!isEmailAddress(address))
      violations.push({
        field: `${at}.to.addresses`,
        description: `"${address}" is not an e-mail address.`,
      });
  if (action.to.addresses.length > MAX_EMAIL_ADDRESSES)
    violations.push({
      field: `${at}.to.addresses`,
      description: `An e-mail goes to at most ${MAX_EMAIL_ADDRESSES} addresses written here.`,
    });
  for (const name of action.to.fields) {
    const field = fieldAt(source, name, linked);
    if (field?.kind !== 'text')
      violations.push({
        field: `${at}.to.fields`,
        description: `The table has no text field "${name}" to hold addresses.`,
      });
  }
  if (!action.to.addresses.length && !action.to.fields.length)
    violations.push({
      field: `${at}.to`,
      description: 'An e-mail goes to an address or to a field holding one.',
    });
  if (!action.subject.trim())
    violations.push({
      field: `${at}.subject`,
      description: 'An e-mail has a subject.',
    });
  violations.push(
    ...placeholderViolations(source, action.subject, `${at}.subject`, linked),
    ...placeholderViolations(source, action.body, `${at}.body`, linked),
  );
  return violations;
}

/** Why the schedule does not fit a rule on `table` for `event`. */
export function scheduleViolations(
  table: TableView,
  event: RuleEvent,
  schedule: RuleSchedule | undefined,
): Violation[] {
  if (event !== 'scheduled')
    return schedule
      ? [
          {
            field: 'schedule',
            description: 'Only a scheduled rule has a schedule.',
          },
        ]
      : [];
  if (!schedule)
    return [
      { field: 'schedule', description: 'A scheduled rule has a schedule.' },
    ];
  const violations: Violation[] = [];
  if (!isTimeOfDay(schedule.at))
    violations.push({
      field: 'schedule.at',
      description: 'Give the time as HH:MM.',
    });
  if (
    schedule.every === 'week' &&
    !(
      Number.isInteger(schedule.weekday) &&
      schedule.weekday! >= 0 &&
      schedule.weekday! <= 6
    )
  )
    violations.push({
      field: 'schedule.weekday',
      description:
        'A weekly rule runs on a day of the week, 0 for Sunday to 6.',
    });
  if (
    schedule.every === 'month' &&
    !(
      Number.isInteger(schedule.day) &&
      schedule.day! >= 1 &&
      schedule.day! <= 28
    )
  )
    violations.push({
      field: 'schedule.day',
      description: 'A monthly rule runs on a day from 1 to 28.',
    });
  if (!isTimeZone(schedule.timezone))
    violations.push({
      field: 'schedule.timezone',
      description: `"${schedule.timezone}" is not a time zone.`,
    });
  if (schedule.date) {
    const field = table.fields.find(
      ({ name }) => name === schedule.date?.field,
    );
    if (!field || !isDateField(field))
      violations.push({
        field: 'schedule.date.field',
        description: `The table has no date field "${schedule.date.field}".`,
      });
    if (
      !Number.isInteger(schedule.date.days) ||
      schedule.date.days < 0 ||
      schedule.date.days > MAX_SCHEDULE_DAYS
    )
      violations.push({
        field: 'schedule.date.days',
        description: `Count from 0 to ${MAX_SCHEDULE_DAYS} days.`,
      });
  }
  return violations;
}

/** Every reason the condition and message do not fit `table`. */
export function ruleViolations(
  table: TableView,
  condition: RuleCondition | undefined,
  message: RuleMessage | undefined,
  linked: (table: string) => TableView | undefined = () => undefined,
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
    violations.push(...placeholderViolations(table, template, at, linked));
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

  /** The switched-on scheduled rules. */
  public async scheduled(): Promise<RuleView[]> {
    const rows = await this.repository().findMany({
      filter: { event: 'scheduled' } as never,
    });
    return rows.map((row) => this.view(row)).filter((rule) => rule.enabled);
  }

  /** Records that the scheduled rule `name` ran on its schedule at `at`. */
  public async ran(name: string, at: Date): Promise<void> {
    await this.repository().updateOne({
      filter: { name } as never,
      values: { lastRunAt: at } as never,
    });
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
        // A scheduled rule first runs at the next time it is due, not for one already past.
        lastRunAt: input.schedule ? now : null,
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
    const event = patch.event ?? current.event;
    // A rule that stops being scheduled drops its schedule; one it is given anyway is refused.
    const schedule =
      event !== 'scheduled' || patch.schedule === null
        ? (patch.schedule ?? undefined)
        : (patch.schedule ?? current.schedule);
    const actions = patch.actions ?? current.actions ?? [];
    const next: RuleInput = {
      name,
      title: patch.title ?? current.title,
      table: patch.table ?? current.table,
      event,
      ...(condition ? { condition } : {}),
      ...(schedule ? { schedule } : {}),
      recipients: patch.recipients ?? current.recipients,
      ...(message ? { message } : {}),
      ...(actions.length ? { actions } : {}),
      ...(page ? { page } : {}),
      enabled: patch.enabled ?? current.enabled,
    };
    await this.check(next);
    const rescheduled =
      JSON.stringify(next.schedule ?? null) !==
      JSON.stringify(current.schedule ?? null);
    const { record } = await this.repository().updateOne({
      filter: { name } as never,
      values: {
        title: next.title,
        builderTable: next.table,
        event: next.event,
        condition: next.condition ?? null,
        ...stored(next),
        // A changed schedule counts from now, so that it does not run for a time already past.
        ...(rescheduled
          ? { lastRunAt: next.schedule ? new Date() : null }
          : {}),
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
    const linked = await linkedTables(table, (name) =>
      this.tables.get(name).catch(() => undefined),
    );
    const violations = ruleViolations(
      table,
      rule.condition,
      rule.message,
      linked,
    );
    violations.push(...scheduleViolations(table, rule.event, rule.schedule));
    violations.push(
      ...(await actionViolations(
        table,
        rule.event,
        rule.actions ?? [],
        (name) => this.tables.get(name).catch(() => undefined),
        linked,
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
    const schedule = json<RuleSchedule>(row.schedule);
    return {
      name: String(row.name),
      title: String(row.title),
      table: String(row.builderTable),
      event: String(row.event) as RuleEvent,
      ...(condition ? { condition } : {}),
      ...(schedule ? { schedule } : {}),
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
      ...(row.lastRunAt ? { lastRunAt: instant(row.lastRunAt) } : {}),
    };
  }
}

/** The rule's notification and actions as the columns keep them: a rule that only acts keeps an empty message. */
function stored(rule: RuleInput): Record<string, unknown> {
  return {
    recipients: rule.message ? rule.recipients : { roles: [], users: [] },
    message: rule.message ?? { title: '' },
    actions: rule.actions?.length ? rule.actions : null,
    schedule: rule.schedule ?? null,
  };
}
