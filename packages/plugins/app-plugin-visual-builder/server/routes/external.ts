/**
 * The routes of the external tables, mounted with the builder's other routes under `/api/visualBuilder`.
 *
 * Choosing and adding tables (`externalConnections/…`, and changing `externalTables`) needs «Visual builder · Use» and
 * «Manage tables»; listing and reading the added tables' definitions needs «Use»; their records (`externalData/…`) need
 * `read` on the table as a `visualBuilder.externalTable` resource, which no permission set holds by default, and writing
 * them `create`, `update` or `delete` as well. Every check runs before anything is read. A write is made only on a table
 * a manager made writable, of a connection listed in `visualBuilder.externalWrites`, and only when the request says the
 * person confirmed it: the builder always asks before it changes another system's database.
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
  EXTERNAL_OWN_ACTIONS,
  EXTERNAL_WRITE_ACTIONS,
  externalFieldAccess,
  externalTableAccess,
  type ExternalDataTableView,
  type ExternalTableView,
  type ExternalWriteAction,
} from '../../shared/external.js';
import type {
  ExternalReadAccess,
  VisualBuilderExternalTables,
} from '../external/service.js';
import type { VisualBuilderExternalSources } from '../external/sources.js';
import {
  ConfirmQuery,
  ExternalChangeSchema,
  ExternalChangesMetaSchema,
  ExternalChangesQuery,
  ExternalConnectionParams,
  ExternalConnectionSchema,
  ExternalDataTableSchema,
  ExternalInspectQuery,
  ExternalRecordParams,
  ExternalRecordSchema,
  ExternalRecordWriteSchema,
  ExternalRecordsMetaSchema,
  ExternalRecordsQuery,
  ExternalRefreshSchema,
  ExternalSourceInputSchema,
  ExternalSourceParams,
  ExternalSourcePatchSchema,
  ExternalSourceSchema,
  ExternalSourcesMetaSchema,
  ExternalTableCheckSchema,
  ExternalTableDraftSchema,
  ExternalTableParams,
  ExternalTablePatchSchema,
  ExternalTableViewSchema,
  ExternalWriteConfirmQuery,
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
const SCHEMA_NOTE = "The external database's structure is never changed.";
const writeNote = (action: ExternalWriteAction) =>
  `Requires \`read\` and \`${action}\` on the table as a \`visualBuilder.externalTable\` resource, which no permission set holds by default, on a table a manager made writable, of a connection listed in \`visualBuilder.externalWrites\` (otherwise 400 \`EXTERNAL_WRITES_DISABLED\`). The person writing must have confirmed it: without that the write is refused with \`CONFIRMATION_REQUIRED\`. Exactly one record changes, in a transaction, and the write is kept in the table's history.`;

function confirmationRequired(): ApiError {
  return new ApiError({
    status: 'FAILED_PRECONDITION',
    reason: 'CONFIRMATION_REQUIRED',
    domain: VISUAL_BUILDER_NAMESPACE,
    message:
      "This write changes another system's database directly; confirm it first, with confirmed set to true.",
  });
}

/** The caller's user id, which the history keeps. */
function actorOf(authz: Authz): string | undefined {
  const principal = authz.identity.principal;
  return principal?.type === 'user' ? principal.id : undefined;
}

/** The checks of the builder's routes, each one middleware: signed in, «Use», «Use» or the role editor, «Manage tables». */
export interface ExternalRouteGuards {
  readonly signedIn: Middleware;
  readonly reader: Middleware;
  readonly lister: Middleware;
  readonly manager: Middleware;
}

/** Finds a user's name and email by their id, for an owner column that names people that way. */
export type ExternalOwnerLookup = (
  userId: string,
) => Promise<
  { readonly username?: string; readonly email?: string } | undefined
>;

/** The caller's value for `table`'s owner column: their id, user name or email, as the column holds people. */
async function selfOf(
  authz: Authz,
  table: ExternalTableView,
  people: ExternalOwnerLookup | undefined,
): Promise<string | undefined> {
  const id = actorOf(authz);
  if (!table.owner || id === undefined) return undefined;
  if (table.owner.by === 'id') return id;
  const person = await people?.(id);
  const value =
    table.owner.by === 'username' ? person?.username : person?.email;
  return value || undefined;
}

