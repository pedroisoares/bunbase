/**
 * The notification kind every rule sends as, `visualBuilder.rule`. A rule's message is written by whoever made the
 * rule and arrives as they wrote it, with the record's values in place, so the kind carries it as it is. It is listed
 * in the notification settings, where each person chooses push and email for it.
 */
import type {
  NotificationI18nText,
  NotificationTemplateRegistry,
} from '@nocobase/app-plugin-notification/server';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import { MENTION_KIND } from '../../shared/comments.js';
import { ASSIGNMENT_KIND, RULE_KIND } from '../../shared/rules.js';

/** Administrator-facing text, translated in the browser from this plugin's client locales. */
function text(key: string, defaultValue: string): NotificationI18nText {
  return { ns: VISUAL_BUILDER_PACKAGE, key: `ruleKind.${key}`, defaultValue };
}

/** Registers the kind; returns what removes it. */
export function registerRuleKind(
  registry: NotificationTemplateRegistry,
): () => void {
  return registry.register({
    id: RULE_KIND,
    contributor: VISUAL_BUILDER_PACKAGE,
    contributorLabel: text('contributor', 'Visual builder'),
    category: text('category', 'Rules'),
    categoryKey: 'visual-builder-rules',
    name: text('name', 'Rule'),
    trigger: text(
      'trigger',
      'A rule of the visual builder fires: a record of its table is created, changed or deleted, and meets its condition.',
    ),
    recipients: text(
      'recipients',
      'The roles and people the rule names who may read the table; never the person who made the change.',
    ),
    businessRule: text(
      'businessRule',
      'Sent once per change. A change rule with a condition fires when the record comes to meet it.',
    ),
    locales: ['en-US'],
    languagePolicy: text(
      'languagePolicy',
      'Worded by whoever made the rule, in the language they wrote it in.',
    ),
    variables: [
      {
        name: 'title',
        description: text(
          'variables.title',
          'The rule’s title, with the record’s values',
        ),
      },
      {
        name: 'body',
        description: text(
          'variables.body',
          'The rule’s text, with the record’s values',
        ),
      },
    ],
    channels: { 'in-app': 'required', 'web-push': 'on', email: 'off' },
    content: ({ data }) => ({
      title: typeof data.title === 'string' ? data.title : '',
      body: typeof data.body === 'string' ? data.body : '',
    }),
    sample: {
      title: 'New loan request: Notebook',
      body: 'Ana asked for a Notebook on 2026-12-02.',
    },
  });
}

/** The wording of an assignment, by language; any other language reads English. */
const ASSIGNMENT_TEXTS: Readonly<
  Record<
    string,
    {
      readonly title: (data: AssignmentData) => string;
      readonly body: (data: AssignmentData) => string;
    }
  >
> = {
  'en-US': {
    title: ({ table, record }) => `${table} ${record} is now yours`,
    body: ({ field, by }) =>
      by ? `${by} put you in «${field}».` : `You were put in «${field}».`,
  },
  'pt-BR': {
    title: ({ table, record }) => `${table} ${record} foi atribuído a você`,
    body: ({ field, by }) =>
      by
        ? `${by} colocou você em «${field}».`
        : `Você foi colocado em «${field}».`,
  },
};

interface AssignmentData {
  readonly table: string;
  readonly field: string;
  readonly record: string;
  readonly by: string;
}

