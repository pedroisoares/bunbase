import path from 'node:path';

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
import type { Knex } from 'knex';
import { expect } from 'vitest';

import { apiRoutes } from '../../server/routes/index.js';

const test = createDatabaseTest({
  migrations: [
    {
      packageName: '@nocobase/app-plugin-visual-builder',
      directory: path.resolve(import.meta.dirname, '../../database/migrations'),
    },
  ],
});

interface Access {
  readonly resource: { readonly type: string; readonly id: string };
  readonly action: string;
}

/**
 * What the caller holds: `use`, `manage`, or `<table>.read` and `<table>.<field>.read` on the external tables. Absent
 * means not signed in.
 */
type Holds = readonly string[] | undefined;

function holdsOf(holds: Holds, { resource, action }: Access): boolean {
  if (!holds) return false;
  if (
    resource.type === 'visualBuilder.externalTable' ||
    resource.type === 'visualBuilder.externalField'
  )
    return (
      holds.includes(`${resource.id}.${action}`) ||
      holds.includes(`*.${action}`)
    );
  if (resource.type === 'settings' && resource.id === 'visualBuilder.studio')
    return holds.includes(action);
  return false;
}

/** The builder's routes on a test database, which is also the external connection `legacy`. */
async function application(
  connection: DatabaseConnection,
  holds: () => Holds,
  externalWrites: readonly string[] = [],
) {
  const container = new ServiceContainer();
  container.singleton(authenticationToken, () => ({
    required:
      () =>
      async (
        context: { json: (body: unknown, status: number) => unknown },
        next: () => Promise<void>,
      ) => {
        if (!holds()) return context.json({ code: 'UNAUTHENTICATED' }, 401);
        await next();
        return undefined;
      },
  }));
  container.singleton(authorizationToken, () => ({
    middleware:
      () =>
      async (
        context: { set: (key: string, value: unknown) => void },
        next: () => Promise<void>,
      ) => {
        context.set('authz', {
          identity: { principal: { type: 'user', id: 'u-me' } },
          require: (access: Access) => {
            if (!holdsOf(holds(), access))
              throw new ApiError({
                status: 'PERMISSION_DENIED',
                reason: 'AUTHORIZATION_DENIED',
                domain: 'authorization',
                message: 'Denied.',
              });
            return Promise.resolve();
          },
          can: (access: Access) => Promise.resolve(holdsOf(holds(), access)),
          snapshot: () => Promise.resolve({ unrestricted: false }),
        });
        await next();
      },
  }));
  container.singleton(
    databaseManagerToken,
    () => ({ connection: () => connection }) as never,
  );
  const app = {
    container,
    nodeEnv: 'test',
    config: {
      get: (key: string) =>
        key === 'database.connections'
          ? {
              legacy: {
                dialect: connection.dialect,
                schemaManagement: 'external',
              },
            }
          : key === 'visualBuilder'
            ? { externalConnections: ['legacy'], externalWrites }
            : undefined,
    },
  } as unknown as AppPluginApplication;
  return apiRoutes.createRouter(app);
}

const json = (body: unknown) => ({
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
});

