import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import { ApiError } from '@nocobase/app-server/router';
import { createDatabaseTest } from '@nocobase/app-testing/server';
import type { DatabaseConnection } from '@nocobase/db';
import type { Knex } from 'knex';
import { expect } from 'vitest';

import { generateExport } from '../../server/export/generator.js';
import { VisualBuilderExternalTables } from '../../server/external/service.js';
import type { ExportResult } from '../../shared/export.js';
import type { ExternalTableView } from '../../shared/external.js';
import type { PageView } from '../../shared/pages.js';
import type { TableView } from '../../shared/tables.js';

const test = createDatabaseTest({
  migrations: [
    {
      packageName: '@nocobase/app-plugin-visual-builder',
      directory: path.resolve(import.meta.dirname, '../../database/migrations'),
    },
  ],
});

/** The external tables of a test, reading the test database as the external connection `legacy`. */
function externalOf(connection: DatabaseConnection) {
  return new VisualBuilderExternalTables(
    () => connection,
    () => connection,
    () => ({
      connections: {
        legacy: {
          dialect: connection.dialect,
          database: 'erp',
          serviceName: 'erp',
          schemaManagement: 'external',
        },
      } as never,
      allowed: ['legacy'],
      writable: ['legacy'],
    }),
  );
}

const system = (name: string, title: string) =>
  ({ name, kind: 'system', title, required: false }) as const;

const customers: TableView = {
  name: 'customers',
  collection: 'bbCustomers',
  tableName: 'bb_customers',
  title: 'Clientes',
  fields: [
    system('id', 'ID'),
    { name: 'name', kind: 'text', title: 'Nome', required: true },
    {
      name: 'erpCode',
      kind: 'integer',
      title: 'Código no ERP',
      required: false,
    },
    system('createdAt', 'Created at'),
    system('updatedAt', 'Updated at'),
  ],
};

function pageOf(blocks: PageView['blocks']): PageView {
  return {
    name: 'customerDesk',
    title: 'Atendimento',
    table: 'customers',
    blocks,
    createdAt: '2026-12-11T00:00:00.000Z',
    updatedAt: '2026-12-11T00:00:00.000Z',
  };
}

function exportOf(
  externalTables: readonly ExternalTableView[],
  blocks: PageView['blocks'],
): ExportResult {
  return generateExport({
    module: 'customerDesk',
    title: 'Atendimento',
    tables: [customers],
    pages: [pageOf(blocks)],
    externalTables,
    externalConnections: [
      {
        name: 'legacy',
        dialect: 'oracle',
        databaseName: 'ERP',
        writable: true,
      },
    ],
    now: new Date('2026-12-11T10:00:00Z'),
  });
}

interface ExternalModule {
  ExternalRecords: new (
    table: unknown,
    connection: () => DatabaseConnection,
    authz: unknown,
  ) => {
    list(
      page: number,
      pageSize: number,
      filter?: { by: string; value: string },
    ): Promise<{ records: Record<string, unknown>[]; more: boolean }>;
  };
}

/** Loads the generated server config and external reader, written beside the test so they resolve as an application's would. */
async function loadExternal(
  result: ExportResult,
  run: (
    module: ExternalModule,
    tables: readonly { name: string }[],
  ) => Promise<void>,
): Promise<void> {
  const directory = await mkdtemp(path.join(import.meta.dirname, '.export-'));
  try {
    for (const name of ['config.ts', 'external.ts']) {
      const file = result.files.find(
        (candidate) => candidate.path === `server/customer-desk/${name}`,
      );
      await writeFile(path.join(directory, name), file?.content ?? '');
    }
    const config = (await import(
      pathToFileURL(path.join(directory, 'config.ts')).href
    )) as { EXTERNAL_TABLES: readonly { name: string }[] };
    const module = (await import(
      pathToFileURL(path.join(directory, 'external.ts')).href
    )) as ExternalModule;
    await run(module, config.EXTERNAL_TABLES);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

const permit = { authorize: () => Promise.resolve({ effect: 'permit' }) };
const deny = { authorize: () => Promise.resolve({ effect: 'deny' }) };

async function reason(promise: Promise<unknown>): Promise<string | undefined> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof ApiError) return error.reason;
    throw error;
  }
  return undefined;
}

