import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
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
import {
  BUILDER_MANAGE,
  BUILDER_USE,
  type StudioAction,
} from '../../shared/access.js';

type Identity =
  | { readonly signedIn: false }
  | { readonly signedIn: true; readonly holds: readonly StudioAction[] };

async function application(
  identity: () => Identity,
  connection?: DatabaseConnection,
) {
  const required = vi.fn();
  const checked = vi.fn();
  const container = new ServiceContainer();
  container.singleton(authenticationToken, () => ({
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
  const holds = (action: StudioAction) => {
    const who = identity();
    return who.signedIn && who.holds.includes(action);
  };
  container.singleton(authorizationToken, () => ({
    middleware:
      () =>
      async (
        context: { set: (key: string, value: unknown) => void },
        next: () => Promise<void>,
      ) => {
        context.set('authz', {
          require: (access: { action: StudioAction }) => {
            required(access);
            if (!holds(access.action))
              throw new ApiError({
                status: 'PERMISSION_DENIED',
                reason: 'AUTHORIZATION_DENIED',
                domain: 'authorization',
                message: 'Denied.',
              });
            return Promise.resolve();
          },
          can: (access: { action: StudioAction }) => {
            checked(access);
            return Promise.resolve(holds(access.action));
          },
        });
        await next();
      },
  }));
  container.singleton(databaseManagerToken, () => {
    if (!connection) throw new Error('This test has no database.');
    return { connection: () => connection } as never;
  });
  const app = { container } as unknown as AppPluginApplication;
  return { router: await apiRoutes.createRouter(app), required, checked };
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
    expect(await user.json()).toEqual({ data: { manageTables: false } });
    expect(required).toHaveBeenCalledWith(BUILDER_USE);
    expect(checked).toHaveBeenCalledWith(BUILDER_MANAGE);

    holds = ['use', 'manage'];
    const manager = await router.request('/visualBuilder/me');
    expect(await manager.json()).toEqual({ data: { manageTables: true } });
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
      'visualBuilderCreateField',
      'visualBuilderUpdateField',
      'visualBuilderDeleteField',
    ]);
  });

  it('contributes only the builder API', () => {
    expect(routes).toEqual([apiRoutes]);
  });
});

const test = createDatabaseTest();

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
