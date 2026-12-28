import path from 'node:path';

import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import { notificationServiceToken } from '@nocobase/app-plugin-notification/server';
import { userManagementServiceToken } from '@nocobase/app-plugin-users/server/tokens';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  ApiError,
  findApiDocumentSchemaProblems,
  findUndeclaredApiRoutes,
  generateApiDocument,
} from '@nocobase/app-server/router';
import { createDatabaseTest } from '@nocobase/app-testing/server';
import { databaseManagerToken, type DatabaseConnection } from '@nocobase/db';
import { ServiceContainer } from '@nocobase/service-provider';
import { describe, expect, it, vi } from 'vitest';

import routes, { apiRoutes } from '../../server/routes/index.js';
import { restartsIds } from '../../server/tables/empty.js';
import {
  solveChallenge,
  type OpenPublicForm,
} from '../../shared/public-forms.js';
import {
  BUILDER_MANAGE,
  BUILDER_USE,
  type StudioAction,
} from '../../shared/access.js';

type Identity =
  | { readonly signedIn: false }
  | {
      readonly signedIn: true;
      /**
       * What the caller holds: a builder action (`use`, `manage`), `permissionSets.read`, or an action on a table's
       * data as `<table>.<action>`, `*` standing for every table.
       */
      readonly holds: readonly string[];
      /** The user making the request; `ME` when absent. */
      readonly user?: string;
    };

interface Access {
  readonly resource: { readonly type: string; readonly id: string };
  readonly action: string;
}

/** The rest of the application, for rules: who holds each role, what each person may do, and their accounts. */
interface Directory {
  readonly roles: Readonly<Record<string, readonly string[]>>;
  /** Per user id, what they hold, as `Identity.holds`. */
  readonly people: Readonly<Record<string, readonly string[]>>;
}

/** The user every signed-in request is made by. */
const ME = 'u-me';

/** How the application is configured: whether it switches renaming fields on, and its NODE_ENV. */
interface Setup {
  readonly allowFieldRename?: boolean;
  readonly nodeEnv?: string;
}

async function application(
  identity: () => Identity,
  connection?: DatabaseConnection,
  directory: Directory = { roles: {}, people: {} },
  setup: Setup = {},
) {
  const required = vi.fn();
  const checked = vi.fn();
  const notified = vi.fn((kind: string, input: unknown) => {
    void kind;
    void input;
    return Promise.resolve({});
  });
  const container = new ServiceContainer();
  container.singleton(authenticationToken, () => ({
    clientAddress: () => '203.0.113.7',
    required:
      () =>
      async (
        context: { json: (body: unknown, status: number) => unknown },
        next: () => Promise<void>,
      ) => {
        if (!identity().signedIn)
          return context.json({ code: 'UNAUTHENTICATED' }, 401);
        await next();
        return undefined;
      },
  }));
  const holdsAs = (who: Identity, { resource, action }: Access) => {
    if (!who.signedIn) return false;
    if (
      resource.type === 'visualBuilder.table' ||
      resource.type === 'visualBuilder.field'
    )
      return (
        who.holds.includes(`${resource.id}.${action}`) ||
        who.holds.includes(`*.${action}`)
      );
    if (resource.id === 'authorization.permission-sets')
      return who.holds.includes(`permissionSets.${action}`);
    return who.holds.includes(action);
  };
  const holds = (access: Access) => holdsAs(identity(), access);
  container.singleton(authorizationToken, () => ({
    permissionSets: {
      list: () =>
        Promise.resolve(
          Object.keys(directory.roles).map((key) => ({ key, title: key })),
        ),
      listAssignments: (key: string) =>
        Promise.resolve(
          (directory.roles[key] ?? []).map((id) => ({
            subject: { type: 'user', id },
          })),
        ),
    },
    subjects: { resolveFor: () => Promise.resolve([]) },
    for: ({ principal }: { principal: { id: string } }) => ({
      can: (access: Access) =>
        Promise.resolve(
          holdsAs(
            { signedIn: true, holds: directory.people[principal.id] ?? [] },
            access,
          ),
        ),
    }),
    middleware:
      () =>
      async (
        context: { set: (key: string, value: unknown) => void },
        next: () => Promise<void>,
      ) => {
        context.set('authz', {
          identity: {
            principal: {
              type: 'user',
              id: (() => {
                const who = identity();
                return (who.signedIn && who.user) || ME;
              })(),
            },
          },
          require: (access: Access) => {
            required(access);
            if (!holds(access))
              throw new ApiError({
                status: 'PERMISSION_DENIED',
                reason: 'AUTHORIZATION_DENIED',
                domain: 'authorization',
                message: 'Denied.',
              });
            return Promise.resolve();
          },
          can: (access: Access) => {
            checked(access);
            return Promise.resolve(holds(access));
          },
          // `root` in what the caller holds stands for an unrestricted identity.
          snapshot: () => {
            const who = identity();
            return Promise.resolve({
              unrestricted: who.signedIn && who.holds.includes('root'),
            });
          },
        });
        await next();
      },
  }));
  container.singleton(databaseManagerToken, () => {
    if (!connection) throw new Error('This test has no database.');
    return { connection: () => connection } as never;
  });
  container.singleton(userManagementServiceToken, () => {
    const user = (id: string) => ({
      id,
      name: id.replace(/^u-/, ''),
      email: `${id}@example.com`,
    });
    const known = () => [ME, ...Object.keys(directory.people)];
    return {
      get: (id: string) =>
        known().includes(id)
          ? Promise.resolve(user(id))
          : Promise.reject(new Error('No such user.')),
      list: ({ search }: { search?: string }) =>
        Promise.resolve({
          items: known()
            .filter((id) => !search || id.includes(search))
            .map(user),
        }),
    } as never;
  });
  container.singleton(
    notificationServiceToken,
    () => ({ notify: notified }) as never,
  );
  const app = {
    container,
    nodeEnv: setup.nodeEnv ?? 'test',
    config: {
      get: (key: string) =>
        key === 'visualBuilder' && setup.allowFieldRename !== undefined
          ? { allowFieldRename: setup.allowFieldRename }
          : undefined,
    },
  } as unknown as AppPluginApplication;
  return {
    router: await apiRoutes.createRouter(app),
    required,
    checked,
    notified,
  };
}

