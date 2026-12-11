import type { AppAuthorization } from '@nocobase/app-plugin-authorization';
import { describe, expect, it, vi } from 'vitest';

import plugin from '../../server/index.js';
import { registerVisualBuilderAccess } from '../../server/providers/authorization.js';
import serviceProviders from '../../server/providers/index.js';
import {
  ACCESS_SECTION,
  STUDIO_SETTINGS_ID,
  VISUAL_BUILDER_PACKAGE,
} from '../../shared/access.js';

describe('the «Visual builder» permission', () => {
  it('registers one settings item with «Use» and «Manage tables» in its own subsection', () => {
    const authz = {
      settings: { add: vi.fn() },
      resourceTypes: { add: vi.fn() },
      ui: { sections: { add: vi.fn() }, place: vi.fn() },
    };

    registerVisualBuilderAccess(authz as unknown as AppAuthorization);

    expect(authz.ui.sections.add).toHaveBeenCalledWith({
      name: ACCESS_SECTION,
      title: { key: 'access.section', ns: VISUAL_BUILDER_PACKAGE },
      parent: 'administration',
    });
    expect(authz.settings.add).toHaveBeenCalledTimes(1);
    expect(authz.settings.add).toHaveBeenCalledWith({
      id: STUDIO_SETTINGS_ID,
      title: { key: 'access.settings.studio', ns: VISUAL_BUILDER_PACKAGE },
      actions: [
        {
          name: 'use',
          title: { key: 'access.actions.use', ns: VISUAL_BUILDER_PACKAGE },
        },
        {
          name: 'manage',
          title: { key: 'access.actions.manage', ns: VISUAL_BUILDER_PACKAGE },
        },
      ],
    });
    expect(authz.ui.place).toHaveBeenCalledWith(
      { type: 'settings', id: STUDIO_SETTINGS_ID },
      { section: ACCESS_SECTION },
    );
    expect(authz.resourceTypes.add).toHaveBeenCalledWith({
      type: 'visualBuilder.table',
      actions: [
        'read',
        'create',
        'update',
        'delete',
        'readOwn',
        'updateOwn',
        'deleteOwn',
      ].map((name) => ({
        name,
        title: {
          key: `access.tableActions.${name}`,
          ns: VISUAL_BUILDER_PACKAGE,
        },
      })),
    });
    expect(authz.resourceTypes.add).toHaveBeenCalledWith({
      type: 'visualBuilder.field',
      actions: ['read', 'update'].map((name) => ({
        name,
        title: {
          key: `access.fieldActions.${name}`,
          ns: VISUAL_BUILDER_PACKAGE,
        },
      })),
    });
    expect(authz.resourceTypes.add).toHaveBeenCalledWith({
      type: 'visualBuilder.externalTable',
      actions: [
        'read',
        'create',
        'update',
        'delete',
        'readOwn',
        'updateOwn',
        'deleteOwn',
      ].map((name) => ({
        name,
        title: {
          key: `access.externalTableActions.${name}`,
          ns: VISUAL_BUILDER_PACKAGE,
        },
      })),
    });
    expect(authz.resourceTypes.add).toHaveBeenCalledWith({
      type: 'visualBuilder.externalField',
      actions: [
        {
          name: 'read',
          title: {
            key: 'access.externalFieldActions.read',
            ns: VISUAL_BUILDER_PACKAGE,
          },
        },
      ],
    });
  });

  it('is a server plugin with its routes and the provider that registers the permission', () => {
    expect(plugin).toMatchObject({
      packageName: VISUAL_BUILDER_PACKAGE,
      serviceProviders,
      routes: expect.any(Array),
    });
    expect(serviceProviders.map((provider) => provider.name)).toEqual([
      'VisualBuilderAuthorizationProvider',
      'VisualBuilderRulesProvider',
      'VisualBuilderFilesProvider',
      'VisualBuilderSecretsProvider',
    ]);
  });
});
