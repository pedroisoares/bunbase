/**
 * Fires the builder's rules when a record of a builder table is created, changed or deleted. A rule fires for a
 * change when it is switched on, watches the table and the event, and the change meets its condition: a change rule
 * with a condition fires when the record comes to meet it (the record before the change did not, the record after it
 * does).
 *
 * Before the change is saved, `prepare()` answers the values the firing rules' `set` actions give the record, in the
 * order of the rules' names, each rule seeing the values the earlier ones set. Once it is saved, `fire()` adds the
 * records the `create` actions describe and changes the linked records the `update` actions name, which set off no
 * rules of their own, and notifies, through `notify()`, the
 * members of each rule's roles and the people it names who may read the table, never the person who made the change.
 *
 * A scheduled rule runs through `runScheduled()`, which the scheduler calls every few minutes: each rule that has been
 * due since it last ran acts on every record that meets its condition and date condition, as if each had just set it
 * off. Its `set` actions save the record, without setting off other rules.
 *
 * Firing never fails the change that caused it: the record is already saved, so the routes log what fails here.
 */
import { notifyAssignments, type AssignmentNotifier } from './assignments.js';
import type {
  BuilderRecord,
  RecordCondition,
  RecordValue,
  RecordValues,
} from '../../shared/data.js';
import { OPEN_PAGES_PATH, recordPagePath } from '../../shared/pages.js';
import {
  MAX_SCHEDULED_RECORDS,
  fillTemplate,
  isEmailAddress,
  placeholderPath,
  placeholdersOf,
  type ActionValue,
  type RecordEvent,
  type RuleAction,
  type RuleCondition,
  type RuleDateCondition,
  type RuleView,
} from '../../shared/rules.js';
import { addDays, dayText, lastDue, wallTime } from '../../shared/schedule.js';
import {
  meetsCondition,
  type FieldView,
  type TableView,
} from '../../shared/tables.js';
import type { VisualBuilderPages } from '../pages/service.js';
import type { PendingChange, VisualBuilderRecords } from '../tables/records.js';
import type { RecipientDirectory } from './directory.js';
import type { VisualBuilderRules } from './service.js';

/** What a rule sends: the kind's `content()` reads the title and text from `data` as they are. */
export interface RuleNotification {
  readonly to: readonly string[];
  readonly data: { readonly title: string; readonly body: string };
  readonly target?: { readonly type: 'route'; readonly path: string };
  readonly source: { readonly type: string; readonly referenceId: string };
  readonly idempotencyKey: string;
}

export type RuleNotifier = (notification: RuleNotification) => Promise<void>;

/** An e-mail a rule sends, one per address. */
export interface RuleMail {
  readonly to: readonly string[];
  readonly subject: string;
  readonly text: string;
  readonly source: { readonly type: string; readonly referenceId: string };
  readonly idempotencyKey: string;
}

/** Sends a rule's e-mail; absent while the application has no e-mail channel. */
export type RuleMailer = (mail: RuleMail) => Promise<void>;

/** A record change, as the routes saw it. */
export interface RecordChange {
  readonly table: TableView;
  readonly event: RecordEvent;
  /** The record before the change; absent for a creation. */
  readonly before?: BuilderRecord;
  /** The record after the change; absent for a deletion. */
  readonly after?: BuilderRecord;
  /** The user who made the change, who is never notified. */
  readonly actor?: string;
}

/** Whether `record` meets `condition`. */
export function meets(
  record: Readonly<Record<string, RecordValue>> | undefined,
  condition: RuleCondition,
): boolean {
  return meetsCondition(record, condition);
}

/** Whether `change` fires `rule`. */
export function fires(
  rule: RuleView,
  change: Pick<RecordChange, 'event'> & {
    readonly before?: Readonly<Record<string, RecordValue>>;
    readonly after?: Readonly<Record<string, RecordValue>>;
  },
): boolean {
  if (!rule.enabled || rule.event !== change.event) return false;
  const { condition } = rule;
  if (!condition) return true;
  switch (change.event) {
    case 'created':
      return meets(change.after, condition);
    case 'deleted':
      return meets(change.before, condition);
    case 'updated':
      return meets(change.after, condition) && !meets(change.before, condition);
  }
}

const DAY = 86_400_000;

