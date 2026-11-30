import {
  defineSystemSettingsRoutes,
  SYSTEM_SETTINGS_CATEGORIES,
  type AppClientRoutePageDefinition,
  type AppClientSystemSettingsRoutesContribution,
} from '@nocobase/app-client/plugins';
import { Hammer } from 'lucide-react';

import { BUILDER_USE } from '../shared/access.js';

/** Where the visual builder is mounted, below the System settings path. */
export const VISUAL_BUILDER_PATH = '/visual-builder';

/**
 * System settings › Data › Visual builder, behind «Visual builder · Use», with a table opening over it at
 * `tables/:table`. Their route ids are `@nocobase/app-plugin-visual-builder:visualBuilder` and
 * `:visualBuilderTable`, so an application replaces a page with `routeComponentOverrides`.
 */
export const visualBuilderRoute: AppClientRoutePageDefinition = {
  name: 'visualBuilder',
  path: VISUAL_BUILDER_PATH,
  auth: 'required',
  authz: BUILDER_USE,
  navigation: {
    title: 'nav.visualBuilder',
    description: 'nav.visualBuilderDescription',
    icon: Hammer,
    order: 30,
  },
  breadcrumb: { title: 'nav.visualBuilder' },
  componentLoader: () => import('./pages/visual-builder-page.js'),
  children: [
    {
      name: 'visualBuilderTable',
      path: 'tables/:table',
      presentation: { kind: 'child-page' },
      componentLoader: () => import('./pages/table-page.js'),
    },
  ],
};

const routes: AppClientSystemSettingsRoutesContribution =
  defineSystemSettingsRoutes([
    { ...visualBuilderRoute, parent: SYSTEM_SETTINGS_CATEGORIES.data },
  ]);

export default routes;