describe('GET /api/visualBuilder/me', () => {
  it('answers whether a holder of «Use» may also manage tables', async () => {
    let holds: StudioAction[] = ['use'];
    const { router, required, checked } = await application(() => ({
      signedIn: true,
      holds,
    }));

    const user = await router.request('/visualBuilder/me');
    expect(user.status).toBe(200);
    expect(await user.json()).toEqual({
      data: { manageTables: false, renameFields: false },
    });
    expect(required).toHaveBeenCalledWith(BUILDER_USE);
    expect(checked).toHaveBeenCalledWith(BUILDER_MANAGE);

    holds = ['use', 'manage'];
    const manager = await router.request('/visualBuilder/me');
    expect(await manager.json()).toEqual({
      data: { manageTables: true, renameFields: false },
    });
  });

  it('refuses whoever does not hold «Use», even with «Manage tables»', async () => {
    let identity: Identity = { signedIn: true, holds: [] };
    const { router, checked } = await application(() => identity);

    const denied = await router.request('/visualBuilder/me');
    expect(denied.status).toBe(403);
    expect(await denied.json()).toEqual({
      error: expect.objectContaining({ reason: 'AUTHORIZATION_DENIED' }),
    });

    identity = { signedIn: true, holds: ['manage'] };
    expect((await router.request('/visualBuilder/me')).status).toBe(403);
    expect(checked).not.toHaveBeenCalled();

    identity = { signedIn: false };
    expect((await router.request('/visualBuilder/me')).status).toBe(401);
  });

  it('declares itself in the API document', async () => {
    const { router } = await application(() => ({
      signedIn: true,
      holds: ['use'],
    }));
    expect(findUndeclaredApiRoutes(router)).toEqual([]);
    const document = await generateApiDocument(router, {
      info: { title: 'Test', version: '1.0.0' },
    });
    expect(findApiDocumentSchemaProblems(document)).toEqual([]);
    expect(
      Object.values(document.paths ?? {}).flatMap((item) =>
        (['get', 'post', 'patch', 'delete'] as const).flatMap((method) =>
          item?.[method]?.operationId ? [item[method].operationId] : [],
        ),
      ),
    ).toEqual([
      'visualBuilderGetMe',
      'visualBuilderPreviewChange',
      'visualBuilderListTables',
      'visualBuilderCreateTable',
      'visualBuilderGetTable',
      'visualBuilderUpdateTable',
      'visualBuilderDeleteTable',
      'visualBuilderPreviewEmptyTable',
      'visualBuilderEmptyTable',
      'visualBuilderCreateField',
      'visualBuilderUpdateField',
      'visualBuilderDeleteField',
      'visualBuilderRenameField',
      'visualBuilderListDataTables',
      'visualBuilderGetDataTable',
      'visualBuilderListRecords',
      'visualBuilderCreateRecord',
      'visualBuilderRecordTotals',
      'visualBuilderRecordPoints',
      'visualBuilderExportRecords',
      'visualBuilderListPeople',
      'visualBuilderListLinkOptions',
      'visualBuilderImportRecords',
      'visualBuilderBatchUpdateRecords',
      'visualBuilderGetRecord',
      'visualBuilderUpdateRecord',
      'visualBuilderDeleteRecord',
      'visualBuilderGetRecordLabels',
      'visualBuilderListRecordChanges',
      'visualBuilderListTrash',
      'visualBuilderRestoreRecord',
      'visualBuilderListRecordComments',
      'visualBuilderCreateRecordComment',
      'visualBuilderListMentionablePeople',
      'visualBuilderDeleteRecordComment',
      'visualBuilderListRecordFiles',
      'visualBuilderUploadRecordFile',
      'visualBuilderDownloadRecordFile',
      'visualBuilderDeleteRecordFile',
      'visualBuilderListPages',
      'visualBuilderCreatePage',
      'visualBuilderGetPage',
      'visualBuilderUpdatePage',
      'visualBuilderDeletePage',
      'visualBuilderListPageViews',
      'visualBuilderGetPageView',
      'visualBuilderListDocuments',
      'visualBuilderCreateDocument',
      'visualBuilderGetDocument',
      'visualBuilderUpdateDocument',
      'visualBuilderDeleteDocument',
      'visualBuilderListTableDocuments',
      'visualBuilderListTemplates',
      'visualBuilderCreateTemplate',
      'visualBuilderGetTemplate',
      'visualBuilderUpdateTemplate',
      'visualBuilderDeleteTemplate',
      'visualBuilderListTableTemplates',
      'visualBuilderListRules',
      'visualBuilderCreateRule',
      'visualBuilderGetRule',
      'visualBuilderUpdateRule',
      'visualBuilderDeleteRule',
      'visualBuilderRunRule',
      'visualBuilderListPublicForms',
      'visualBuilderCreatePublicForm',
      'visualBuilderGetPublicForm',
      'visualBuilderUpdatePublicForm',
      'visualBuilderDeletePublicForm',
      'visualBuilderOpenPublicForm',
      'visualBuilderSubmitPublicForm',
      'visualBuilderListWebhooks',
      'visualBuilderCreateWebhook',
      'visualBuilderGetWebhook',
      'visualBuilderUpdateWebhook',
      'visualBuilderDeleteWebhook',
      'visualBuilderPingWebhook',
      'visualBuilderRotateWebhookSecret',
      'visualBuilderListWebhookDeliveries',
      'visualBuilderListRecipients',
      'visualBuilderExportCode',
      'visualBuilderListExternalConnections',
      'visualBuilderListExternalSources',
      'visualBuilderCreateExternalSource',
      'visualBuilderTestExternalSource',
      'visualBuilderUpdateExternalSource',
      'visualBuilderDeleteExternalSource',
      'visualBuilderListPhysicalTables',
      'visualBuilderInspectExternalTable',
      'visualBuilderListExternalTables',
      'visualBuilderRegisterExternalTables',
      'visualBuilderGetExternalTable',
      'visualBuilderUpdateExternalTable',
      'visualBuilderDeleteExternalTable',
      'visualBuilderRefreshExternalTable',
      'visualBuilderListExternalDataTables',
      'visualBuilderGetExternalDataTable',
      'visualBuilderListExternalRecords',
      'visualBuilderCreateExternalRecord',
      'visualBuilderGetExternalRecord',
      'visualBuilderUpdateExternalRecord',
      'visualBuilderDeleteExternalRecord',
      'visualBuilderListExternalChanges',
    ]);
  });

  it('contributes only the builder API', () => {
    expect(routes).toEqual([apiRoutes]);
  });
});

const test = createDatabaseTest({
  migrations: [
    {
      packageName: '@nocobase/app-plugin-visual-builder',
      directory: path.resolve(import.meta.dirname, '../../database/migrations'),
    },
  ],
});

const json = (body: unknown, method = 'POST') => ({
  method,
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
});

const loans = {
  name: 'loanRequests',
  title: 'Empréstimos',
  fields: [
    { name: 'borrower', kind: 'text', title: 'Quem pegou', required: true },
  ],
};

describe('/api/visualBuilder/tables', () => {
  test('lets a holder of «Use» read the tables and only a holder of «Manage tables» change them', async ({
    connection,
  }) => {
    let holds: StudioAction[] = ['use', 'manage'];
    const { router } = await application(
      () => ({ signedIn: true, holds }),
      connection,
    );

    const created = await router.request('/visualBuilder/tables', json(loans));
    expect(created.status).toBe(201);
    expect(await created.json()).toMatchObject({
      data: { name: 'loanRequests', tableName: 'bb_loan_requests' },
    });

    holds = ['use'];
    const list = await router.request('/visualBuilder/tables');
    expect(await list.json()).toMatchObject({
      data: [{ name: 'loanRequests', title: 'Empréstimos' }],
      meta: { total: 1 },
    });
    expect(
      (await router.request('/visualBuilder/tables/loanRequests')).status,
    ).toBe(200);
    for (const [path, init] of [
      ['/visualBuilder/tables', json({ ...loans, name: 'other' })],
      [
        '/visualBuilder/previewChange',
        json({ type: 'dropTable', table: 'loanRequests' }),
      ],
      ['/visualBuilder/tables/loanRequests', json({ title: 'X' }, 'PATCH')],
      [
        '/visualBuilder/tables/loanRequests?confirm=loanRequests',
        { method: 'DELETE' },
      ],
      [
        '/visualBuilder/tables/loanRequests/fields',
        json({ name: 'notes', kind: 'longText', title: 'Notas' }),
      ],
      [
        '/visualBuilder/tables/loanRequests/fields/borrower',
        json({ title: 'X' }, 'PATCH'),
      ],
      [
        '/visualBuilder/tables/loanRequests/fields/borrower?confirm=borrower',
        { method: 'DELETE' },
      ],
      [
        '/visualBuilder/tables/loanRequests/fields/borrower/rename',
        json({ name: 'person' }),
      ],
    ] as const) {
      expect(
        (await router.request(path, init)).status,
        `${init.method} ${path}`,
      ).toBe(403);
    }

    holds = [];
    expect((await router.request('/visualBuilder/tables')).status).toBe(403);
  });

  test('previews a drop, refuses it unconfirmed, and drops it confirmed', async ({
    connection,
  }) => {
    const { router } = await application(
      () => ({ signedIn: true, holds: ['use', 'manage'] }),
      connection,
    );
    await router.request('/visualBuilder/tables', json(loans));

    const preview = await router.request(
      '/visualBuilder/previewChange',
      json({ type: 'dropTable', table: 'loanRequests' }),
    );
    expect(await preview.json()).toMatchObject({
      data: { destructive: true, affectedRecords: 0 },
    });

    const refused = await router.request('/visualBuilder/tables/loanRequests', {
      method: 'DELETE',
    });
    expect(refused.status).toBe(400);
    expect(await refused.json()).toMatchObject({
      error: { reason: 'CONFIRMATION_REQUIRED', domain: 'visualBuilder' },
    });

    const dropped = await router.request(
      '/visualBuilder/tables/loanRequests?confirm=loanRequests',
      { method: 'DELETE' },
    );
    expect(dropped.status).toBe(204);
    expect(
      (await router.request('/visualBuilder/tables/loanRequests')).status,
    ).toBe(404);
  });

  test('empties a table only for a holder of «Manage tables», confirmed, and lets an import replace its records', async ({
    connection,
  }) => {
    let holds: readonly string[] = ['use', 'manage', '*.create', '*.read'];
    const { router } = await application(
      () => ({ signedIn: true, holds }),
      connection,
    );
    await router.request('/visualBuilder/tables', json(loans));
    for (const borrower of ['Ana', 'Bia'])
      await router.request(
        '/visualBuilder/data/loanRequests/records',
        json({ values: { borrower } }),
      );

    const preview = await router.request(
      '/visualBuilder/tables/loanRequests/emptyPreview',
    );
    expect(await preview.json()).toEqual({
      data: { records: 2, linked: [], restartsIds: restartsIds(connection) },
    });
    const refused = await router.request(
      '/visualBuilder/tables/loanRequests/empty',
      json({ confirm: 'Empréstimos' }),
    );
    expect(refused.status).toBe(400);
    expect(await refused.json()).toMatchObject({
      error: { reason: 'CONFIRMATION_REQUIRED', domain: 'visualBuilder' },
    });
    const emptied = await router.request(
      '/visualBuilder/tables/loanRequests/empty',
      json({ confirm: 'loanRequests' }),
    );
    expect(emptied.status).toBe(200);
    expect(await emptied.json()).toEqual({
      data: { deleted: 2, idsRestarted: restartsIds(connection) },
    });

    const replace = {
      csv: 'Quem pegou\nCaio',
      replace: true,
      confirm: 'loanRequests',
    };
    expect(
      await (
        await router.request(
          '/visualBuilder/data/loanRequests/records/import',
          json(replace),
        )
      ).json(),
    ).toMatchObject({ data: { created: 1, deleted: 0 } });

    // Creating records is not emptying the table.
    holds = ['use', '*.create', '*.read'];
    for (const path of [
      '/visualBuilder/tables/loanRequests/emptyPreview',
      '/visualBuilder/tables/loanRequests/empty',
      '/visualBuilder/data/loanRequests/records/import',
    ])
      expect(
        (
          await router.request(
            path,
            path.endsWith('emptyPreview')
              ? {}
              : json(
                  path.endsWith('empty')
                    ? { confirm: 'loanRequests' }
                    : replace,
                ),
          )
        ).status,
      ).toBe(403);
    expect(
      (
        await router.request(
          '/visualBuilder/data/loanRequests/records/import',
          json({ csv: 'Quem pegou\nDani' }),
        )
      ).status,
    ).toBe(200);
  });

  test('refuses invalid names and choice fields without choices', async ({
    connection,
  }) => {
    const { router } = await application(
      () => ({ signedIn: true, holds: ['use', 'manage'] }),
      connection,
    );
    for (const body of [
      { ...loans, name: 'Loan_requests' },
      { ...loans, fields: [{ name: 'id', kind: 'text', title: 'Id' }] },
      {
        ...loans,
        fields: [{ name: 'status', kind: 'choice', title: 'Status' }],
      },
      {
        ...loans,
        fields: [{ name: 'size', kind: 'text', title: 'S', choices: ['a'] }],
      },
    ])
      expect(
        (await router.request('/visualBuilder/tables', json(body))).status,
      ).toBe(400);
  });
});