test('the external tables are chosen by «Manage tables» and read with a grant on each table', async ({
  connection,
}) => {
  const knex = await connection.client<Knex>();
  await knex.schema.createTable('Fornecedores', (table) => {
    table.increments('id').primary();
    table.string('nome', 80).notNullable();
    table.string('api_token', 80);
  });
  await knex('Fornecedores').insert([
    { nome: 'Acme', api_token: 'secret-1' },
    { nome: 'Globex', api_token: 'secret-2' },
  ]);
  let holds: Holds = undefined;
  const router = await application(connection, () => holds);

  expect(
    (await router.request('/visualBuilder/externalConnections')).status,
  ).toBe(401);
  holds = ['use'];
  expect(
    (await router.request('/visualBuilder/externalConnections')).status,
  ).toBe(403);
  holds = ['use', 'manage'];
  const connections = await router.request(
    '/visualBuilder/externalConnections',
  );
  expect(await connections.json()).toEqual({
    data: [
      {
        name: 'legacy',
        dialect: connection.dialect,
        writable: false,
        origin: 'config',
      },
    ],
    meta: { total: 1 },
  });

  const tables = (await (
    await router.request('/visualBuilder/externalConnections/legacy/tables')
  ).json()) as { data: { schema: string; tableName: string }[] };
  const fornecedores = tables.data.find(
    (table) => table.tableName === 'Fornecedores',
  );
  expect(fornecedores).toBeDefined();
  const schema = fornecedores?.schema ?? '';

  const inspected = await router.request(
    `/visualBuilder/externalConnections/legacy/inspect?schema=${encodeURIComponent(schema)}&table=Fornecedores`,
  );
  expect(inspected.status).toBe(200);

  const created = await router.request(
    '/visualBuilder/externalTables',
    json({
      connection: 'legacy',
      tables: [{ schema, tableName: 'Fornecedores', title: 'Fornecedores' }],
    }),
  );
  expect(created.status).toBe(201);
  expect(
    ((await created.json()) as { data: { name: string }[] }).data[0]?.name,
  ).toBe('legacyFornecedores');

  // Building the table grants nothing on its records.
  holds = ['use'];
  expect(
    (await router.request('/visualBuilder/externalTables/legacyFornecedores'))
      .status,
  ).toBe(200);
  expect(
    (
      await router.request(
        '/visualBuilder/externalData/legacyFornecedores/records',
      )
    ).status,
  ).toBe(403);
  expect(
    await (await router.request('/visualBuilder/externalData')).json(),
  ).toEqual({
    data: [],
    meta: { total: 0 },
  });

  holds = ['legacyFornecedores.read'];
  const listed = await router.request(
    '/visualBuilder/externalData/legacyFornecedores/records?sort=id',
  );
  expect(listed.status).toBe(200);
  // The token column starts restricted: a reader without a grant on it never receives it.
  expect(await listed.json()).toEqual({
    data: [
      {
        key: '[1]',
        values: { id: 1, nome: 'Acme' },
        version: expect.any(String) as unknown,
      },
      {
        key: '[2]',
        values: { id: 2, nome: 'Globex' },
        version: expect.any(String) as unknown,
      },
    ],
    meta: { labels: {} },
  });
  holds = ['legacyFornecedores.read', 'legacyFornecedores.api_token.read'];
  const record = await router.request(
    `/visualBuilder/externalData/legacyFornecedores/records/${encodeURIComponent('[2]')}`,
  );
  expect(await record.json()).toEqual({
    data: {
      key: '[2]',
      values: { id: 2, nome: 'Globex', api_token: 'secret-2' },
      version: expect.any(String) as unknown,
    },
  });
  expect(
    (await router.request('/visualBuilder/externalTables/legacyFornecedores'))
      .status,
  ).toBe(403);

  holds = ['use', 'manage'];
  expect(
    (
      await router.request('/visualBuilder/externalTables/legacyFornecedores', {
        method: 'DELETE',
      })
    ).status,
  ).toBe(400);
  expect(
    (
      await router.request(
        '/visualBuilder/externalTables/legacyFornecedores?confirm=legacyFornecedores',
        { method: 'DELETE' },
      )
    ).status,
  ).toBe(204);
  expect(await knex('Fornecedores').count({ count: '*' })).toEqual([
    { count: expect.anything() },
  ]);
  expect(await knex.schema.hasTable('Fornecedores')).toBe(true);

  expect(findUndeclaredApiRoutes(router)).toEqual([]);
  const document = await generateApiDocument(router, {
    info: { title: 'Test', version: '1.0.0' },
  });
  expect(findApiDocumentSchemaProblems(document)).toEqual([]);
});

const send = (method: string, body: unknown) => ({
  method,
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
});

