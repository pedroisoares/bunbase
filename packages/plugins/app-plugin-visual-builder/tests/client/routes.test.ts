import {
  applyClientRouteComponentOverrides,
  resolveAppClientContributions,
  type AppClientRegisteredRoute,
} from '@nocobase/app-client/plugins';
import { describe, expect, it } from 'vitest';

import plugin from '../../client/plugin.js';
import { BUILDER_USE, VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';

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
  it('registers the builder page in System settings and its table page, both behind «Visual builder · Use»', () => {
    const routes = pluginRoutes();
    expect(routes).toHaveLength(2);
    expect(routes[0]).toMatchObject({
      id: `${VISUAL_BUILDER_PACKAGE}:visualBuilder`,
      path: '/settings/visual-builder',
      auth: 'required',
      authz: BUILDER_USE,
      navigation: { title: 'nav.visualBuilder' },
    });
    expect(routes[1]).toMatchObject({
      id: `${VISUAL_BUILDER_PACKAGE}:visualBuilderTable`,
      path: '/settings/visual-builder/tables/:table',
      presentation: { kind: 'child-page' },
    });
    expect(routes[1]!.navigation).toBeUndefined();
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
