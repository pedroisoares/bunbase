/**
 * The routes of the external tables, mounted with the builder's other routes under `/api/visualBuilder`.
 *
 * Choosing and adding tables (`externalConnections/…`, and changing `externalTables`) needs «Visual builder · Use» and
 * «Manage tables»; listing and reading the added tables' definitions needs «Use»; their records (`externalData/…`) need
 * `read` on the table as a `visualBuilder.externalTable` resource, which no permission set holds by default. Every
 * check runs before anything is read, and nothing here writes to an external database.
 */
import type { AuthorizationEnv } from '@nocobase/app-plugin-authorization';
import {
  ApiError,
  apiErrorHandler,
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  dataResponse,
  describeRoute,
  emptyResponse,
  listResponse,
} from '@nocobase/app-server/router';
import { Hono, type MiddlewareHandler } from 'hono';

import { VISUAL_BUILDER_NAMESPACE } from '../../shared/access.js';
import {
  externalFieldAccess,
  externalTableAccess,
  type ExternalDataTableView,
  type ExternalTableView,
} from '../../shared/external.js';
import type {
  ExternalReadAccess,
  VisualBuilderExternalTables,
} from '../external/service.js';
import {
  ConfirmQuery,
  ExternalConnectionParams,
  ExternalConnectionSchema,
  ExternalDataTableSchema,
  ExternalInspectQuery,
  ExternalRecordParams,
  ExternalRecordSchema,
  ExternalRecordsMetaSchema,
  ExternalRecordsQuery,
  ExternalRefreshSchema,
  ExternalTableCheckSchema,
  ExternalTableDraftSchema,
  ExternalTableParams,
  ExternalTablePatchSchema,
  ExternalTableViewSchema,
  PhysicalTableOptionSchema,
  PhysicalTablesMetaSchema,
  RegisterExternalTablesSchema,
  TablesMetaSchema,
} from './schemas.js';

type Middleware = MiddlewareHandler<AuthorizationEnv>;
type Authz = AuthorizationEnv['Variables']['authz'];

const tags = ['VisualBuilder'];

const MANAGE_NOTE =
  'Requires the `use` and `manage` actions of the `visualBuilder.studio` settings item, which no permission set holds by default.';
const USE_NOTE =
  'Requires the `use` action of the `visualBuilder.studio` settings item, which no permission set holds by default.';
const LIST_NOTE =
  'Requires the `use` action of the `visualBuilder.studio` settings item, or the `read` action of the `authorization.permission-sets` settings item, so the role editor can list the tables a role may be granted.';
const READ_NOTE =
  'Requires `read` on the table as a `visualBuilder.externalTable` resource (granted for that table or for `*`, every external table), which no permission set holds by default. Restricted columns are read only with `read` on `{table}.{field}` as a `visualBuilder.externalField` resource.';
const READ_ONLY_NOTE =
  'The external database is only read: its records and its structure are never changed.';

/** The checks of the builder's routes, each one middleware: signed in, «Use», «Use» or the role editor, «Manage tables». */
export interface ExternalRouteGuards {
  readonly signedIn: Middleware;
  readonly reader: Middleware;
  readonly lister: Middleware;
  readonly manager: Middleware;
}

/** What the caller may read of `table`: undefined when they may not read it at all. */
async function readAccess(
  authz: Authz,
  table: ExternalTableView,
): Promise<ExternalReadAccess | undefined> {
  if (!(await authz.can(externalTableAccess(table.name)))) return undefined;
  const hidden = new Set<string>();
  for (const field of table.fields)
    if (
      field.restricted &&
      !(await authz.can(externalFieldAccess(table.name, field.name)))
    )
      hidden.add(field.name);
  return { hidden };
}

