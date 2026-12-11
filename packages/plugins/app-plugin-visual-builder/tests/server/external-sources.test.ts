import path from 'node:path';

import { ApiError } from '@nocobase/app-server/router';
import { createDatabaseTest } from '@nocobase/app-testing/server';
import type { ConnectionConfig, DatabaseConnection } from '@nocobase/db';
import type { Knex } from 'knex';
import { describe, expect, it } from 'vitest';

import { VisualBuilderExternalTables } from '../../server/external/service.js';
import {
  VisualBuilderExternalSources,
  hostAllowed,
  sourceConnectionConfig,
  type ExternalSourceSealer,
} from '../../server/external/sources.js';
import type { ExternalSourceInput } from '../../shared/external.js';

const test = createDatabaseTest({
  migrations: [
    {
      packageName: '@nocobase/app-plugin-visual-builder',
      directory: path.resolve(import.meta.dirname, '../../database/migrations'),
    },
  ],
});

async function reason(promise: Promise<unknown>): Promise<string | undefined> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof ApiError) return error.reason;
    throw error;
  }
  return undefined;
}

/** A sealer that keeps the value readable in the test and checks it is opened for the same connection. */
const sealer: ExternalSourceSealer = {
  ready: true,
  seal: (plaintext, aad) =>
    `sealed:${Buffer.from(JSON.stringify([plaintext, aad])).toString('base64')}`,
  open: (sealed, aad) => {
    const [plaintext, bound] = JSON.parse(
      Buffer.from(sealed.slice('sealed:'.length), 'base64').toString(),
    ) as [string, string[]];
    if (JSON.stringify(bound) !== JSON.stringify(aad))
      throw new Error('Bound to another connection.');
    return plaintext;
  },
};

