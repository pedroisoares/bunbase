/**
 * The simple rules of the visual builder: when a record of a builder table is created, changed or deleted, and
 * optionally only when one of its fields holds a value, notify people. A rule sends through the notification plugin
 * as the kind `visualBuilder.rule` (the inbox, and push or email as each person chooses), to the members of the roles
 * it names and the people it names, but only to those who may read the table: a notification shows record values,
 * so it never reaches someone the table is hidden from. The person who made the change is not notified.
 *
 * A change rule with a condition fires when the record comes to meet it («when Status becomes Approved»), not on
 * every later change while it still does.
 *
 * A rule can also act (`RuleAction`): fill fields of the record as part of the change, or add a record to another
 * table once it is saved. A rule notifies, acts, or both.
 */
import {
  CONDITION_FIELD_KINDS,
  NAME_PATTERN,
  type FieldCondition,
  type TableView,
} from './tables.js';

export { CONDITION_FIELD_KINDS };

/** The notification kind every rule sends as. */
export const RULE_KIND = 'visualBuilder.rule';

/** The notification kind that tells a person a user field of a record came to hold them. */
export const ASSIGNMENT_KIND = 'visualBuilder.assignment';

/** When a rule fires: a record is created, changed or deleted, or at the times its schedule names. */
export const RULE_EVENTS = [
  'created',
  'updated',
  'deleted',
  'scheduled',
] as const;

export type RuleEvent = (typeof RULE_EVENTS)[number];

/** The events a change to a record sets off. */
export type RecordEvent = Exclude<RuleEvent, 'scheduled'>;

/** How often a scheduled rule runs. */
export const SCHEDULE_PERIODS = ['hour', 'day', 'week', 'month'] as const;

export type SchedulePeriod = (typeof SCHEDULE_PERIODS)[number];

/** How a scheduled rule compares a date of each record with the moment it runs. */
export const DATE_RELATIONS = ['olderThan', 'within'] as const;

export type DateRelation = (typeof DATE_RELATIONS)[number];

/** The most days a scheduled rule's date condition counts. */
export const MAX_SCHEDULE_DAYS = 365;

/** The most records one run of a scheduled rule acts on. */
export const MAX_SCHEDULED_RECORDS = 500;

/**
 * Which records a scheduled rule acts on by one of their dates: `olderThan` those whose date passed more than `days`
 * days ago («opened more than 2 days ago»; 0 for any date already passed), `within` those whose date falls between now
 * and `days` days from now («due within 3 days»). A date field compares whole days, a date and time field instants.
 */
export interface RuleDateCondition {
  readonly field: string;
  readonly is: DateRelation;
  readonly days: number;
}

/**
 * When a scheduled rule runs, in the time zone it names: every hour at minute `at`'s minutes, every day at `at`
 * (`HH:MM`), every week on `weekday` (0 for Sunday) at `at`, or every month on `day` (1 to 28) at `at`. Each run acts
 * on every record that meets the rule's condition and date condition, at most `MAX_SCHEDULED_RECORDS`.
 */
export interface RuleSchedule {
  readonly every: SchedulePeriod;
  readonly at: string;
  readonly weekday?: number;
  readonly day?: number;
  /** An IANA time zone, such as `America/Sao_Paulo`. */
  readonly timezone: string;
  readonly date?: RuleDateCondition;
}

/** The longest rule name, and the most roles and people a rule notifies. */
export const MAX_RULE_NAME_LENGTH = 40;
export const MAX_RECIPIENTS = 50;

/** The longest notification title and text a rule writes. */
export const MAX_MESSAGE_TITLE_LENGTH = 200;
export const MAX_MESSAGE_BODY_LENGTH = 1000;

/** A field holding a value: text and choices as text, numbers, `true` or `false`, dates as `YYYY-MM-DD`. */
export type RuleCondition = FieldCondition;

export interface RuleRecipients {
  /** Permission set keys: every person the role is assigned to. */
  readonly roles: readonly string[];
  /** User ids. */
  readonly users: readonly string[];
}

