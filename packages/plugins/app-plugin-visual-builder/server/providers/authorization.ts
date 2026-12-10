/**
 * Registers the «Visual builder» settings item from `shared/access.ts` with the authorization plugin and lists it in a
 * Visual builder subsection of administration in the permission workspace, the `visualBuilder.table` record type
 * from `shared/data.ts` for the data of each builder table, and the `visualBuilder.field` record type for its
 * restricted fields. Registering grants nothing: a permission set holds an
 * action only once an administrator ticks it.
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
import {
  FIELD_ACTIONS,
  FIELD_RESOURCE_TYPE,
  TABLE_ACTIONS,
  TABLE_RESOURCE_TYPE,
} from '../../shared/data.js';
import {
  EXTERNAL_FIELD_ACTIONS,
  EXTERNAL_FIELD_RESOURCE_TYPE,
  EXTERNAL_TABLE_ACTIONS,
  EXTERNAL_TABLE_RESOURCE_TYPE,
} from '../../shared/external.js';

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
  // The data of each builder table, a record type: a grant names one table, or `*` for every table, those created
  // later included. The role editor edits these grants in its «Builder tables» tab, which the client registers.
  authz.resourceTypes.add({
    type: TABLE_RESOURCE_TYPE,
    actions: TABLE_ACTIONS.map((name) => ({
      name,
      title: accessText(`tableActions.${name}`),
    })),
  });
  // The restricted fields of the builder tables: a grant names one field as `{table}.{field}`. A field that is not
  // restricted follows its table, so these grants matter only once a table's designer restricts a field.
  authz.resourceTypes.add({
    type: FIELD_RESOURCE_TYPE,
    actions: FIELD_ACTIONS.map((name) => ({
      name,
      title: accessText(`fieldActions.${name}`),
    })),
  });
  // The records of the external tables, which are only read: a grant names one external table, or `*` for all.
  authz.resourceTypes.add({
    type: EXTERNAL_TABLE_RESOURCE_TYPE,
    actions: EXTERNAL_TABLE_ACTIONS.map((name) => ({
      name,
      title: accessText(`externalTableActions.${name}`),
    })),
  });
  // The restricted columns of the external tables, `{table}.{field}`.
  authz.resourceTypes.add({
    type: EXTERNAL_FIELD_RESOURCE_TYPE,
    actions: EXTERNAL_FIELD_ACTIONS.map((name) => ({
      name,
      title: accessText(`externalFieldActions.${name}`),
    })),
  });
}

export class VisualBuilderAuthorizationProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = `${VISUAL_BUILDER_PACKAGE}/authorization`;

  public override boot(): Promise<void> {
    registerVisualBuilderAccess(this.app.container.resolve(authorizationToken));
    return Promise.resolve();
  }
}
