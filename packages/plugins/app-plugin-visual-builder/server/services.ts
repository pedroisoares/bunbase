/**
 * The builder's services for one application, made once and shared by its routes and its scheduled rules: every one
 * reads the application's default database connection, and the rules notify and send e-mail through the notification
 * plugin when the application has it.
 */
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import { notificationServiceToken } from '@nocobase/app-plugin-notification/server';
import { userManagementServiceToken } from '@nocobase/app-plugin-users/server/tokens';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { secretsServiceToken } from '@nocobase/app-server/secrets';
import {
  databaseManagerToken,
  type DatabaseDriverRegistration,
} from '@nocobase/db';

import { MENTION_KIND } from '../shared/comments.js';
import { ASSIGNMENT_KIND, RULE_KIND } from '../shared/rules.js';
import type { AssignmentNotifier } from './rules/assignments.js';
import { VisualBuilderDocuments } from './documents/service.js';
import {
  VisualBuilderExternalTables,
  type ExternalTablesConfig,
} from './external/service.js';
import { createExternalSourceConnector } from './external/connector.js';
import {
  EXTERNAL_SOURCE_SECRET_PURPOSE,
  VisualBuilderExternalSources,
} from './external/sources.js';
import { VisualBuilderPages } from './pages/service.js';
import type { VisualBuilderConfig } from './tables/rename.js';
import { VisualBuilderWebhooks } from './webhooks/service.js';
import { VisualBuilderPublicForms } from './public-forms/service.js';
import { createRecipientDirectory } from './rules/directory.js';
import {
  VisualBuilderRuleRunner,
  type RuleMailer,
  type RuleNotifier,
} from './rules/runner.js';
import { VisualBuilderRules } from './rules/service.js';
import {
  VisualBuilderRecords,
  type PeopleLookup,
  type RecordAutomation,
} from './tables/records.js';
import { VisualBuilderTables } from './tables/service.js';
import { VisualBuilderTemplates } from './templates/service.js';
import {
  VisualBuilderComments,
  type MentionNotifier,
} from './tables/comments.js';

export interface VisualBuilderServices {
  readonly tables: VisualBuilderTables;
  readonly records: VisualBuilderRecords;
  readonly pages: VisualBuilderPages;
  readonly rules: VisualBuilderRules;
  readonly runner: VisualBuilderRuleRunner;
  readonly documents: VisualBuilderDocuments;
  readonly webhooks: VisualBuilderWebhooks;
  readonly comments: VisualBuilderComments;
  readonly publicForms: VisualBuilderPublicForms;
  readonly templates: VisualBuilderTemplates;
  readonly external: VisualBuilderExternalTables;
  readonly sources: VisualBuilderExternalSources;
}

/** The channel types that deliver e-mail. */
const EMAIL_CHANNEL_TYPES = new Set(['email', 'smtp', 'resend']);

/** The first switched-on e-mail channel of the notification configuration, which rules send their e-mail through. */
export function emailChannelOf(config: unknown): string | undefined {
  const channels =
    config && typeof config === 'object' && 'channels' in config
      ? (config as { channels?: unknown }).channels
      : undefined;
  if (!channels || typeof channels !== 'object') return undefined;
  for (const [name, channel] of Object.entries(channels)) {
    if (!channel || typeof channel !== 'object') continue;
    const { type, provider, enabled } = channel as Record<string, unknown>;
    if (enabled === false) continue;
    if (EMAIL_CHANNEL_TYPES.has(String(type ?? provider))) return name;
  }
  return undefined;
}

const made = new WeakMap<AppPluginApplication, VisualBuilderServices>();

