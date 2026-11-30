import { authenticationToken } from '@nocobase/app-plugin-authentication';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorHandler,
  apiErrorResponses,
  dataResponse,
  defineApiRoutes,
  describeRoute,
  type AppApiRouteContribution,
  type AppRouteContribution,
} from '@nocobase/app-server/router';
import { Hono, type MiddlewareHandler } from 'hono';

import {
  BUILDER_MANAGE,
  BUILDER_USE,
  VISUAL_BUILDER_NAMESPACE,
  type VisualBuilderMe,
} from '../../shared/access.js';
import { MeSchema } from './schemas.js';

const tags = ['VisualBuilder'];

/**
 * Every route of the builder: a signed-in person who holds «Visual builder · Use». The check runs before anything is
 * read, so a person without it learns nothing from the API (403), whatever the client shows.
 */
export const apiRoutes: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const { container } = app;
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const router = new Hono();
    const routes = new Hono<AuthorizationEnv>();

    const mayUse: MiddlewareHandler<AuthorizationEnv> = async (
      context,
      next,
    ) => {
      await context.get('authz').require(BUILDER_USE);
      await next();
    };

    routes.onError((error, context) => apiErrorHandler(error, context));

    routes.get(
      '/me',
      authentication.required(),
      authorization.middleware(),
      mayUse,
      describeRoute({
        tags,
        summary: 'Read what the caller may do in the visual builder',
        operationId: 'visualBuilderGetMe',
        description:
          'Answers what the signed-in person may do in the visual builder beyond opening it, such as changing its tables. Requires the `use` action of the `visualBuilder.studio` settings item, which no permission set holds by default.',
        responses: {
          200: dataResponse(MeSchema),
          ...apiErrorResponses,
        },
      }),
      async (context) => {
        const data: VisualBuilderMe = {
          manageTables: await context.get('authz').can(BUILDER_MANAGE),
        };
        return context.json({ data });
      },
    );

    router.route(`/${VISUAL_BUILDER_NAMESPACE}`, routes);
    return router;
  });

const routes: readonly AppRouteContribution<AppPluginApplication>[] = [
  apiRoutes,
];

export default routes;