/** The most actions one rule takes. */
export const MAX_RULE_ACTIONS = 10;

/** The most addresses an e-mail action writes, and the longest subject and text it sends. */
export const MAX_EMAIL_ADDRESSES = 20;
export const MAX_EMAIL_SUBJECT_LENGTH = 200;
export const MAX_EMAIL_BODY_LENGTH = 5000;

/** Whether `value` reads as one e-mail address. */
export function isEmailAddress(value: string): boolean {
  return (
    /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(value) && value.length <= 254
  );
}

/**
 * Where an action takes a value from:
 *
 * - `value`: a value given here, as the field holds it, or `null` for none;
 * - `template`: text for a text field, with `{{field}}` replaced by the record's values;
 * - `field`: the value of a field of the record that set the rule off, for a field of the same kind;
 * - `now`: the moment the rule fires, for a date and time field;
 * - `record`: the record that set the rule off, for a link field to its table (only when adding a record).
 */
export type ActionValue =
  | { readonly value: string | number | boolean | null }
  | { readonly template: string }
  | { readonly field: string }
  | { readonly now: true }
  | { readonly record: true };

/**
 * What a rule does besides notifying:
 *
 * - `set` fills a field of the record that set it off, as part of the same change, before it is checked and saved:
 *   «when Status becomes Closed, set Closed at to now». Only for records created or changed.
 * - `create` adds a record to a table, once the change is saved: «when Status changes, add a History entry linked to
 *   the ticket». The new record does not set off rules of its own.
 * - `update` changes the record a link field of the record that set it off links to, once the change is saved: «when a
 *   Closing is added, set its Ticket's Status to Closed». The changed record must still meet its table's requirements
 *   and states, and sets off no rules of its own.
 * - `email` sends an e-mail, once the change is saved, to the addresses it names and those the record holds in the
 *   text fields it names («the requester's e-mail»), through the first e-mail channel of the notification plugin.
 *
 * A scheduled rule's `set` actions change each record it acts on, without setting off other rules.
 */
export type RuleAction =
  | {
      readonly type: 'set';
      readonly field: string;
      readonly to: ActionValue;
    }
  | {
      readonly type: 'create';
      readonly table: string;
      readonly values: Readonly<Record<string, ActionValue>>;
    }
  | {
      readonly type: 'update';
      /** The link field of the rule's table whose linked record is changed. */
      readonly via: string;
      /** The fields of the linked record to change, each from a value, a text, a field of the rule's record or now. */
      readonly values: Readonly<Record<string, ActionValue>>;
    }
  | {
      readonly type: 'email';
      /** Addresses written here, and text fields of the record that hold addresses. */
      readonly to: {
        readonly addresses: readonly string[];
        readonly fields: readonly string[];
      };
      /** With `{{field}}` placeholders, as a notification's message. */
      readonly subject: string;
      readonly body: string;
    };

export const RULE_ACTION_TYPES = ['set', 'create', 'update', 'email'] as const;

/** What the notification says. `{{field}}` is replaced by the record's value of that field, `{{id}}` by its id. */
export interface RuleMessage {
  readonly title: string;
  readonly body?: string;
}

export interface RuleInput {
  /** The rule's name, in camel case, which does not change. */
  readonly name: string;
  readonly title: string;
  readonly table: string;
  readonly event: RuleEvent;
  readonly condition?: RuleCondition;
  /** When a scheduled rule runs, and which records it acts on by date; only for the `scheduled` event. */
  readonly schedule?: RuleSchedule;
  /** Whom the rule notifies; empty for a rule without a message. */
  readonly recipients: RuleRecipients;
  /** What the notification says; a rule without one notifies nobody and only acts. */
  readonly message?: RuleMessage;
  /** What the rule does to records; a rule notifies, acts, or both. */
  readonly actions?: readonly RuleAction[];
  /** A builder page of the same table the notification opens, on the record that set the rule off unless it was deleted; without it, the notification opens nothing. */
  readonly page?: string;
  /** Whether the rule fires; a rule can be kept switched off. */
  readonly enabled: boolean;
}

