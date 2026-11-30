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
import { RULE_KIND } from '../../shared/rules.js';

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