describe('/api/visualBuilder/data', () => {
  const builder = ['use', 'manage'];

  async function withTables(connection: DatabaseConnection) {
    let holds: readonly string[] = builder;
    const { router, required } = await application(
      () => ({ signedIn: true, holds }),
      connection,
    );
    for (const table of [loans, { ...loans, name: 'assets', title: 'Bens' }])
      expect(
        (await router.request('/visualBuilder/tables', json(table))).status,
      ).toBe(201);
    return {
      router,
      required,
      as: (next: readonly string[]) => {
        holds = next;
      },
    };
  }

  test('grants each action on each table apart, and the builder permissions none of them', async ({
    connection,
  }) => {
    const { router, as } = await withTables(connection);

    // Building is not reading the data.
    expect(
      (await router.request('/visualBuilder/data/loanRequests')).status,
    ).toBe(403);
    expect(await (await router.request('/visualBuilder/data')).json()).toEqual({
      data: [],
      meta: { total: 0 },
    });

    as(['loanRequests.read']);
    expect(
      await (await router.request('/visualBuilder/data')).json(),
    ).toMatchObject({
      data: [{ name: 'loanRequests' }],
      meta: { total: 1 },
    });
    expect(
      await (await router.request('/visualBuilder/data/loanRequests')).json(),
    ).toMatchObject({
      data: {
        name: 'loanRequests',
        permissions: { create: false, update: false, delete: false },
      },
    });
    expect((await router.request('/visualBuilder/data/assets')).status).toBe(
      403,
    );
    expect(
      (await router.request('/visualBuilder/data/assets/records')).status,
    ).toBe(403);
    expect(
      (
        await router.request(
          '/visualBuilder/data/loanRequests/records',
          json({ values: { borrower: 'Ana' } }),
        )
      ).status,
    ).toBe(403);

    as(['loanRequests.read', 'loanRequests.create']);
    const created = await router.request(
      '/visualBuilder/data/loanRequests/records',
      json({ values: { borrower: 'Ana' } }),
    );
    expect(created.status).toBe(201);
    const record = ((await created.json()) as { data: { id: number } }).data;
    expect(record).toMatchObject({ borrower: 'Ana', id: expect.any(Number) });

    const path = `/visualBuilder/data/loanRequests/records/${record.id}`;
    expect(
      (
        await router.request(
          path,
          json({ values: { borrower: 'Bia' } }, 'PATCH'),
        )
      ).status,
    ).toBe(403);
    expect((await router.request(path, { method: 'DELETE' })).status).toBe(403);

    as(['*.read', '*.update', '*.delete']);
    const updated = await router.request(
      path,
      json({ values: { borrower: 'Bia' } }, 'PATCH'),
    );
    expect(await updated.json()).toMatchObject({ data: { borrower: 'Bia' } });
    expect(
      await (
        await router.request('/visualBuilder/data/loanRequests/records')
      ).json(),
    ).toMatchObject({
      data: [{ id: record.id, borrower: 'Bia' }],
      meta: { page: 1, pageSize: 20, total: 1 },
    });
    expect((await router.request(path, { method: 'DELETE' })).status).toBe(204);
    expect((await router.request(path)).status).toBe(404);
    expect((await router.request('/visualBuilder/data/missing')).status).toBe(
      404,
    );
  });

  test('refuses values that do not fit the fields, naming each one', async ({
    connection,
  }) => {
    const { router, as } = await withTables(connection);
    as(['loanRequests.create']);

    const refused = await router.request(
      '/visualBuilder/data/loanRequests/records',
      json({ values: { id: 5, nickname: 'x' } }),
    );
    expect(refused.status).toBe(400);
    const body = (await refused.json()) as {
      error: { reason: string; fieldViolations: { field: string }[] };
    };
    expect(body.error.reason).toBe('INVALID_INPUT');
    expect(body.error.fieldViolations.map(({ field }) => field).sort()).toEqual(
      ['values.borrower', 'values.id', 'values.nickname'],
    );
  });

  test('lists the tables to whoever edits roles, so a role can be granted them', async ({
    connection,
  }) => {
    const { router, as } = await withTables(connection);
    as(['permissionSets.read']);
    expect(
      await (await router.request('/visualBuilder/tables')).json(),
    ).toMatchObject({
      meta: { total: 2 },
    });
    expect((await router.request('/visualBuilder/tables/assets')).status).toBe(
      403,
    );
    as([]);
    expect((await router.request('/visualBuilder/tables')).status).toBe(403);
  });
});

describe('/api/visualBuilder/pages and /pageViews', () => {
  const desk = {
    name: 'loanDesk',
    title: 'Balcão',
    table: 'loanRequests',
    blocks: [
      { kind: 'table', fields: ['borrower'] },
      { kind: 'form', fields: ['borrower'] },
    ],
  };

  test('lets a holder of «Use» build pages, and shows each page only to who may read its table', async ({
    connection,
  }) => {
    let holds: readonly string[] = ['use', 'manage'];
    const { router } = await application(
      () => ({ signedIn: true, holds }),
      connection,
    );
    for (const table of [loans, { ...loans, name: 'assets', title: 'Bens' }])
      expect(
        (await router.request('/visualBuilder/tables', json(table))).status,
      ).toBe(201);

    holds = ['use'];
    const created = await router.request('/visualBuilder/pages', json(desk));
    expect(created.status).toBe(201);
    expect(
      (
        await router.request(
          '/visualBuilder/pages',
          json({ ...desk, name: 'assetDesk', table: 'assets' }),
        )
      ).status,
    ).toBe(201);
    const refused = await router.request(
      '/visualBuilder/pages',
      json({
        ...desk,
        name: 'badDesk',
        blocks: [{ kind: 'form', fields: [] }],
      }),
    );
    expect(refused.status).toBe(400);
    // A block takes one of the widths of the page's row, not any number of twelfths.
    expect(
      (
        await router.request(
          '/visualBuilder/pages/loanDesk',
          json(
            { blocks: [{ kind: 'table', width: 5, fields: ['borrower'] }] },
            'PATCH',
          ),
        )
      ).status,
    ).toBe(400);
    const patched = await router.request(
      '/visualBuilder/pages/loanDesk',
      json({ title: 'Balcão de empréstimos' }, 'PATCH'),
    );
    expect(await patched.json()).toEqual({
      data: expect.objectContaining({ title: 'Balcão de empréstimos' }),
    });

    // Building pages grants nothing on the data, so the builder sees no page to open.
    expect(
      await (await router.request('/visualBuilder/pageViews')).json(),
    ).toEqual({ data: [], meta: { total: 0 } });
    expect(
      (await router.request('/visualBuilder/pageViews/loanDesk')).status,
    ).toBe(403);

    holds = ['loanRequests.read', 'loanRequests.create'];
    expect((await router.request('/visualBuilder/pages')).status).toBe(403);
    const views = await router.request('/visualBuilder/pageViews');
    expect(
      ((await views.json()) as { data: { name: string }[] }).data.map(
        ({ name }) => name,
      ),
    ).toEqual(['loanDesk']);
    const open = await router.request('/visualBuilder/pageViews/loanDesk');
    expect(await open.json()).toEqual({
      data: {
        page: expect.objectContaining({
          name: 'loanDesk',
          table: 'loanRequests',
        }),
        table: expect.objectContaining({
          name: 'loanRequests',
          permissions: expect.objectContaining({
            create: true,
            update: false,
            delete: false,
          }),
        }),
        related: [],
      },
    });
    expect(
      (await router.request('/visualBuilder/pageViews/assetDesk')).status,
    ).toBe(403);
    expect(
      (await router.request('/visualBuilder/pageViews/nothing')).status,
    ).toBe(404);

    holds = ['use'];
    expect(
      (
        await router.request('/visualBuilder/pages/loanDesk', {
          method: 'DELETE',
        })
      ).status,
    ).toBe(204);
    expect((await router.request('/visualBuilder/pages/loanDesk')).status).toBe(
      404,
    );
  });
});

