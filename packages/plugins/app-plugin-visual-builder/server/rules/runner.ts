/**
 * Fires the builder's rules when a record of a builder table is created, changed or deleted. A rule fires for a
 * change when it is switched on, watches the table and the event, and the change meets its condition: a change rule
 * with a condition fires when the record comes to meet it (the record before the change did not, the record after it
 * does).
 *
 * Before the change is saved, `prepare()` answers the values the firing rules' `set` actions give the record, in the
 * order of the rules' names, each rule seeing the values the earlier ones set. Once it is saved, `fire()` adds the
 * records the `create` actions describe, which set off no rules of their own, and notifies, through `notify()`, the
 * members of each rule's roles and the people it names who may read the table, never the person who made the change.
 *
 * Firing never fails the change that caused it: the record is already saved, so the routes log what fails here.
 */
import type {
  BuilderRecord,
  RecordValue,
  RecordValues,
} from '../../shared/data.js';
import { OPEN_PAGES_PATH } from '../../shared/pages.js';
import {
  fillTemplate,
  type ActionValue,
  type RuleCondition,
  type RuleEvent,
  type RuleView,
} from '../../shared/rules.js';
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

/** A record change, as the routes saw it. */
export interface RecordChange {
  readonly table: TableView;
  readonly event: RuleEvent;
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
): RecordValue {
  if ('value' in to) return to.value;
  if ('field' in to) return record[to.field] ?? null;
  if ('now' in to) return now.toISOString();
  if ('record' in to) return record.id ?? null;
  const fields = new Map(table.fields.map((field) => [field.name, field]));
  const text = fillTemplate(to.template, (name) =>
    written(fields.get(name), record[name]),
  );
  return target?.kind === 'text' ? text.slice(0, 255) : text;
}

export class VisualBuilderRuleRunner {
  public constructor(
    private readonly rules: VisualBuilderRules,
    private readonly pages: VisualBuilderPages,
    private readonly directory: () => RecipientDirectory,
    private readonly notify: () => RuleNotifier | undefined,
    private readonly now: () => Date = () => new Date(),
    private readonly records?: () => VisualBuilderRecords,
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
      for (const action of rule.actions ?? []) {
        const field = fields.get(action.type === 'set' ? action.field : '');
        if (action.type !== 'set' || !field) continue;
        const value = actionValue(action.to, after, change.table, now, field);
        after[action.field] = value;
        set[action.field] = value;
      }
    }
    return set;
  }

  /**
   * Adds the records and sends the notifications of every rule `change` fires; answers the names of the rules that
   * added or sent something. An action that fails is logged through `onError` and the others go on.
   */
  public async fire(
    change: RecordChange,
    onError: (rule: string, error: unknown) => void = () => undefined,
  ): Promise<string[]> {
    const record = change.after ?? change.before;
    if (!record) return [];
    const notify = this.notify();
    const done: string[] = [];
    for (const rule of await this.rules.active(
      change.table.name,
      change.event,
    )) {
      if (!fires(rule, change)) continue;
      let acted = false;
      for (const action of rule.actions ?? []) {
        if (action.type !== 'create' || !this.records) continue;
        try {
          const records = this.records();
          const target = await records.table(action.table);
          const fields = new Map(
            target.fields.map((field) => [field.name, field]),
          );
          const values: Record<string, RecordValue> = {};
          const now = this.now();
          for (const [name, to] of Object.entries(action.values))
            values[name] = actionValue(
              to,
              record,
              change.table,
              now,
              fields.get(name),
            );
          await records.create(action.table, values, { automate: false });
          acted = true;
        } catch (error) {
          onError(rule.name, error);
        }
      }
      if (!rule.message || !notify) {
        if (acted) done.push(rule.name);
        continue;
      }
      const message = rule.message;
      const to = await this.recipients(rule, change);
      if (!to.length) {
        if (acted) done.push(rule.name);
        continue;
      }
      const fields = new Map(
        change.table.fields.map((field) => [field.name, field]),
      );
      const valueOf = (name: string) => written(fields.get(name), record[name]);
      const target = await this.target(rule);
      await notify({
        to,
        data: {
          title: fillTemplate(message.title, valueOf),
          body: message.body ? fillTemplate(message.body, valueOf) : '',
        },
        ...(target ? { target } : {}),
        source: {
          type: 'visualBuilder.record',
          referenceId: `${change.table.name}:${record.id}`,
        },
        idempotencyKey: [
          'visualBuilder',
          rule.name,
          change.table.name,
          record.id,
          change.event,
          this.now().getTime(),
        ].join(':'),
      });
      done.push(rule.name);
    }
    return done;
  }

  /** The people the rule names, once each, who may read the table, without the actor. */
  private async recipients(
    rule: RuleView,
    change: RecordChange,
  ): Promise<string[]> {
    const directory = this.directory();
    const ids = new Set(rule.recipients.users);
    for (const role of rule.recipients.roles)
      for (const id of await directory.membersOf(role)) ids.add(id);
    if (change.actor) ids.delete(change.actor);
    const allowed: string[] = [];
    for (const id of ids)
      if (await directory.mayRead(id, change.table.name)) allowed.push(id);
    return allowed;
  }

  /** The page the notification opens, when the rule names one that still shows the table. */
  private async target(
    rule: RuleView,
  ): Promise<{ readonly type: 'route'; readonly path: string } | undefined> {
    if (!rule.page) return undefined;
    const page = await this.pages.get(rule.page).catch(() => undefined);
    if (!page || page.table !== rule.table) return undefined;
    return { type: 'route', path: `${OPEN_PAGES_PATH}/${page.name}` };
  }
}
