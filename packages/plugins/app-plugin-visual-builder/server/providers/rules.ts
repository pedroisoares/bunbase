/**
 * Lists the rules' notification kind, `visualBuilder.rule`, with the notification plugin when the application has it.
 * Without it the builder still keeps rules, and they send nothing.
 */
import { notificationTemplateRegistryToken } from '@nocobase/app-plugin-notification/server';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import { registerRuleKind } from '../rules/kind.js';

export class VisualBuilderRulesProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = `${VISUAL_BUILDER_PACKAGE}/rules`;
  private release: (() => void) | undefined;

  public override boot(): Promise<void> {
    const { container } = this.app;
    if (!this.release && container.has(notificationTemplateRegistryToken))
      this.release = registerRuleKind(
        container.resolve(notificationTemplateRegistryToken),
      );
    return Promise.resolve();
  }

  public override shutdown(): Promise<void> {
    this.release?.();
    this.release = undefined;
    return Promise.resolve();
  }
}