test('exports the external blocks of a page for reading, and reads the records the way the builder does', async ({
  connection,
}) => {
  const knex = await connection.client<Knex>();
  await knex.schema.createTable('Clientes', (table) => {
    table.increments('ClienteID').primary();
    table.string('Nome', 120).notNullable();
    table.string('senha', 100);
  });
  await knex.schema.createTable('pedidos', (table) => {
    table.increments('id').primary();
    table.integer('cliente_id').notNullable();
    table.decimal('total', 10, 2).notNullable();
    table.boolean('pago');
  });
  await knex('Clientes').insert([
    { Nome: 'Ana', senha: 'x' },
    { Nome: 'Bia', senha: 'y' },
  ]);
  const ids = (await knex('Clientes').select('ClienteID')).map((row) =>
    Number((row as Record<string, unknown>).ClienteID),
  );
  const [ana = 0, bia = 0] = ids.sort((a, b) => a - b);
  await knex('pedidos').insert([
    { cliente_id: ana, total: 10.5, pago: true },
    { cliente_id: ana, total: 20, pago: false },
    { cliente_id: bia, total: 7, pago: true },
  ]);

  const external = externalOf(connection);
  const { tables } = await external.physicalTables('legacy');
  const schema =
    tables.find((table) => table.tableName === 'Clientes')?.schema ?? '';
  await external.register('legacy', [
    { schema, tableName: 'Clientes' },
    { schema, tableName: 'pedidos' },
  ]);
  const registered = await external.list();

  const result = exportOf(registered, [
    { kind: 'table', fields: ['name', 'erpCode'] },
    { kind: 'external', table: 'legacyClientes', fields: ['Nome', 'senha'] },
    {
      kind: 'external',
      title: 'Pedidos',
      table: 'legacyPedidos',
      fields: ['total', 'pago', 'sumiu'],
      via: 'cliente_id',
      match: 'erpCode',
    },
    // The table is no longer registered.
    { kind: 'external', table: 'legacyGone', fields: ['x'] },
    // A restricted column cannot choose the records.
    {
      kind: 'external',
      table: 'legacyClientes',
      fields: ['Nome'],
      via: 'senha',
      match: 'name',
    },
  ]);
  expect(result.warnings).toEqual([
    { code: 'fieldsLeftOut', page: 'Atendimento', fields: ['sumiu'] },
    { code: 'externalLeftOut', page: 'Atendimento', blocks: 2 },
    {
      code: 'externalRestrictedLeftOut',
      table: 'Clientes',
      fields: ['Senha'],
    },
  ]);
  const file = (name: string) =>
    result.files.find((candidate) => candidate.path === name)?.content ?? '';
  expect(result.files.map((candidate) => candidate.path)).toContain(
    'server/customer-desk/external.ts',
  );
  expect(file('client/pages/customer-desk/customer-desk.tsx')).toContain(
    "external: 'legacyPedidos'",
  );
  expect(file('client/pages/customer-desk/permissions.ts')).toContain(
    "'customerDesk.external.legacyPedidos'",
  );
  const instructions = file('EXPORT-customer-desk.md');
  expect(instructions).toContain('## External tables');
  expect(instructions).toContain('      serviceName: ERP');
  expect(instructions).toContain('      schemaManagement: external');
  expect(instructions).not.toContain('senha');

  await loadExternal(result, async ({ ExternalRecords }, configs) => {
    expect(configs.map((config) => config.name)).toEqual([
      'legacyClientes',
      'legacyPedidos',
    ]);
    const [clientes, pedidos] = configs;
    const reader = (config: unknown, authz: unknown = permit) =>
      new ExternalRecords(config, () => connection, authz);

    const all = await reader(clientes).list(1, 1);
    // The restricted column is never read.
    expect(all).toEqual({
      records: [{ ClienteID: ana, Nome: 'Ana' }],
      more: true,
    });
    expect(await reader(clientes).list(2, 1)).toEqual({
      records: [{ ClienteID: bia, Nome: 'Bia' }],
      more: false,
    });

    const own = await reader(pedidos).list(1, 20, {
      by: 'cliente_id',
      value: String(ana),
    });
    expect(own.more).toBe(false);
    // MySQL and Oracle store yes or no as a number, which the builder reads as one unless told otherwise.
    expect(
      own.records.map((record) => [Number(record.total), Boolean(record.pago)]),
    ).toEqual([
      [10.5, true],
      [20, false],
    ]);
    expect(
      await reader(pedidos).list(1, 20, { by: 'cliente_id', value: 'abc' }),
    ).toEqual({ records: [], more: false });
    expect(
      await reason(reader(pedidos).list(1, 20, { by: 'total', value: '7' })),
    ).toBe('INVALID_INPUT');
    expect(await reason(reader(pedidos, deny).list(1, 20))).toBe('FORBIDDEN');
  });
});
