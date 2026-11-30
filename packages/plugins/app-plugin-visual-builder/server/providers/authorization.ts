/**
 * Registers the «Visual builder» settings item from `shared/access.ts` with the authorization plugin and lists it in a
 * Visual builder subsection of administration in the permission workspace. Registering an item grants it to nobody:
 * a permission set holds `use` or `manage` only once an administrator ticks it.
 */
import {
  authorizationToken,
  type AppAuthorization,
} from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

import {
  ACCESS_SECTION,
  STUDIO_ACTIONS,
  STUDIO_SETTINGS_ID,
  VISUAL_BUILDER_PACKAGE,
  accessText,
} from '../../shared/access.js';

export function registerVisualBuilderAccess(authz: AppAuthorization): void {
  authz.ui.sections.add({
    name: ACCESS_SECTION,
    title: accessText('section'),
    parent: 'administration',
  });
  authz.settings.add({
    id: STUDIO_SETTINGS_ID,
    title: accessText('settings.studio'),
    actions: STUDIO_ACTIONS.map((name) => ({
      name,
      title: accessText(`actions.${name}`),
    })),
  });
  authz.ui.place(
    { type: 'settings', id: STUDIO_SETTINGS_ID },
    { section: ACCESS_SECTION },
  );
}

export class VisualBuilderAuthorizationProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = `${VISUAL_BUILDER_PACKAGE}/authorization`;

  public override boot(): Promise<void> {
    registerVisualBuilderAccess(this.app.container.resolve(authorizationToken));
    return Promise.resolve();
  }
}
