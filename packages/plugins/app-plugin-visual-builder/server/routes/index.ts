import { authenticationToken } from '@nocobase/app-plugin-authentication';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization';
import {
  DEFAULT_FILE_UPLOAD_LIMIT,
  assertFileUploadSize,
  fileTooLarge,
  limitBytes,
  serverFileRepositoryManagerToken,
  type DriveUploadLimit,
} from '@nocobase/app-plugin-file/server';
import { userManagementServiceToken } from '@nocobase/app-plugin-users/server/tokens';
import { driveManagerToken } from '@nocobase/app-server/drive';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  ApiError,
  apiErrorHandler,
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  dataResponse,
  defineApiRoutes,
  describeRoute,
  emptyResponse,
  getClientAddress,
  listResponse,
  type AppApiRouteContribution,
  type AppRouteContribution,
} from '@nocobase/app-server/router';
import { databaseManagerToken } from '@nocobase/db';
import { Hono, type Context, type MiddlewareHandler } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { every } from 'hono/combine';

import {
  BUILDER_MANAGE,
  BUILDER_USE,
  VISUAL_BUILDER_NAMESPACE,
  type VisualBuilderMe,
} from '../../shared/access.js';
import {
  MAX_EXPORT_ROWS,
  MAX_IMPORT_BYTES,
  MAX_IMPORT_ROWS,
  MAX_LINK_OPTIONS,
  MAX_BATCH_UPDATE,
  MAX_CHANGES_PAGE_SIZE,
  MAX_TRASH_ENTRIES,
  MAX_TRASH_PAGE_SIZE,
  OWN_ACTIONS,
  fieldAccess,
  tableAccess,
  type BatchUpdateFailure,
  type BuilderRecord,
  type DataTableView,
  type RecordAction,
  type RecordChangeView,
  type RecordCondition,
  type RecordLabels,
  type RecordReach,
  type TrashEntry,
} from '../../shared/data.js';
import { KEPT_DELIVERIES } from '../../shared/webhooks.js';
import type { ExternalDataTableView } from '../../shared/external.js';
import type { OpenPageView } from '../../shared/pages.js';
import { MAX_SUBMISSION_BYTES } from '../../shared/public-forms.js';
import { USER_ME } from '../../shared/tables.js';
import {
  MAX_COMMENTS_PAGE_SIZE,
  type CommentView,
} from '../../shared/comments.js';
import type { StoredComment } from '../tables/comments.js';
import {
  MAX_SCHEDULED_RECORDS,
  type RecipientOptions,
} from '../../shared/rules.js';
import { generateExport } from '../export/generator.js';
import { externalDataView, externalRoutes } from './external.js';
import { visualBuilderServices } from '../services.js';
import {
  RECIPIENT_SEARCH_LIMIT,
  createRecipientDirectory,
} from '../rules/directory.js';
import type { RecordChange } from '../rules/runner.js';
import { VisualBuilderFiles, contentHeaders } from '../tables/files.js';
import {
  csvColumns,
  csvFileName,
  csvHeader,
  csvLines,
} from '../tables/csv-export.js';
import { VisualBuilderImport } from '../tables/import.js';
import { currentValues } from '../templates/service.js';
import {
  fieldRenameEnabled,
  renameField,
  type VisualBuilderConfig,
} from '../tables/rename.js';
import { visibleTable, type RecordAccess } from '../tables/records.js';
import {
  BatchUpdateRequestSchema,
  BatchUpdateResultSchema,
  BuilderRecordSchema,
  ChangePreviewSchema,
  ChangesMetaSchema,
  ChangesQuery,
  TrashEntrySchema,
  TrashQuery,
  TemplateInputSchema,
  TemplateParams,
  TemplatePatchSchema,
  TemplateViewSchema,
  TemplatesQuery,
  DocumentInputSchema,
  DocumentParams,
  DocumentPatchSchema,
  DocumentViewSchema,
  DocumentsQuery,
  RecordChangeSchema,
  DataTableSummarySchema,
  DataTableViewSchema,
  RecordParams,
  CommentParams,
  CommentSchema,
  CommentInputSchema,
  CommentsQuery,
  RecordFieldParams,
  RecordFileParams,
  RecordFileSchema,
  FileContentQuery,
  ImportRequestSchema,
  ImportResultSchema,
  EmptyTablePreviewSchema,
  EmptyTableRequest,
  EmptyTableResultSchema,
  singleFileBody,
  RecordValuesSchema,
  RecordsMetaSchema,
  RecordLabelsSchema,
  LinkOptionSchema,
  OptionsQuery,
  PeopleQuery,
  PersonOptionSchema,
  OptionsMetaSchema,
  RecordsQuery,
  RecordTotalsSchema,
  TotalsQuery,
  PointsQuery,
  ChartPointsSchema,
  ExportRecordsQuery,
  ConfirmQuery,
  CreateTableSchema,
  ExportRequestSchema,
  ExportResultSchema,
  FieldInputSchema,
  FieldParams,
  FieldPatchSchema,
  FieldRenameRequest,
  FieldRenameResultSchema,
  MeSchema,
  OpenPageViewSchema,
  PageInputSchema,
  PageParams,
  PagePatchSchema,
  PageViewSchema,
  RecipientOptionsSchema,
  RecipientsQuery,
  RuleInputSchema,
  RuleParams,
  RuleRunSchema,
  RulePatchSchema,
  RuleViewSchema,
  TableChangeSchema,
  TableParams,
  TablePatchSchema,
  TableSummarySchema,
  WebhookDeliverySchema,
  WebhookInputSchema,
  WebhookParams,
  WebhookPatchSchema,
  WebhookViewSchema,
  WebhooksQuery,
  TableViewSchema,
  TablesMetaSchema,
  FormSubmissionSchema,
  FormSubmittedSchema,
  OpenPublicFormSchema,
  PublicFormInputSchema,
  PublicFormParams,
  PublicFormPatchSchema,
  PublicFormViewSchema,
  PublicFormsQuery,
} from './schemas.js';

const tags = ['VisualBuilder'];

const USE_NOTE =
  'Requires the `use` action of the `visualBuilder.studio` settings item, which no permission set holds by default.';
const LIST_NOTE =
  'Requires the `use` action of the `visualBuilder.studio` settings item, or the `read` action of the `authorization.permission-sets` settings item, so the role editor can list the tables a role may be granted.';
const dataNote = (action: RecordAction): string =>
  `Requires the \`${action}\` action on the table as a \`visualBuilder.table\` resource (granted for that table or for \`*\`, every table)${action === 'create' ? '' : `, or \`${OWN_ACTIONS[action]}\`, which reaches only the records the caller created`}; no permission set holds either by default. «Visual builder · Use» grants nothing on the data. Restricted fields are read only with \`read\`, and changed only with \`update\`, on the field as a \`visualBuilder.field\` resource.`;

/** The settings check the role editor's readers hold. */
const READ_PERMISSION_SETS = {
  resource: { type: 'settings', id: 'authorization.permission-sets' },
  action: 'read',
} as const;

/** Room for the multipart envelope around one file. */
const ENVELOPE = 64 * 1024;

/** How many records a CSV export reads at a time. */
const EXPORT_BATCH = 500;

