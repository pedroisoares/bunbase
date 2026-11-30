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
 * System settings › Data › Visual builder, behind «Visual builder · Use». Its route id is
 * `@nocobase/app-plugin-visual-builder:visualBuilder`, so an application replaces the page with
 * `routeComponentOverrides: { visualBuilder }`.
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
};

const routes: AppClientSystemSettingsRoutesContribution =
  defineSystemSettingsRoutes([
    { ...visualBuilderRoute, parent: SYSTEM_SETTINGS_CATEGORIES.data },
  ]);

export default routes;