/** Registers the kind that tells a person a user field came to hold them; returns what removes it. */
export function registerAssignmentKind(
  registry: NotificationTemplateRegistry,
): () => void {
  return registry.register({
    id: ASSIGNMENT_KIND,
    contributor: VISUAL_BUILDER_PACKAGE,
    contributorLabel: text('contributor', 'Visual builder'),
    category: text('category', 'Rules'),
    categoryKey: 'visual-builder-rules',
    name: text('assignmentName', 'Record assigned to you'),
    trigger: text(
      'assignmentTrigger',
      'A change puts a person in a user field of a builder table’s record, such as the person a ticket is assigned to.',
    ),
    recipients: text(
      'assignmentRecipients',
      'The person the field comes to hold, if they may read the table; never the person who made the change.',
    ),
    businessRule: text(
      'assignmentBusinessRule',
      'Sent once each time the field comes to hold someone else.',
    ),
    locales: ['en-US', 'pt-BR'],
    languagePolicy: text(
      'assignmentLanguagePolicy',
      'In the person’s language, English or Portuguese; the table and field keep their titles.',
    ),
    variables: [
      { name: 'table', description: text('variables.table', 'The table') },
      { name: 'field', description: text('variables.field', 'The user field') },
      {
        name: 'record',
        description: text('variables.record', 'The record, by number and name'),
      },
      {
        name: 'by',
        description: text('variables.by', 'Who made the change'),
      },
    ],
    channels: { 'in-app': 'required', 'web-push': 'on', email: 'off' },
    content: ({ locale, data }) => {
      const texts = ASSIGNMENT_TEXTS[locale] ?? ASSIGNMENT_TEXTS['en-US'];
      const values: AssignmentData = {
        table: typeof data.table === 'string' ? data.table : '',
        field: typeof data.field === 'string' ? data.field : '',
        record: typeof data.record === 'string' ? data.record : '',
        by: typeof data.by === 'string' ? data.by : '',
      };
      return { title: texts.title(values), body: texts.body(values) };
    },
    sample: {
      table: 'Tickets',
      field: 'Assignee',
      record: '#12 Printer jammed',
      by: 'Ana',
    },
  });
}

interface MentionData {
  readonly table: string;
  readonly record: string;
  readonly by: string;
  readonly excerpt: string;
}

/** The wording of a mention, by language; any other language reads English. */
const MENTION_TEXTS: Readonly<Record<string, (data: MentionData) => string>> = {
  'en-US': ({ table, record, by }) =>
    by
      ? `${by} mentioned you on ${table} ${record}`
      : `You were mentioned on ${table} ${record}`,
  'pt-BR': ({ table, record, by }) =>
    by
      ? `${by} mencionou você em ${table} ${record}`
      : `Você foi mencionado em ${table} ${record}`,
};

/** Registers the kind a mention in a record's comment sends as; returns what removes it. */
export function registerMentionKind(
  registry: NotificationTemplateRegistry,
): () => void {
  return registry.register({
    id: MENTION_KIND,
    contributor: VISUAL_BUILDER_PACKAGE,
    contributorLabel: text('contributor', 'Visual builder'),
    category: text('category', 'Rules'),
    categoryKey: 'visual-builder-rules',
    name: text('mentionName', 'Mentioned in a comment'),
    trigger: text(
      'mentionTrigger',
      'A comment on a record of a builder table mentions a person with @.',
    ),
    recipients: text(
      'mentionRecipients',
      'The people the comment mentions who may read the table; never its author.',
    ),
    businessRule: text(
      'mentionBusinessRule',
      'Sent once per comment, quoting its first 200 characters.',
    ),
    locales: ['en-US', 'pt-BR'],
    languagePolicy: text(
      'mentionLanguagePolicy',
      'In the person’s language, English or Portuguese; the comment is quoted as written.',
    ),
    variables: [
      { name: 'table', description: text('variables.table', 'The table') },
      {
        name: 'record',
        description: text('variables.record', 'The record, by number and name'),
      },
      {
        name: 'by',
        description: text('variables.author', 'The comment’s author'),
      },
      {
        name: 'excerpt',
        description: text('variables.excerpt', 'The comment, as text'),
      },
    ],
    channels: { 'in-app': 'required', 'web-push': 'on', email: 'off' },
    content: ({ locale, data }) => {
      const title = MENTION_TEXTS[locale] ?? MENTION_TEXTS['en-US'];
      const values: MentionData = {
        table: typeof data.table === 'string' ? data.table : '',
        record: typeof data.record === 'string' ? data.record : '',
        by: typeof data.by === 'string' ? data.by : '',
        excerpt: typeof data.excerpt === 'string' ? data.excerpt : '',
      };
      return { title: title(values), body: values.excerpt };
    },
    sample: {
      table: 'Tickets',
      record: '#12 Printer jammed',
      by: 'Ana',
      excerpt: '@Bruno can you check the toner?',
    },
  });
}