/** The test database itself, as every connection the screen registers opens; closing it leaves it open. */
function keptOpen(connection: DatabaseConnection): DatabaseConnection {
  return new Proxy(connection, {
    get(target, property) {
      if (property === 'disconnect') return () => Promise.resolve();
      const value: unknown = Reflect.get(target, property, target);
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });
}

function sourcesOf(
  connection: DatabaseConnection,
  options: {
    hosts?: readonly string[];
    sealer?: ExternalSourceSealer | undefined;
  } = {},
) {
  const opened: { name: string; config: ConnectionConfig }[] = [];
  const sources = new VisualBuilderExternalSources(
    () => connection,
    () => ('sealer' in options ? options.sealer : sealer),
    () => ({ hosts: options.hosts ?? ['*.erp.internal'], reserved: ['main'] }),
    (name, config) => {
      opened.push({ name, config });
      if (config.host === 'down.erp.internal')
        // As the schema inspector does, the driver's own reason is the cause of a generic error.
        return Promise.reject(
          new Error('Database schema inspection failed.', {
            cause: new Error('connect ECONNREFUSED 10.0.0.9:3306'),
          }),
        );
      return Promise.resolve(keptOpen(connection));
    },
  );
  return { sources, opened };
}

const legacy: ExternalSourceInput = {
  name: 'erp',
  title: 'ERP',
  dialect: 'mysql',
  host: 'db1.erp.internal',
  port: 3306,
  database: 'erp',
  username: 'reader',
  password: 's3cret',
};

describe('the servers a connection registered on screen may reach', () => {
  it('matches names as the configuration lists them, never resolving them', () => {
    expect(hostAllowed('db1.erp.internal', ['db1.erp.internal'])).toBe(true);
    expect(hostAllowed('DB1.erp.internal', ['db1.erp.internal'])).toBe(true);
    expect(hostAllowed('db1.erp.internal', ['*.erp.internal'])).toBe(true);
    expect(hostAllowed('erp.internal', ['*.erp.internal'])).toBe(false);
    expect(hostAllowed('evil-erp.internal', ['*.erp.internal'])).toBe(false);
    expect(hostAllowed('10.0.0.5', ['10.0.0.5'])).toBe(true);
    expect(hostAllowed('169.254.169.254', ['10.0.0.5'])).toBe(false);
    expect(hostAllowed('anything', ['*'])).toBe(true);
    expect(hostAllowed('anything', [])).toBe(false);
  });

  it('opens SQL Server with its certificate settings, and every connection as external', () => {
    expect(
      sourceConnectionConfig(
        {
          dialect: 'mssql',
          host: 'h',
          database: 'd',
          username: 'u',
          encrypt: true,
        },
        'p',
      ),
    ).toMatchObject({
      dialect: 'mssql',
      encrypt: true,
      trustServerCertificate: false,
      password: 'p',
      schemaManagement: 'external',
    });
  });

  it('names an Oracle database by its service', () => {
    const config = sourceConnectionConfig(
      {
        dialect: 'oracle',
        host: 'h',
        port: 1521,
        database: 'FREEPDB1',
        username: 'u',
        ssl: true,
      },
      'p',
    );
    expect(config).toEqual({
      dialect: 'oracle',
      host: 'h',
      port: 1521,
      serviceName: 'FREEPDB1',
      username: 'u',
      password: 'p',
      schemaManagement: 'external',
    });
  });
});

describe('external connections registered on screen', () => {
  test('stay off until the configuration lists servers and the secrets are configured', async ({
    connection,
  }) => {
    expect(sourcesOf(connection, { hosts: [] }).sources.state()).toEqual({
      enabled: false,
      reason: 'noHosts',
      hosts: [],
    });
    const noSecrets = sourcesOf(connection, { sealer: undefined }).sources;
    expect(noSecrets.state()).toMatchObject({
      enabled: false,
      reason: 'noSecrets',
    });
    expect(await reason(noSecrets.create(legacy))).toBe(
      'EXTERNAL_SOURCES_DISABLED',
    );
  });

  test('are registered once they answer, with the password sealed and never answered', async ({
    connection,
  }) => {
    const { sources, opened } = sourcesOf(connection);
    expect(
      await reason(sources.create({ ...legacy, host: '169.254.169.254' })),
    ).toBe('EXTERNAL_HOST_NOT_ALLOWED');
    expect(
      await reason(sources.create({ ...legacy, host: 'db1 erp; drop' })),
    ).toBe('INVALID_INPUT');
    expect(
      await reason(sources.create({ ...legacy, host: 'down.erp.internal' })),
    ).toBe('EXTERNAL_SOURCE_UNREACHABLE');
    await expect(
      sources.test({ ...legacy, host: 'down.erp.internal' }),
    ).rejects.toThrow('connect ECONNREFUSED 10.0.0.9:3306');
    expect(await reason(sources.create({ ...legacy, name: 'main' }))).toBe(
      'EXTERNAL_SOURCE_EXISTS',
    );
    expect(
      await reason(sources.create({ ...legacy, password: undefined })),
    ).toBe('INVALID_INPUT');
    expect(await sources.list()).toEqual([]);

    const created = await sources.create(legacy, 'user-1');
    expect(created).toMatchObject({
      name: 'erp',
      origin: 'screen',
      host: 'db1.erp.internal',
      username: 'reader',
      ssl: false,
      writable: false,
      createdBy: 'user-1',
    });
    expect(JSON.stringify(created)).not.toContain('s3cret');
    const knex = await connection.client<Knex>();
    const [row] = (await knex('visual_builder_external_sources')
      .select('*')
      .catch(() => knex('visualBuilderExternalSources').select('*'))) as Record<
      string,
      unknown
    >[];
    expect(String(row?.passwordSealed ?? row?.password_sealed)).not.toContain(
      's3cret',
    );
    expect(await reason(sources.create(legacy))).toBe('EXTERNAL_SOURCE_EXISTS');

    // A change that keeps where it points needs no test; without a password the saved one stays.
    opened.length = 0;
    const renamed = await sources.update(
      'erp',
      { ...legacy, title: 'ERP de produção', password: undefined },
      'user-2',
    );
    expect(renamed).toMatchObject({
      title: 'ERP de produção',
      updatedBy: 'user-2',
    });
    expect(opened).toEqual([]);
    await sources.update('erp', {
      ...legacy,
      host: 'db2.erp.internal',
      password: undefined,
    });
    expect(opened.at(-1)?.config).toMatchObject({
      host: 'db2.erp.internal',
      password: 's3cret',
    });
    expect(
      await reason(
        sources.update('erp', {
          ...legacy,
          host: 'down.erp.internal',
          password: undefined,
        }),
      ),
    ).toBe('EXTERNAL_SOURCE_UNREACHABLE');
    expect((await sources.get('erp')).host).toBe('db2.erp.internal');

    // Testing with the name of a saved connection and no password uses the saved one.
    opened.length = 0;
    await sources.test({ ...legacy, password: undefined });
    expect(opened.at(-1)?.config).toMatchObject({ password: 's3cret' });

    await sources.remove('erp');
    expect(await sources.list()).toEqual([]);
    expect(await reason(sources.remove('erp'))).toBe(
      'EXTERNAL_SOURCE_NOT_FOUND',
    );
  });

  test('offer their tables to the builder like the configuration file’s connections', async ({
    connection,
  }) => {
    const knex = await connection.client<Knex>();
    await knex.schema.createTable('Fornecedores', (table) => {
      table.increments('id').primary();
      table.string('nome', 80).notNullable();
    });
    await knex('Fornecedores').insert([{ nome: 'Acme' }]);
    const { sources } = sourcesOf(connection);
    await sources.create({ ...legacy, writable: true });
    const external = new VisualBuilderExternalTables(
      () => connection,
      (name) => sources.connection(name),
      () => ({
        connections: {},
        allowed: [],
        sources: sources.sources(),
      }),
      undefined,
      () => sources.refresh(true),
    );
    await external.ready();
    expect(external.connections()).toEqual([
      {
        name: 'erp',
        dialect: legacy.dialect,
        databaseName: 'erp',
        writable: true,
        origin: 'screen',
      },
    ]);
    const schema =
      (await external.physicalTables('erp')).tables.find(
        (table) => table.tableName === 'Fornecedores',
      )?.schema ?? '';
    const [table] = await external.register('erp', [
      { schema, tableName: 'Fornecedores' },
    ]);
    expect(table?.name).toBe('erpFornecedores');
    const everyone = { hidden: new Set<string>() };
    expect(
      (await external.records('erpFornecedores', {}, everyone)).records,
    ).toMatchObject([{ values: { nome: 'Acme' } }]);
    // The connection's writing switch is what lets its tables be made writable.
    expect(
      (await external.update('erpFornecedores', { writable: true })).writable,
    ).toBe(true);

    await sources.remove('erp');
    await external.ready();
    expect(external.connections()).toEqual([]);
    expect(
      await reason(external.records('erpFornecedores', {}, everyone)),
    ).toBe('EXTERNAL_CONNECTION_NOT_FOUND');
  });
});