describe('/api/visualBuilder/rules', () => {
  const loanDesk = {
    name: 'loanDesk',
    title: 'Balcão',
    table: 'loanRequests',
    blocks: [{ kind: 'table', fields: ['borrower', 'status'] }],
  };
  const withStatus = {
    ...loans,
    fields: [
      ...loans.fields,
      {
        name: 'status',
        kind: 'choice',
        title: 'Situação',
        choices: ['Pedido', 'Aprovado'],
      },
    ],
  };

  test('notifies the roles and people a rule names who may read the table, never the actor', async ({
    connection,
  }) => {
    let holds: readonly string[] = ['use', 'manage'];
    const { router, notified } = await application(
      () => ({ signedIn: true, holds }),
      connection,
      {
        roles: { loans: ['u-ana', 'u-bia', ME], visitors: ['u-caio'] },
        people: {
          'u-ana': ['loanRequests.read'],
          'u-bia': [],
          'u-caio': ['*.read'],
          'u-dani': ['loanRequests.read'],
        },
      },
    );
    expect(
      (await router.request('/visualBuilder/tables', json(withStatus))).status,
    ).toBe(201);
    holds = ['use'];
    expect(
      (await router.request('/visualBuilder/pages', json(loanDesk))).status,
    ).toBe(201);

    const recipients = await router.request(
      '/visualBuilder/recipients?search=dan&ids=u-ana',
    );
    expect(await recipients.json()).toEqual({
      data: {
        roles: [
          { id: 'loans', title: 'loans', detail: 'loans' },
          { id: 'visitors', title: 'visitors', detail: 'visitors' },
        ],
        users: [
          { id: 'u-ana', title: 'ana', detail: 'u-ana@example.com' },
          { id: 'u-dani', title: 'dani', detail: 'u-dani@example.com' },
        ],
      },
    });

    const rule = {
      name: 'approvedLoans',
      title: 'Empréstimo aprovado',
      table: 'loanRequests',
      event: 'updated',
      condition: { field: 'status', equals: 'Aprovado' },
      recipients: { roles: ['loans', 'visitors'], users: ['u-dani'] },
      message: { title: 'Aprovado: {{borrower}}', body: 'Pedido {{id}}' },
      page: 'loanDesk',
    };
    const refused = await router.request(
      '/visualBuilder/rules',
      json({
        ...rule,
        name: 'badRule',
        condition: { field: 'status', equals: 'Talvez' },
        recipients: { roles: ['nobody'], users: [] },
        message: { title: '{{nickname}}' },
      }),
    );
    expect(refused.status).toBe(400);
    expect(
      (
        (await refused.json()) as {
          error: { fieldViolations: { field: string }[] };
        }
      ).error.fieldViolations.map(({ field }) => field),
    ).toEqual(['condition.equals', 'message.title', 'recipients.roles']);
    const created = await router.request('/visualBuilder/rules', json(rule));
    expect(created.status).toBe(201);
    expect(await created.json()).toEqual({
      data: expect.objectContaining({ ...rule, enabled: true }),
    });

    holds = ['loanRequests.create', 'loanRequests.update'];
    const record = (
      (await (
        await router.request(
          '/visualBuilder/data/loanRequests/records',
          json({ values: { borrower: 'Ana', status: 'Pedido' } }),
        )
      ).json()) as { data: { id: number } }
    ).data;
    // Created, not approved: the rule watches changes.
    expect(notified).not.toHaveBeenCalled();

    const path = `/visualBuilder/data/loanRequests/records/${record.id}`;
    expect(
      (
        await router.request(
          path,
          json({ values: { status: 'Aprovado' } }, 'PATCH'),
        )
      ).status,
    ).toBe(200);
    expect(notified).toHaveBeenCalledTimes(1);
    expect(notified).toHaveBeenCalledWith('visualBuilder.rule', {
      to: ['u-dani', 'u-ana', 'u-caio'],
      data: { title: 'Aprovado: Ana', body: `Pedido ${record.id}` },
      target: { type: 'route', path: `/pages/loanDesk/${record.id}` },
      source: {
        type: 'visualBuilder.record',
        referenceId: `loanRequests:${record.id}`,
      },
      idempotencyKey: expect.stringMatching(
        new RegExp(
          `^visualBuilder:approvedLoans:loanRequests:${record.id}:updated:\\d+$`,
        ),
      ),
    });

    // Still approved: no new notification.
    await router.request(
      path,
      json({ values: { borrower: 'Ana B.' } }, 'PATCH'),
    );
    expect(notified).toHaveBeenCalledTimes(1);

    holds = ['use'];
    expect(
      (
        await router.request(
          '/visualBuilder/rules/approvedLoans',
          json({ enabled: false, condition: null }, 'PATCH'),
        )
      ).status,
    ).toBe(200);
    holds = ['loanRequests.update'];
    await router.request(path, json({ values: { borrower: 'Ana' } }, 'PATCH'));
    expect(notified).toHaveBeenCalledTimes(1);

    holds = ['loanRequests.update'];
    expect((await router.request('/visualBuilder/rules')).status).toBe(403);
    holds = ['use'];
    expect(
      (
        await router.request('/visualBuilder/rules/approvedLoans', {
          method: 'DELETE',
        })
      ).status,
    ).toBe(204);
    expect(await (await router.request('/visualBuilder/rules')).json()).toEqual(
      { data: [], meta: { total: 0 } },
    );
  });
});

describe('/api/visualBuilder/exportCode', () => {
  test('exports the chosen tables as code for a holder of «Manage tables», and refuses anyone else', async ({
    connection,
  }) => {
    let holds: StudioAction[] = ['use', 'manage'];
    const { router } = await application(
      () => ({ signedIn: true, holds }),
      connection,
    );
    await router.request('/visualBuilder/tables', json(loans));
    const request = {
      module: 'loans',
      title: 'Empréstimos',
      tables: ['loanRequests'],
    };

    const answer = await router.request(
      '/visualBuilder/exportCode',
      json(request),
    );
    expect(answer.status).toBe(200);
    const { data } = (await answer.json()) as {
      data: { files: { path: string; content: string }[]; warnings: string[] };
    };
    expect(data.files.map((file) => file.path)).toContain(
      'server/loans/config.ts',
    );
    expect(
      data.files.some((file) =>
        /^database\/main\/migrations\/\d{14}_create_loan_requests\.ts$/.test(
          file.path,
        ),
      ),
    ).toBe(true);
    expect(await tables(connection)).toEqual(['loanRequests']);

    expect(
      (
        await router.request(
          '/visualBuilder/exportCode',
          json({ ...request, tables: ['missing'] }),
        )
      ).status,
    ).toBe(404);
    expect(
      (
        await router.request(
          '/visualBuilder/exportCode',
          json({ ...request, module: 'Loans desk' }),
        )
      ).status,
    ).toBe(400);

    holds = ['use'];
    expect(
      (await router.request('/visualBuilder/exportCode', json(request))).status,
    ).toBe(403);
  });
});

