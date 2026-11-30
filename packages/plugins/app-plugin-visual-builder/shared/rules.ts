/**
 * The simple rules of the visual builder: when a record of a builder table is created, changed or deleted, and
 * optionally only when one of its fields holds a value, notify people. A rule sends through the notification plugin
 * as the kind `visualBuilder.rule` (the inbox, and push or email as each person chooses), to the members of the roles
 * it names and the people it names, but only to those who may read the table: a notification shows record values,
 * so it never reaches someone the table is hidden from. The person who made the change is not notified.
 *
 * A change rule with a condition fires when the record comes to meet it («when Status becomes Approved»), not on
 * every later change while it still does.
 */
import { NAME_PATTERN } from './tables.js';

/** The notification kind every rule sends as. */
export const RULE_KIND = 'visualBuilder.rule';

export const RULE_EVENTS = ['created', 'updated', 'deleted'] as const;

export type RuleEvent = (typeof RULE_EVENTS)[number];

/** The longest rule name, and the most roles and people a rule notifies. */
export const MAX_RULE_NAME_LENGTH = 40;
export const MAX_RECIPIENTS = 50;

/** The longest notification title and text a rule writes. */
export const MAX_MESSAGE_TITLE_LENGTH = 200;
export const MAX_MESSAGE_BODY_LENGTH = 1000;

/** The field kinds a condition may compare: an instant or a long text is never meant to be matched exactly. */
export const CONDITION_FIELD_KINDS: readonly string[] = [
  'text',
  'choice',
  'integer',
  'decimal',
  'boolean',
  'date',
];

/** A field holding a value: text and choices as text, numbers, `true` or `false`, dates as `YYYY-MM-DD`. */
export interface RuleCondition {
  readonly field: string;
  readonly equals: string | number | boolean;
}

export interface RuleRecipients {
  /** Permission set keys: every person the role is assigned to. */
  readonly roles: readonly string[];
  /** User ids. */
  readonly users: readonly string[];
}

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
  readonly recipients: RuleRecipients;
  readonly message: RuleMessage;
  /** A builder page of the same table the notification opens; without it, the notification opens nothing. */
  readonly page?: string;
  /** Whether the rule fires; a rule can be kept switched off. */
  readonly enabled: boolean;
}

/** A change to a rule: anything but its name. `null` clears the condition or the page. */
export interface RulePatch {
  readonly title?: string;
  readonly table?: string;
  readonly event?: RuleEvent;
  readonly condition?: RuleCondition | null;
  readonly recipients?: RuleRecipients;
  readonly message?: RuleMessage;
  readonly page?: string | null;
  readonly enabled?: boolean;
}

export interface RuleView extends RuleInput {
  readonly createdAt: string;
  readonly updatedAt: string;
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

const PLACEHOLDER = /\{\{\s*([a-zA-Z][a-zA-Z0-9]*)\s*\}\}/g;

/** The field names `template` refers to. */
export function placeholdersOf(template: string): string[] {
  return [...template.matchAll(PLACEHOLDER)].map((match) => match[1] ?? '');
}

/** `template` with each `{{field}}` replaced by `valueOf(field)`. */
export function fillTemplate(
  template: string,
  valueOf: (field: string) => string,
): string {
  return template.replace(PLACEHOLDER, (_, field: string) => valueOf(field));
}