/** The one `file` of a multipart body; 400 `INVALID_FILE` otherwise. */
async function fileOf(context: Context): Promise<File> {
  const invalid = (message: string) =>
    new ApiError({
      status: 'INVALID_ARGUMENT',
      reason: 'INVALID_FILE',
      domain: VISUAL_BUILDER_NAMESPACE,
      message,
    });
  let body: Record<string, unknown>;
  try {
    body = await context.req.parseBody();
  } catch {
    throw invalid('Send one file as multipart form data.');
  }
  const file = body.file;
  if (!(file instanceof File)) throw invalid('Send one file as `file`.');
  return file;
}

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
    const connection = () =>
      container.resolve(databaseManagerToken).connection();
    const {
      tables,
      records,
      pages,
      rules,
      runner,
      documents,
      comments,
      publicForms,
      templates,
      webhooks,
      external,
      sources,
    } = visualBuilderServices(app);
    const importer = new VisualBuilderImport(tables, connection, () => ({
      search: async (text) =>
        (await directory().searchUsers(text)).map(({ id, title, detail }) => ({
          id,
          title: typeof title === 'string' ? title : (detail ?? id),
          ...(detail ? { detail } : {}),
        })),
    }));
    const disk = () =>
      app.config.get<{ readonly default?: string }>('drive')?.default ??
      'local';
    const files = new VisualBuilderFiles({
      connection,
      uploader: () =>
        container.has(serverFileRepositoryManagerToken)
          ? container.resolve(serverFileRepositoryManagerToken)
          : null,
      disks: () =>
        container.has(driveManagerToken)
          ? container.resolve(driveManagerToken)
          : null,
      disk,
      onError: (error) =>
        console.error('Visual builder could not delete a stored file.', error),
    });
    const uploadLimit = (): DriveUploadLimit =>
      container.has(driveManagerToken)
        ? container.resolve(driveManagerToken).getUploadLimit(disk())
        : DEFAULT_FILE_UPLOAD_LIMIT;
    /** Refuses a body larger than the disk's limit before reading it. */
    const sizeLimit: MiddlewareHandler = async (context, next) => {
      const limit = uploadLimit();
      const length = Number(context.req.header('content-length') ?? 0);
      if (length > limitBytes(limit) + ENVELOPE) throw fileTooLarge(limit);
      await next();
    };
    const directory = () =>
      createRecipientDirectory(
        authorization,
        container.has(userManagementServiceToken)
          ? container.resolve(userManagementServiceToken)
          : undefined,
      );
    /** Fires the table's rules and webhooks for a change already saved; a failure is logged, never answered. */
    const fire = async (
      authz: AuthorizationEnv['Variables']['authz'] | undefined,
      change: Omit<RecordChange, 'table' | 'actor'> & { table: string },
    ): Promise<void> => {
      try {
        const principal = authz?.identity.principal;
        await runner.fire(
          {
            ...change,
            table: await tables.get(change.table),
            ...(principal?.type === 'user' ? { actor: principal.id } : {}),
          },
          (rule: string, error: unknown) =>
            console.error(
              `Visual builder rule "${rule}" could not take an action.`,
              error,
            ),
        );
      } catch (error: unknown) {
        console.error('Visual builder rules could not notify.', error);
      }
      // The webhooks are read now; their deliveries run on, so a slow system never holds up the answer.
      try {
        for (const delivery of await webhooks.deliver(change))
          delivery.catch((error: unknown) =>
            console.error(
              'Visual builder could not record a webhook delivery.',
              error,
            ),
          );
      } catch (error: unknown) {
        console.error('Visual builder webhooks could not be read.', error);
      }
    };
    const router = new Hono();
    const routes = new Hono<AuthorizationEnv>();

    /** Whether the application switches renaming fields on, outside production. */
    const renameEnabled = () =>
      fieldRenameEnabled(
        app.config.get<VisualBuilderConfig>('visualBuilder'),
        app.nodeEnv,
      );
    /** Whether the caller may rename fields: renaming is switched on, and they are unrestricted (root). */
    const mayRenameFields = async (authz: Authz): Promise<boolean> =>
      renameEnabled() && (await authz.snapshot()).unrestricted;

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
    const mayList: MiddlewareHandler<AuthorizationEnv> = async (
      context,
      next,
    ) => {
      const authz = context.get('authz');
      if (!(await authz.can(BUILDER_USE)))
        await authz.require(READ_PERMISSION_SETS);
      await next();
    };
    type Authz = AuthorizationEnv['Variables']['authz'];
    /** Which records `action` reaches for the caller on `table`: every record, their own, or none. */
    const reachOf = async (
      authz: Authz,
      table: string,
      action: RecordAction,
    ): Promise<RecordReach | undefined> => {
      if (await authz.can(tableAccess(table, action))) return 'all';
      if (
        action !== 'create' &&
        (await authz.can(tableAccess(table, OWN_ACTIONS[action])))
      )
        return 'own';
      return undefined;
    };
    /** The caller's user id. */
    const userOf = (authz: Authz): string | undefined => {
      const principal = authz.identity.principal;
      return principal?.type === 'user' ? principal.id : undefined;
    };
    /**
     * What `action` reaches of `table`'s records for the caller: only their own records at the own level, and never the
     * restricted fields they hold no grant on.
     */
    const accessOf = async (
      authz: Authz,
      table: string,
      action: RecordAction,
    ): Promise<RecordAccess> => {
      const reach = await reachOf(authz, table, action);
      const hidden = new Set<string>();
      const readOnly = new Set<string>();
      for (const field of (await tables.get(table)).fields) {
        if (!field.restricted) continue;
        if (!(await authz.can(fieldAccess(table, field.name, 'read'))))
          hidden.add(field.name);
        else if (!(await authz.can(fieldAccess(table, field.name, 'update'))))
          readOnly.add(field.name);
      }
      return {
        // A caller who is not a user reaches no record at the own level.
        ...(reach === 'own' ? { owner: userOf(authz) ?? '' } : {}),
        hidden,
        readOnly,
      };
    };
    // The data routes check the table in the path before reading anything, so a person without a grant on it learns
    // nothing from the API, not even whether the table exists.
    const mayData =
      (action: RecordAction): MiddlewareHandler<AuthorizationEnv> =>
      async (context, next) => {
        const authz = context.get('authz');
        const table = context.req.param('table') ?? '';
        if (!(await reachOf(authz, table, action)))
          await authz.require(tableAccess(table, action));
        await next();
      };
    const data = (action: RecordAction) =>
      [
        authentication.required(),
        authorization.middleware(),
        mayData(action),
      ] as const;
    const lister = [
      authentication.required(),
      authorization.middleware(),
      mayList,
    ] as const;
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

    /**
     * The table with the fields the caller may read, those they may not change marked, and what they may do with its
     * records beyond reading them.
     */
    const dataView = async (
      authz: Authz,
      table: string,
    ): Promise<DataTableView> => {
      const view = await tables.get(table);
      const access = await accessOf(authz, table, 'read');
      const [read, update, del] = await Promise.all([
        reachOf(authz, table, 'read'),
        reachOf(authz, table, 'update'),
        reachOf(authz, table, 'delete'),
      ]);
      const user = userOf(authz);
      return {
        ...view,
        fields: view.fields.flatMap((field) =>
          access.hidden?.has(field.name)
            ? []
            : access.readOnly?.has(field.name)
              ? [{ ...field, readOnly: true as const }]
              : [field],
        ),
        permissions: {
          create: !!(await reachOf(authz, table, 'create')),
          update: !!update,
          delete: !!del,
          reach: {
            read: read ?? 'all',
            update: update ?? 'all',
            delete: del ?? 'all',
          },
          ...(user === undefined ? {} : { user }),
        },
      };
    };

    /**
     * The labels of the records `list` links to, for the linked tables and records the caller may read, and the names
     * of the people its user fields hold.
     */
    const labelsOf = async (
      authz: Authz,
      table: string,
      list: readonly BuilderRecord[],
    ): Promise<RecordLabels> => {
      const view = await tables.get(table);
      const labels: Record<string, Readonly<Record<string, string>>> = {
        ...(await records.labels(view, list, async (target) =>
          (await reachOf(authz, target, 'read'))
            ? accessOf(authz, target, 'read')
            : undefined,
        )),
      };
      for (const field of view.fields) {
        if (field.kind !== 'user') continue;
        const ids = [
          ...new Set(
            list.flatMap((record) => {
              const value = record[field.name];
              return typeof value === 'string' && value ? [value] : [];
            }),
          ),
        ];
        if (!ids.length) continue;
        labels[field.name] = Object.fromEntries(
          (await directory().users(ids)).map(({ id, title, detail }) => [
            id,
            typeof title === 'string' ? title : (detail ?? id),
          ]),
        );
      }
      return labels;
    };

    /** `conditions` with each comparison of a user field with `USER_ME` made with the caller, or with nobody. */
    const withMe = async (
      authz: Authz,
      table: string,
      conditions: readonly RecordCondition[],
    ): Promise<RecordCondition[]> => {
      if (!conditions.some(({ value }) => value === USER_ME))
        return [...conditions];
      const users = new Set(
        (await tables.get(table)).fields.flatMap((field) =>
          field.kind === 'user' ? [field.name] : [],
        ),
      );
      // A caller who is not a user is nobody: no record holds that id.
      const me = userOf(authz) ?? '@nobody';
      return conditions.map((condition) =>
        users.has(condition.field) && condition.value === USER_ME
          ? { ...condition, value: me }
          : condition,
      );
    };

    const fileNotFound = (fileId: string) =>
      new ApiError({
        status: 'NOT_FOUND',
        reason: 'FILE_NOT_FOUND',
        domain: VISUAL_BUILDER_NAMESPACE,
        message: `The record has no file "${fileId}".`,
      });
    /**
     * Checks the caller may add or remove the files of `field` of the record: they read the record, change it at their
     * level, and may change the field.
     */
    const mayChangeFiles = async (
      authz: Authz,
      table: string,
      id: number,
      field: string,
    ): Promise<void> => {
      const read = await accessOf(authz, table, 'read');
      const record = await records.get(table, id, read);
      const update = await accessOf(authz, table, 'update');
      if (
        (update.owner !== undefined && record.createdById !== update.owner) ||
        update.hidden?.has(field) ||
        update.readOnly?.has(field)
      )
        throw new ApiError({
          status: 'PERMISSION_DENIED',
          reason: 'FIELD_NOT_CHANGEABLE',
          domain: VISUAL_BUILDER_NAMESPACE,
          message: `You may not change the files of "${field}" on this record.`,
        });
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
        const authz = context.get('authz');
        const manageTables = await authz.can(BUILDER_MANAGE);
        const data: VisualBuilderMe = {
          manageTables,
          renameFields: manageTables && (await mayRenameFields(authz)),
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
      ...lister,
      describeRoute({
        tags,
        summary: 'List the builder tables',
        operationId: 'visualBuilderListTables',
        description: `Lists the tables the visual builder owns, by title. ${LIST_NOTE}`,
        responses: {
          200: listResponse(TableSummarySchema, TablesMetaSchema),
          ...apiErrorResponses,
        },
      }),
      async (context) => {
        const data = [];
        for (const table of await tables.list()) {
          const restricted = await tables.restrictedFields(table.name);
          data.push(restricted.length ? { ...table, restricted } : table);
        }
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
        await files.removeAll(table);
        await documents.deleteTable(table);
        await webhooks.deleteTable(table);
        await publicForms.deleteTable(table);
        await templates.deleteTable(table);
        return context.body(null, 204);
      },
    );

    routes.get(
      '/tables/:table/emptyPreview',
      ...manager,
      describeRoute({
        tags,
        summary: 'Preview emptying a builder table',
        operationId: 'visualBuilderPreviewEmptyTable',
        description: `Answers what emptying a builder table would do, without doing it: how many records it deletes, which records of other tables link to them and so keep it from being emptied, and whether the ids start at 1 again on this database. ${MANAGE_NOTE}`,
        responses: {
          200: dataResponse(EmptyTablePreviewSchema),
          ...apiErrorResponses,
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', TableParams),
      async (context) =>
        context.json({
          data: await tables.emptyPreview(context.req.valid('param').table),
        }),
    );

    routes.post(
      '/tables/:table/empty',
      ...manager,
      describeRoute({
        tags,
        summary: 'Empty a builder table',
        operationId: 'visualBuilderEmptyTable',
        description: `Deletes every record of a builder table, with their history and files, in one transaction, and starts the ids at 1 again on SQLite and PostgreSQL; the table, its fields, pages, rules and documents stay. Refused with \`CONFIRMATION_REQUIRED\` unless \`confirm\` repeats the table name, and with \`TABLE_RECORDS_LINKED\` while records of other tables link to its records. Fires no rules. ${MANAGE_NOTE}`,
        responses: {
          200: dataResponse(EmptyTableResultSchema),
          ...writeErrors,
        },
      }),
      apiValidator('param', TableParams),
      apiValidator('json', EmptyTableRequest),
      async (context) => {
        const { table } = context.req.valid('param');
        const data = await tables.empty(
          table,
          context.req.valid('json').confirm,
        );
        await files.removeAll(table);
        return context.json({ data });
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
        const patch = context.req.valid('json');
        const data = await tables.updateField(table, field, patch);
        // A formula set or changed works every record out again; one taken away leaves the values stored.
        if (patch.formula) await records.recalculate(table);
        return context.json({ data });
      },
    );

    routes.post(
      '/tables/:table/fields/:field/rename',
      ...manager,
      describeRoute({
        tags,
        summary: 'Rename a field of a builder table',
        operationId: 'visualBuilderRenameField',
        description: `Changes a field's internal name: its column keeps its values, and the builder's pages, rules, documents, field states and conditions, attached files and history that name it are rewritten in one transaction where the database allows. What lies outside the builder, such as grants on a restricted field, API clients and systems exported earlier, keeps the old name and is listed in \`notUpdated\`. Meant for building a system, not for one in use: refused with \`FIELD_RENAME_DISABLED\` unless the application sets \`visualBuilder.allowFieldRename\` and does not run in production, and with \`UNRESTRICTED_REQUIRED\` for anyone but an unrestricted identity (root). ${MANAGE_NOTE}`,
        responses: {
          200: dataResponse(FieldRenameResultSchema),
          ...writeErrors,
          409: apiErrorResponse(409),
        },
      }),
      apiValidator('param', FieldParams),
      apiValidator('json', FieldRenameRequest),
      async (context) => {
        if (!renameEnabled())
          throw new ApiError({
            status: 'FAILED_PRECONDITION',
            reason: 'FIELD_RENAME_DISABLED',
            domain: VISUAL_BUILDER_NAMESPACE,
            message:
              'Renaming fields is switched off: set visualBuilder.allowFieldRename in a development or test application.',
          });
        if (!(await context.get('authz').snapshot()).unrestricted)
          throw new ApiError({
            status: 'PERMISSION_DENIED',
            reason: 'UNRESTRICTED_REQUIRED',
            domain: VISUAL_BUILDER_NAMESPACE,
            message: 'Only an unrestricted identity (root) may rename a field.',
          });
        const { table, field } = context.req.valid('param');
        const data = await renameField(tables, connection, {
          table,
          from: field,
          to: context.req.valid('json').name,
        });
        return context.json({ data });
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
        await files.removeAll(table, field);
        return context.body(null, 204);
      },
    );

    routes.get(
      '/data',
      authentication.required(),
      authorization.middleware(),
      describeRoute({
        tags,
        summary: 'List the builder tables whose records the caller may read',
        operationId: 'visualBuilderListDataTables',
        description:
          'Lists, by title, the builder tables on which the signed-in person holds `read` as a `visualBuilder.table` resource. Anyone signed in may ask; the list holds only what they may read.',
        responses: {
          200: listResponse(DataTableSummarySchema, TablesMetaSchema),
          ...apiErrorResponses,
        },
      }),
      async (context) => {
        const authz = context.get('authz');
        const data = [];
        for (const table of await tables.list())
          if (await reachOf(authz, table.name, 'read')) data.push(table);
        return context.json({ data, meta: { total: data.length } });
      },
    );

    routes.get(
      '/data/:table',
      ...data('read'),
      describeRoute({
        tags,
        summary: 'Read a builder table for its records',
        operationId: 'visualBuilderGetDataTable',
        description: `Reads a builder table's fields, and what the caller may do with its records beyond reading them. ${dataNote('read')}`,
        responses: {
          200: dataResponse(DataTableViewSchema),
          ...apiErrorResponses,
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', TableParams),
      async (context) => {
        const { table } = context.req.valid('param');
        return context.json({
          data: await dataView(context.get('authz'), table),
        });
      },
    );

    routes.get(
      '/data/:table/records',
      ...data('read'),
      describeRoute({
        tags,
        summary: 'List the records of a builder table',
        operationId: 'visualBuilderListRecords',
        description: `Lists one page of a builder table's records that meet the conditions of \`filter\` and contain \`search\`, ordered by \`sort\` and then newest first. \`meta.labels\` names the records the link fields link to, for the linked tables the caller may read. ${dataNote('read')}`,
        responses: {
          200: listResponse(BuilderRecordSchema, RecordsMetaSchema),
          ...apiErrorResponses,
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', TableParams),
      apiValidator('query', RecordsQuery),
      async (context) => {
        const { table } = context.req.valid('param');
        const { filter, search, sort, ...page } = context.req.valid('query');
        const conditions =
          filter === undefined
            ? undefined
            : await withMe(context.get('authz'), table, filter);
        const result = await records.list(
          table,
          {
            ...page,
            ...(conditions === undefined ? {} : { conditions }),
            ...(search === undefined ? {} : { search }),
            ...(sort === undefined ? {} : { sort }),
          },
          await accessOf(context.get('authz'), table, 'read'),
        );
        return context.json({
          data: result.records,
          meta: {
            ...page,
            total: result.total,
            labels: await labelsOf(context.get('authz'), table, result.records),
          },
        });
      },
    );

    routes.get(
      '/data/:table/records/totals',
      ...data('read'),
      describeRoute({
        tags,
        summary: 'Work out the totals of the records of a builder table',
        operationId: 'visualBuilderRecordTotals',
        description: `How many records meet the conditions of \`filter\` and contain \`search\`, as the list holds them for the caller, and the totals \`totals\` asks for over all of them, worked out by the database; with \`groupBy\`, a choice, yes or no, date, link or user field, or a field of a linked table (\`link.field\`) the caller may read, also for each of its values, named in \`labels\` for linked records and users, a date by the period \`bucket\` in \`timeZone\`, and with \`seriesBy\` for each value of both. A field the caller may not read is refused like one that does not exist. ${dataNote('read')}`,
        responses: {
          200: dataResponse(RecordTotalsSchema),
          ...apiErrorResponses,
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', TableParams),
      apiValidator('query', TotalsQuery),
      async (context) => {
        const { table } = context.req.valid('param');
        const { filter, search, totals, groupBy, bucket, seriesBy, timeZone } =
          context.req.valid('query');
        const authz = context.get('authz');
        const conditions =
          filter === undefined ? undefined : await withMe(authz, table, filter);
        const result = await records.totals(
          table,
          {
            ...(conditions === undefined ? {} : { conditions }),
            ...(search === undefined ? {} : { search }),
          },
          totals ?? [],
          groupBy,
          await accessOf(authz, table, 'read'),
          {
            ...(bucket === undefined ? {} : { bucket }),
            ...(seriesBy === undefined ? {} : { seriesBy }),
            ...(timeZone === undefined ? {} : { timeZone }),
          },
          async (target) =>
            (await reachOf(authz, target, 'read'))
              ? accessOf(authz, target, 'read')
              : undefined,
        );
        // The groups of a user field are named as the people list names them.
        const grouped = (await tables.get(table)).fields.find(
          (field) => field.name === groupBy,
        );
        const people =
          grouped?.kind === 'user'
            ? (result.groups ?? []).flatMap(({ value }) =>
                value === null ? [] : [value],
              )
            : [];
        if (!people.length) return context.json({ data: result });
        const named = await directory().users([...new Set(people)]);
        return context.json({
          data: {
            ...result,
            labels: Object.fromEntries(
              named.map(({ id, title, detail }) => [
                id,
                typeof title === 'string' ? title : (detail ?? id),
              ]),
            ),
          },
        });
      },
    );

    routes.get(
      '/data/:table/records/points',
      ...data('read'),
      describeRoute({
        tags,
        summary: 'List the points of a scatter chart of a builder table',
        operationId: 'visualBuilderRecordPoints',
        description: `The values of the number fields \`x\` and \`y\` of the records that meet the conditions of \`filter\`, contain \`search\` and hold both, as the list holds them for the caller, the most recent first, and how many records hold both. A field the caller may not read is refused like one that does not exist. ${dataNote('read')}`,
        responses: {
          200: dataResponse(ChartPointsSchema),
          ...apiErrorResponses,
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', TableParams),
      apiValidator('query', PointsQuery),
      async (context) => {
        const { table } = context.req.valid('param');
        const { filter, search, x, y } = context.req.valid('query');
        const authz = context.get('authz');
        const conditions =
          filter === undefined ? undefined : await withMe(authz, table, filter);
        return context.json({
          data: await records.points(
            table,
            {
              ...(conditions === undefined ? {} : { conditions }),
              ...(search === undefined ? {} : { search }),
            },
            x,
            y,
            await accessOf(authz, table, 'read'),
          ),
        });
      },
    );

    routes.get(
      '/data/:table/records/export',
      ...data('read'),
      describeRoute({
        tags,
        summary: 'Export the records of a builder table as CSV',
        operationId: 'visualBuilderExportRecords',
        description: `Writes, as a CSV file, the records the list would show the caller with the same \`filter\`, \`search\` and \`sort\`, at most ${MAX_EXPORT_ROWS}: more is refused with \`EXPORT_TOO_LARGE\`, so a file never leaves records out unseen. The columns are the fields the caller may read, titled as the table titles them, separated by \`;\`, with a UTF-8 byte order mark; values are written as the CSV import reads them back (links by their record's name, people by name, dates as \`YYYY-MM-DD\` and times in the reader's time zone), and a text a spreadsheet would take for a formula starts with \`'\`. ${dataNote('read')}`,
        responses: {
          200: {
            description:
              'The CSV file, with a `Content-Disposition` naming it after the table.',
            content: {
              'text/csv': { schema: { type: 'string' } },
            },
          },
          ...apiErrorResponses,
          400: apiErrorResponse(
            400,
            `When more than ${MAX_EXPORT_ROWS} records meet the query (\`EXPORT_TOO_LARGE\`), or \`fields\` names a field the caller cannot read.`,
          ),
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', TableParams),
      apiValidator('query', ExportRecordsQuery),
      async (context) => {
        const { table } = context.req.valid('param');
        const { filter, search, sort, fields, timeZoneOffset, language } =
          context.req.valid('query');
        const authz = context.get('authz');
        const access = await accessOf(authz, table, 'read');
        const columns = csvColumns(
          visibleTable(await tables.get(table), access),
          fields,
        );
        const conditions =
          filter === undefined ? undefined : await withMe(authz, table, filter);
        const query = {
          ...(conditions === undefined ? {} : { conditions }),
          ...(search === undefined ? {} : { search }),
          ...(sort === undefined ? {} : { sort }),
        };
        const options = {
          timeZoneOffset,
          ...(language === undefined ? {} : { language }),
        };
        let text = `\uFEFF${csvHeader(columns)}`;
        for (let page = 1; ; page += 1) {
          const result = await records.list(
            table,
            { ...query, page, pageSize: EXPORT_BATCH },
            access,
          );
          if (result.total > MAX_EXPORT_ROWS)
            throw new ApiError({
              status: 'INVALID_ARGUMENT',
              reason: 'EXPORT_TOO_LARGE',
              domain: VISUAL_BUILDER_NAMESPACE,
              message: `${String(result.total)} records meet the query; an export writes at most ${String(MAX_EXPORT_ROWS)}. Narrow it with a search or a condition.`,
              metadata: {
                total: String(result.total),
                limit: String(MAX_EXPORT_ROWS),
              },
            });
          text += csvLines(
            columns,
            result.records,
            await labelsOf(authz, table, result.records),
            options,
          );
          if (page * EXPORT_BATCH >= result.total || !result.records.length)
            break;
        }
        return new Response(text, {
          status: 200,
          headers: {
            'Content-Type': 'text/csv; charset=utf-8',
            'Content-Disposition': `attachment; filename="${csvFileName(table)}"`,
            'Cache-Control': 'private, no-store',
            'X-Content-Type-Options': 'nosniff',
          },
        });
      },
    );

    routes.get(
      '/data/:table/people',
      ...data('read'),
      describeRoute({
        tags,
        summary: 'List the people a user field may hold',
        operationId: 'visualBuilderListPeople',
        description: `Lists at most ${RECIPIENT_SEARCH_LIMIT} enabled users whose name, user name or e-mail contains \`search\`, for choosing whom a user field of the table holds, such as who a ticket is assigned to. Answers only a caller who may also create or change the table's records (403 otherwise), so that reading a table does not open the list of users. ${dataNote('read')}`,
        responses: {
          200: listResponse(PersonOptionSchema, OptionsMetaSchema),
          ...apiErrorResponses,
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', TableParams),
      apiValidator('query', PeopleQuery),
      async (context) => {
        const { table } = context.req.valid('param');
        const { search } = context.req.valid('query');
        const authz = context.get('authz');
        if (
          !(await reachOf(authz, table, 'create')) &&
          !(await reachOf(authz, table, 'update'))
        )
          throw new ApiError({
            status: 'PERMISSION_DENIED',
            reason: 'PEOPLE_NOT_ALLOWED',
            domain: VISUAL_BUILDER_NAMESPACE,
            message: `Only who may create or change the records of "${table}" chooses people for them.`,
          });
        const found = await directory().searchUsers(search);
        return context.json({
          data: found.map(({ id, title, detail }) => ({
            id,
            label: typeof title === 'string' ? title : (detail ?? id),
            ...(detail ? { detail } : {}),
          })),
          meta: { limit: RECIPIENT_SEARCH_LIMIT },
        });
      },
    );

    routes.get(
      '/data/:table/options',
      ...data('read'),
      describeRoute({
        tags,
        summary: 'List the records a link may choose',
        operationId: 'visualBuilderListLinkOptions',
        description: `Lists, by label, at most ${MAX_LINK_OPTIONS} records of a builder table that a link field to it may choose: those whose label (the first short text field) contains \`search\`, or whose id it is. ${dataNote('read')}`,
        responses: {
          200: listResponse(LinkOptionSchema, OptionsMetaSchema),
          ...apiErrorResponses,
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', TableParams),
      apiValidator('query', OptionsQuery),
      async (context) => {
        const { table } = context.req.valid('param');
        const { search } = context.req.valid('query');
        return context.json({
          data: await records.options(
            table,
            search,
            await accessOf(context.get('authz'), table, 'read'),
          ),
          meta: { limit: MAX_LINK_OPTIONS },
        });
      },
    );

    routes.post(
      '/data/:table/records',
      ...data('create'),
      describeRoute({
        tags,
        summary: 'Create a record in a builder table',
        operationId: 'visualBuilderCreateRecord',
        description: `Creates a record; every required field needs a value. ${dataNote('create')}`,
        responses: {
          201: dataResponse(BuilderRecordSchema),
          ...apiErrorResponses,
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', TableParams),
      apiValidator('json', RecordValuesSchema),
      async (context) => {
        const { table } = context.req.valid('param');
        const authz = context.get('authz');
        const user = userOf(authz);
        const data = await records.create(
          table,
          context.req.valid('json').values,
          {
            access: await accessOf(authz, table, 'create'),
            ...(user === undefined ? {} : { actor: user }),
          },
        );
        await fire(context.get('authz'), {
          table,
          event: 'created',
          after: data,
        });
        return context.json({ data }, 201);
      },
    );

    routes.post(
      '/data/:table/records/import',
      ...data('create'),
      describeRoute({
        tags,
        summary: 'Import records into a builder table from CSV',
        operationId: 'visualBuilderImportRecords',
        description: `Adds a record for each row of a CSV file, at most ${MAX_IMPORT_ROWS} rows: every row, in one transaction, or none when any cell cannot be imported, listed in \`problems\`. Columns that name no field are ignored, attachment fields included. Importing fires no rules. With \`replace\`, the table is emptied first in the same transaction, as \`POST /tables/{table}/empty\` does, which also requires the \`use\` and \`manage\` actions of the \`visualBuilder.studio\` settings item. ${dataNote('create')}`,
        responses: {
          200: dataResponse(ImportResultSchema),
          ...apiErrorResponses,
          400: apiErrorResponse(
            400,
            'When a replacing import is not confirmed, or records of other tables link to the table.',
          ),
          404: apiErrorResponse(404),
          413: apiErrorResponse(
            413,
            'When the body is larger than the import limit.',
          ),
        },
      }),
      bodyLimit({
        maxSize: MAX_IMPORT_BYTES * 2,
        onError: () => {
          throw new ApiError({
            status: 'INVALID_ARGUMENT',
            reason: 'IMPORT_TOO_LARGE',
            domain: VISUAL_BUILDER_NAMESPACE,
            httpStatus: 413,
            message: `A file may have at most ${MAX_IMPORT_BYTES / 1024 / 1024} MB.`,
          });
        },
      }),
      apiValidator('param', TableParams),
      apiValidator('json', ImportRequestSchema),
      async (context) => {
        const { table } = context.req.valid('param');
        const request = context.req.valid('json');
        const authz = context.get('authz');
        // Replacing empties the table, which only those who manage the builder's tables may do.
        if (request.replace) {
          await authz.require(BUILDER_USE);
          await authz.require(BUILDER_MANAGE);
        }
        const user = userOf(authz);
        const data = await importer.run(table, request, {
          access: await accessOf(authz, table, 'create'),
          ...(user === undefined ? {} : { actor: user }),
        });
        if (data.deleted) await files.removeAll(table);
        return context.json({ data });
      },
    );

    routes.post(
      '/data/:table/records/batchUpdate',
      ...data('update'),
      describeRoute({
        tags,
        summary: 'Update several records of a builder table at once',
        operationId: 'visualBuilderBatchUpdateRecords',
        description: `Gives up to ${MAX_BATCH_UPDATE} records the same values, one record after another, each as \`PATCH /data/{table}/records/{id}\` would: its history is kept and its rules fire. A record that cannot be changed, such as one the caller may not change or whose values no longer fit, is listed in \`failed\` and the others are still changed. A unique field cannot be given to more than one record (400, \`BATCH_UNIQUE_FIELD\`). ${dataNote('update')}`,
        responses: {
          200: dataResponse(BatchUpdateResultSchema),
          ...apiErrorResponses,
          400: apiErrorResponse(400),
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', TableParams),
      apiValidator('json', BatchUpdateRequestSchema),
      async (context) => {
        const { table } = context.req.valid('param');
        const { ids, values } = context.req.valid('json');
        const authz = context.get('authz');
        const user = userOf(authz);
        const definition = await tables.get(table);
        const unique = definition.fields.filter(
          (field) => field.unique && field.name in values,
        );
        // Every record but the first would refuse the value another record already holds.
        if (ids.length > 1 && unique.length)
          throw new ApiError({
            status: 'INVALID_ARGUMENT',
            reason: 'BATCH_UNIQUE_FIELD',
            domain: VISUAL_BUILDER_NAMESPACE,
            message:
              'A unique field cannot take the same value in several records.',
            fieldViolations: unique.map((field) => ({
              field: `values.${field.name}`,
              description: `"${field.name}" is unique.`,
            })),
          });
        const read = await accessOf(authz, table, 'read');
        const update = await accessOf(authz, table, 'update');
        const updated: number[] = [];
        const failed: BatchUpdateFailure[] = [];
        for (const id of ids) {
          try {
            // A record the caller cannot read is not found, whatever they may change.
            await records.get(table, id, read);
            const before = await records.get(table, id);
            const after = await records.update(table, id, values, {
              access: update,
              ...(user === undefined ? {} : { actor: user }),
            });
            await fire(authz, { table, event: 'updated', before, after });
            updated.push(id);
          } catch (error: unknown) {
            if (!(error instanceof ApiError)) throw error;
            const fields = (error.fieldViolations ?? []).flatMap(({ field }) =>
              field.startsWith('values.')
                ? [field.slice('values.'.length)]
                : [],
            );
            failed.push({
              id,
              reason: error.reason,
              message: error.message,
              ...(fields.length ? { fields } : {}),
            });
          }
        }
        return context.json({ data: { updated, failed } });
      },
    );

    routes.get(
      '/data/:table/records/:id',
      ...data('read'),
      describeRoute({
        tags,
        summary: 'Read a record of a builder table',
        operationId: 'visualBuilderGetRecord',
        description: `Reads one record. ${dataNote('read')}`,
        responses: {
          200: dataResponse(BuilderRecordSchema),
          ...apiErrorResponses,
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', RecordParams),
      async (context) => {
        const { table, id } = context.req.valid('param');
        return context.json({
          data: await records.get(
            table,
            id,
            await accessOf(context.get('authz'), table, 'read'),
          ),
        });
      },
    );

    routes.get(
      '/data/:table/records/:id/labels',
      ...data('read'),
      describeRoute({
        tags,
        summary: 'Read the labels of the records a record links to',
        operationId: 'visualBuilderGetRecordLabels',
        description: `Names the records the link fields of one record link to, by link field and then by id, for the linked tables the caller may read. ${dataNote('read')}`,
        responses: {
          200: dataResponse(RecordLabelsSchema),
          ...apiErrorResponses,
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', RecordParams),
      async (context) => {
        const { table, id } = context.req.valid('param');
        const authz = context.get('authz');
        return context.json({
          data: await labelsOf(authz, table, [
            await records.get(table, id, await accessOf(authz, table, 'read')),
          ]),
        });
      },
    );

    routes.get(
      '/data/:table/records/:id/changes',
      ...data('read'),
      describeRoute({
        tags,
        summary: 'List the history of a record',
        operationId: 'visualBuilderListRecordChanges',
        description: `Lists, newest first, the changes made to one record: who made them (a person, or a rule) and what each field held before and after, at most ${MAX_CHANGES_PAGE_SIZE} a page. Fields the caller may not read are left out. A deleted record's history is kept, but only those who read every record of the table read it. ${dataNote('read')}`,
        responses: {
          200: listResponse(RecordChangeSchema, ChangesMetaSchema),
          ...apiErrorResponses,
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', RecordParams),
      apiValidator('query', ChangesQuery),
      async (context) => {
        const { table, id } = context.req.valid('param');
        const page = context.req.valid('query');
        const authz = context.get('authz');
        const access = await accessOf(authz, table, 'read');
        await tables.get(table);
        // At the own level the record must still be the caller's; the history of a deleted one is not theirs to read.
        if (access.owner !== undefined) await records.get(table, id, access);
        const result = await records.changes(table, id, page, access);
        const actors = [
          ...new Set(result.changes.flatMap((change) => change.actorId ?? [])),
        ];
        const names = new Map(
          (await directory().users(actors)).flatMap((user) =>
            typeof user.title === 'string'
              ? [[user.id, user.title] as const]
              : [],
          ),
        );
        const data: RecordChangeView[] = result.changes.map(
          ({ actorId, ...change }) => ({
            ...change,
            ...(actorId === undefined
              ? {}
              : {
                  actor: { id: actorId, name: names.get(actorId) ?? actorId },
                }),
          }),
        );
        return context.json({ data, meta: { ...page, total: result.total } });
      },
    );

    /** Refuses a caller who does not read every record of `table`: only they read the history of deleted records. */
    const requireTrash = async (authz: Authz, table: string): Promise<void> => {
      if ((await reachOf(authz, table, 'read')) !== 'all')
        throw new ApiError({
          status: 'PERMISSION_DENIED',
          reason: 'TRASH_NOT_ALLOWED',
          domain: VISUAL_BUILDER_NAMESPACE,
          message: `Only who reads every record of "${table}" reads its trash.`,
        });
    };

    routes.get(
      '/data/:table/trash',
      ...data('read'),
      describeRoute({
        tags,
        summary: 'List the deleted records of a builder table',
        operationId: 'visualBuilderListTrash',
        description: `Lists the table's trash, last deleted first, at most ${MAX_TRASH_PAGE_SIZE} a page: the records deleted and not restored since, among its latest ${MAX_TRASH_ENTRIES} deletions, each with the values it held from its history, without the fields the caller may not read. Only who reads every record of the table reads it (403, \`TRASH_NOT_ALLOWED\`). ${dataNote('read')}`,
        responses: {
          200: listResponse(TrashEntrySchema, ChangesMetaSchema),
          ...apiErrorResponses,
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', TableParams),
      apiValidator('query', TrashQuery),
      async (context) => {
        const { table } = context.req.valid('param');
        const page = context.req.valid('query');
        const authz = context.get('authz');
        await requireTrash(authz, table);
        const result = await records.trash(
          table,
          page,
          await accessOf(authz, table, 'read'),
        );
        const actors = [
          ...new Set(result.entries.flatMap((entry) => entry.actorId ?? [])),
        ];
        const names = new Map(
          (await directory().users(actors)).flatMap((user) =>
            typeof user.title === 'string'
              ? [[user.id, user.title] as const]
              : [],
          ),
        );
        const data: TrashEntry[] = result.entries.map(
          ({ actorId, ...entry }) => ({
            ...entry,
            ...(actorId === undefined
              ? {}
              : {
                  actor: { id: actorId, name: names.get(actorId) ?? actorId },
                }),
          }),
        );
        return context.json({ data, meta: { ...page, total: result.total } });
      },
    );

    routes.post(
      '/data/:table/trash/:id/restore',
      ...data('create'),
      describeRoute({
        tags,
        summary: 'Restore a deleted record of a builder table',
        operationId: 'visualBuilderRestoreRecord',
        description: `Brings a record back from the trash with the values it held when it was deleted, under the same id while no record holds it, otherwise under a new one, and keeps \`restored\` in its history. The values are checked against the table as it is now (fields dropped since are left out, calculated fields are worked out again), so a value that no longer fits is refused like any other (400, \`INVALID_INPUT\`). Its creator and creation time come back from its history; its files and comments do not, and no rule runs. Needs \`create\` and reading every record of the table (403, \`TRASH_NOT_ALLOWED\`); 404 \`NOT_IN_TRASH\` when the record is not in the trash. ${dataNote('create')}`,
        responses: {
          201: dataResponse(BuilderRecordSchema),
          ...apiErrorResponses,
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', RecordParams),
      async (context) => {
        const { table, id } = context.req.valid('param');
        const authz = context.get('authz');
        await requireTrash(authz, table);
        const user = userOf(authz);
        const data = await records.restore(table, id, {
          access: await accessOf(authz, table, 'read'),
          ...(user === undefined ? {} : { actor: user }),
        });
        return context.json({ data }, 201);
      },
    );

    /** Comments as the caller reads them, with their authors' names. */
    const commentViews = async (
      authz: Authz,
      stored: readonly StoredComment[],
    ): Promise<CommentView[]> => {
      const authors = [...new Set(stored.map(({ authorId }) => authorId))];
      const names = new Map(
        (await directory().users(authors)).map((user) => [
          user.id,
          typeof user.title === 'string'
            ? user.title
            : (user.detail ?? user.id),
        ]),
      );
      const caller = userOf(authz);
      return stored.map(({ authorId, ...comment }) => ({
        ...comment,
        author: { id: authorId, name: names.get(authorId) ?? authorId },
        mine: caller !== undefined && authorId === caller,
      }));
    };

    routes.get(
      '/data/:table/records/:id/comments',
      ...data('read'),
      describeRoute({
        tags,
        summary: 'List the comments on a record',
        operationId: 'visualBuilderListRecordComments',
        description: `Lists, newest first, the comments on one record, at most ${MAX_COMMENTS_PAGE_SIZE} a page. Whoever reads the record reads its comments. ${dataNote('read')}`,
        responses: {
          200: listResponse(CommentSchema, ChangesMetaSchema),
          ...apiErrorResponses,
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', RecordParams),
      apiValidator('query', CommentsQuery),
      async (context) => {
        const { table, id } = context.req.valid('param');
        const page = context.req.valid('query');
        const authz = context.get('authz');
        await records.get(table, id, await accessOf(authz, table, 'read'));
        const result = await comments.list(table, id, page);
        return context.json({
          data: await commentViews(authz, result.comments),
          meta: { ...page, total: result.total },
        });
      },
    );

    routes.get(
      '/data/:table/records/:id/comments/people',
      ...data('read'),
      describeRoute({
        tags,
        summary: 'List the people a comment may mention',
        operationId: 'visualBuilderListMentionablePeople',
        description: `Lists at most ${RECIPIENT_SEARCH_LIMIT} enabled users whose name, user name or e-mail contains \`search\` and who may read the table, for mentioning them in a comment on the record. ${dataNote('read')}`,
        responses: {
          200: listResponse(PersonOptionSchema, OptionsMetaSchema),
          ...apiErrorResponses,
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', RecordParams),
      apiValidator('query', PeopleQuery),
      async (context) => {
        const { table, id } = context.req.valid('param');
        const { search } = context.req.valid('query');
        const authz = context.get('authz');
        await records.get(table, id, await accessOf(authz, table, 'read'));
        const people = directory();
        const data = [];
        for (const { id: person, title, detail } of await people.searchUsers(
          search,
        )) {
          if (!(await people.mayRead(person, table))) continue;
          data.push({
            id: person,
            label: typeof title === 'string' ? title : (detail ?? person),
            ...(detail ? { detail } : {}),
          });
        }
        return context.json({ data, meta: { limit: RECIPIENT_SEARCH_LIMIT } });
      },
    );

    routes.post(
      '/data/:table/records/:id/comments',
      ...data('read'),
      describeRoute({
        tags,
        summary: 'Comment on a record',
        operationId: 'visualBuilderCreateRecordComment',
        description: `Adds the caller's comment to one record and notifies the people it mentions who may read the table, but the author. Whoever reads the record comments on it; only a signed-in person may (403 otherwise). ${dataNote('read')}`,
        responses: {
          201: dataResponse(CommentSchema),
          ...apiErrorResponses,
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', RecordParams),
      apiValidator('json', CommentInputSchema),
      async (context) => {
        const { table, id } = context.req.valid('param');
        const authz = context.get('authz');
        const user = userOf(authz);
        if (user === undefined)
          throw new ApiError({
            status: 'PERMISSION_DENIED',
            reason: 'COMMENT_NEEDS_USER',
            domain: VISUAL_BUILDER_NAMESPACE,
            message: 'Only a signed-in person comments on a record.',
          });
        const record = await records.get(
          table,
          id,
          await accessOf(authz, table, 'read'),
        );
        const stored = await comments.add(
          await tables.get(table),
          record,
          user,
          context.req.valid('json').body,
          (error: unknown) =>
            console.error('Visual builder mentions could not notify.', error),
        );
        const [data] = await commentViews(authz, [stored]);
        return context.json({ data }, 201);
      },
    );

    routes.delete(
      '/data/:table/records/:id/comments/:comment',
      ...data('read'),
      describeRoute({
        tags,
        summary: 'Delete a comment on a record',
        operationId: 'visualBuilderDeleteRecordComment',
        description: `Deletes one comment; only its author may (403 otherwise). ${dataNote('read')}`,
        responses: {
          204: emptyResponse(),
          ...apiErrorResponses,
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', CommentParams),
      async (context) => {
        const { table, id, comment } = context.req.valid('param');
        const authz = context.get('authz');
        await records.get(table, id, await accessOf(authz, table, 'read'));
        await comments.remove(table, id, comment, userOf(authz));
        return context.body(null, 204);
      },
    );

    routes.patch(
      '/data/:table/records/:id',
      ...data('update'),
      describeRoute({
        tags,
        summary: 'Update a record of a builder table',
        operationId: 'visualBuilderUpdateRecord',
        description: `Changes the fields the request names and leaves the others as they are. ${dataNote('update')}`,
        responses: {
          200: dataResponse(BuilderRecordSchema),
          ...apiErrorResponses,
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', RecordParams),
      apiValidator('json', RecordValuesSchema),
      async (context) => {
        const { table, id } = context.req.valid('param');
        const authz = context.get('authz');
        const user = userOf(authz);
        // A record the caller cannot read is not found, whatever they may change.
        await records.get(table, id, await accessOf(authz, table, 'read'));
        const before = await records.get(table, id);
        const data = await records.update(
          table,
          id,
          context.req.valid('json').values,
          {
            access: await accessOf(authz, table, 'update'),
            ...(user === undefined ? {} : { actor: user }),
          },
        );
        await fire(context.get('authz'), {
          table,
          event: 'updated',
          before,
          after: data,
        });
        return context.json({ data });
      },
    );

    routes.delete(
      '/data/:table/records/:id',
      ...data('delete'),
      describeRoute({
        tags,
        summary: 'Delete a record of a builder table',
        operationId: 'visualBuilderDeleteRecord',
        description: `Deletes one record; a record other records link to is not deleted (400, \`RECORD_LINKED\`). ${dataNote('delete')}`,
        responses: {
          204: emptyResponse(),
          ...apiErrorResponses,
          400: apiErrorResponse(400),
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', RecordParams),
      async (context) => {
        const { table, id } = context.req.valid('param');
        const authz = context.get('authz');
        const user = userOf(authz);
        await records.get(table, id, await accessOf(authz, table, 'read'));
        const before = await records.get(table, id);
        const { owner } = await accessOf(authz, table, 'delete');
        await records.delete(table, id, {
          ...(owner === undefined ? {} : { owner }),
          ...(user === undefined ? {} : { actor: user }),
        });
        await files.removeRecord(table, id);
        await fire(context.get('authz'), { table, event: 'deleted', before });
        return context.body(null, 204);
      },
    );

    routes.get(
      '/data/:table/records/:id/files',
      ...data('read'),
      describeRoute({
        tags,
        summary: 'List the files of a record',
        operationId: 'visualBuilderListRecordFiles',
        description: `Lists the files of every attachment field of one record, oldest first. ${dataNote('read')}`,
        responses: {
          200: listResponse(RecordFileSchema, TablesMetaSchema),
          ...apiErrorResponses,
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', RecordParams),
      async (context) => {
        const { table, id } = context.req.valid('param');
        const access = await accessOf(context.get('authz'), table, 'read');
        await records.get(table, id, access);
        const data = (await files.list(await tables.get(table), id)).filter(
          (file) => !access.hidden?.has(file.field),
        );
        return context.json({ data, meta: { total: data.length } });
      },
    );

    routes.post(
      '/data/:table/records/:id/files/:field',
      ...data('update'),
      describeRoute({
        tags,
        summary: 'Upload a file to a record',
        operationId: 'visualBuilderUploadRecordFile',
        description: `Adds one file, the \`file\` field of a multipart body, to an attachment field of one record, within the file storage's size limit and at most 20 files a field. ${dataNote('update')}`,
        requestBody: singleFileBody,
        responses: {
          201: dataResponse(RecordFileSchema),
          ...apiErrorResponses,
          400: apiErrorResponse(
            400,
            'When the body is not multipart with one `file` (`INVALID_FILE`), the field holds 20 files already (`TOO_MANY_FILES`), or the application stores no files (`FILES_UNAVAILABLE`).',
          ),
          404: apiErrorResponse(404),
          413: apiErrorResponse(
            413,
            'When the file is over the configured size limit (`FILE_TOO_LARGE`).',
          ),
        },
      }),
      sizeLimit,
      apiValidator('param', RecordFieldParams),
      async (context) => {
        const { table, id, field } = context.req.valid('param');
        await mayChangeFiles(context.get('authz'), table, id, field);
        const file = await fileOf(context);
        assertFileUploadSize(file, uploadLimit());
        const principal = context.get('authz').identity.principal;
        const data = await files.upload(
          await tables.get(table),
          id,
          field,
          file,
          principal ? `${principal.type}:${principal.id}` : undefined,
        );
        return context.json({ data }, 201);
      },
    );

    routes.get(
      '/data/:table/records/:id/files/:fileId/content',
      ...data('read'),
      describeRoute({
        tags,
        summary: 'Download a file of a record',
        operationId: 'visualBuilderDownloadRecordFile',
        description: `The file's bytes. A raster image is served in place unless \`download=true\`; anything else, SVG and HTML included, as a download. Always with \`X-Content-Type-Options: nosniff\`, \`Content-Security-Policy: sandbox\` and \`Cache-Control: private, no-store\`. ${dataNote('read')}`,
        responses: {
          200: {
            description:
              'The bytes, with the type the uploader declared (`application/octet-stream` when it is not a valid media type) and a `Content-Disposition` naming the file.',
            content: {
              'application/octet-stream': {
                schema: { type: 'string', format: 'binary' },
              },
            },
          },
          ...apiErrorResponses,
          400: apiErrorResponse(
            400,
            'When the application stores no files (`FILES_UNAVAILABLE`).',
          ),
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', RecordFileParams),
      apiValidator('query', FileContentQuery),
      async (context) => {
        const { table, id, fileId } = context.req.valid('param');
        const access = await accessOf(context.get('authz'), table, 'read');
        await records.get(table, id, access);
        const { file, body } = await files.content(
          await tables.get(table),
          id,
          fileId,
        );
        if (access.hidden?.has(file.field)) {
          await body.cancel();
          throw fileNotFound(fileId);
        }
        return new Response(body, {
          status: 200,
          headers: contentHeaders(file, context.req.valid('query').download),
        });
      },
    );

    routes.delete(
      '/data/:table/records/:id/files/:fileId',
      ...data('update'),
      describeRoute({
        tags,
        summary: 'Delete a file of a record',
        operationId: 'visualBuilderDeleteRecordFile',
        description: `Deletes one file of a record and its stored bytes. ${dataNote('update')}`,
        responses: {
          204: emptyResponse(),
          ...apiErrorResponses,
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', RecordFileParams),
      async (context) => {
        const { table, id, fileId } = context.req.valid('param');
        const file = (await files.list(await tables.get(table), id)).find(
          (item) => item.id === fileId,
        );
        if (!file) throw fileNotFound(fileId);
        await mayChangeFiles(context.get('authz'), table, id, file.field);
        await files.remove(await tables.get(table), id, fileId);
        return context.body(null, 204);
      },
    );

    routes.get(
      '/pages',
      ...reader,
      describeRoute({
        tags,
        summary: 'List the builder pages',
        operationId: 'visualBuilderListPages',
        description: `Lists the pages the visual builder made, by title. ${USE_NOTE}`,
        responses: {
          200: listResponse(PageViewSchema, TablesMetaSchema),
          ...apiErrorResponses,
        },
      }),
      async (context) => {
        const data = await pages.list();
        return context.json({ data, meta: { total: data.length } });
      },
    );

    routes.post(
      '/pages',
      ...reader,
      describeRoute({
        tags,
        summary: 'Create a builder page',
        operationId: 'visualBuilderCreatePage',
        description: `Creates a page that shows a builder table through blocks. Every block names fields the table has, and a form block offers every required field. A page grants nothing: who may open it and what they may do is decided by their grants on its table. ${USE_NOTE}`,
        responses: {
          201: dataResponse(PageViewSchema),
          ...apiErrorResponses,
          409: apiErrorResponse(409),
        },
      }),
      apiValidator('json', PageInputSchema),
      async (context) =>
        context.json(
          { data: await pages.create(context.req.valid('json')) },
          201,
        ),
    );

    routes.get(
      '/pages/:page',
      ...reader,
      describeRoute({
        tags,
        summary: 'Read a builder page',
        operationId: 'visualBuilderGetPage',
        description: `Reads a page with its blocks. ${USE_NOTE}`,
        responses: {
          200: dataResponse(PageViewSchema),
          ...apiErrorResponses,
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', PageParams),
      async (context) =>
        context.json({
          data: await pages.get(context.req.valid('param').page),
        }),
    );

    routes.patch(
      '/pages/:page',
      ...reader,
      describeRoute({
        tags,
        summary: 'Update a builder page',
        operationId: 'visualBuilderUpdatePage',
        description: `Changes a page's titles, table or blocks; its name does not change. The blocks are checked against the table the page will show. ${USE_NOTE}`,
        responses: {
          200: dataResponse(PageViewSchema),
          ...apiErrorResponses,
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', PageParams),
      apiValidator('json', PagePatchSchema),
      async (context) =>
        context.json({
          data: await pages.update(
            context.req.valid('param').page,
            context.req.valid('json'),
          ),
        }),
    );

    routes.delete(
      '/pages/:page',
      ...reader,
      describeRoute({
        tags,
        summary: 'Delete a builder page',
        operationId: 'visualBuilderDeletePage',
        description: `Deletes a page. Its table and records stay as they are. ${USE_NOTE}`,
        responses: {
          204: emptyResponse(),
          ...apiErrorResponses,
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', PageParams),
      async (context) => {
        await pages.delete(context.req.valid('param').page);
        return context.body(null, 204);
      },
    );

    routes.get(
      '/pageViews',
      authentication.required(),
      authorization.middleware(),
      describeRoute({
        tags,
        summary: 'List the builder pages the caller may open',
        operationId: 'visualBuilderListPageViews',
        description:
          'Lists, by title, the builder pages whose table exists and the signed-in person may read (`read` on the table as a `visualBuilder.table` resource). Anyone signed in may ask; the list holds only what they may open.',
        responses: {
          200: listResponse(PageViewSchema, TablesMetaSchema),
          ...apiErrorResponses,
        },
      }),
      async (context) => {
        const authz = context.get('authz');
        const existing = new Set((await tables.list()).map(({ name }) => name));
        const data = [];
        for (const page of await pages.list())
          if (
            existing.has(page.table) &&
            !!(await reachOf(authz, page.table, 'read'))
          )
            data.push(page);
        return context.json({ data, meta: { total: data.length } });
      },
    );

    routes.get(
      '/pageViews/:page',
      authentication.required(),
      authorization.middleware(),
      describeRoute({
        tags,
        summary: 'Open a builder page',
        operationId: 'visualBuilderGetPageView',
        description:
          "Reads a page to show it: its blocks, its table's fields and what the caller may do with the records beyond reading them. Requires `read` on the page's table as a `visualBuilder.table` resource. The external tables its external blocks show are listed in `external` only where the caller may read them (`visualBuilder.externalTable` `read`).",
        responses: {
          200: dataResponse(OpenPageViewSchema),
          ...apiErrorResponses,
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', PageParams),
      async (context) => {
        const authz = context.get('authz');
        const page = await pages.get(context.req.valid('param').page);
        if (!(await reachOf(authz, page.table, 'read')))
          await authz.require(tableAccess(page.table, 'read'));
        const related: DataTableView[] = [];
        for (const block of page.blocks) {
          const name = block.kind === 'related' ? block.table : undefined;
          if (
            name === undefined ||
            related.some((table) => table.name === name) ||
            !(await reachOf(authz, name, 'read'))
          )
            continue;
          try {
            related.push(await dataView(authz, name));
          } catch (error) {
            if (!(
              error instanceof ApiError && error.reason === 'TABLE_NOT_FOUND'
            ))
              throw error;
          }
        }
        const externalTables: ExternalDataTableView[] = [];
        for (const block of page.blocks) {
          const name = block.kind === 'external' ? block.table : undefined;
          if (
            name === undefined ||
            externalTables.some((table) => table.name === name)
          )
            continue;
          const view = await externalDataView(authz, external, name);
          if (view) externalTables.push(view);
        }
        const data: OpenPageView = {
          page,
          table: await dataView(authz, page.table),
          related,
          ...(externalTables.length ? { external: externalTables } : {}),
        };
        return context.json({ data });
      },
    );

    routes.get(
      '/documents',
      ...reader,
      describeRoute({
        tags,
        summary: 'List the builder documents',
        operationId: 'visualBuilderListDocuments',
        description: `Lists the documents the visual builder prints from records, by title, or those of one table. ${USE_NOTE}`,
        responses: {
          200: listResponse(DocumentViewSchema, TablesMetaSchema),
          ...apiErrorResponses,
        },
      }),
      apiValidator('query', DocumentsQuery),
      async (context) => {
        const data = await documents.list(context.req.valid('query').table);
        return context.json({ data, meta: { total: data.length } });
      },
    );

    routes.post(
      '/documents',
      ...reader,
      describeRoute({
        tags,
        summary: 'Create a builder document',
        operationId: 'visualBuilderCreateDocument',
        description: `Creates a document printed from the records of a builder table: text whose placeholders name fields of the table, or \`today\`. A document grants nothing: whoever reads a record may print it, and sees only the fields they may read. ${USE_NOTE}`,
        responses: {
          201: dataResponse(DocumentViewSchema),
          ...apiErrorResponses,
          409: apiErrorResponse(409),
        },
      }),
      apiValidator('json', DocumentInputSchema),
      async (context) =>
        context.json(
          { data: await documents.create(context.req.valid('json')) },
          201,
        ),
    );

    routes.get(
      '/documents/:document',
      ...reader,
      describeRoute({
        tags,
        summary: 'Read a builder document',
        operationId: 'visualBuilderGetDocument',
        description: `Reads a document. ${USE_NOTE}`,
        responses: {
          200: dataResponse(DocumentViewSchema),
          ...apiErrorResponses,
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', DocumentParams),
      async (context) =>
        context.json({
          data: await documents.get(context.req.valid('param').document),
        }),
    );

    routes.patch(
      '/documents/:document',
      ...reader,
      describeRoute({
        tags,
        summary: 'Update a builder document',
        operationId: 'visualBuilderUpdateDocument',
        description: `Changes a document's title or text; the text is checked against its table. ${USE_NOTE}`,
        responses: {
          200: dataResponse(DocumentViewSchema),
          ...apiErrorResponses,
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', DocumentParams),
      apiValidator('json', DocumentPatchSchema),
      async (context) =>
        context.json({
          data: await documents.update(
            context.req.valid('param').document,
            context.req.valid('json'),
          ),
        }),
    );

    routes.delete(
      '/documents/:document',
      ...reader,
      describeRoute({
        tags,
        summary: 'Delete a builder document',
        operationId: 'visualBuilderDeleteDocument',
        description: `Deletes a document. ${USE_NOTE}`,
        responses: {
          204: emptyResponse(),
          ...apiErrorResponses,
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', DocumentParams),
      async (context) => {
        await documents.delete(context.req.valid('param').document);
        return context.body(null, 204);
      },
    );

    routes.get(
      '/data/:table/documents',
      ...data('read'),
      describeRoute({
        tags,
        summary: 'List the documents a record of a table prints',
        operationId: 'visualBuilderListTableDocuments',
        description: `Lists, by title, the documents written for a builder table, which whoever reads its records may print from them. ${dataNote('read')}`,
        responses: {
          200: listResponse(DocumentViewSchema, TablesMetaSchema),
          ...apiErrorResponses,
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', TableParams),
      async (context) => {
        const { table } = context.req.valid('param');
        await tables.get(table);
        const data = await documents.list(table);
        return context.json({ data, meta: { total: data.length } });
      },
    );

    routes.get(
      '/templates',
      ...reader,
      describeRoute({
        tags,
        summary: 'List the builder record templates',
        operationId: 'visualBuilderListTemplates',
        description: `Lists the record templates, by title, or those of one table. ${USE_NOTE}`,
        responses: {
          200: listResponse(TemplateViewSchema, TablesMetaSchema),
          ...apiErrorResponses,
        },
      }),
      apiValidator('query', TemplatesQuery),
      async (context) => {
        const data = await templates.list(context.req.valid('query').table);
        return context.json({ data, meta: { total: data.length } });
      },
    );

    routes.post(
      '/templates',
      ...reader,
      describeRoute({
        tags,
        summary: 'Create a builder record template',
        operationId: 'visualBuilderCreateTemplate',
        description: `Creates a template whose values a new record of a builder table starts with; each value is checked against its field. A template grants nothing: whoever may create records of the table may start one from it, and is offered only the values of the fields they may change. ${USE_NOTE}`,
        responses: {
          201: dataResponse(TemplateViewSchema),
          ...apiErrorResponses,
          409: apiErrorResponse(409),
        },
      }),
      apiValidator('json', TemplateInputSchema),
      async (context) =>
        context.json(
          { data: await templates.create(context.req.valid('json')) },
          201,
        ),
    );

    routes.get(
      '/templates/:template',
      ...reader,
      describeRoute({
        tags,
        summary: 'Read a builder record template',
        operationId: 'visualBuilderGetTemplate',
        description: `Reads a record template. ${USE_NOTE}`,
        responses: {
          200: dataResponse(TemplateViewSchema),
          ...apiErrorResponses,
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', TemplateParams),
      async (context) =>
        context.json({
          data: await templates.get(context.req.valid('param').template),
        }),
    );

    routes.patch(
      '/templates/:template',
      ...reader,
      describeRoute({
        tags,
        summary: 'Update a builder record template',
        operationId: 'visualBuilderUpdateTemplate',
        description: `Changes a template's title or values; the values are checked against its table. ${USE_NOTE}`,
        responses: {
          200: dataResponse(TemplateViewSchema),
          ...apiErrorResponses,
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', TemplateParams),
      apiValidator('json', TemplatePatchSchema),
      async (context) =>
        context.json({
          data: await templates.update(
            context.req.valid('param').template,
            context.req.valid('json'),
          ),
        }),
    );

    routes.delete(
      '/templates/:template',
      ...reader,
      describeRoute({
        tags,
        summary: 'Delete a builder record template',
        operationId: 'visualBuilderDeleteTemplate',
        description: `Deletes a record template; the records started from it stay as they are. ${USE_NOTE}`,
        responses: {
          204: emptyResponse(),
          ...apiErrorResponses,
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', TemplateParams),
      async (context) => {
        await templates.delete(context.req.valid('param').template);
        return context.body(null, 204);
      },
    );

    routes.get(
      '/data/:table/templates',
      ...data('create'),
      describeRoute({
        tags,
        summary: 'List the templates a new record of a table may start from',
        operationId: 'visualBuilderListTableTemplates',
        description: `Lists, by title, the templates of a builder table, each with the values that still fit the table and that the caller may give a new record; a template left with no such value is not listed. ${dataNote('create')}`,
        responses: {
          200: listResponse(TemplateViewSchema, TablesMetaSchema),
          ...apiErrorResponses,
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', TableParams),
      async (context) => {
        const { table } = context.req.valid('param');
        const definition = await tables.get(table);
        const access = await accessOf(context.get('authz'), table, 'create');
        const data = (await templates.list(table)).flatMap((template) => {
          const values = Object.fromEntries(
            Object.entries(currentValues(definition, template.values)).filter(
              ([name]) =>
                !access.hidden?.has(name) && !access.readOnly?.has(name),
            ),
          );
          return Object.keys(values).length ? [{ ...template, values }] : [];
        });
        return context.json({ data, meta: { total: data.length } });
      },
    );

    routes.get(
      '/rules',
      ...reader,
      describeRoute({
        tags,
        summary: 'List the builder rules',
        operationId: 'visualBuilderListRules',
        description: `Lists the rules the visual builder made, by title. ${USE_NOTE}`,
        responses: {
          200: listResponse(RuleViewSchema, TablesMetaSchema),
          ...apiErrorResponses,
        },
      }),
      async (context) => {
        const data = await rules.list();
        return context.json({ data, meta: { total: data.length } });
      },
    );

    routes.post(
      '/rules',
      ...reader,
      describeRoute({
        tags,
        summary: 'Create a builder rule',
        operationId: 'visualBuilderCreateRule',
        description: `Creates a rule that notifies roles and people when a record of a builder table is created, changed or deleted, optionally only when a field holds a value. Only those who may read the table are notified, never the person who made the change. ${USE_NOTE}`,
        responses: {
          201: dataResponse(RuleViewSchema),
          ...apiErrorResponses,
          409: apiErrorResponse(409),
        },
      }),
      apiValidator('json', RuleInputSchema),
      async (context) =>
        context.json(
          { data: await rules.create(context.req.valid('json')) },
          201,
        ),
    );

    routes.get(
      '/rules/:rule',
      ...reader,
      describeRoute({
        tags,
        summary: 'Read a builder rule',
        operationId: 'visualBuilderGetRule',
        description: `Reads a rule. ${USE_NOTE}`,
        responses: {
          200: dataResponse(RuleViewSchema),
          ...apiErrorResponses,
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', RuleParams),
      async (context) =>
        context.json({
          data: await rules.get(context.req.valid('param').rule),
        }),
    );

    routes.patch(
      '/rules/:rule',
      ...reader,
      describeRoute({
        tags,
        summary: 'Update a builder rule',
        operationId: 'visualBuilderUpdateRule',
        description: `Changes what the request names of a rule, or switches it on or off; its name does not change. The rule as it will be is checked against its table. ${USE_NOTE}`,
        responses: {
          200: dataResponse(RuleViewSchema),
          ...apiErrorResponses,
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', RuleParams),
      apiValidator('json', RulePatchSchema),
      async (context) =>
        context.json({
          data: await rules.update(
            context.req.valid('param').rule,
            context.req.valid('json'),
          ),
        }),
    );

    routes.delete(
      '/rules/:rule',
      ...reader,
      describeRoute({
        tags,
        summary: 'Delete a builder rule',
        operationId: 'visualBuilderDeleteRule',
        description: `Deletes a rule; it notifies no one again. ${USE_NOTE}`,
        responses: {
          204: emptyResponse(),
          ...apiErrorResponses,
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', RuleParams),
      async (context) => {
        await rules.delete(context.req.valid('param').rule);
        return context.body(null, 204);
      },
    );

    routes.post(
      '/rules/:rule/run',
      ...reader,
      describeRoute({
        tags,
        summary: 'Run a scheduled builder rule now',
        operationId: 'visualBuilderRunRule',
        description: `Runs a scheduled rule once, now, on every record that meets its conditions, at most ${MAX_SCHEDULED_RECORDS}, as its schedule would; its schedule does not move. Actions that fail are logged and the others go on. ${USE_NOTE}`,
        responses: {
          200: dataResponse(RuleRunSchema),
          ...apiErrorResponses,
          400: apiErrorResponse(400),
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', RuleParams),
      async (context) => {
        const rule = await rules.get(context.req.valid('param').rule);
        if (rule.event !== 'scheduled')
          throw new ApiError({
            status: 'FAILED_PRECONDITION',
            reason: 'RULE_NOT_SCHEDULED',
            domain: VISUAL_BUILDER_NAMESPACE,
            message: 'Only a scheduled rule runs by hand.',
          });
        const records = await runner.run(rule, (name, error) =>
          console.error(
            `Visual builder rule "${name}" could not take an action.`,
            error,
          ),
        );
        return context.json({ data: { records } });
      },
    );

    routes.get(
      '/publicForms',
      ...manager,
      describeRoute({
        tags,
        summary: 'List the public forms',
        operationId: 'visualBuilderListPublicForms',
        description: `Lists the forms anyone may fill in without signing in, by title, or those of one table, each with how many submissions it took in the last day. ${MANAGE_NOTE}`,
        responses: {
          200: listResponse(PublicFormViewSchema, TablesMetaSchema),
          ...apiErrorResponses,
        },
      }),
      apiValidator('query', PublicFormsQuery),
      async (context) => {
        const data = await publicForms.list(context.req.valid('query').table);
        return context.json({ data, meta: { total: data.length } });
      },
    );

    routes.post(
      '/publicForms',
      ...manager,
      describeRoute({
        tags,
        summary: 'Create a public form',
        operationId: 'visualBuilderCreatePublicForm',
        description: `Creates a form anyone may fill in without signing in, at \`/forms/{name}\`, that adds a record to a builder table. It offers only fields a stranger may fill in and must offer every required field; each address may send it \`hourlyLimit\` times an hour, and it takes \`dailyLimit\` submissions a day in all. ${MANAGE_NOTE}`,
        responses: {
          201: dataResponse(PublicFormViewSchema),
          ...writeErrors,
          409: apiErrorResponse(409),
        },
      }),
      apiValidator('json', PublicFormInputSchema),
      async (context) =>
        context.json(
          { data: await publicForms.create(context.req.valid('json')) },
          201,
        ),
    );

    routes.get(
      '/publicForms/:form',
      ...manager,
      describeRoute({
        tags,
        summary: 'Read a public form',
        operationId: 'visualBuilderGetPublicForm',
        description: `Reads a public form. ${MANAGE_NOTE}`,
        responses: {
          200: dataResponse(PublicFormViewSchema),
          ...apiErrorResponses,
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', PublicFormParams),
      async (context) =>
        context.json({
          data: await publicForms.get(context.req.valid('param').form),
        }),
    );

    routes.patch(
      '/publicForms/:form',
      ...manager,
      describeRoute({
        tags,
        summary: 'Update a public form',
        operationId: 'visualBuilderUpdatePublicForm',
        description: `Changes a public form, switches it on or off, or changes its limits; its fields are checked against its table. ${MANAGE_NOTE}`,
        responses: { 200: dataResponse(PublicFormViewSchema), ...writeErrors },
      }),
      apiValidator('param', PublicFormParams),
      apiValidator('json', PublicFormPatchSchema),
      async (context) =>
        context.json({
          data: await publicForms.update(
            context.req.valid('param').form,
            context.req.valid('json'),
          ),
        }),
    );

    routes.delete(
      '/publicForms/:form',
      ...manager,
      describeRoute({
        tags,
        summary: 'Delete a public form',
        operationId: 'visualBuilderDeletePublicForm',
        description: `Deletes a public form; its address stops answering. The records it added stay. ${MANAGE_NOTE}`,
        responses: {
          204: emptyResponse(),
          ...apiErrorResponses,
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', PublicFormParams),
      async (context) => {
        await publicForms.delete(context.req.valid('param').form);
        return context.body(null, 204);
      },
    );

    routes.get(
      '/forms/:form',
      describeRoute({
        tags,
        summary: 'Open a public form',
        operationId: 'visualBuilderOpenPublicForm',
        description:
          'Answers a public form as a visitor sees it, with no credential: its title, its description, its fields and a fresh challenge the submission answers. Nothing of the table or its records. A form switched off is not found.',
        security: [],
        responses: {
          200: dataResponse(OpenPublicFormSchema),
          404: apiErrorResponse(404),
          500: apiErrorResponse(500),
        },
      }),
      apiValidator('param', PublicFormParams),
      async (context) => {
        context.header('Cache-Control', 'no-store');
        return context.json({
          data: await publicForms.open(context.req.valid('param').form),
        });
      },
    );

    routes.post(
      '/forms/:form/submit',
      describeRoute({
        tags,
        summary: 'Send a public form',
        operationId: 'visualBuilderSubmitPublicForm',
        description:
          "Adds a record through a public form, with no credential. The submission answers the challenge the form handed out, once and before it expires (400, `CHALLENGE_FAILED`), and is refused when its address sent the form `hourlyLimit` times in the last hour or the form took `dailyLimit` submissions in the last day (429, `TOO_MANY_SUBMISSIONS`). Answers the form's message, never the record.",
        security: [],
        responses: {
          201: dataResponse(FormSubmittedSchema),
          400: apiErrorResponse(400),
          404: apiErrorResponse(404),
          413: apiErrorResponse(413),
          429: apiErrorResponse(429),
          500: apiErrorResponse(500),
        },
      }),
      bodyLimit({
        maxSize: MAX_SUBMISSION_BYTES,
        onError: () => {
          throw new ApiError({
            status: 'INVALID_ARGUMENT',
            reason: 'SUBMISSION_TOO_LARGE',
            domain: VISUAL_BUILDER_NAMESPACE,
            httpStatus: 413,
            message: 'The submission is too large.',
          });
        },
      }),
      apiValidator('param', PublicFormParams),
      apiValidator('json', FormSubmissionSchema),
      async (context) => {
        const { record, table, message } = await publicForms.submit(
          context.req.valid('param').form,
          context.req.valid('json'),
          authentication.clientAddress(
            context.req.raw,
            getClientAddress(context),
          ),
        );
        await fire(undefined, { table, event: 'created', after: record });
        return context.json(
          { data: message === undefined ? {} : { message } },
          201,
        );
      },
    );

    routes.get(
      '/webhooks',
      ...manager,
      describeRoute({
        tags,
        summary: 'List the builder webhooks',
        operationId: 'visualBuilderListWebhooks',
        description: `Lists the webhooks that send record changes to other systems, by title, or those of one table. ${MANAGE_NOTE}`,
        responses: {
          200: listResponse(WebhookViewSchema, TablesMetaSchema),
          ...apiErrorResponses,
        },
      }),
      apiValidator('query', WebhooksQuery),
      async (context) => {
        const data = await webhooks.list(context.req.valid('query').table);
        return context.json({ data, meta: { total: data.length } });
      },
    );

    routes.post(
      '/webhooks',
      ...manager,
      describeRoute({
        tags,
        summary: 'Create a builder webhook',
        operationId: 'visualBuilderCreateWebhook',
        description: `Creates a webhook that sends a table's record changes to an address, as a JSON \`POST\` signed with a key of its own; the whole record is sent, restricted fields included. The address must be \`https\` and its name must resolve to public addresses only (400 on \`url\`), unless the application's \`visualBuilder.webhooks\` allows \`http\` or private networks; the server itself and link-local or metadata addresses are always refused, and the check is made again on every delivery. ${MANAGE_NOTE}`,
        responses: {
          201: dataResponse(WebhookViewSchema),
          ...writeErrors,
          409: apiErrorResponse(409),
        },
      }),
      apiValidator('json', WebhookInputSchema),
      async (context) =>
        context.json(
          { data: await webhooks.create(context.req.valid('json')) },
          201,
        ),
    );

    routes.get(
      '/webhooks/:webhook',
      ...manager,
      describeRoute({
        tags,
        summary: 'Read a builder webhook',
        operationId: 'visualBuilderGetWebhook',
        description: `Reads a webhook, with its signing key. ${MANAGE_NOTE}`,
        responses: {
          200: dataResponse(WebhookViewSchema),
          ...apiErrorResponses,
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', WebhookParams),
      async (context) =>
        context.json({
          data: await webhooks.get(context.req.valid('param').webhook),
        }),
    );

    routes.patch(
      '/webhooks/:webhook',
      ...manager,
      describeRoute({
        tags,
        summary: 'Update a builder webhook',
        operationId: 'visualBuilderUpdateWebhook',
        description: `Changes a webhook's title, events or address, or switches it on or off; a new address is checked as on creation. ${MANAGE_NOTE}`,
        responses: { 200: dataResponse(WebhookViewSchema), ...writeErrors },
      }),
      apiValidator('param', WebhookParams),
      apiValidator('json', WebhookPatchSchema),
      async (context) =>
        context.json({
          data: await webhooks.update(
            context.req.valid('param').webhook,
            context.req.valid('json'),
          ),
        }),
    );

    routes.delete(
      '/webhooks/:webhook',
      ...manager,
      describeRoute({
        tags,
        summary: 'Delete a builder webhook',
        operationId: 'visualBuilderDeleteWebhook',
        description: `Deletes a webhook and its deliveries. ${MANAGE_NOTE}`,
        responses: {
          204: emptyResponse(),
          ...apiErrorResponses,
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', WebhookParams),
      async (context) => {
        await webhooks.delete(context.req.valid('param').webhook);
        return context.body(null, 204);
      },
    );

    routes.post(
      '/webhooks/:webhook/ping',
      ...manager,
      describeRoute({
        tags,
        summary: 'Send a test delivery of a builder webhook',
        operationId: 'visualBuilderPingWebhook',
        description: `Sends a \`ping\` event to the webhook's address now, switched on or not, and answers how it went: the status the other system answered, or why it was not reached. ${MANAGE_NOTE}`,
        responses: {
          200: dataResponse(WebhookDeliverySchema),
          ...apiErrorResponses,
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', WebhookParams),
      async (context) =>
        context.json({
          data: await webhooks.ping(context.req.valid('param').webhook),
        }),
    );

    routes.post(
      '/webhooks/:webhook/rotateSecret',
      ...manager,
      describeRoute({
        tags,
        summary: 'Give a builder webhook a new signing key',
        operationId: 'visualBuilderRotateWebhookSecret',
        description: `Replaces the key a webhook signs its deliveries with; deliveries from then on are signed with the new key. ${MANAGE_NOTE}`,
        responses: {
          200: dataResponse(WebhookViewSchema),
          ...apiErrorResponses,
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', WebhookParams),
      async (context) =>
        context.json({
          data: await webhooks.rotateSecret(context.req.valid('param').webhook),
        }),
    );

    routes.get(
      '/webhooks/:webhook/deliveries',
      ...manager,
      describeRoute({
        tags,
        summary: 'List the last deliveries of a builder webhook',
        operationId: 'visualBuilderListWebhookDeliveries',
        description: `Lists the last ${KEPT_DELIVERIES} deliveries of a webhook, the latest first, each with the status the other system answered or why it was not reached. A failed delivery is not sent again. ${MANAGE_NOTE}`,
        responses: {
          200: listResponse(WebhookDeliverySchema, TablesMetaSchema),
          ...apiErrorResponses,
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('param', WebhookParams),
      async (context) => {
        const data = await webhooks.deliveries(
          context.req.valid('param').webhook,
        );
        return context.json({ data, meta: { total: data.length } });
      },
    );

    routes.get(
      '/recipients',
      ...reader,
      describeRoute({
        tags,
        summary: 'List whom a builder rule may notify',
        operationId: 'visualBuilderListRecipients',
        description: `Answers every role, and the people whose name, user name or email matches \`search\` together with those \`ids\` names, for choosing whom a rule notifies. ${USE_NOTE}`,
        responses: {
          200: dataResponse(RecipientOptionsSchema),
          ...apiErrorResponses,
        },
      }),
      apiValidator('query', RecipientsQuery),
      async (context) => {
        const { search, ids } = context.req.valid('query');
        const people = directory();
        const named = ids
          ? await people.users(ids.split(',').filter(Boolean))
          : [];
        const found = search ? await people.searchUsers(search) : [];
        const seen = new Set(named.map(({ id }) => id));
        const data: RecipientOptions = {
          roles: await people.roles(),
          users: [...named, ...found.filter(({ id }) => !seen.has(id))],
        };
        return context.json({ data });
      },
    );

    routes.post(
      '/exportCode',
      ...manager,
      describeRoute({
        tags,
        summary: 'Export builder tables and their pages as code',
        operationId: 'visualBuilderExportCode',
        description: `Answers the TypeScript files of the tables and the pages that show them, for an application made from the default template: a migration per table that takes over the builder table's records, a records API with business permissions, and the pages; the external tables their external blocks show are exported for reading only, through the connection they were registered from. Nothing is changed until the application runs the migrations. Rules and related blocks are not exported, and a table is exported only with the tables its links link to (400, \`LINK_TARGET_NOT_EXPORTED\`). ${MANAGE_NOTE}`,
        responses: {
          200: dataResponse(ExportResultSchema),
          ...writeErrors,
        },
      }),
      apiValidator('json', ExportRequestSchema),
      async (context) => {
        const input = context.req.valid('json');
        const chosen = await Promise.all(
          input.tables.map((name) => tables.get(name)),
        );
        const names = new Set(input.tables);
        const data = generateExport({
          module: input.module,
          title: input.title,
          tables: chosen,
          pages: await pages.list(),
          rules: (await rules.list()).filter((rule) => names.has(rule.table))
            .length,
          documents: (await documents.list()).filter((document) =>
            names.has(document.table),
          ).length,
          publicForms: (await publicForms.list()).filter((form) =>
            names.has(form.table),
          ).length,
          externalTables: await external.list(),
          externalConnections: external.connections(),
          now: new Date(),
        });
        return context.json({ data });
      },
    );

    routes.route(
      '/',
      externalRoutes(
        external,
        {
          signedIn: every(
            authentication.required(),
            authorization.middleware(),
          ) as MiddlewareHandler<AuthorizationEnv>,
          reader: every(...reader) as MiddlewareHandler<AuthorizationEnv>,
          lister: every(...lister) as MiddlewareHandler<AuthorizationEnv>,
          manager: every(...manager) as MiddlewareHandler<AuthorizationEnv>,
        },
        sources,
        async (userId) => {
          if (!container.has(userManagementServiceToken)) return undefined;
          const user = await container
            .resolve(userManagementServiceToken)
            .get(userId)
            .catch(() => undefined);
          return user
            ? { username: user.username, email: user.email }
            : undefined;
        },
      ),
    );

    router.route(`/${VISUAL_BUILDER_NAMESPACE}`, routes);
    return router;
  });

const routes: readonly AppRouteContribution<AppPluginApplication>[] = [
  apiRoutes,
];

export default routes;