describe('record owners, restricted fields and history', () => {
  test('lets a role reach only its people’s records, hides restricted fields, and keeps who changed what', async ({
    connection,
  }) => {
    let identity: Identity = { signedIn: true, holds: ['use', 'manage'] };
    const people = {
      'u-ana': [] as string[],
      'u-bia': [] as string[],
      'u-boss': [] as string[],
    };
    const { router } = await application(() => identity, connection, {
      roles: {},
      people,
    });
    const as = (user: string, holds: readonly string[]) => {
      identity = { signedIn: true, holds, user };
    };
    expect(
      (
        await router.request(
          '/visualBuilder/tables',
          json({
            ...loans,
            fields: [
              ...loans.fields,
              { name: 'notes', kind: 'text', title: 'Notes' },
            ],
          }),
        )
      ).status,
    ).toBe(201);
    const restricted = await router.request(
      '/visualBuilder/tables/loanRequests/fields/notes',
      json({ restricted: true }, 'PATCH'),
    );
    expect(await restricted.json()).toMatchObject({
      data: {
        fields: expect.arrayContaining([
          expect.objectContaining({ name: 'notes', restricted: true }),
        ]),
      },
    });
    expect(
      await (await router.request('/visualBuilder/tables')).json(),
    ).toMatchObject({
      data: [{ name: 'loanRequests', restricted: [{ name: 'notes' }] }],
    });

    const requester = [
      'loanRequests.readOwn',
      'loanRequests.create',
      'loanRequests.updateOwn',
      'loanRequests.deleteOwn',
    ];
    as('u-ana', requester);
    const refused = await router.request(
      '/visualBuilder/data/loanRequests/records',
      json({ values: { borrower: 'Ana', notes: 'secret' } }),
    );
    expect(refused.status).toBe(400);
    const created = await router.request(
      '/visualBuilder/data/loanRequests/records',
      json({ values: { borrower: 'Ana' } }),
    );
    expect(created.status).toBe(201);
    const ana = ((await created.json()) as { data: { id: number } }).data;
    expect(ana).toMatchObject({ borrower: 'Ana', createdById: 'u-ana' });
    expect(ana).not.toHaveProperty('notes');
    expect(
      await (await router.request('/visualBuilder/data/loanRequests')).json(),
    ).toMatchObject({
      data: {
        fields: expect.not.arrayContaining([
          expect.objectContaining({ name: 'notes' }),
        ]),
        permissions: {
          create: true,
          update: true,
          delete: true,
          reach: { read: 'own', update: 'own', delete: 'own' },
          user: 'u-ana',
        },
      },
    });

    as('u-bia', requester);
    const bia = (
      (await (
        await router.request(
          '/visualBuilder/data/loanRequests/records',
          json({ values: { borrower: 'Bia' } }),
        )
      ).json()) as { data: { id: number } }
    ).data;
    expect(
      await (
        await router.request('/visualBuilder/data/loanRequests/records')
      ).json(),
    ).toMatchObject({ data: [{ id: bia.id }], meta: { total: 1 } });
    const anaPath = `/visualBuilder/data/loanRequests/records/${ana.id}`;
    expect((await router.request(anaPath)).status).toBe(404);
    expect(
      (
        await router.request(
          anaPath,
          json({ values: { borrower: 'X' } }, 'PATCH'),
        )
      ).status,
    ).toBe(404);
    expect((await router.request(anaPath, { method: 'DELETE' })).status).toBe(
      404,
    );

    // Reading every record does not let a role change those of others.
    as('u-bia', ['loanRequests.read', 'loanRequests.updateOwn']);
    const notOwner = await router.request(
      anaPath,
      json({ values: { borrower: 'X' } }, 'PATCH'),
    );
    expect(notOwner.status).toBe(403);
    expect(await notOwner.json()).toMatchObject({
      error: { reason: 'NOT_RECORD_OWNER' },
    });

    as('u-boss', [
      'loanRequests.read',
      'loanRequests.update',
      'loanRequests.notes.read',
      'loanRequests.notes.update',
    ]);
    expect(
      await (
        await router.request('/visualBuilder/data/loanRequests/records')
      ).json(),
    ).toMatchObject({ meta: { total: 2 } });
    const changed = await router.request(
      anaPath,
      json({ values: { notes: 'Approved' } }, 'PATCH'),
    );
    expect(changed.status).toBe(200);
    expect(await changed.json()).toMatchObject({
      data: { notes: 'Approved', createdById: 'u-ana' },
    });

    const history = await router.request(`${anaPath}/changes`);
    expect(history.status).toBe(200);
    expect(await history.json()).toMatchObject({
      data: [
        {
          event: 'updated',
          actor: { id: 'u-boss', name: 'boss' },
          changes: [{ field: 'notes', to: 'Approved' }],
        },
        {
          event: 'created',
          actor: { id: 'u-ana', name: 'ana' },
          changes: [{ field: 'borrower', to: 'Ana' }],
        },
      ],
      meta: { total: 2 },
    });

    // Reading a restricted field without changing it: it is shown, marked, and refused in a change.
    as('u-ana', [...requester, 'loanRequests.notes.read']);
    expect(
      await (await router.request('/visualBuilder/data/loanRequests')).json(),
    ).toMatchObject({
      data: {
        fields: expect.arrayContaining([
          expect.objectContaining({ name: 'notes', readOnly: true }),
        ]),
      },
    });
    expect(
      (await router.request(anaPath, json({ values: { notes: 'x' } }, 'PATCH')))
        .status,
    ).toBe(400);

    // Without the field, its changes are left out of the history.
    as('u-ana', requester);
    expect(
      await (await router.request(`${anaPath}/changes`)).json(),
    ).toMatchObject({
      data: [{ event: 'updated', changes: [] }, { event: 'created' }],
    });
    expect((await router.request(anaPath, { method: 'DELETE' })).status).toBe(
      204,
    );

    as('u-boss', ['loanRequests.read']);
    expect(
      await (await router.request(`${anaPath}/changes`)).json(),
    ).toMatchObject({
      data: [
        { event: 'deleted', actor: { id: 'u-ana' } },
        { event: 'updated' },
        { event: 'created' },
      ],
    });
  });
});

describe('/api/visualBuilder/documents', () => {
  test('lets a holder of «Use» write documents for a table, and whoever reads it list them', async ({
    connection,
  }) => {
    let holds: readonly string[] = ['use', 'manage'];
    const { router } = await application(
      () => ({ signedIn: true, holds }),
      connection,
    );
    await router.request('/visualBuilder/tables', json(loans));
    const document = {
      name: 'receipt',
      title: 'Recibo',
      table: 'loanRequests',
      body: '# Recibo {{id}}\n\n**Quem pegou:** {{borrower}}\n{{today}}',
    };
    const created = await router.request(
      '/visualBuilder/documents',
      json(document),
    );
    expect(created.status).toBe(201);
    expect(await created.json()).toMatchObject({ data: document });
    expect(
      (await router.request('/visualBuilder/documents', json(document))).status,
    ).toBe(409);
    const wrong = await router.request(
      '/visualBuilder/documents',
      json({ ...document, name: 'other', body: '{{nothing}}' }),
    );
    expect(wrong.status).toBe(400);
    expect(
      (
        await router.request(
          '/visualBuilder/documents/receipt',
          json({ title: 'Recibo de empréstimo' }, 'PATCH'),
        )
      ).status,
    ).toBe(200);
    expect(
      await (
        await router.request('/visualBuilder/documents?table=loanRequests')
      ).json(),
    ).toMatchObject({ data: [{ title: 'Recibo de empréstimo' }] });

    // Printing needs only reading the table.
    holds = ['loanRequests.readOwn'];
    expect((await router.request('/visualBuilder/documents')).status).toBe(403);
    expect(
      await (
        await router.request('/visualBuilder/data/loanRequests/documents')
      ).json(),
    ).toMatchObject({ data: [{ name: 'receipt' }], meta: { total: 1 } });
    holds = [];
    expect(
      (await router.request('/visualBuilder/data/loanRequests/documents'))
        .status,
    ).toBe(403);

    // Dropping the table drops its documents.
    holds = ['use', 'manage'];
    expect(
      (
        await router.request(
          '/visualBuilder/tables/loanRequests?confirm=loanRequests',
          {
            method: 'DELETE',
          },
        )
      ).status,
    ).toBe(204);
    expect(
      (await router.request('/visualBuilder/documents/receipt')).status,
    ).toBe(404);
  });
});

describe('/api/visualBuilder/documents with linked records', () => {
  test('lets a document print the fields of a record a link field links to', async ({
    connection,
  }) => {
    const { router } = await application(
      () => ({ signedIn: true, holds: ['use', 'manage'] }),
      connection,
    );
    await router.request(
      '/visualBuilder/tables',
      json({
        name: 'places',
        title: 'Locais',
        fields: [{ name: 'name', kind: 'text', title: 'Nome', required: true }],
      }),
    );
    await router.request(
      '/visualBuilder/tables',
      json({
        name: 'tickets',
        title: 'Chamados',
        fields: [
          { name: 'summary', kind: 'text', title: 'Resumo', required: true },
          { name: 'place', kind: 'link', title: 'Local', target: 'places' },
        ],
      }),
    );
    const document = (body: string) =>
      router.request(
        '/visualBuilder/documents',
        json({ name: 'order', title: 'Ordem', table: 'tickets', body }),
      );
    for (const body of ['{{place.nothing}}', '{{summary.name}}', '{{x.name}}'])
      expect({ body, status: (await document(body)).status }).toEqual({
        body,
        status: 400,
      });
    expect((await document('{{summary}} em {{place.name}}')).status).toBe(201);
  });
});

/** The builder tables there are, by name: exporting changes none. */
async function tables(connection: DatabaseConnection): Promise<string[]> {
  const { VisualBuilderTables } =
    await import('../../server/tables/service.js');
  return (await new VisualBuilderTables(() => connection).list()).map(
    (table) => table.name,
  );
}

