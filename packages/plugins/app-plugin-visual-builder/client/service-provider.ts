import type { ClientApplication } from '@nocobase/app-client';
import type { ClientServiceProviderConstructor } from '@nocobase/app-client/plugins';
import { authorizationSettingsToken } from '@nocobase/app-plugin-authorization/client/settings';
import { ServiceProvider } from '@nocobase/service-provider';

import { VISUAL_BUILDER_PACKAGE } from '../shared/access.js';
import { FIELD_RESOURCE_TYPE, TABLE_RESOURCE_TYPE } from '../shared/data.js';
import {
  EXTERNAL_FIELD_RESOURCE_TYPE,
  EXTERNAL_TABLE_RESOURCE_TYPE,
} from '../shared/external.js';

/**
 * Adds «Builder tables» and «External tables» to a role in Roles and permissions: what the role may do with each builder
 * table's records, and which external tables it may read.
 */
export class VisualBuilderRoleTabProvider extends ServiceProvider<ClientApplication> {
  public readonly name: string = `${VISUAL_BUILDER_PACKAGE}/role-tab`;

  public override boot(): Promise<void> {
    // Without the authorization plugin's settings pages there is no role editor to add the tab to.
    if (!this.app.container.has(authorizationSettingsToken))
      return Promise.resolve();
    this.app.container.resolve(authorizationSettingsToken).roleTabs.add({
      key: 'visual-builder-tables',
      title: { key: 'roleTab.title', ns: VISUAL_BUILDER_PACKAGE },
      order: 50,
      resourceTypes: [TABLE_RESOURCE_TYPE, FIELD_RESOURCE_TYPE],
      component: () => import('./components/role-tables-tab.js'),
    });
    this.app.container.resolve(authorizationSettingsToken).roleTabs.add({
      key: 'visual-builder-external-tables',
      title: { key: 'external.roleTab.title', ns: VISUAL_BUILDER_PACKAGE },
      order: 51,
      resourceTypes: [
        EXTERNAL_TABLE_RESOURCE_TYPE,
        EXTERNAL_FIELD_RESOURCE_TYPE,
      ],
      component: () => import('./components/external-role-tab.js'),
    });
    return Promise.resolve();
  }
}

const serviceProviders: readonly ClientServiceProviderConstructor[] = [
  VisualBuilderRoleTabProvider,
];

export default serviceProviders;