/**
 * The conditions a record's date meets for a scheduled rule running at `now`: a date field compared by whole days in
 * the rule's time zone, any other date by the instant.
 */
export function dateConditions(
  table: TableView,
  date: RuleDateCondition,
  now: Date,
  timezone: string,
): RecordCondition[] {
  const field = table.fields.find(({ name }) => name === date.field);
  if (!field) return [];
  const bounds: [string, string] =
    field.kind === 'date'
      ? (() => {
          const today = wallTime(now, timezone);
          return [
            dayText(addDays(today, -date.days)),
            dayText(addDays(today, date.days)),
          ];
        })()
      : [
          new Date(now.getTime() - date.days * DAY).toISOString(),
          new Date(now.getTime() + date.days * DAY).toISOString(),
        ];
  const today =
    field.kind === 'date'
      ? dayText(wallTime(now, timezone))
      : now.toISOString();
  // Instants compare only before (`lt`) or from (`gte`) a moment; days take both ends.
  const upTo = field.kind === 'date' ? 'lte' : 'lt';
  return date.is === 'olderThan'
    ? [{ field: field.name, op: upTo, value: bounds[0] }]
    : [
        { field: field.name, op: 'gte', value: today },
        { field: field.name, op: upTo, value: bounds[1] },
      ];
}

/**
 * The addresses an e-mail action sends to for `record`: those written, and those its fields, or its linked records'
 * fields, hold, once each.
 */
export function addressesOf(
  action: Extract<RuleAction, { type: 'email' }>,
  record: Readonly<Record<string, RecordValue>>,
  raw: (name: string) => RecordValue = (name) => record[name] ?? null,
): string[] {
  const found = new Set<string>();
  for (const address of action.to.addresses) found.add(address.trim());
  for (const name of action.to.fields) {
    const value = raw(name);
    if (typeof value !== 'string') continue;
    for (const part of value.split(/[\s,;]+/))
      if (isEmailAddress(part)) found.add(part);
  }
  return [...found].filter(isEmailAddress);
}

/** A value as a message writes it: an instant to the minute, in UTC, and yes or no as ✓ or ✗. */
export function written(
  field: FieldView | undefined,
  value: RecordValue | undefined,
): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'boolean') return value ? '✓' : '✗';
  if (
    typeof value === 'string' &&
    (field?.kind === 'datetime' ||
      field?.name === 'createdAt' ||
      field?.name === 'updatedAt') &&
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(value)
  )
    return `${value.slice(0, 10)} ${value.slice(11, 16)} UTC`;
  return String(value);
}

/** The value `to` gives a field, for `record` of `table` at `now`. */
export function actionValue(
  to: ActionValue,
  record: Readonly<Record<string, RecordValue>>,
  table: TableView,
  now: Date,
  target?: FieldView,
  text: (name: string) => string = (name) =>
    written(
      table.fields.find((field) => field.name === name),
      record[name],
    ),
): RecordValue {
  if ('value' in to) return to.value;
  if ('field' in to) return record[to.field] ?? null;
  if ('now' in to) return now.toISOString();
  if ('record' in to) return record.id ?? null;
  const filled = fillTemplate(to.template, text);
  return target?.kind === 'text' ? filled.slice(0, 255) : filled;
}

/** A record's values as a rule's texts and addresses read them, a linked record's included. */
interface RecordReader {
  /** The value of `name`, or of `link.field`, as a message writes it. */
  readonly text: (name: string) => string;
  /** The value of `name`, or of `link.field`, as it is held. */
  readonly raw: (name: string) => RecordValue;
}

/** The templates of `rule`: its message, and the texts and addresses of its actions. */
function templatesOf(rule: RuleView): string[] {
  const texts: string[] = [];
  if (rule.message) texts.push(rule.message.title, rule.message.body ?? '');
  for (const action of rule.actions ?? []) {
    if (action.type === 'email')
      texts.push(
        action.subject,
        action.body,
        ...action.to.fields.map((name) => `{{${name}}}`),
      );
    else if (action.type === 'set') {
      if ('template' in action.to) texts.push(action.to.template);
    } else
      for (const to of Object.values(action.values))
        if ('template' in to) texts.push(to.template);
  }
  return texts;
}