/**
 * What the caller may read of `table`: undefined when they may not read it at all. Holding only `readOwn`, they reach
 * the records whose owner column names them.
 */
async function readAccess(
  authz: Authz,
  table: ExternalTableView,
  people?: ExternalOwnerLookup,
): Promise<ExternalReadAccess | undefined> {
  const all = await authz.can(externalTableAccess(table.name));
  if (
    !all &&
    !(await authz.can(
      externalTableAccess(table.name, EXTERNAL_OWN_ACTIONS.read),
    ))
  )
    return undefined;
  const hidden = new Set<string>();
  for (const field of table.fields)
    if (
      field.restricted &&
      !(await authz.can(externalFieldAccess(table.name, field.name)))
    )
      hidden.add(field.name);
  const self = await selfOf(authz, table, people);
  return {
    hidden,
    ...(all ? {} : { owner: self ?? '' }),
    ...(self ? { self } : {}),
  };
}

/** Whether the caller may make `action`, on every record or only on their own. */
async function writeReach(
  authz: Authz,
  table: string,
  action: ExternalWriteAction,
): Promise<'all' | 'own' | undefined> {
  if (await authz.can(externalTableAccess(table, action))) return 'all';
  if (
    action !== 'create' &&
    (await authz.can(externalTableAccess(table, EXTERNAL_OWN_ACTIONS[action])))
  )
    return 'own';
  return undefined;
}

