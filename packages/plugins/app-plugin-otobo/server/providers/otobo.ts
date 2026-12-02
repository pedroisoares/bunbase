/**
 * Copies the triaged tickets on a schedule. Without a database in the `otobo` configuration it defines no schedule and
 * does nothing, so an application can register the plugin before it has access to OTOBO.
 */
import { schedulerServiceToken } from '@nocobase/app-plugin-scheduler/server/tokens';
import { visualBuilderServices } from '@nocobase/app-plugin-visual-builder/server';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';
import createKnex, { type Knex } from 'knex';

import {
  resolveOtoboConfig,
  type OtoboConfig,
  type ResolvedOtoboConfig,
} from '../config.js';
import { KnexOtoboSource } from '../source.js';
import { OtoboSync } from '../sync.js';
import { otoboServiceToken, type OtoboService } from '../tokens.js';

export const OTOBO_PACKAGE = '@nocobase/app-plugin-otobo';

/** The scheduler target and schedule of the copy. */
export const SYNC_TARGET = 'otobo.sync';

/** A Knex client on OTOBO's database, opened on the first copy; times come back as written, in UTC. */
export function otoboKnex(config: ResolvedOtoboConfig): Knex {
  return createKnex({
    client: 'mysql2',
    connection: { ...config.database, charset: 'utf8mb4', dateStrings: true },
    pool: { min: 0, max: 2 },
  });
}

export class OtoboProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = OTOBO_PACKAGE;
  private knex: Knex | undefined;
  private scheduled = false;

  public override register(): void {
    const app = this.app;
    this.app.container.singleton(otoboServiceToken, (): OtoboService => {
      const config = resolveOtoboConfig(app.config.get<OtoboConfig>('otobo'));
      if (!config)
        return {
          configured: false,
          sync: () =>
            Promise.reject(
              new Error(
                'The OTOBO copy is not configured: set OTOBO_DB_HOST and the rest of the otobo section.',
              ),
            ),
        };
      const { tables, records } = visualBuilderServices(app);
      const locale = app.config.get<{ defaultLocale?: string }>(
        'i18n',
      )?.defaultLocale;
      const sync = new OtoboSync(
        config,
        new KnexOtoboSource(() => (this.knex ??= otoboKnex(config))),
        tables,
        records,
        locale,
      );
      return { configured: true, sync: () => sync.run() };
    });
  }

  public override boot(): Promise<void> {
    const { container } = this.app;
    const config = resolveOtoboConfig(
      this.app.config.get<OtoboConfig>('otobo'),
    );
    if (!config || this.scheduled || !container.has(schedulerServiceToken))
      return Promise.resolve();
    this.scheduled = true;
    const scheduler = container.resolve(schedulerServiceToken);
    scheduler.registerTarget({
      type: SYNC_TARGET,
      title: 'Copy the tickets triaged in OTOBO',
      validate: () => ({ valid: true }),
      start: async () => {
        const result = await container.resolve(otoboServiceToken).sync();
        return {
          state: 'completed',
          outcome: 'succeeded',
          result: { ...result },
        };
      },
    });
    scheduler.defineSchedule({
      key: SYNC_TARGET,
      title: 'OTOBO triage',
      description:
        'Copies the tickets waiting in the OTOBO triage queues into the visual builder table, so that each one can become a ticket of the application.',
      schedule: { cron: config.schedule },
      target: { type: SYNC_TARGET, config: {} },
    });
    return Promise.resolve();
  }

  public override async shutdown(): Promise<void> {
    const knex = this.knex;
    this.knex = undefined;
    await knex?.destroy();
  }
}
