import {
  applyClientRouteComponentOverrides,
  resolveAppClientContributions,
  type AppClientRegisteredRoute,
} from '@nocobase/app-client/plugins';
import { describe, expect, it } from 'vitest';

import plugin from '../../client/plugin.js';
import { BUILDER_USE, VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import { PAGES_PAGE_ID } from '../../shared/pages.js';

function flatten(
  routes: readonly AppClientRegisteredRoute[],
): AppClientRegisteredRoute[] {
  return routes.flatMap((route) => [route, ...flatten(route.children ?? [])]);
}

function pluginRoutes(): AppClientRegisteredRoute[] {
  const registration = plugin();
  return flatten(
    resolveAppClientContributions([
      { packageName: registration.packageName, routes: registration.routes },
    ]).routes,
  ).filter((route) => route.packageName === registration.packageName);
}

describe('visual builder routes', () => {
  it('registers the builder page in System settings with its table and page editors, all behind «Visual builder · Use»', () => {
    const routes = pluginRoutes();
    expect(routes.map(({ name }) => name).sort()).toEqual([
      'builderExternalTable',
      'builderPage',
      'builderPages',
      'builderPublicForm',
      'builderRecordPage',
      'visualBuilder',
      'visualBuilderExternalTable',
      'visualBuilderPage',
      'visualBuilderTable',
    ]);
    const [builder, table, editor] = [
      'visualBuilder',
      'visualBuilderTable',
      'visualBuilderPage',
    ].map((name) => routes.find((route) => route.name === name));
    expect(builder).toMatchObject({
      id: `${VISUAL_BUILDER_PACKAGE}:visualBuilder`,
      path: '/settings/visual-builder',
      auth: 'required',
      authz: BUILDER_USE,
      navigation: { title: 'nav.visualBuilder' },
    });
    expect(table).toMatchObject({
      id: `${VISUAL_BUILDER_PACKAGE}:visualBuilderTable`,
      path: '/settings/visual-builder/tables/:table',
      presentation: { kind: 'child-page' },
    });
    expect(table!.navigation).toBeUndefined();
    expect(editor).toMatchObject({
      id: `${VISUAL_BUILDER_PACKAGE}:visualBuilderPage`,
      path: '/settings/visual-builder/pages/:page',
      authz: BUILDER_USE,
    });
    expect(
      routes.find(({ name }) => name === 'visualBuilderExternalTable'),
    ).toMatchObject({
      id: `${VISUAL_BUILDER_PACKAGE}:visualBuilderExternalTable`,
      path: '/settings/visual-builder/external/:table',
      presentation: { kind: 'child-page' },
      authz: BUILDER_USE,
    });
  });

  it('shows the builder pages in the application menu behind their own page grant', () => {
    const routes = pluginRoutes();
    const [index, page, recordPage] = [
      'builderPages',
      'builderPage',
      'builderRecordPage',
    ].map((name) => routes.find((route) => route.name === name));
    expect(index).toMatchObject({
      id: `${VISUAL_BUILDER_PACKAGE}:builderPages`,
      path: '/pages',
      auth: 'required',
      authz: {
        resource: { type: 'page', id: PAGES_PAGE_ID },
        action: 'access',
      },
      navigation: { title: 'nav.pages' },
    });
    expect(page).toMatchObject({
      id: `${VISUAL_BUILDER_PACKAGE}:builderPage`,
      path: '/pages/:page',
      presentation: { kind: 'child-page' },
      authz: index!.authz,
    });
    expect(recordPage).toMatchObject({
      id: `${VISUAL_BUILDER_PACKAGE}:builderRecordPage`,
      path: '/pages/:page/:record',
      presentation: { kind: 'child-page' },
      authz: index!.authz,
    });
    expect(
      routes.find(({ name }) => name === 'builderExternalTable'),
    ).toMatchObject({
      id: `${VISUAL_BUILDER_PACKAGE}:builderExternalTable`,
      path: '/pages/external/:table',
      presentation: { kind: 'child-page' },
      authz: index!.authz,
    });
  });

  it('opens a public form to anyone, without the application shell', () => {
    expect(
      pluginRoutes().find(({ name }) => name === 'builderPublicForm'),
    ).toMatchObject({
      id: `${VISUAL_BUILDER_PACKAGE}:builderPublicForm`,
      path: '/forms/:form',
      auth: 'optional',
      authz: 'skip',
    });
  });

  it('lets an application replace the page by its route id', async () => {
    const MyBuilder = () => null;
    const routes = applyClientRouteComponentOverrides(
      resolveAppClientContributions([
        { packageName: VISUAL_BUILDER_PACKAGE, routes: plugin().routes },
      ]).routes,
      [
        {
          routeId: `${VISUAL_BUILDER_PACKAGE}:visualBuilder`,
          componentLoader: async () => ({ default: MyBuilder }),
        },
      ],
    );
    const page = flatten(routes).find(({ name }) => name === 'visualBuilder');
    expect((await page!.componentLoader!()).default).toBe(MyBuilder);
  });
});