export function visualBuilderServices(
  app: AppPluginApplication,
): VisualBuilderServices {
  const found = made.get(app);
  if (found) return found;
  const { container } = app;
  const connection = () => container.resolve(databaseManagerToken).connection();
  const tables = new VisualBuilderTables(connection);
  const records: VisualBuilderRecords = new VisualBuilderRecords(
    tables,
    connection,
    (): RecordAutomation => (change) => runner.prepare(change),
    (): PeopleLookup | undefined =>
      container.has(userManagementServiceToken)
        ? {
            existing: async (ids) =>
              new Set((await directory().users(ids)).map(({ id }) => id)),
          }
        : undefined,
  );
  const pages = new VisualBuilderPages(tables, connection, () =>
    external.list(),
  );
  const directory = () =>
    createRecipientDirectory(
      container.resolve(authorizationToken),
      container.has(userManagementServiceToken)
        ? container.resolve(userManagementServiceToken)
        : undefined,
    );
  const rules = new VisualBuilderRules(tables, pages, directory, connection);
  const notifier = (): RuleNotifier | undefined => {
    if (!container.has(notificationServiceToken)) return undefined;
    const service = container.resolve(notificationServiceToken);
    return async (notification) => {
      await service.notify(RULE_KIND, notification);
    };
  };
  const mailer = (): RuleMailer | undefined => {
    if (!container.has(notificationServiceToken)) return undefined;
    const channel = emailChannelOf(app.config.get<unknown>('notification'));
    if (!channel) return undefined;
    const service = container.resolve(notificationServiceToken);
    return async (mail) => {
      await service.send({
        idempotencyKey: mail.idempotencyKey,
        source: mail.source,
        messages: {
          [channel]: {
            to: [...mail.to],
            subject: mail.subject,
            text: mail.text,
          },
        },
      });
    };
  };
  const runner: VisualBuilderRuleRunner = new VisualBuilderRuleRunner(
    rules,
    pages,
    directory,
    notifier,
    () => new Date(),
    () => records,
    mailer,
    (): AssignmentNotifier | undefined => {
      if (!container.has(notificationServiceToken)) return undefined;
      const service = container.resolve(notificationServiceToken);
      return async (notification) => {
        await service.notify(ASSIGNMENT_KIND, notification);
      };
    },
  );
  const documents = new VisualBuilderDocuments(tables, connection);
  const comments = new VisualBuilderComments(
    connection,
    directory,
    pages,
    (): MentionNotifier | undefined => {
      if (!container.has(notificationServiceToken)) return undefined;
      const service = container.resolve(notificationServiceToken);
      return async (notification) => {
        await service.notify(MENTION_KIND, notification);
      };
    },
  );
  const publicForms = new VisualBuilderPublicForms(
    tables,
    connection,
    () => records,
  );
  const webhooks = new VisualBuilderWebhooks(
    tables,
    connection,
    () => app.config.get<VisualBuilderConfig>('visualBuilder')?.webhooks ?? {},
  );
  const templates = new VisualBuilderTemplates(tables, connection);
  const builderConfig = () =>
    app.config.get<VisualBuilderConfig>('visualBuilder');
  const configured = () =>
    app.config.get<ExternalTablesConfig['connections']>(
      'database.connections',
    ) ?? {};
  const sources = new VisualBuilderExternalSources(
    connection,
    () => {
      if (!container.has(secretsServiceToken)) return undefined;
      const secrets = container.resolve(secretsServiceToken);
      return {
        get ready() {
          return secrets.ready;
        },
        seal: (plaintext, aad) =>
          secrets.seal(plaintext, {
            purpose: EXTERNAL_SOURCE_SECRET_PURPOSE,
            aad,
          }),
        open: (sealed, aad) =>
          secrets.open(sealed, {
            purpose: EXTERNAL_SOURCE_SECRET_PURPOSE,
            aad,
          }),
      };
    },
    () => ({
      hosts: builderConfig()?.externalHosts ?? [],
      reserved: Object.keys(configured()),
    }),
    createExternalSourceConnector(() =>
      app.config.get<Record<string, DatabaseDriverRegistration>>(
        'database.drivers',
      ),
    ),
  );
  const external = new VisualBuilderExternalTables(
    connection,
    (name) =>
      Object.hasOwn(configured(), name)
        ? container.resolve(databaseManagerToken).connection(name)
        : sources.connection(name),
    (): ExternalTablesConfig => ({
      connections:
        app.config.get<ExternalTablesConfig['connections']>(
          'database.connections',
        ) ?? {},
      allowed:
        app.config.get<VisualBuilderConfig>('visualBuilder')
          ?.externalConnections ?? [],
      writable:
        app.config.get<VisualBuilderConfig>('visualBuilder')?.externalWrites ??
        [],
      sources: sources.sources(),
    }),
    undefined,
    () => sources.refresh(),
  );
  const services = {
    external,
    sources,
    templates,
    tables,
    records,
    pages,
    rules,
    runner,
    documents,
    comments,
    webhooks,
    publicForms,
  };
  made.set(app, services);
  return services;
}