describe('POST /api/visualBuilder/tables/:table/fields/:field/rename', () => {
  const rename = (router: { request: typeof fetch }) =>
    router.request(
      '/visualBuilder/tables/loanRequests/fields/borrower/rename',
      json({ name: 'person' }),
    );

  test('is switched off unless the application switches it on outside production', async ({
    connection,
  }) => {
    const identity: Identity = {
      signedIn: true,
      holds: ['use', 'manage', 'root'],
    };
    for (const setup of [
      {},
      { allowFieldRename: false },
      { allowFieldRename: true, nodeEnv: 'production' },
    ]) {
      const { router } = await application(
        () => identity,
        connection,
        undefined,
        setup,
      );
      if (!Object.keys(setup).length)
        expect(
          (await router.request('/visualBuilder/tables', json(loans))).status,
        ).toBe(201);
      const me = await router.request('/visualBuilder/me');
      expect(await me.json()).toEqual({
        data: { manageTables: true, renameFields: false },
      });
      const refused = await rename(router as never);
      expect(refused.status).toBe(400);
      expect(await refused.json()).toMatchObject({
        error: { reason: 'FIELD_RENAME_DISABLED' },
      });
    }
  });

  test('lets only root rename a field where it is switched on', async ({
    connection,
  }) => {
    let holds = ['use', 'manage'];
    const { router } = await application(
      () => ({ signedIn: true, holds }),
      connection,
      undefined,
      { allowFieldRename: true, nodeEnv: 'development' },
    );
    expect(
      (await router.request('/visualBuilder/tables', json(loans))).status,
    ).toBe(201);
    expect(await (await router.request('/visualBuilder/me')).json()).toEqual({
      data: { manageTables: true, renameFields: false },
    });
    const denied = await rename(router as never);
    expect(denied.status).toBe(403);
    expect(await denied.json()).toMatchObject({
      error: { reason: 'UNRESTRICTED_REQUIRED' },
    });

    holds = ['use', 'manage', 'root'];
    expect(await (await router.request('/visualBuilder/me')).json()).toEqual({
      data: { manageTables: true, renameFields: true },
    });
    const renamed = await rename(router as never);
    expect(renamed.status).toBe(200);
    const body = (await renamed.json()) as {
      data: { table: { fields: { name: string }[] }; notUpdated: string[] };
    };
    expect(body.data.table.fields.map((field) => field.name)).toContain(
      'person',
    );
    expect(body.data.table.fields.map((field) => field.name)).not.toContain(
      'borrower',
    );
    expect(body.data.notUpdated.length).toBeGreaterThan(0);
  });
});

describe('/api/visualBuilder/data/{table}/records/{id}/comments', () => {
  test('lets whoever reads a record comment, notifies the people mentioned who read the table, and lets only the author delete', async ({
    connection,
  }) => {
    let identity: Identity = { signedIn: true, holds: ['use', 'manage'] };
    const { router, notified } = await application(() => identity, connection, {
      roles: {},
      people: { 'u-ana': ['loanRequests.read'], 'u-bia': [] },
    });
    expect(
      (await router.request('/visualBuilder/tables', json(loans))).status,
    ).toBe(201);
    identity = {
      signedIn: true,
      holds: ['loanRequests.create', 'loanRequests.read'],
    };
    const record = (
      (await (
        await router.request(
          '/visualBuilder/data/loanRequests/records',
          json({ values: { borrower: 'Ana' } }),
        )
      ).json()) as { data: { id: number } }
    ).data;
    const path = `/visualBuilder/data/loanRequests/records/${record.id}/comments`;

    const people = await router.request(`${path}/people?search=u-`);
    expect(await people.json()).toEqual({
      data: [{ id: 'u-ana', label: 'ana', detail: 'u-ana@example.com' }],
      meta: { limit: 20 },
    });

    const body = 'Olá @[Ana](u-ana), @[Bia](u-bia) e @[Eu](u-me)';
    const created = await router.request(path, json({ body }));
    expect(created.status).toBe(201);
    const comment = (
      (await created.json()) as { data: { id: number; mine: boolean } }
    ).data;
    expect(comment).toMatchObject({
      body,
      mine: true,
      author: { id: ME, name: 'me' },
    });
    expect(notified).toHaveBeenCalledTimes(1);
    expect(notified).toHaveBeenCalledWith(
      'visualBuilder.mention',
      expect.objectContaining({
        to: ['u-ana'],
        data: {
          table: loans.title,
          record: `#${record.id} Ana`,
          by: 'me',
          excerpt: 'Olá @Ana, @Bia e @Eu',
        },
      }),
    );
    expect((await router.request(path, json({ body: '   ' }))).status).toBe(
      400,
    );

    // Someone who reads the record comments too, but deletes only their own comments.
    identity = { signedIn: true, holds: ['loanRequests.read'], user: 'u-ana' };
    expect(
      (await router.request(`${path}/${comment.id}`, { method: 'DELETE' }))
        .status,
    ).toBe(403);
    expect((await router.request(path, json({ body: 'Visto.' }))).status).toBe(
      201,
    );
    const listed = (await (await router.request(path)).json()) as {
      data: { body: string; mine: boolean }[];
      meta: { total: number };
    };
    expect(listed.meta.total).toBe(2);
    expect(listed.data.map(({ body: text, mine }) => [text, mine])).toEqual([
      ['Visto.', true],
      [body, false],
    ]);

    // Without read access, nothing about the comments is answered.
    identity = { signedIn: true, holds: [], user: 'u-bia' };
    expect((await router.request(path)).status).toBe(403);
    expect((await router.request(path, json({ body: 'Oi' }))).status).toBe(403);

    identity = { signedIn: true, holds: ['loanRequests.read'] };
    expect(
      (await router.request(`${path}/${comment.id}`, { method: 'DELETE' }))
        .status,
    ).toBe(204);
    expect(
      (await router.request(`${path}/${comment.id}`, { method: 'DELETE' }))
        .status,
    ).toBe(404);

    identity = { signedIn: true, holds: ['loanRequests.delete'] };
    expect(
      (
        await router.request(
          `/visualBuilder/data/loanRequests/records/${record.id}`,
          { method: 'DELETE' },
        )
      ).status,
    ).toBe(204);
    expect(await connection.repository('visualBuilderComments').count({})).toBe(
      0,
    );
  });
});

describe('GET /api/visualBuilder/data/{table}/records/export', () => {
  test('writes as CSV the records the caller lists, without the fields they may not read', async ({
    connection,
  }) => {
    let identity: Identity = { signedIn: true, holds: ['use', 'manage'] };
    const { router } = await application(() => identity, connection, {
      roles: {},
      people: { 'u-ana': [], 'u-bia': [] },
    });
    expect(
      (
        await router.request(
          '/visualBuilder/tables',
          json({
            ...loans,
            fields: [
              ...loans.fields,
              { name: 'amount', kind: 'decimal', title: 'Valor' },
              { name: 'returned', kind: 'boolean', title: 'Devolvido' },
              { name: 'dueOn', kind: 'date', title: 'Prazo' },
              { name: 'notes', kind: 'text', title: 'Notas' },
            ],
          }),
        )
      ).status,
    ).toBe(201);
    await router.request(
      '/visualBuilder/tables/loanRequests/fields/notes',
      json({ restricted: true }, 'PATCH'),
    );

    const requester = ['loanRequests.readOwn', 'loanRequests.create'];
    identity = { signedIn: true, holds: requester, user: 'u-ana' };
    for (const values of [
      { borrower: 'Ana; "a Grande"', amount: 12.5, returned: true },
      { borrower: '=HYPERLINK("http://x.test","ok")', dueOn: '2026-12-31' },
    ])
      expect(
        (
          await router.request(
            '/visualBuilder/data/loanRequests/records',
            json({ values }),
          )
        ).status,
      ).toBe(201);
    identity = { signedIn: true, holds: requester, user: 'u-bia' };
    await router.request(
      '/visualBuilder/data/loanRequests/records',
      json({ values: { borrower: 'Bia' } }),
    );

    // Ana reads her own records only, and not the restricted field.
    identity = { signedIn: true, holds: requester, user: 'u-ana' };
    const path = '/visualBuilder/data/loanRequests/records/export';
    const answer = await router.request(
      `${path}?sort=borrower&language=pt-BR&fields=borrower,amount,returned,dueOn`,
    );
    expect(answer.status).toBe(200);
    expect(answer.headers.get('content-type')).toBe('text/csv; charset=utf-8');
    expect(answer.headers.get('content-disposition')).toBe(
      'attachment; filename="loanRequests.csv"',
    );
    expect(answer.headers.get('cache-control')).toBe('private, no-store');
    const text = new TextDecoder('utf-8', { ignoreBOM: true }).decode(
      await answer.arrayBuffer(),
    );
    expect(text).toBe(
      '﻿Quem pegou;Valor;Devolvido;Prazo\r\n' +
        `"'=HYPERLINK(""http://x.test"",""ok"")";;;2026-12-31\r\n` +
        '"Ana; ""a Grande""";12,5;Sim;\r\n',
    );

    // By default every field she may read, with the same search as the list.
    // Read byte for byte: whether `Response#text` keeps the byte order mark differs between runtimes.
    const searched = new TextDecoder('utf-8', { ignoreBOM: true })
      .decode(
        await (
          await router.request(`${path}?search=Grande&timeZoneOffset=180`)
        ).arrayBuffer(),
      )
      .replace(/^\uFEFF/u, '');
    const [header, line, end] = searched.split('\r\n');
    // `id`, the fields she reads, then when the record was created and changed; never the restricted one.
    expect(header?.split(';')).toHaveLength(7);
    expect(header).toMatch(/^ID;Quem pegou;Valor;Devolvido;Prazo;/u);
    expect(header).not.toContain('Notas');
    expect(line).toMatch(
      /^\d+;"Ana; ""a Grande""";12,5;Yes;;\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2};/u,
    );
    expect(end).toBe('');

    // Naming a field she may not read is refused like one that does not exist.
    for (const fields of ['notes', 'missing']) {
      const refused = await router.request(`${path}?fields=${fields}`);
      expect(refused.status).toBe(400);
      expect(await refused.json()).toMatchObject({
        error: { reason: 'INVALID_INPUT', domain: 'visualBuilder' },
      });
    }

    // Who reads every record and the restricted field gets them all.
    identity = {
      signedIn: true,
      holds: ['loanRequests.read', 'loanRequests.notes.read'],
    };
    const all = await (
      await router.request(`${path}?fields=borrower,notes`)
    ).text();
    expect(all.split('\r\n').filter(Boolean)).toHaveLength(4);
    expect(all).toContain('Quem pegou;Notas');

    // Whoever may not read the table exports nothing.
    identity = { signedIn: true, holds: [] };
    expect((await router.request(path)).status).toBe(403);
  });
});