test('the records of an external table are written only when allowed, granted and confirmed', async ({
  connection,
}) => {
  const knex = await connection.client<Knex>();
  await knex.schema.createTable('Fornecedores', (table) => {
    table.increments('id').primary();
    table.string('nome', 80).notNullable();
  });
  let holds: Holds = ['use', 'manage'];
  const router = await application(connection, () => holds, ['legacy']);
  const tables = (await (
    await router.request('/visualBuilder/externalConnections/legacy/tables')
  ).json()) as { data: { schema: string; tableName: string }[] };
  const schema =
    tables.data.find((table) => table.tableName === 'Fornecedores')?.schema ??
    '';
  await router.request(
    '/visualBuilder/externalTables',
    json({
      connection: 'legacy',
      tables: [{ schema, tableName: 'Fornecedores' }],
    }),
  );
  const records = '/visualBuilder/externalData/legacyFornecedores/records';
  const one = `${records}/${encodeURIComponent('[1]')}`;

  holds = ['legacyFornecedores.read', 'legacyFornecedores.create'];
  // A table nobody made writable answers that it cannot be written, whatever the grant.
  const disabled = await router.request(
    records,
    json({ values: { nome: 'Acme' }, confirmed: true }),
  );
  expect(disabled.status).toBe(400);
  expect(await disabled.json()).toMatchObject({
    error: { reason: 'EXTERNAL_WRITES_DISABLED' },
  });
  expect(
    (await (
      await router.request('/visualBuilder/externalData/legacyFornecedores')
    ).json()) as unknown,
  ).toMatchObject({ data: { actions: [] } });

  holds = ['use', 'manage'];
  const patched = await router.request(
    '/visualBuilder/externalTables/legacyFornecedores',
    send('PATCH', { writable: true }),
  );
  expect(patched.status).toBe(200);
  expect(await patched.json()).toMatchObject({ data: { writable: true } });

  holds = ['legacyFornecedores.read', 'legacyFornecedores.create'];
  expect(
    await (
      await router.request('/visualBuilder/externalData/legacyFornecedores')
    ).json(),
  ).toMatchObject({ data: { actions: ['create'] } });
  // Without the person's confirmation nothing is written.
  const unconfirmed = await router.request(
    records,
    json({ values: { nome: 'Acme' } }),
  );
  expect(unconfirmed.status).toBe(400);
  expect(await unconfirmed.json()).toMatchObject({
    error: { reason: 'CONFIRMATION_REQUIRED' },
  });
  expect(await knex('Fornecedores').select('nome')).toEqual([]);

  const created = await router.request(
    records,
    json({ values: { nome: 'Acme' }, confirmed: true }),
  );
  expect(created.status).toBe(201);
  expect(await created.json()).toEqual({
    data: {
      key: '[1]',
      values: { id: 1, nome: 'Acme' },
      version: expect.any(String) as unknown,
    },
  });
  const invalidName = await router.request(
    records,
    json({ values: { nome: 'x'.repeat(81) }, confirmed: true }),
  );
  expect(invalidName.status).toBe(400);

  // Changing and deleting need their own grants.
  expect(
    (
      await router.request(
        one,
        send('PATCH', { values: { nome: 'Acme SA' }, confirmed: true }),
      )
    ).status,
  ).toBe(403);
  holds = [
    'legacyFornecedores.read',
    'legacyFornecedores.update',
    'legacyFornecedores.delete',
  ];
  const read = (await (await router.request(one)).json()) as {
    data: { version: string };
  };
  const updated = await router.request(
    one,
    send('PATCH', {
      values: { nome: 'Acme SA' },
      version: read.data.version,
      confirmed: true,
    }),
  );
  expect(await updated.json()).toEqual({
    data: {
      key: '[1]',
      values: { id: 1, nome: 'Acme SA' },
      version: expect.any(String) as unknown,
    },
  });
  // The version read before the change is stale now: nothing that was not seen is overwritten or deleted.
  const stale = await router.request(
    one,
    send('PATCH', {
      values: { nome: 'Acme Ltda' },
      version: read.data.version,
      confirmed: true,
    }),
  );
  expect(stale.status).toBe(409);
  expect(await stale.json()).toMatchObject({
    error: { reason: 'EXTERNAL_RECORD_CHANGED' },
  });
  expect(
    (
      await router.request(
        `${one}?confirmed=true&version=${read.data.version}`,
        { method: 'DELETE' },
      )
    ).status,
  ).toBe(409);
  expect((await router.request(one, { method: 'DELETE' })).status).toBe(400);
  expect(
    (await router.request(`${one}?confirmed=true`, { method: 'DELETE' }))
      .status,
  ).toBe(204);
  expect(await knex('Fornecedores').select('nome')).toEqual([]);

  expect(
    (
      await router.request(
        '/visualBuilder/externalTables/legacyFornecedores/changes',
      )
    ).status,
  ).toBe(403);
  holds = ['use', 'manage'];
  const history = (await (
    await router.request(
      '/visualBuilder/externalTables/legacyFornecedores/changes',
    )
  ).json()) as { data: { action: string; actor?: string }[] };
  expect(history.data.map(({ action, actor }) => ({ action, actor }))).toEqual([
    { action: 'delete', actor: 'u-me' },
    { action: 'update', actor: 'u-me' },
    { action: 'create', actor: 'u-me' },
  ]);
});