/** A change to a rule: anything but its name. `null` clears the condition, the schedule, the message or the page. */
export interface RulePatch {
  readonly title?: string;
  readonly table?: string;
  readonly event?: RuleEvent;
  readonly condition?: RuleCondition | null;
  readonly schedule?: RuleSchedule | null;
  readonly recipients?: RuleRecipients;
  readonly message?: RuleMessage | null;
  readonly actions?: readonly RuleAction[];
  readonly page?: string | null;
  readonly enabled?: boolean;
}

export interface RuleView extends RuleInput {
  readonly createdAt: string;
  readonly updatedAt: string;
  /** When a scheduled rule last ran on its schedule, or was scheduled from. */
  readonly lastRunAt?: string;
}

/** What running a scheduled rule did: the records it acted on. */
export interface RuleRun {
  readonly records: number;
}

/** Someone a rule may notify, as the builder offers them. */
export interface RecipientOption {
  readonly id: string;
  /** A person's name, or a role's title: text, or a translation key a plugin registered it with. */
  readonly title: string | { readonly key: string; readonly ns: string };
  /** A person's user name or email, or a role's key. */
  readonly detail?: string;
}

/** What `GET /api/visualBuilder/recipients` answers: every role, and the people matching the search or named. */
export interface RecipientOptions {
  readonly roles: readonly RecipientOption[];
  readonly users: readonly RecipientOption[];
}

/** Whether `name` is a valid rule name. */
export function isRuleName(name: string): boolean {
  return NAME_PATTERN.test(name) && name.length <= MAX_RULE_NAME_LENGTH;
}

/** `{{field}}`, or `{{link.field}}` for a field of the record a link field links to. */
const PLACEHOLDER =
  /\{\{\s*([a-zA-Z][a-zA-Z0-9]*(?:\.[a-zA-Z][a-zA-Z0-9]*)?)\s*\}\}/g;

/** The field names `template` refers to, `link.field` for a field of a linked record. */
export function placeholdersOf(template: string): string[] {
  return [...template.matchAll(PLACEHOLDER)].map((match) => match[1] ?? '');
}

/** `template` with each `{{field}}` replaced by `valueOf(field)`, and each `{{link.field}}` by `valueOf('link.field')`. */
export function fillTemplate(
  template: string,
  valueOf: (field: string) => string,
): string {
  return template.replace(PLACEHOLDER, (_, field: string) => valueOf(field));
}

/** A placeholder's parts: the field, or the link field and the field of the record it links to. */
export function placeholderPath(name: string): {
  readonly field: string;
  readonly linked?: string;
} {
  const [field = '', linked] = name.split('.');
  return linked === undefined ? { field } : { field, linked };
}

/**
 * Why `name` names no field of `table` whose value a text can show, nor a field of the record one of its link fields
 * links to, read from `linked`; undefined when it does. `extra` names placeholders that are not fields, such as `today`.
 */
export function placeholderProblem(
  table: TableView,
  name: string,
  linked: (table: string) => TableView | undefined,
  extra: readonly string[] = [],
): string | undefined {
  if (extra.includes(name)) return undefined;
  const path = placeholderPath(name);
  const field = table.fields.find((item) => item.name === path.field);
  if (path.linked === undefined)
    return field && field.kind !== 'attachment'
      ? undefined
      : `The table has no field "${name}" to write in {{${name}}}.`;
  if (field?.kind !== 'link' || !field.target)
    return `The table has no link field "${path.field}" to write {{${name}}}.`;
  const target = linked(field.target);
  return target?.fields.some(
    (item) => item.name === path.linked && item.kind !== 'attachment',
  )
    ? undefined
    : `The table "${field.target}" has no field "${path.linked}" to write in {{${name}}}.`;
}
