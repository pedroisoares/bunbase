import { authenticationToken } from '@nocobase/app-plugin-authentication';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorHandler,
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  dataResponse,
  defineApiRoutes,
  describeRoute,
  emptyResponse,
  listResponse,
  type AppApiRouteContribution,
  type AppRouteContribution,
} from '@nocobase/app-server/router';
import { databaseManagerToken } from '@nocobase/db';
import { Hono, type MiddlewareHandler } from 'hono';

import {
  BUILDER_MANAGE,
  BUILDER_USE,
  VISUAL_BUILDER_NAMESPACE,
  type VisualBuilderMe,
} from '../../shared/access.js';
import { VisualBuilderTables } from '../tables/service.js';
import {
  ChangePreviewSchema,
  ConfirmQuery,
  CreateTableSchema,
  FieldInputSchema,
  FieldParams,
  FieldPatchSchema,
  MeSchema,
  TableChangeSchema,
  TableParams,
  TablePatchSchema,
  TableSummarySchema,
  TableViewSchema,
  TablesMetaSchema,
} from './schemas.js';

const tags = ['VisualBuilder'];

const USE_NOTE =
  'Requires the `use` action of the `visualBuilder.studio` settings item, which no permission set holds by default.';
const MANAGE_NOTE =
  'Requires the `use` and `manage` actions of the `visualBuilder.studio` settings item, which no permission set holds by default.';

/**
 * Every route of the builder: a signed-in person who holds «Visual builder · Use», and for a change to the builder's
 * tables also «Manage tables». The checks run before anything is read, so a person without them learns nothing from
 * the API (403), whatever the client shows. The tables live on the application's default database connection.
 */
