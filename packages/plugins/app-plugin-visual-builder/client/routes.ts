import {
  defineAppRoutes,
  defineSystemSettingsRoutes,
  type AppClientAppRoutesContribution,
  SYSTEM_SETTINGS_CATEGORIES,
  type AppClientRoutePageDefinition,
  type AppClientSystemSettingsRoutesContribution,
} from '@nocobase/app-client/plugins';
import { Hammer, LayoutTemplate } from 'lucide-react';

import { BUILDER_USE } from '../shared/access.js';
import { OPEN_PAGES_PATH, PAGES_PAGE_ID } from '../shared/pages.js';
import { PUBLIC_FORMS_PATH } from '../shared/public-forms.js';

/** Where the visual builder is mounted, below the System settings path. */
export const VISUAL_BUILDER_PATH = '/visual-builder';

/**
 * System settings › Data › Visual builder, behind «Visual builder · Use», with a table opening over it at
 * `tables/:table`. Their route ids are `@nocobase/app-plugin-visual-builder:visualBuilder` and
 * `:visualBuilderTable`, and an external table opens at `external/:table` (`:visualBuilderExternalTable`), so an application replaces a page with `routeComponentOverrides`.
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
    {
      name: 'visualBuilderPage',
      path: 'pages/:page',
      presentation: { kind: 'child-page' },
      componentLoader: () => import('./pages/page-editor.js'),
    },
    {
      name: 'visualBuilderExternalTable',
      path: 'external/:table',
      presentation: { kind: 'child-page' },
      componentLoader: () => import('./pages/external-table-page.js'),
    },
  ],
};

export { OPEN_PAGES_PATH };

/**
 * «Pages» in the application's menu, behind the page grant `visual-builder-pages`: the builder's pages a person may
 * open, each at `pages/:page`, and on one record at `pages/:page/:record`. Which pages are listed, and what a person
 * may do on one, follows their grants on the page's table, so the grant opens the menu entry and nothing more. Route
 * ids `:builderPages`, `:builderPage` and `:builderRecordPage`; an external table the person may read opens
 * read-only at `external/:table`, route id `:builderExternalTable`.
 */
export const builderPagesRoute: AppClientRoutePageDefinition = {
  name: 'builderPages',
  path: OPEN_PAGES_PATH,
  auth: 'required',
  authz: { resource: { type: 'page', id: PAGES_PAGE_ID }, action: 'access' },
  navigation: { title: 'nav.pages', icon: LayoutTemplate },
  breadcrumb: { title: 'nav.pages' },
  componentLoader: () => import('./pages/pages-index.js'),
  children: [
    {
      name: 'builderExternalTable',
      path: 'external/:table',
      presentation: { kind: 'child-page' },
      componentLoader: () => import('./pages/external-data-page.js'),
    },
    {
      name: 'builderPage',
      path: ':page',
      presentation: { kind: 'child-page' },
      componentLoader: () => import('./pages/open-page.js'),
    },
    {
      name: 'builderRecordPage',
      path: ':page/:record',
      presentation: { kind: 'child-page' },
      componentLoader: () => import('./pages/open-page.js'),
    },
  ],
};

/**
 * A public form at `forms/:form`, for anyone, signed in or not; a route that does not require signing in has no shell. Route id
 * `:builderPublicForm`.
 */
export const publicFormRoute: AppClientRoutePageDefinition = {
  name: 'builderPublicForm',
  path: `${PUBLIC_FORMS_PATH}/:form`,
  auth: 'optional',
  authz: 'skip',
  componentLoader: () => import('./pages/public-form-page.js'),
};

const settingsRoutes: AppClientSystemSettingsRoutesContribution =
  defineSystemSettingsRoutes([
    { ...visualBuilderRoute, parent: SYSTEM_SETTINGS_CATEGORIES.data },
  ]);

const appRoutes: AppClientAppRoutesContribution = defineAppRoutes([
  builderPagesRoute,
  publicFormRoute,
]);

const routes: readonly [
  AppClientSystemSettingsRoutesContribution,
  AppClientAppRoutesContribution,
] = [settingsRoutes, appRoutes];

export default routes;