export class VisualBuilderRuleRunner {
  public constructor(
    private readonly rules: VisualBuilderRules,
    private readonly pages: VisualBuilderPages,
    private readonly directory: () => RecipientDirectory,
    private readonly notify: () => RuleNotifier | undefined,
    private readonly now: () => Date = () => new Date(),
    private readonly records?: () => VisualBuilderRecords,
    private readonly mailer: () => RuleMailer | undefined = () => undefined,
    /** Tells a person a user field came to hold them; absent without the notification plugin. */
    private readonly assigned: () => AssignmentNotifier | undefined = () =>
      undefined,
  ) {}

  /** The values the `set` actions of the rules `change` fires give the record, before it is saved. */
  public async prepare(change: PendingChange): Promise<RecordValues> {
    const rules = (await this.rules.active(change.table.name, change.event))
      .filter((rule) => rule.actions?.some(({ type }) => type === 'set'))
      .sort((a, b) => a.name.localeCompare(b.name));
    if (!rules.length) return {};
    const fields = new Map(
      change.table.fields.map((field) => [field.name, field]),
    );
    const after: Record<string, RecordValue> = { ...change.after };
    const set: Record<string, RecordValue> = {};
    const now = this.now();
    for (const rule of rules) {
      if (!fires(rule, { event: change.event, before: change.before, after }))
        continue;
      const reader = await this.reader(rule, change.table, after);
      for (const action of rule.actions ?? []) {
        const field = fields.get(action.type === 'set' ? action.field : '');
        if (action.type !== 'set' || !field) continue;
        const value = actionValue(
          action.to,
          after,
          change.table,
          now,
          field,
          reader.text,
        );
        after[action.field] = value;
        set[action.field] = value;
      }
    }
    return set;
  }

  /**
   * Adds the records, sends the e-mails and the notifications of every rule `change` fires; answers the names of the
   * rules that added or sent something. An action that fails is logged through `onError` and the others go on.
   */
  public async fire(
    change: RecordChange,
    onError: (rule: string, error: unknown) => void = () => undefined,
  ): Promise<string[]> {
    const record = change.after ?? change.before;
    if (!record) return [];
    const assigned = this.assigned();
    if (assigned)
      await notifyAssignments(
        change,
        this.directory(),
        this.pages,
        assigned,
      ).catch((error: unknown) => onError('assignment', error));
    const done: string[] = [];
    for (const rule of await this.rules.active(
      change.table.name,
      change.event,
    )) {
      if (!fires(rule, change)) continue;
      if (
        await this.act(rule, change.table, record, {
          ...(change.actor ? { actor: change.actor } : {}),
          event: change.event,
          at: this.now(),
          onError,
        })
      )
        done.push(rule.name);
    }
    return done;
  }

  /**
   * Runs every switched-on scheduled rule that has been due since it last ran, once, and records that it ran; answers
   * the names of the rules it ran. A rule that fails is logged through `onError` and the others go on.
   */
  public async runScheduled(
    onError: (rule: string, error: unknown) => void = () => undefined,
  ): Promise<string[]> {
    const now = this.now();
    const ran: string[] = [];
    for (const rule of await this.rules.scheduled()) {
      if (!rule.schedule) continue;
      const since = new Date(rule.lastRunAt ?? rule.updatedAt);
      if (lastDue(rule.schedule, now).getTime() <= since.getTime()) continue;
      await this.rules.ran(rule.name, now);
      try {
        await this.run(rule, onError, now);
        ran.push(rule.name);
      } catch (error) {
        onError(rule.name, error);
      }
    }
    return ran;
  }