export function externalRoutes(
  external: VisualBuilderExternalTables,
  guards: ExternalRouteGuards,
  sources?: VisualBuilderExternalSources,
  people?: ExternalOwnerLookup,
): Hono<AuthorizationEnv> {
  const routes = new Hono<AuthorizationEnv>();
  routes.onError((error, context) => apiErrorHandler(error, context));
  const { signedIn, reader, lister, manager } = guards;

  /** The caller's access to `name`, refusing with 403 before anything else is read when they hold none. */
  /** The caller's access to write `name` with `action`: they must read it too. */
  const writeAccessOf = async (
    authz: Authz,
    name: string,
    action: ExternalWriteAction,
  ): Promise<{ table: ExternalTableView; access: ExternalReadAccess }> => {
    const { table, access } = await accessOf(authz, name);
    const reach = await writeReach(authz, name, action);
    if (!reach) await authz.require(externalTableAccess(name, action));
    // Writing at the own level reaches the caller's records only, whatever they may read.
    if (reach === 'own' && access.owner === undefined)
      return { table, access: { ...access, owner: access.self ?? '' } };
    return { table, access };
  };

  const accessOf = async (
    authz: Authz,
    name: string,
  ): Promise<{ table: ExternalTableView; access: ExternalReadAccess }> => {
    if (
      !(await authz.can(externalTableAccess(name))) &&
      !(await authz.can(externalTableAccess(name, EXTERNAL_OWN_ACTIONS.read)))
    )
      await authz.require(externalTableAccess(name));
    const table = await external.get(name);
    const access = await readAccess(authz, table, people);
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
    async (context) => {
      await external.ready();
      const data = external.connections();
      return context.json({ data, meta: { total: data.length } });
    },
  );

  if (sources) {
    const SOURCES_NOTE =
      'Registering on screen needs the servers listed in `visualBuilder.externalHosts` and the application secrets configured (otherwise `EXTERNAL_SOURCES_DISABLED`); a server not listed is refused with `EXTERNAL_HOST_NOT_ALLOWED` (403).';
    routes.get(
      '/externalSources',
      manager,
      describeRoute({
        tags,
        summary: 'List the external connections',
        operationId: 'visualBuilderListExternalSources',
        description: `Lists the external connections: those registered on screen with everything but their passwords, and those of the configuration file with their name, dialect and database only. \`meta\` says whether connections may be registered on screen and which servers they may reach. ${MANAGE_NOTE}`,
        responses: {
          200: listResponse(ExternalSourceSchema, ExternalSourcesMetaSchema),
          ...apiErrorResponses,
        },
      }),
      async (context) => {
        await external.ready();
        const screen = await sources.list();
        const names = new Set(screen.map((source) => source.name));
        const configured = external
          .connections()
          .filter(
            (connection) =>
              connection.origin === 'config' && !names.has(connection.name),
          )
          .map((connection) => ({
            name: connection.name,
            origin: 'config' as const,
            dialect: connection.dialect,
            ...(connection.databaseName
              ? { database: connection.databaseName }
              : {}),
            writable: connection.writable,
          }));
        const data = [...configured, ...screen].sort((a, b) =>
          a.name.localeCompare(b.name),
        );
        return context.json({
          data,
          meta: { total: data.length, ...sources.state() },
        });
      },
    );

    routes.post(
      '/externalSources/test',
      manager,
      describeRoute({
        tags,
        summary: 'Test an external connection',
        operationId: 'visualBuilderTestExternalSource',
        description: `Opens a connection from what is sent, lists one table and closes it; nothing is saved. Without a password, the saved password of the connection of that name is used. A database that does not answer is reported with \`EXTERNAL_SOURCE_UNREACHABLE\` and what it said. ${SOURCES_NOTE} ${MANAGE_NOTE}`,
        responses: {
          204: emptyResponse(),
          ...apiErrorResponses,
          400: apiErrorResponse(400),
        },
      }),
      apiValidator('json', ExternalSourceInputSchema),
      async (context) => {
        await sources.test(context.req.valid('json'));
        return context.body(null, 204);
      },
    );

    routes.post(
      '/externalSources',
      manager,
      describeRoute({
        tags,
        summary: 'Register an external connection',
        operationId: 'visualBuilderCreateExternalSource',
        description: `Registers a connection to an external database once it answers, with its password sealed with the application secrets. Its name may not be one the configuration file uses (\`EXTERNAL_SOURCE_EXISTS\`). ${SOURCES_NOTE} ${MANAGE_NOTE}`,
        responses: {
          201: dataResponse(ExternalSourceSchema),
          ...apiErrorResponses,
          400: apiErrorResponse(400),
          409: apiErrorResponse(409),
        },
      }),
      apiValidator('json', ExternalSourceInputSchema),
      async (context) => {
        const data = await sources.create(
          context.req.valid('json'),
          actorOf(context.get('authz')),
        );
        return context.json({ data }, 201);
      },
    );

    routes.patch(
      '/externalSources/:source',
      manager,
      describeRoute({
        tags,
        summary: 'Update an external connection',
        operationId: 'visualBuilderUpdateExternalSource',
        description: `Changes a connection registered on screen; when where it points or how it signs in changes, it must answer first. Without a password the saved one stays. ${SOURCES_NOTE} ${MANAGE_NOTE}`,
        responses: {
          200: dataResponse(ExternalSourceSchema),
          ...apiErrorResponses,
          400: apiErrorResponse(400),
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', ExternalSourceParams),
      apiValidator('json', ExternalSourcePatchSchema),
      async (context) =>
        context.json({
          data: await sources.update(
            context.req.valid('param').source,
            context.req.valid('json'),
            actorOf(context.get('authz')),
          ),
        }),
    );

    routes.delete(
      '/externalSources/:source',
      manager,
      describeRoute({
        tags,
        summary: 'Remove an external connection',
        operationId: 'visualBuilderDeleteExternalSource',
        description: `Forgets a connection registered on screen, with \`confirm\` set to its name, once no external table uses it (\`EXTERNAL_SOURCE_IN_USE\`). The external database is not touched. ${MANAGE_NOTE}`,
        responses: {
          204: emptyResponse(),
          ...apiErrorResponses,
          400: apiErrorResponse(400),
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', ExternalSourceParams),
      apiValidator('query', ConfirmQuery),
      async (context) => {
        const { source } = context.req.valid('param');
        if (context.req.valid('query').confirm !== source)
          throw new ApiError({
            status: 'FAILED_PRECONDITION',
            reason: 'CONFIRMATION_REQUIRED',
            domain: VISUAL_BUILDER_NAMESPACE,
            message: `Repeat the connection's name, "${source}", as confirm.`,
          });
        const using = (await external.list()).filter(
          (table) => table.connection === source,
        );
        if (using.length)
          throw new ApiError({
            status: 'FAILED_PRECONDITION',
            reason: 'EXTERNAL_SOURCE_IN_USE',
            domain: VISUAL_BUILDER_NAMESPACE,
            message: `Remove its external tables first: ${using.map((table) => table.title).join(', ')}.`,
          });
        await sources.remove(source);
        return context.body(null, 204);
      },
    );
  }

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
      description: `Changes an external table's title and description, whether its records may be written, and its columns' titles, descriptions, restriction, visibility and accepted suggestions. Writing is refused with \`EXTERNAL_TABLE_READ_ONLY\` for a view or a table without a primary key, and with \`EXTERNAL_WRITES_DISABLED\` for a connection not listed in \`visualBuilder.externalWrites\`. ${SCHEMA_NOTE} ${MANAGE_NOTE}`,
      responses: {
        200: dataResponse(ExternalTableViewSchema),
        ...apiErrorResponses,
        400: apiErrorResponse(400),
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
        const access = await readAccess(authz, table, people);
        if (access) data.push(await dataTable(authz, external, table, access));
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
      return context.json({
        data: await dataTable(context.get('authz'), external, table, access),
      });
    },
  );

  routes.get(
    '/externalData/:table/records',
    signedIn,
    describeRoute({
      tags,
      summary: 'List the records of an external table',
      operationId: 'visualBuilderListExternalRecords',
      description: `Lists one page of an external table's records, at most 100, ordered by its primary key newest first or by an indexed field that is never empty, and filtered only on the primary key or indexed fields, so that a table of millions of records is read through its indexes. The next page starts at \`meta.nextCursor\`. A read taking longer than 15 seconds is cancelled (504). ${READ_NOTE}`,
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
        (target) => readAccess(authz, target, people),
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
      description: `Reads one record of an external table by its key, the primary key values as a JSON array. ${READ_NOTE}`,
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

  routes.post(
    '/externalData/:table/records',
    signedIn,
    describeRoute({
      tags,
      summary: 'Create a record of an external table',
      operationId: 'visualBuilderCreateExternalRecord',
      description: `Creates one record in the external database, with each value checked against the rules inferred from the table's schema: kind, required fields, length, range, choices and format. Fields the database fills and fields the caller may not read are refused. Answers the record as the database keeps it. A database refusal is answered as \`EXTERNAL_DUPLICATE\` (409), \`EXTERNAL_REFERENCE\` or \`EXTERNAL_WRITE_REJECTED\` (400). ${writeNote('create')}`,
      responses: {
        201: dataResponse(ExternalRecordSchema),
        ...apiErrorResponses,
        400: apiErrorResponse(400),
        404: apiErrorResponse(404),
        409: apiErrorResponse(409),
        503: apiErrorResponse(503),
        504: apiErrorResponse(504),
      },
    }),
    apiValidator('param', ExternalTableParams),
    apiValidator('json', ExternalRecordWriteSchema),
    async (context) => {
      const authz = context.get('authz');
      const name = context.req.valid('param').table;
      const { access } = await writeAccessOf(authz, name, 'create');
      const body = context.req.valid('json');
      if (body.confirmed !== true) throw confirmationRequired();
      const data = await external.create(
        name,
        body.values,
        access,
        actorOf(authz),
      );
      return context.json({ data }, 201);
    },
  );

  routes.patch(
    '/externalData/:table/records/:key',
    signedIn,
    describeRoute({
      tags,
      summary: 'Update a record of an external table',
      operationId: 'visualBuilderUpdateExternalRecord',
      description: `Changes the fields sent on one record of the external database, found by its key, each value checked as on create; its primary key never changes. With \`version\`, the record read is locked and the change refused with \`EXTERNAL_RECORD_CHANGED\` (409) when it changed since. Answers the record as the database keeps it. ${writeNote('update')}`,
      responses: {
        200: dataResponse(ExternalRecordSchema),
        ...apiErrorResponses,
        400: apiErrorResponse(400),
        404: apiErrorResponse(404),
        409: apiErrorResponse(409),
        503: apiErrorResponse(503),
        504: apiErrorResponse(504),
      },
    }),
    apiValidator('param', ExternalRecordParams),
    apiValidator('json', ExternalRecordWriteSchema),
    async (context) => {
      const authz = context.get('authz');
      const { table, key } = context.req.valid('param');
      const { access } = await writeAccessOf(authz, table, 'update');
      const body = context.req.valid('json');
      if (body.confirmed !== true) throw confirmationRequired();
      return context.json({
        data: await external.change(
          table,
          key,
          body.values,
          access,
          actorOf(authz),
          body.version,
        ),
      });
    },
  );

  routes.delete(
    '/externalData/:table/records/:key',
    signedIn,
    describeRoute({
      tags,
      summary: 'Delete a record of an external table',
      operationId: 'visualBuilderDeleteExternalRecord',
      description: `Deletes one record of the external database, found by its key, with \`confirmed=true\`; with \`version\`, refused with \`EXTERNAL_RECORD_CHANGED\` (409) when the record changed since it was read. A record other records link to is refused with \`EXTERNAL_REFERENCE\`. ${writeNote('delete')}`,
      responses: {
        204: emptyResponse(),
        ...apiErrorResponses,
        400: apiErrorResponse(400),
        404: apiErrorResponse(404),
        409: apiErrorResponse(409),
        503: apiErrorResponse(503),
        504: apiErrorResponse(504),
      },
    }),
    apiValidator('param', ExternalRecordParams),
    apiValidator('query', ExternalWriteConfirmQuery),
    async (context) => {
      const authz = context.get('authz');
      const { table, key } = context.req.valid('param');
      const { access } = await writeAccessOf(authz, table, 'delete');
      const query = context.req.valid('query');
      if (query.confirmed !== 'true') throw confirmationRequired();
      await external.destroy(table, key, access, actorOf(authz), query.version);
      return context.body(null, 204);
    },
  );

  routes.get(
    '/externalTables/:table/changes',
    manager,
    describeRoute({
      tags,
      summary: "List an external table's history of writes",
      operationId: 'visualBuilderListExternalChanges',
      description: `Lists the records created, changed and deleted through the builder in an external table, newest first, with who wrote each, when, and the values before and after. The next page starts at \`meta.next\`. ${MANAGE_NOTE}`,
      responses: {
        200: listResponse(ExternalChangeSchema, ExternalChangesMetaSchema),
        ...apiErrorResponses,
        404: apiErrorResponse(404),
      },
    }),
    apiValidator('param', ExternalTableParams),
    apiValidator('query', ExternalChangesQuery),
    async (context) => {
      const { pageSize, before } = context.req.valid('query');
      const page = await external.changes(context.req.valid('param').table, {
        pageSize,
        ...(before !== undefined ? { before } : {}),
      });
      return context.json({
        data: page.changes,
        meta: page.next !== undefined ? { next: page.next } : {},
      });
    },
  );

  return routes;
}

/** What a reader sees of a table: its name, title, the fields they may read and the writes they may make. */
async function dataTable(
  authz: Authz,
  external: VisualBuilderExternalTables,
  table: ExternalTableView,
  access: ExternalReadAccess,
): Promise<ExternalDataTableView> {
  const actions: ExternalWriteAction[] = [];
  if (external.writable(table))
    for (const action of EXTERNAL_WRITE_ACTIONS)
      if (await writeReach(authz, table.name, action)) actions.push(action);
  return {
    name: table.name,
    title: table.title,
    ...(table.description ? { description: table.description } : {}),
    primaryKey: [...table.primaryKey],
    ...(table.readOnlyReason ? { readOnlyReason: table.readOnlyReason } : {}),
    fields: external.readable(table, access),
    actions,
    ...(access.owner !== undefined && table.owner
      ? { ownColumn: table.owner.column }
      : {}),
  };
}

/** What the caller sees of external table `name`: undefined when they may not read it, or it is not registered. */
export async function externalDataView(
  authz: Authz,
  external: VisualBuilderExternalTables,
  name: string,
): Promise<ExternalDataTableView | undefined> {
  if (
    !(await authz.can(externalTableAccess(name))) &&
    !(await authz.can(externalTableAccess(name, EXTERNAL_OWN_ACTIONS.read)))
  )
    return undefined;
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
  return access ? dataTable(authz, external, table, access) : undefined;
}