test('the connections are listed for «Manage tables» and registered on screen only once the configuration allows it', async ({
  connection,
}) => {
  let holds: Holds = ['use'];
  const router = await application(connection, () => holds);
  expect((await router.request('/visualBuilder/externalSources')).status).toBe(
    403,
  );
  holds = ['use', 'manage'];
  expect(
    await (await router.request('/visualBuilder/externalSources')).json(),
  ).toEqual({
    data: [
      {
        name: 'legacy',
        origin: 'config',
        dialect: connection.dialect,
        writable: false,
      },
    ],
    meta: { total: 1, enabled: false, reason: 'noHosts', hosts: [] },
  });

  const created = await router.request(
    '/visualBuilder/externalSources',
    json({
      name: 'erp',
      dialect: 'mysql',
      host: 'db1.erp.internal',
      database: 'erp',
      username: 'reader',
      password: 's3cret',
    }),
  );
  expect(created.status).toBe(400);
  expect(await created.json()).toMatchObject({
    error: { reason: 'EXTERNAL_SOURCES_DISABLED' },
  });

  const unconfirmed = await router.request(
    '/visualBuilder/externalSources/erp',
    {
      method: 'DELETE',
    },
  );
  expect(await unconfirmed.json()).toMatchObject({
    error: { reason: 'CONFIRMATION_REQUIRED' },
  });
  expect(
    (
      await router.request('/visualBuilder/externalSources/erp?confirm=erp', {
        method: 'DELETE',
      })
    ).status,
  ).toBe(404);
});

test('a role holding only its own records reads and writes the records whose owner column names the person', async ({
  connection,
}) => {
  const knex = await connection.client<Knex>();
  await knex.schema.createTable('Visitas', (table) => {
    table.increments('id').primary();
    table.string('cliente', 80).notNullable();
    table.string('vendedor', 80);
  });
  await knex('Visitas').insert([
    { cliente: 'Acme', vendedor: 'u-me' },
    { cliente: 'Globex', vendedor: 'u-other' },
  ]);
  let holds: Holds = ['use', 'manage'];
  const router = await application(connection, () => holds, ['legacy']);
  const tables = (await (
    await router.request('/visualBuilder/externalConnections/legacy/tables')
  ).json()) as { data: { schema: string; tableName: string }[] };
  const schema =
    tables.data.find((table) => table.tableName === 'Visitas')?.schema ?? '';
  await router.request(
    '/visualBuilder/externalTables',
    json({ connection: 'legacy', tables: [{ schema, tableName: 'Visitas' }] }),
  );
  const patched = await router.request(
    '/visualBuilder/externalTables/legacyVisitas',
    send('PATCH', {
      writable: true,
      owner: { column: 'vendedor', by: 'id' },
    }),
  );
  expect(patched.status).toBe(200);

  const records = '/visualBuilder/externalData/legacyVisitas/records';
  holds = ['legacyVisitas.updateOwn'];
  expect((await router.request(records)).status).toBe(403);
  holds = ['legacyVisitas.readOwn', 'legacyVisitas.updateOwn'];
  const view = (await (
    await router.request('/visualBuilder/externalData/legacyVisitas')
  ).json()) as { data: { actions: string[]; ownColumn?: string } };
  expect(view.data).toMatchObject({
    actions: ['update'],
    ownColumn: 'vendedor',
  });
  const page = (await (await router.request(records)).json()) as {
    data: { key: string; values: Record<string, unknown> }[];
  };
  expect(page.data.map((record) => record.values.cliente)).toEqual(['Acme']);
  const acme = page.data[0]?.key ?? '';
  const changed = await router.request(
    `${records}/${encodeURIComponent(acme)}`,
    send('PATCH', { values: { cliente: 'Acme SA' }, confirmed: true }),
  );
  expect(changed.status).toBe(200);
  // Someone else's record is one they cannot see.
  holds = ['legacyVisitas.read', 'legacyVisitas.updateOwn'];
  const all = (await (await router.request(records)).json()) as {
    data: { key: string; values: Record<string, unknown> }[];
  };
  const globex =
    all.data.find((record) => record.values.cliente === 'Globex')?.key ?? '';
  const refused = await router.request(
    `${records}/${encodeURIComponent(globex)}`,
    send('PATCH', { values: { cliente: 'X' }, confirmed: true }),
  );
  expect(refused.status).toBe(404);
});
