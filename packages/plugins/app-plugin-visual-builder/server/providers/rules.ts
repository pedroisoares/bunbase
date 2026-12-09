/**
 * Lists the rules' notification kind, `visualBuilder.rule`, with the notification plugin when the application has it,
 * and runs the scheduled rules with the scheduler when it has that: one schedule, every five minutes, runs each rule
 * that has been due since it last ran. Without the notification plugin the builder still keeps rules, and they send
 * nothing; without the scheduler, scheduled rules run only by hand.
 */
import { notificationTemplateRegistryToken } from '@nocobase/app-plugin-notification/server';
import { schedulerServiceToken } from '@nocobase/app-plugin-scheduler/server/tokens';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import {
  registerAssignmentKind,
  registerMentionKind,
  registerRuleKind,
} from '../rules/kind.js';
import { visualBuilderServices } from '../services.js';

/** The scheduler target and schedule that run the scheduled rules. */
export const SCHEDULED_RULES_TARGET = 'visualBuilder.scheduledRules';

export class VisualBuilderRulesProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = `${VISUAL_BUILDER_PACKAGE}/rules`;
  private release: (() => void) | undefined;
  private scheduled = false;

  public override boot(): Promise<void> {
    const { container } = this.app;
    if (!this.release && container.has(notificationTemplateRegistryToken)) {
      const registry = container.resolve(notificationTemplateRegistryToken);
      const rules = registerRuleKind(registry);
      const assignments = registerAssignmentKind(registry);
      const mentions = registerMentionKind(registry);
      this.release = () => {
        mentions();
        assignments();
        rules();
      };
    }
    if (!this.scheduled && container.has(schedulerServiceToken)) {
      this.scheduled = true;
      const scheduler = container.resolve(schedulerServiceToken);
      const app = this.app;
      scheduler.registerTarget({
        type: SCHEDULED_RULES_TARGET,
        title: 'Run the visual builder’s scheduled rules',
        validate: () => ({ valid: true }),
        start: async () => {
          const failed: string[] = [];
          const ran = await visualBuilderServices(app).runner.runScheduled(
            (rule, error) => {
              failed.push(rule);
              console.error(
                `Visual builder scheduled rule "${rule}" could not take an action.`,
                error,
              );
            },
          );
          return {
            state: 'completed',
            outcome: 'succeeded',
            result: { ran, failed: [...new Set(failed)] },
          };
        },
      });
      scheduler.defineSchedule({
        key: SCHEDULED_RULES_TARGET,
        title: 'Visual builder scheduled rules',
        description:
          'Runs each scheduled rule of the visual builder that has been due since it last ran, on the records that meet its conditions.',
        schedule: { cron: '*/5 * * * *' },
        target: { type: SCHEDULED_RULES_TARGET, config: {} },
      });
    }
    return Promise.resolve();
  }

  public override shutdown(): Promise<void> {
    this.release?.();
    this.release = undefined;
    return Promise.resolve();
  }
}
