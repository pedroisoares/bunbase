/**
 * Fires the builder's rules after a record of a builder table is created, changed or deleted. Each switched-on rule of
 * the table and event whose condition the change meets notifies, through `notify()`, the members of its roles and the
 * people it names who may read the table, never the person who made the change. A change rule with a condition fires
 * when the record comes to meet it: the record before the change did not, the record after it does.
 *
 * Firing never fails the change that caused it: the record is already saved, so the routes log what fails here.
 */
import type { BuilderRecord, RecordValue } from '../../shared/data.js';
import { OPEN_PAGES_PATH } from '../../shared/pages.js';
import {
  fillTemplate,
  type RuleCondition,
  type RuleEvent,
  type RuleView,
} from '../../shared/rules.js';
import type { FieldView, TableView } from '../../shared/tables.js';
import type { VisualBuilderPages } from '../pages/service.js';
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
  record: BuilderRecord | undefined,
  condition: RuleCondition,
): boolean {
  if (!record || !(condition.field in record)) return false;
  return record[condition.field] === condition.equals;
}

/** Whether `change` fires `rule`. */
export function fires(rule: RuleView, change: RecordChange): boolean {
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

export class VisualBuilderRuleRunner {
  public constructor(
    private readonly rules: VisualBuilderRules,
    private readonly pages: VisualBuilderPages,
    private readonly directory: () => RecipientDirectory,
    private readonly notify: () => RuleNotifier | undefined,
    private readonly now: () => Date = () => new Date(),
  ) {}

  /** Notifies for every rule `change` fires; answers the names of the rules that sent something. */
  public async fire(change: RecordChange): Promise<string[]> {
    const notify = this.notify();
    if (!notify) return [];
    const record = change.after ?? change.before;
    if (!record) return [];
    const sent: string[] = [];
    for (const rule of await this.rules.active(
      change.table.name,
      change.event,
    )) {
      if (!fires(rule, change)) continue;
      const to = await this.recipients(rule, change);
      if (!to.length) continue;
      const fields = new Map(
        change.table.fields.map((field) => [field.name, field]),
      );
      const valueOf = (name: string) => written(fields.get(name), record[name]);
      const target = await this.target(rule);
      await notify({
        to,
        data: {
          title: fillTemplate(rule.message.title, valueOf),
          body: rule.message.body
            ? fillTemplate(rule.message.body, valueOf)
            : '',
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
      sent.push(rule.name);
    }
    return sent;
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