  /**
   * Runs the scheduled rule once, now, on every record that meets its conditions, at most `MAX_SCHEDULED_RECORDS`;
   * answers how many records it acted on. Running it by hand does not move its schedule.
   */
  public async run(
    rule: RuleView,
    onError: (rule: string, error: unknown) => void = () => undefined,
    now: Date = this.now(),
  ): Promise<number> {
    if (!rule.schedule || !this.records) return 0;
    const records = this.records();
    const table = await records.table(rule.table);
    const conditions: RecordCondition[] = [
      ...(rule.condition
        ? [
            {
              field: rule.condition.field,
              op: 'eq' as const,
              value: rule.condition.equals,
            },
          ]
        : []),
      ...(rule.schedule.date
        ? dateConditions(table, rule.schedule.date, now, rule.schedule.timezone)
        : []),
    ];
    if (
      (rule.condition &&
        !table.fields.some(({ name }) => name === rule.condition?.field)) ||
      (rule.schedule.date && conditions.length === (rule.condition ? 1 : 0))
    )
      return 0;
    // Every record first, so that records the actions change still count once.
    const found: BuilderRecord[] = [];
    for (let page = 1; found.length < MAX_SCHEDULED_RECORDS; page++) {
      const { records: rows } = await records.list(rule.table, {
        conditions,
        sort: { field: 'id', direction: 'asc' },
        page,
        pageSize: 100,
      });
      found.push(...rows);
      if (rows.length < 100) break;
    }
    const sets = (rule.actions ?? []).filter(
      (action): action is Extract<RuleAction, { type: 'set' }> =>
        action.type === 'set',
    );
    const fields = new Map(table.fields.map((field) => [field.name, field]));
    for (const original of found.slice(0, MAX_SCHEDULED_RECORDS)) {
      let record: BuilderRecord = original;
      if (sets.length) {
        const values: Record<string, RecordValue> = {};
        const after: Record<string, RecordValue> = { ...record };
        const reader = await this.reader(rule, table, record);
        for (const action of sets) {
          const value = actionValue(
            action.to,
            after,
            table,
            now,
            fields.get(action.field),
            reader.text,
          );
          after[action.field] = value;
          values[action.field] = value;
        }
        try {
          record = await records.update(rule.table, record.id, values, {
            automate: false,
            rule: rule.name,
          });
        } catch (error) {
          onError(rule.name, error);
          continue;
        }
      }
      await this.act(rule, table, record, {
        event: 'scheduled',
        at: now,
        onError,
      });
    }
    return Math.min(found.length, MAX_SCHEDULED_RECORDS);
  }

  /**
   * Takes the rule's `create`, `update` and `email` actions and sends its notification, for `record`; answers whether it
   * changed or sent anything.
   */
  private async act(
    rule: RuleView,
    table: TableView,
    record: Readonly<Record<string, RecordValue>>,
    context: {
      readonly actor?: string;
      readonly event: string;
      readonly at: Date;
      readonly onError: (rule: string, error: unknown) => void;
    },
  ): Promise<boolean> {
    const { onError, at } = context;
    const reader = await this.reader(rule, table, record);
    const valueOf = reader.text;
    const key = [
      'visualBuilder',
      rule.name,
      table.name,
      record.id,
      context.event,
      at.getTime(),
    ].join(':');
    const source = {
      type: 'visualBuilder.record',
      referenceId: `${table.name}:${String(record.id)}`,
    };
    let acted = false;
    for (const [index, action] of (rule.actions ?? []).entries()) {
      try {
        if (action.type === 'create' && this.records) {
          const records = this.records();
          const target = await records.table(action.table);
          const targetFields = new Map(
            target.fields.map((field) => [field.name, field]),
          );
          const values: Record<string, RecordValue> = {};
          for (const [name, to] of Object.entries(action.values))
            values[name] = actionValue(
              to,
              record,
              table,
              at,
              targetFields.get(name),
              valueOf,
            );
          await records.create(action.table, values, {
            automate: false,
            rule: rule.name,
          });
          acted = true;
        } else if (action.type === 'update' && this.records) {
          const linked = record[action.via];
          if (typeof linked !== 'number') continue;
          const records = this.records();
          const link = table.fields.find(({ name }) => name === action.via);
          if (link?.kind !== 'link' || !link.target) continue;
          const target = await records.table(link.target);
          const targetFields = new Map(
            target.fields.map((field) => [field.name, field]),
          );
          const values: Record<string, RecordValue> = {};
          for (const [name, to] of Object.entries(action.values))
            values[name] = actionValue(
              to,
              record,
              table,
              at,
              targetFields.get(name),
              valueOf,
            );
          await records.update(link.target, linked, values, {
            automate: false,
            rule: rule.name,
          });
          acted = true;
        } else if (action.type === 'email') {
          const to = addressesOf(action, record, reader.raw);
          if (!to.length) continue;
          const mailer = this.mailer();
          if (!mailer)
            throw new Error(
              'No e-mail channel is configured in the notification settings.',
            );
          await mailer({
            to,
            subject: fillTemplate(action.subject, valueOf).slice(0, 255),
            text: fillTemplate(action.body, valueOf),
            source,
            idempotencyKey: `${key}:email:${index}`,
          });
          acted = true;
        }
      } catch (error) {
        onError(rule.name, error);
      }
    }
    const notify = this.notify();
    if (!rule.message || !notify) return acted;
    const message = rule.message;
    const to = await this.recipients(rule, table.name, context.actor);
    if (!to.length) return acted;
    const target = await this.target(
      rule,
      context.event === 'deleted' || typeof record.id !== 'number'
        ? undefined
        : record.id,
    );
    await notify({
      to,
      data: {
        title: fillTemplate(message.title, valueOf),
        body: message.body ? fillTemplate(message.body, valueOf) : '',
      },
      ...(target ? { target } : {}),
      source,
      idempotencyKey: key,
    });
    return true;
  }