describe('/api/visualBuilder/data/{table}/trash', () => {
  test('lets who reads every record and creates them list the trash and restore, and nobody else', async ({
    connection,
  }) => {
    let identity: Identity = { signedIn: true, holds: ['use', 'manage'] };
    const { router } = await application(() => identity, connection, {
      roles: {},
      people: { 'u-ana': [] },
    });
    expect(
      (
        await router.request(
          '/visualBuilder/tables',
          json({
            ...loans,
            fields: [
              ...loans.fields,
              { name: 'notes', kind: 'text', title: 'Notes' },
            ],
          }),
        )
      ).status,
    ).toBe(201);
    await router.request(
      '/visualBuilder/tables/loanRequests/fields/notes',
      json({ restricted: true }, 'PATCH'),
    );
    const clerk = [
      'loanRequests.read',
      'loanRequests.create',
      'loanRequests.delete',
    ];
    identity = {
      signedIn: true,
      holds: [...clerk, 'loanRequests.notes.read', 'loanRequests.notes.update'],
      user: 'u-ana',
    };
    const record = (
      (await (
        await router.request(
          '/visualBuilder/data/loanRequests/records',
          json({ values: { borrower: 'Ana', notes: 'secret' } }),
        )
      ).json()) as { data: { id: number } }
    ).data;
    expect(
      (
        await router.request(
          `/visualBuilder/data/loanRequests/records/${record.id}`,
          { method: 'DELETE' },
        )
      ).status,
    ).toBe(204);

    // At the own level, the trash is not theirs to read or restore from.
    identity = {
      signedIn: true,
      holds: ['loanRequests.readOwn', 'loanRequests.create'],
      user: 'u-ana',
    };
    for (const answer of [
      await router.request('/visualBuilder/data/loanRequests/trash'),
      await router.request(
        `/visualBuilder/data/loanRequests/trash/${record.id}/restore`,
        { method: 'POST' },
      ),
    ]) {
      expect(answer.status).toBe(403);
      expect(await answer.json()).toMatchObject({
        error: { reason: 'TRASH_NOT_ALLOWED' },
      });
    }

    // Reading every record, without the restricted field.
    identity = { signedIn: true, holds: clerk, user: 'u-ana' };
    expect(
      await (
        await router.request('/visualBuilder/data/loanRequests/trash')
      ).json(),
    ).toEqual({
      data: [
        {
          recordId: record.id,
          deletedAt: expect.any(String),
          actor: { id: 'u-ana', name: 'ana' },
          values: { borrower: 'Ana' },
        },
      ],
      meta: { page: 1, pageSize: 20, total: 1 },
    });
    const restored = await router.request(
      `/visualBuilder/data/loanRequests/trash/${record.id}/restore`,
      { method: 'POST' },
    );
    expect(restored.status).toBe(201);
    const data = ((await restored.json()) as { data: Record<string, unknown> })
      .data;
    expect(data).toMatchObject({ id: record.id, borrower: 'Ana' });
    expect(data).not.toHaveProperty('notes');
    expect(
      (
        await router.request(
          `/visualBuilder/data/loanRequests/trash/${record.id}/restore`,
          { method: 'POST' },
        )
      ).status,
    ).toBe(404);

    // The restricted field came back too, for who may read it.
    identity = {
      signedIn: true,
      holds: [...clerk, 'loanRequests.notes.read'],
    };
    expect(
      await (
        await router.request(
          `/visualBuilder/data/loanRequests/records/${record.id}`,
        )
      ).json(),
    ).toMatchObject({ data: { notes: 'secret' } });
  });
});

describe('POST /api/visualBuilder/data/{table}/records/batchUpdate', () => {
  test('changes every record the caller may change, lists the others with the reason, and refuses a unique field', async ({
    connection,
  }) => {
    let identity: Identity = { signedIn: true, holds: ['use', 'manage'] };
    const { router } = await application(() => identity, connection, {
      roles: {},
      people: { 'u-ana': [], 'u-bia': [] },
    });
    expect(
      (
        await router.request(
          '/visualBuilder/tables',
          json({
            ...loans,
            fields: [
              ...loans.fields,
              { name: 'code', kind: 'text', title: 'Code', unique: true },
              {
                name: 'status',
                kind: 'choice',
                title: 'Status',
                choices: ['open', 'closed'],
              },
              { name: 'hours', kind: 'integer', title: 'Hours' },
            ],
          }),
        )
      ).status,
    ).toBe(201);
    const create = async (borrower: string) =>
      (
        (await (
          await router.request(
            '/visualBuilder/data/loanRequests/records',
            json({ values: { borrower } }),
          )
        ).json()) as { data: { id: number } }
      ).data.id;
    identity = {
      signedIn: true,
      holds: [
        'loanRequests.readOwn',
        'loanRequests.create',
        'loanRequests.updateOwn',
      ],
      user: 'u-ana',
    };
    const ana = [await create('Ana'), await create('Ana 2')];
    identity = { ...identity, user: 'u-bia' };
    const bia = await create('Bia');
    identity = { ...identity, user: 'u-ana' };
    const batch = (body: unknown) =>
      router.request(
        '/visualBuilder/data/loanRequests/records/batchUpdate',
        json(body),
      );

    // Bia's record is not found for Ana, and a record that does not exist is listed too; Ana's are changed.
    const answer = await batch({
      ids: [...ana, bia, 999],
      values: { status: 'closed', hours: 4 },
    });
    expect(answer.status).toBe(200);
    expect(await answer.json()).toEqual({
      data: {
        updated: ana,
        failed: [
          { id: bia, reason: 'RECORD_NOT_FOUND', message: expect.any(String) },
          { id: 999, reason: 'RECORD_NOT_FOUND', message: expect.any(String) },
        ],
      },
    });
    const listed = (await (
      await router.request('/visualBuilder/data/loanRequests/records')
    ).json()) as { data: { id: number; status: string; hours: number }[] };
    expect(
      listed.data.map(({ id, status, hours }) => ({ id, status, hours })),
    ).toEqual(
      expect.arrayContaining(
        ana.map((id) => ({ id, status: 'closed', hours: 4 })),
      ),
    );
    const history = (await (
      await router.request(
        `/visualBuilder/data/loanRequests/records/${ana[0]}/changes`,
      )
    ).json()) as { data: { event: string }[] };
    expect(history.data[0]).toMatchObject({ event: 'updated' });

    // Values that do not fit name the field; a unique field is refused for more than one record.
    expect(
      await (await batch({ ids: ana, values: { status: 'lost' } })).json(),
    ).toEqual({
      data: {
        updated: [],
        failed: ana.map((id) => ({
          id,
          reason: 'INVALID_INPUT',
          message: expect.any(String),
          fields: ['status'],
        })),
      },
    });
    const unique = await batch({ ids: ana, values: { code: 'X' } });
    expect(unique.status).toBe(400);
    expect(await unique.json()).toMatchObject({
      error: { reason: 'BATCH_UNIQUE_FIELD' },
    });
    expect((await batch({ ids: [ana[0]], values: { code: 'X' } })).status).toBe(
      200,
    );
    expect((await batch({ ids: [], values: { hours: 1 } })).status).toBe(400);
    expect((await batch({ ids: ana, values: {} })).status).toBe(400);
    expect(
      (await batch({ ids: [ana[0], ana[0]], values: { hours: 1 } })).status,
    ).toBe(400);

    // Without «update» on the table, nothing is changed.
    identity = {
      signedIn: true,
      holds: ['loanRequests.read'],
      user: 'u-ana',
    };
    expect((await batch({ ids: ana, values: { hours: 1 } })).status).toBe(403);
  });
});