export const apiRoutes: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const { container } = app;
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const tables = new VisualBuilderTables(() =>
      container.resolve(databaseManagerToken).connection(),
    );
    const router = new Hono();
    const routes = new Hono<AuthorizationEnv>();

    const mayUse: MiddlewareHandler<AuthorizationEnv> = async (
      context,
      next,
    ) => {
      await context.get('authz').require(BUILDER_USE);
      await next();
    };
    const mayManage: MiddlewareHandler<AuthorizationEnv> = async (
      context,
      next,
    ) => {
      await context.get('authz').require(BUILDER_USE);
      await context.get('authz').require(BUILDER_MANAGE);
      await next();
    };
    const reader = [
      authentication.required(),
      authorization.middleware(),
      mayUse,
    ] as const;
    const manager = [
      authentication.required(),
      authorization.middleware(),
      mayManage,
    ] as const;
    const writeErrors = {
      ...apiErrorResponses,
      400: apiErrorResponse(400),
      404: apiErrorResponse(404),
    };

    routes.onError((error, context) => apiErrorHandler(error, context));

    routes.get(
      '/me',
      ...reader,
      describeRoute({
        tags,
        summary: 'Read what the caller may do in the visual builder',
        operationId: 'visualBuilderGetMe',
        description: `Answers what the signed-in person may do in the visual builder beyond opening it, such as changing its tables. ${USE_NOTE}`,
        responses: { 200: dataResponse(MeSchema), ...apiErrorResponses },
      }),
      async (context) => {
        const data: VisualBuilderMe = {
          manageTables: await context.get('authz').can(BUILDER_MANAGE),
        };
        return context.json({ data });
      },
    );

    routes.post(
      '/previewChange',
      ...manager,
      describeRoute({
        tags,
        summary: 'Preview a change to the builder tables',
        operationId: 'visualBuilderPreviewChange',
        description: `Answers what a change to the builder's tables would do, without doing it: whether it deletes data, how many records a dropped table holds, the SQL and the database builder's warnings. ${MANAGE_NOTE}`,
        responses: {
          200: dataResponse(ChangePreviewSchema),
          ...writeErrors,
          409: apiErrorResponse(409),
        },
      }),
      apiValidator('json', TableChangeSchema),
      async (context) =>
        context.json({ data: await tables.preview(context.req.valid('json')) }),
    );

    routes.get(
      '/tables',
      ...reader,
      describeRoute({
        tags,
        summary: 'List the builder tables',
        operationId: 'visualBuilderListTables',
        description: `Lists the tables the visual builder owns, by title. ${USE_NOTE}`,
        responses: {
          200: listResponse(TableSummarySchema, TablesMetaSchema),
          ...apiErrorResponses,
        },
      }),
      async (context) => {
        const data = await tables.list();
        return context.json({ data, meta: { total: data.length } });
      },
    );

    routes.post(
      '/tables',
      ...manager,
      describeRoute({
        tags,
        summary: 'Create a builder table',
        operationId: 'visualBuilderCreateTable',
        description: `Creates a table with its fields, plus the id, createdAt and updatedAt every builder table has. ${MANAGE_NOTE}`,
        responses: {
          201: dataResponse(TableViewSchema),
          ...apiErrorResponses,
          409: apiErrorResponse(409),
        },
      }),
      apiValidator('json', CreateTableSchema),
      async (context) => {
        const input = context.req.valid('json');
        const data = await tables.apply({ type: 'createTable', ...input });
        return context.json({ data }, 201);
      },
    );

    routes.get(
      '/tables/:table',
      ...reader,
      describeRoute({
        tags,
        summary: 'Read a builder table',
        operationId: 'visualBuilderGetTable',
        description: `Reads a builder table with its fields. ${USE_NOTE}`,
        responses: {
          200: dataResponse(TableViewSchema),
          ...apiErrorResponses,
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', TableParams),
      async (context) =>
        context.json({
          data: await tables.get(context.req.valid('param').table),
        }),
    );

    routes.patch(
      '/tables/:table',
      ...manager,
      describeRoute({
        tags,
        summary: 'Update a builder table',
        operationId: 'visualBuilderUpdateTable',
        description: `Changes a builder table's title or description; its structure is unchanged. ${MANAGE_NOTE}`,
        responses: {
          200: dataResponse(TableViewSchema),
          ...apiErrorResponses,
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', TableParams),
      apiValidator('json', TablePatchSchema),
      async (context) =>
        context.json({
          data: await tables.updateTable(
            context.req.valid('param').table,
            context.req.valid('json'),
          ),
        }),
    );

    routes.delete(
      '/tables/:table',
      ...manager,
      describeRoute({
        tags,
        summary: 'Delete a builder table',
        operationId: 'visualBuilderDeleteTable',
        description: `Drops a builder table and every record in it. Refused with \`CONFIRMATION_REQUIRED\` unless \`confirm\` repeats the table name. ${MANAGE_NOTE}`,
        responses: { 204: emptyResponse(), ...writeErrors },
      }),
      apiValidator('param', TableParams),
      apiValidator('query', ConfirmQuery),
      async (context) => {
        const { table } = context.req.valid('param');
        await tables.apply(
          { type: 'dropTable', table },
          context.req.valid('query').confirm,
        );
        return context.body(null, 204);
      },
    );

    routes.post(
      '/tables/:table/fields',
      ...manager,
      describeRoute({
        tags,
        summary: 'Add a field to a builder table',
        operationId: 'visualBuilderCreateField',
        description: `Adds a field to a builder table. A field added to an existing table is optional, since the table may already hold records. ${MANAGE_NOTE}`,
        responses: {
          201: dataResponse(TableViewSchema),
          ...apiErrorResponses,
          404: apiErrorResponse(404),
          409: apiErrorResponse(409),
        },
      }),
      apiValidator('param', TableParams),
      apiValidator('json', FieldInputSchema),
      async (context) => {
        const data = await tables.apply({
          type: 'addField',
          table: context.req.valid('param').table,
          field: context.req.valid('json'),
        });
        return context.json({ data }, 201);
      },
    );

    routes.patch(
      '/tables/:table/fields/:field',
      ...manager,
      describeRoute({
        tags,
        summary: 'Update a field of a builder table',
        operationId: 'visualBuilderUpdateField',
        description: `Changes a field's title, description or, for a choice field, its choices; choices may be added, never removed. ${MANAGE_NOTE}`,
        responses: { 200: dataResponse(TableViewSchema), ...writeErrors },
      }),
      apiValidator('param', FieldParams),
      apiValidator('json', FieldPatchSchema),
      async (context) => {
        const { table, field } = context.req.valid('param');
        return context.json({
          data: await tables.updateField(
            table,
            field,
            context.req.valid('json'),
          ),
        });
      },
    );

    routes.delete(
      '/tables/:table/fields/:field',
      ...manager,
      describeRoute({
        tags,
        summary: 'Delete a field of a builder table',
        operationId: 'visualBuilderDeleteField',
        description: `Drops a field and its values in every record. Refused with \`CONFIRMATION_REQUIRED\` unless \`confirm\` repeats the field name. ${MANAGE_NOTE}`,
        responses: { 204: emptyResponse(), ...writeErrors },
      }),
      apiValidator('param', FieldParams),
      apiValidator('query', ConfirmQuery),
      async (context) => {
        const { table, field } = context.req.valid('param');
        await tables.apply(
          { type: 'dropField', table, field },
          context.req.valid('query').confirm,
        );
        return context.body(null, 204);
      },
    );

    router.route(`/${VISUAL_BUILDER_NAMESPACE}`, routes);
    return router;
  });

const routes: readonly AppRouteContribution<AppPluginApplication>[] = [
  apiRoutes,
];

export default routes;