  /**
   * Reads `record` for the rule's texts: its own values, and those of the records its link fields link to that the
   * rule's placeholders name, each read once. A linked record that cannot be read gives no values.
   */
  private async reader(
    rule: RuleView,
    table: TableView,
    record: Readonly<Record<string, RecordValue>>,
  ): Promise<RecordReader> {
    const fields = new Map(table.fields.map((field) => [field.name, field]));
    const linked = new Map<
      string,
      { readonly table: TableView; readonly record: BuilderRecord }
    >();
    const links = new Set(
      templatesOf(rule)
        .flatMap(placeholdersOf)
        .map(placeholderPath)
        .filter(({ linked: name }) => name !== undefined)
        .map(({ field }) => field),
    );
    if (links.size && this.records) {
      const records = this.records();
      for (const name of links) {
        const field = fields.get(name);
        const id = record[name];
        if (field?.kind !== 'link' || !field.target || typeof id !== 'number')
          continue;
        try {
          linked.set(name, {
            table: await records.table(field.target),
            record: await records.get(field.target, id),
          });
        } catch {
          // A record deleted since it was linked gives no values.
        }
      }
    }
    const find = (name: string) => {
      const path = placeholderPath(name);
      if (path.linked === undefined)
        return { field: fields.get(name), value: record[name] ?? null };
      const target = linked.get(path.field);
      return {
        field: target?.table.fields.find(
          ({ name: item }) => item === path.linked,
        ),
        value: target?.record[path.linked] ?? null,
      };
    };
    // A user field is written as the person's name.
    const people = [
      ...new Set(
        templatesOf(rule)
          .flatMap(placeholdersOf)
          .flatMap((name) => {
            const { field, value } = find(name);
            return field?.kind === 'user' && typeof value === 'string' && value
              ? [value]
              : [];
          }),
      ),
    ];
    const names = new Map(
      people.length
        ? (await this.directory().users(people)).map(({ id, title }) => [
            id,
            typeof title === 'string' ? title : id,
          ])
        : [],
    );
    return {
      text: (name) => {
        const { field, value } = find(name);
        return field?.kind === 'user'
          ? typeof value === 'string'
            ? (names.get(value) ?? '')
            : ''
          : written(field, value);
      },
      raw: (name) => find(name).value,
    };
  }

  /** The people the rule names, once each, who may read the table, without the actor. */
  private async recipients(
    rule: RuleView,
    table: string,
    actor: string | undefined,
  ): Promise<string[]> {
    const directory = this.directory();
    const ids = new Set(rule.recipients.users);
    for (const role of rule.recipients.roles)
      for (const id of await directory.membersOf(role)) ids.add(id);
    if (actor) ids.delete(actor);
    const allowed: string[] = [];
    for (const id of ids)
      if (await directory.mayRead(id, table)) allowed.push(id);
    return allowed;
  }

  /**
   * The page the notification opens, when the rule names one that still shows the table: on the record that set the
   * rule off, `record`, unless it was deleted.
   */
  private async target(
    rule: RuleView,
    record: number | undefined,
  ): Promise<{ readonly type: 'route'; readonly path: string } | undefined> {
    if (!rule.page) return undefined;
    const page = await this.pages.get(rule.page).catch(() => undefined);
    if (!page || page.table !== rule.table) return undefined;
    return {
      type: 'route',
      path:
        record === undefined
          ? `${OPEN_PAGES_PATH}/${page.name}`
          : recordPagePath(page.name, record),
    };
  }
}