describe('/api/visualBuilder/publicForms and /api/visualBuilder/forms', () => {
  test('lets only a holder of «Manage tables» keep public forms, and anyone fill one in', async ({
    connection,
  }) => {
    let identity: Identity = { signedIn: true, holds: ['use', 'manage'] };
    const { router } = await application(() => identity, connection);
    await router.request('/visualBuilder/tables', json(loans));
    const form = {
      name: 'askLoan',
      title: 'Pedir empréstimo',
      table: 'loanRequests',
      fields: ['borrower'],
      enabled: true,
      message: 'Pedido recebido.',
    };
    const created = await router.request(
      '/visualBuilder/publicForms',
      json(form),
    );
    expect(created.status).toBe(201);
    expect(await created.json()).toMatchObject({ data: form });
    expect(
      (
        await router.request(
          '/visualBuilder/publicForms',
          json({ ...form, name: 'noFields', fields: [] }),
        )
      ).status,
    ).toBe(400);

    identity = { signedIn: true, holds: ['use'] };
    expect((await router.request('/visualBuilder/publicForms')).status).toBe(
      403,
    );

    identity = { signedIn: false };
    expect((await router.request('/visualBuilder/publicForms')).status).toBe(
      401,
    );
    const opened = await router.request('/visualBuilder/forms/askLoan');
    expect(opened.status).toBe(200);
    expect(opened.headers.get('cache-control')).toBe('no-store');
    const { data } = (await opened.json()) as { data: OpenPublicForm };
    expect(data.fields.map((field) => field.name)).toEqual(['borrower']);
    expect(data).not.toHaveProperty('table');
    const nonce = (await solveChallenge(data.challenge)) ?? '';
    const submission = {
      values: { borrower: 'Ana' },
      challenge: data.challenge,
      nonce,
    };
    const sent = await router.request(
      '/visualBuilder/forms/askLoan/submit',
      json(submission),
    );
    expect(sent.status).toBe(201);
    expect(await sent.json()).toEqual({
      data: { message: 'Pedido recebido.' },
    });
    const replayed = await router.request(
      '/visualBuilder/forms/askLoan/submit',
      json(submission),
    );
    expect(replayed.status).toBe(400);
    expect(await replayed.json()).toMatchObject({
      error: { reason: 'CHALLENGE_FAILED' },
    });
    expect(
      (
        await router.request('/visualBuilder/forms/askLoan/submit', {
          ...json(submission),
          body: JSON.stringify({ ...submission, website: 'x'.repeat(70_000) }),
        })
      ).status,
    ).toBe(413);

    identity = { signedIn: true, holds: ['use', 'manage'] };
    expect(
      await (await router.request('/visualBuilder/publicForms/askLoan')).json(),
    ).toMatchObject({ data: { submissions: 1 } });
    expect(
      (
        await router.request(
          '/visualBuilder/publicForms/askLoan',
          json({ enabled: false }, 'PATCH'),
        )
      ).status,
    ).toBe(200);
    expect((await router.request('/visualBuilder/forms/askLoan')).status).toBe(
      404,
    );
    expect(
      (
        await router.request('/visualBuilder/publicForms/askLoan', {
          method: 'DELETE',
        })
      ).status,
    ).toBe(204);
  });
});

describe('/api/visualBuilder/templates', () => {
  test('lets a holder of «Use» keep templates, and offers whoever creates records only the values they may give', async ({
    connection,
  }) => {
    let holds: readonly string[] = ['use', 'manage'];
    const { router } = await application(
      () => ({ signedIn: true, holds }),
      connection,
    );
    await router.request(
      '/visualBuilder/tables',
      json({
        ...loans,
        fields: [
          ...loans.fields,
          { name: 'notes', kind: 'text', title: 'Notes' },
          { name: 'days', kind: 'integer', title: 'Days' },
        ],
      }),
    );
    await router.request(
      '/visualBuilder/tables/loanRequests/fields/notes',
      json({ restricted: true }, 'PATCH'),
    );
    const template = {
      name: 'weekLoan',
      title: 'Uma semana',
      table: 'loanRequests',
      values: { days: 7, notes: 'Devolver limpo' },
    };
    const created = await router.request(
      '/visualBuilder/templates',
      json(template),
    );
    expect(created.status).toBe(201);
    expect(await created.json()).toMatchObject({ data: template });
    expect(
      (await router.request('/visualBuilder/templates', json(template))).status,
    ).toBe(409);
    const wrong = await router.request(
      '/visualBuilder/templates',
      json({ ...template, name: 'other', values: { days: 'seven' } }),
    );
    expect(wrong.status).toBe(400);
    expect(await wrong.json()).toMatchObject({
      error: { fieldViolations: [{ field: 'values.days' }] },
    });
    expect(
      (
        await router.request(
          '/visualBuilder/templates/weekLoan',
          json({ title: 'Empréstimo de uma semana' }, 'PATCH'),
        )
      ).status,
    ).toBe(200);
    expect(
      await (
        await router.request('/visualBuilder/templates?table=loanRequests')
      ).json(),
    ).toMatchObject({
      data: [{ name: 'weekLoan', title: 'Empréstimo de uma semana' }],
    });

    // Creating records lists the templates, without the restricted field unless the caller may change it.
    holds = ['loanRequests.create'];
    expect((await router.request('/visualBuilder/templates')).status).toBe(403);
    const offered = async () =>
      (await (
        await router.request('/visualBuilder/data/loanRequests/templates')
      ).json()) as { data: { values: Record<string, unknown> }[] };
    expect((await offered()).data.map(({ values }) => values)).toEqual([
      { days: 7 },
    ]);
    holds = ['loanRequests.create', 'loanRequests.notes.read'];
    expect((await offered()).data.map(({ values }) => values)).toEqual([
      { days: 7 },
    ]);
    holds = [
      'loanRequests.create',
      'loanRequests.notes.read',
      'loanRequests.notes.update',
    ];
    expect((await offered()).data.map(({ values }) => values)).toEqual([
      { days: 7, notes: 'Devolver limpo' },
    ]);
    holds = ['loanRequests.read'];
    expect(
      (await router.request('/visualBuilder/data/loanRequests/templates'))
        .status,
    ).toBe(403);

    // Dropping the table drops its templates.
    holds = ['use', 'manage'];
    await router.request(
      '/visualBuilder/tables/loanRequests?confirm=loanRequests',
      { method: 'DELETE' },
    );
    expect(
      (await router.request('/visualBuilder/templates/weekLoan')).status,
    ).toBe(404);
  });
});

describe('/api/visualBuilder/webhooks', () => {
  test('lets only a holder of «Manage tables» keep webhooks, and refuses an address inside the server’s network', async ({
    connection,
  }) => {
    let identity: Identity = {
      signedIn: true,
      holds: ['use', 'manage', '*.create'],
    };
    const { router } = await application(() => identity, connection);
    await router.request('/visualBuilder/tables', json(loans));
    const hook = {
      name: 'toChat',
      title: 'Para o chat',
      table: 'loanRequests',
      events: ['created'],
      url: 'https://93.184.216.34/in',
      // Switched off, so creating a record below sends nothing out of the test.
      enabled: false,
    };
    for (const url of [
      'https://127.0.0.1/in',
      'https://[::1]/in',
      'https://169.254.169.254/latest/meta-data',
      'https://10.0.0.5/in',
      'http://93.184.216.34/in',
    ]) {
      const refused = await router.request(
        '/visualBuilder/webhooks',
        json({ ...hook, url }),
      );
      expect({ url, status: refused.status }).toEqual({ url, status: 400 });
      expect(await refused.json()).toMatchObject({
        error: { fieldViolations: [{ field: 'url' }] },
      });
    }
    const created = await router.request('/visualBuilder/webhooks', json(hook));
    expect(created.status).toBe(201);
    expect(await created.json()).toMatchObject({ data: hook });
    expect(
      (
        await router.request(
          '/visualBuilder/data/loanRequests/records',
          json({ values: { borrower: 'Ana' } }),
        )
      ).status,
    ).toBe(201);
    expect(
      await (
        await router.request('/visualBuilder/webhooks/toChat/deliveries')
      ).json(),
    ).toEqual({ data: [], meta: { total: 0 } });
    expect(
      (
        await router.request(
          '/visualBuilder/webhooks/toChat',
          json({ url: 'https://192.168.0.1/' }, 'PATCH'),
        )
      ).status,
    ).toBe(400);

    identity = { signedIn: true, holds: ['use'] };
    expect((await router.request('/visualBuilder/webhooks')).status).toBe(403);
    identity = { signedIn: false };
    expect((await router.request('/visualBuilder/webhooks')).status).toBe(401);

    identity = { signedIn: true, holds: ['use', 'manage'] };
    expect(
      (
        await router.request('/visualBuilder/webhooks/toChat', {
          method: 'DELETE',
        })
      ).status,
    ).toBe(204);
  });
});