export function externalRoutes(
  external: VisualBuilderExternalTables,
  guards: ExternalRouteGuards,
): Hono<AuthorizationEnv> {
  const routes = new Hono<AuthorizationEnv>();
  routes.onError((error, context) => apiErrorHandler(error, context));
  const { signedIn, reader, lister, manager } = guards;

  /** The caller's access to `name`, refusing with 403 before anything else is read when they hold none. */
  const accessOf = async (
    authz: Authz,
    name: string,
  ): Promise<{ table: ExternalTableView; access: ExternalReadAccess }> => {
    await authz.require(externalTableAccess(name));
    const table = await external.get(name);
    const access = await readAccess(authz, table);
    if (!access) await authz.require(externalTableAccess(name));
    return { table, access: access ?? { hidden: new Set() } };
  };

  routes.get(
    '/externalConnections',
    manager,
    describeRoute({
      tags,
      summary: 'List the external connections the builder may read',
      operationId: 'visualBuilderListExternalConnections',
      description: `Lists the connections configured with \`schemaManagement: external\` and listed in \`visualBuilder.externalConnections\`, by name, with their dialect and database name; never their host, account or password. Opens no database. ${MANAGE_NOTE}`,
      responses: {
        200: listResponse(ExternalConnectionSchema, TablesMetaSchema),
        ...apiErrorResponses,
      },
    }),
    (context) => {
      const data = external.connections();
      return context.json({ data, meta: { total: data.length } });
    },
  );

  routes.get(
    '/externalConnections/:connection/tables',
    manager,
    describeRoute({
      tags,
      summary: 'List the tables of an external connection',
      operationId: 'visualBuilderListPhysicalTables',
      description: `Lists the tables and views of an external connection, each with the external table already showing it. ${READ_ONLY_NOTE} ${MANAGE_NOTE}`,
      responses: {
        200: listResponse(PhysicalTableOptionSchema, PhysicalTablesMetaSchema),
        ...apiErrorResponses,
        404: apiErrorResponse(404),
        503: apiErrorResponse(503),
      },
    }),
    apiValidator('param', ExternalConnectionParams),
    async (context) => {
      const { connection } = context.req.valid('param');
      const { tables, truncated } = await external.physicalTables(connection);
      return context.json({
        data: tables,
        meta: { total: tables.length, truncated },
      });
    },
  );

  routes.get(
    '/externalConnections/:connection/inspect',
    manager,
    describeRoute({
      tags,
      summary: 'Infer the fields and rules of an external table',
      operationId: 'visualBuilderInspectExternalTable',
      description: `Reads one table's schema and answers the fields and rules inferred from it, before it is added: kinds, required and unique fields, defaults, limits, choices, links and suggestions. ${READ_ONLY_NOTE} ${MANAGE_NOTE}`,
      responses: {
        200: dataResponse(ExternalTableDraftSchema),
        ...apiErrorResponses,
        404: apiErrorResponse(404),
        503: apiErrorResponse(503),
      },
    }),
    apiValidator('param', ExternalConnectionParams),
    apiValidator('query', ExternalInspectQuery),
    async (context) => {
      const { connection } = context.req.valid('param');
      const { schema, table } = context.req.valid('query');
      return context.json({
        data: await external.inspect(connection, schema, table),
      });
    },
  );

  routes.get(
    '/externalTables',
    lister,
    describeRoute({
      tags,
      summary: 'List the external tables',
      operationId: 'visualBuilderListExternalTables',
      description: `Lists the external tables the builder shows, by title. ${LIST_NOTE}`,
      responses: {
        200: listResponse(ExternalTableViewSchema, TablesMetaSchema),
        ...apiErrorResponses,
      },
    }),
    async (context) => {
      const data = await external.list();
      return context.json({ data, meta: { total: data.length } });
    },
  );

  routes.post(
    '/externalTables',
    manager,
    describeRoute({
      tags,
      summary: 'Add tables of an external connection',
      operationId: 'visualBuilderRegisterExternalTables',
      description: `Adds tables of one external connection, each inspected again and shown with the fields and rules inferred from its schema and the choices sent: titles, restricted and hidden columns, and accepted suggestions. A table already added is refused with \`EXTERNAL_TABLE_EXISTS\`. Grants nothing on the records. ${READ_ONLY_NOTE} ${MANAGE_NOTE}`,
      responses: {
        201: listResponse(ExternalTableViewSchema, TablesMetaSchema),
        ...apiErrorResponses,
        404: apiErrorResponse(404),
        409: apiErrorResponse(409),
        503: apiErrorResponse(503),
      },
    }),
    apiValidator('json', RegisterExternalTablesSchema),
    async (context) => {
      const { connection, tables } = context.req.valid('json');
      const data = await external.register(connection, tables);
      return context.json({ data, meta: { total: data.length } }, 201);
    },
  );

  routes.get(
    '/externalTables/:table',
    reader,
    describeRoute({
      tags,
      summary: 'Read an external table',
      operationId: 'visualBuilderGetExternalTable',
      description: `Reads an external table with its fields, and checks whether its schema still matches the one they were inferred from (\`schemaState\`). ${USE_NOTE}`,
      responses: {
        200: dataResponse(ExternalTableCheckSchema),
        ...apiErrorResponses,
        404: apiErrorResponse(404),
      },
    }),
    apiValidator('param', ExternalTableParams),
    async (context) =>
      context.json({
        data: await external.check(context.req.valid('param').table),
      }),
  );

  routes.patch(
    '/externalTables/:table',
    manager,
    describeRoute({
      tags,
      summary: 'Update an external table',
      operationId: 'visualBuilderUpdateExternalTable',
      description: `Changes an external table's title and description, and its columns' titles, descriptions, restriction, visibility and accepted suggestions. ${READ_ONLY_NOTE} ${MANAGE_NOTE}`,
      responses: {
        200: dataResponse(ExternalTableViewSchema),
        ...apiErrorResponses,
        404: apiErrorResponse(404),
      },
    }),
    apiValidator('param', ExternalTableParams),
    apiValidator('json', ExternalTablePatchSchema),
    async (context) =>
      context.json({
        data: await external.update(
          context.req.valid('param').table,
          context.req.valid('json'),
        ),
      }),
  );

  routes.post(
    '/externalTables/:table/refresh',
    manager,
    describeRoute({
      tags,
      summary: 'Infer an external table again from its schema',
      operationId: 'visualBuilderRefreshExternalTable',
      description: `Infers the table's fields again from its current schema, keeping the choices made for the columns it still has, and answers the columns that came and went. ${READ_ONLY_NOTE} ${MANAGE_NOTE}`,
      responses: {
        200: dataResponse(ExternalRefreshSchema),
        ...apiErrorResponses,
        400: apiErrorResponse(400),
        404: apiErrorResponse(404),
        503: apiErrorResponse(503),
      },
    }),
    apiValidator('param', ExternalTableParams),
    async (context) =>
      context.json({
        data: await external.refresh(context.req.valid('param').table),
      }),
  );

  routes.delete(
    '/externalTables/:table',
    manager,
    describeRoute({
      tags,
      summary: 'Stop showing an external table',
      operationId: 'visualBuilderDeleteExternalTable',
      description: `Stops showing an external table, with \`confirm\` set to its name; the table and its records stay in the external database. ${MANAGE_NOTE}`,
      responses: {
        204: emptyResponse(),
        ...apiErrorResponses,
        400: apiErrorResponse(400),
        404: apiErrorResponse(404),
      },
    }),
    apiValidator('param', ExternalTableParams),
    apiValidator('query', ConfirmQuery),
    async (context) => {
      const { table } = context.req.valid('param');
      if (context.req.valid('query').confirm !== table)
        throw new ApiError({
          status: 'FAILED_PRECONDITION',
          reason: 'CONFIRMATION_REQUIRED',
          domain: VISUAL_BUILDER_NAMESPACE,
          message: `Repeat the external table's name, "${table}", as confirm.`,
        });
      await external.remove(table);
      return context.body(null, 204);
    },
  );

  routes.get(
    '/externalData',
    signedIn,
    describeRoute({
      tags,
      summary: 'List the external tables whose records the caller may read',
      operationId: 'visualBuilderListExternalDataTables',
      description:
        'Lists, by title, the external tables on which the signed-in person holds `read` as a `visualBuilder.externalTable` resource. Anyone signed in may ask; the list holds only what they may read.',
      responses: {
        200: listResponse(ExternalDataTableSchema, TablesMetaSchema),
        ...apiErrorResponses,
      },
    }),
    async (context) => {
      const authz = context.get('authz');
      const data = [];
      for (const table of await external.list()) {
        const access = await readAccess(authz, table);
        if (access) data.push(dataTable(external, table, access));
      }
      return context.json({ data, meta: { total: data.length } });
    },
  );

  routes.get(
    '/externalData/:table',
    signedIn,
    describeRoute({
      tags,
      summary: 'Read an external table for its records',
      operationId: 'visualBuilderGetExternalDataTable',
      description: `Reads the fields of an external table the caller may read, without the restricted columns they may not. ${READ_NOTE}`,
      responses: {
        200: dataResponse(ExternalDataTableSchema),
        ...apiErrorResponses,
        404: apiErrorResponse(404),
      },
    }),
    apiValidator('param', ExternalTableParams),
    async (context) => {
      const { table, access } = await accessOf(
        context.get('authz'),
        context.req.valid('param').table,
      );
      return context.json({ data: dataTable(external, table, access) });
    },
  );

  routes.get(
    '/externalData/:table/records',
    signedIn,
    describeRoute({
      tags,
      summary: 'List the records of an external table',
      operationId: 'visualBuilderListExternalRecords',
      description: `Lists one page of an external table's records, at most 100, ordered by its primary key newest first or by an indexed field that is never empty, and filtered only on the primary key or indexed fields, so that a table of millions of records is read through its indexes. The next page starts at \`meta.nextCursor\`. A read taking longer than 15 seconds is cancelled (504). ${READ_ONLY_NOTE} ${READ_NOTE}`,
      responses: {
        200: listResponse(ExternalRecordSchema, ExternalRecordsMetaSchema),
        ...apiErrorResponses,
        404: apiErrorResponse(404),
        503: apiErrorResponse(503),
        504: apiErrorResponse(504),
      },
    }),
    apiValidator('param', ExternalTableParams),
    apiValidator('query', ExternalRecordsQuery),
    async (context) => {
      const authz = context.get('authz');
      const { table, access } = await accessOf(
        authz,
        context.req.valid('param').table,
      );
      const query = context.req.valid('query');
      const sort = query.sort;
      const page = await external.records(
        table.name,
        {
          pageSize: query.pageSize,
          ...(query.cursor ? { cursor: query.cursor } : {}),
          ...(sort
            ? sort.startsWith('-')
              ? { sort: sort.slice(1), direction: 'desc' as const }
              : { sort, direction: 'asc' as const }
            : {}),
          ...(query.filter ? { conditions: query.filter } : {}),
        },
        access,
        (target) => readAccess(authz, target),
      );
      return context.json({
        data: page.records,
        meta: {
          ...(page.nextCursor ? { nextCursor: page.nextCursor } : {}),
          labels: page.labels,
        },
      });
    },
  );

  routes.get(
    '/externalData/:table/records/:key',
    signedIn,
    describeRoute({
      tags,
      summary: 'Read a record of an external table',
      operationId: 'visualBuilderGetExternalRecord',
      description: `Reads one record of an external table by its key, the primary key values as a JSON array. ${READ_ONLY_NOTE} ${READ_NOTE}`,
      responses: {
        200: dataResponse(ExternalRecordSchema),
        ...apiErrorResponses,
        404: apiErrorResponse(404),
        503: apiErrorResponse(503),
        504: apiErrorResponse(504),
      },
    }),
    apiValidator('param', ExternalRecordParams),
    async (context) => {
      const { table, key } = context.req.valid('param');
      const { access } = await accessOf(context.get('authz'), table);
      return context.json({ data: await external.record(table, key, access) });
    },
  );

  return routes;
}

/** What a reader sees of a table: its name, title and the fields they may read. */
function dataTable(
  external: VisualBuilderExternalTables,
  table: ExternalTableView,
  access: ExternalReadAccess,
): ExternalDataTableView {
  return {
    name: table.name,
    title: table.title,
    ...(table.description ? { description: table.description } : {}),
    primaryKey: [...table.primaryKey],
    ...(table.readOnlyReason ? { readOnlyReason: table.readOnlyReason } : {}),
    fields: external.readable(table, access),
  };
}

/** What the caller sees of external table `name`: undefined when they may not read it, or it is not registered. */
export async function externalDataView(
  authz: Authz,
  external: VisualBuilderExternalTables,
  name: string,
): Promise<ExternalDataTableView | undefined> {
  if (!(await authz.can(externalTableAccess(name)))) return undefined;
  let table: ExternalTableView;
  try {
    table = await external.get(name);
  } catch (error) {
    if (
      error instanceof ApiError &&
      error.reason === 'EXTERNAL_TABLE_NOT_FOUND'
    )
      return undefined;
    throw error;
  }
  const access = await readAccess(authz, table);
  return access ? dataTable(external, table, access) : undefined;
}
