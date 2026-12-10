import path from 'node:path';

import { ApiError } from '@nocobase/app-server/router';
import { createDatabaseTest } from '@nocobase/app-testing/server';
import type {
  DatabaseConnection,
  PhysicalCollectionSchema,
} from '@nocobase/db';
import type { Knex } from 'knex';
import { describe, expect, it } from 'vitest';

import {
  applyChoices,
  checkChoices,
  checkRange,
  enumValues,
  humanize,
  inferTable,
} from '../../server/external/infer.js';
import {
  VisualBuilderExternalTables,
  externalNameOf,
  normalizeValue,
} from '../../server/external/service.js';
import type { ExternalFieldView } from '../../shared/external.js';

const test = createDatabaseTest({
  migrations: [
    {
      packageName: '@nocobase/app-plugin-visual-builder',
      directory: path.resolve(import.meta.dirname, '../../database/migrations'),
    },
  ],
});

/** Every failure reason of `promise`. */
async function reason(promise: Promise<unknown>): Promise<string | undefined> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof ApiError) return error.reason;
    throw error;
  }
  return undefined;
}

type Column = PhysicalCollectionSchema['columns'][number];

function column(overrides: Partial<Column> & { columnName: string }): Column {
  return {
    ordinalPosition: 1,
    dataType: 'string',
    nativeType: 'varchar(100)',
    nullable: true,
    autoIncrement: false,
    length: 100,
    ...overrides,
  };
}

function physical(
  overrides: Partial<PhysicalCollectionSchema> = {},
): PhysicalCollectionSchema {
  return {
    schema: 'erp',
    tableName: 'tickets',
    kind: 'table',
    columns: [],
    uniqueConstraints: [],
    indexes: [],
    foreignKeys: [],
    checkConstraints: [],
    inspection: {
      aspects: {
        columns: 'complete',
        primaryKey: 'complete',
        uniqueConstraints: 'complete',
        indexes: 'complete',
        foreignKeys: 'complete',
        checkConstraints: 'complete',
        comments: 'complete',
        viewDefinition: 'complete',
      },
      warnings: [],
    },
    ...overrides,
  };
}

describe('inferring an external table from its schema', () => {
  it('names fields and tables the way people read them', () => {
    expect(humanize('data_abertura')).toBe('Data abertura');
    expect(humanize('ClienteID')).toBe('Cliente ID');
    expect(humanize('orderNo')).toBe('Order no');
    expect(externalNameOf('erp', 'NF_Itens')).toBe('erpNfItens');
    expect(externalNameOf('1c', 'pedidos')).toBe('t1cPedidos');
  });

  it('reads the values of a MySQL enum or set', () => {
    expect(enumValues("enum('aberto','em andamento','it''s')")).toEqual({
      values: ['aberto', 'em andamento', "it's"],
      multiple: false,
    });
    expect(enumValues("set('a','b')")).toEqual({
      values: ['a', 'b'],
      multiple: true,
    });
    expect(enumValues('varchar(20)')).toBeUndefined();
  });

  it('reads the choices a check lists, as each database writes it', () => {
    expect(
      checkChoices('status', [{ expression: "status in ('a', 'b')" }]),
    ).toEqual(['a', 'b']);
    expect(
      checkChoices('status', [
        {
          expression:
            "((status)::text = ANY ((ARRAY['open'::character varying, 'closed'::character varying])::text[]))",
        },
      ]),
    ).toEqual(['open', 'closed']);
    expect(
      checkChoices('status', [
        { expression: "([status]='closed' OR [status]='open')" },
      ]),
    ).toEqual(['closed', 'open']);
    expect(
      checkChoices('status', [
        {
          expression: "(`status` in (_utf8mb4\\'a\\',_utf8mb4\\'em_dia\\'))",
        },
      ]),
    ).toEqual(['a', 'em_dia']);
    expect(
      checkChoices('status', [{ expression: "other in ('a')" }]),
    ).toBeUndefined();
    expect(
      checkChoices('status', [{ expression: "status in ('a') or x = 1" }]),
    ).toBeUndefined();
  });

  it('reads the range a check keeps a number within', () => {
    expect(checkRange('total', [{ expression: 'total >= 0' }])).toEqual({
      min: 0,
    });
    expect(checkRange('n', [{ expression: '(n BETWEEN 1 AND 5)' }])).toEqual({
      min: 1,
      max: 5,
    });
    expect(
      checkRange('n', [{ expression: '((n > 0) AND (n <= 10))' }]),
    ).toEqual({ min: 0, max: 10 });
  });

  it('applies what the database guarantees and suggests what only names suggest', () => {
    const draft = inferTable(
      'erp',
      physical({
        comment: 'Help desk tickets',
        columns: [
          column({
            columnName: 'id',
            dataType: 'integer',
            nativeType: 'int',
            nullable: false,
            autoIncrement: true,
            length: undefined,
          }),
          column({
            columnName: 'requester_email',
            ordinalPosition: 2,
            nullable: false,
            length: 200,
            comment: 'Who asked',
          }),
          column({
            columnName: 'status',
            ordinalPosition: 3,
            nativeType: "enum('open','closed')",
            dataType: 'native',
            nullable: false,
            default: { expression: "'open'", value: 'open' },
          }),
          column({
            columnName: 'urgent',
            ordinalPosition: 4,
            dataType: 'integer',
            nativeType: 'tinyint(1)',
            length: undefined,
          }),
          column({
            columnName: 'total',
            ordinalPosition: 5,
            dataType: 'decimal',
            nativeType: 'decimal(8,2)',
            precision: 8,
            scale: 2,
            unsigned: true,
            length: undefined,
          }),
          column({
            columnName: 'password_hash',
            ordinalPosition: 6,
          }),
          column({
            columnName: 'customer_id',
            ordinalPosition: 7,
            dataType: 'integer',
            nativeType: 'int',
            length: undefined,
          }),
          column({
            columnName: 'created_at',
            ordinalPosition: 8,
            dataType: 'datetime',
            nativeType: 'datetime',
            nullable: false,
            default: { expression: 'CURRENT_TIMESTAMP' },
            length: undefined,
          }),
          column({
            columnName: 'photo',
            ordinalPosition: 9,
            dataType: 'blob',
            nativeType: 'blob',
            length: undefined,
          }),
        ],
        primaryKey: { columns: ['id'] },
        uniqueConstraints: [{ columns: ['requester_email'] }],
        indexes: [
          {
            name: 'tickets_status',
            keys: [{ columnName: 'status' }, { columnName: 'created_at' }],
            unique: false,
          },
        ],
        foreignKeys: [
          {
            columns: ['customer_id'],
            referencedCollection: { schema: 'erp', tableName: 'customers' },
            referencedColumns: ['id'],
          },
        ],
      }),
    );
    const field = (name: string) =>
      draft.fields.find((candidate) => candidate.name === name);

    expect(draft).toMatchObject({
      title: 'Tickets',
      description: 'Help desk tickets',
      primaryKey: ['id'],
      kind: 'table',
      gaps: [],
    });
    expect(draft.readOnlyReason).toBeUndefined();
    expect(field('id')).toMatchObject({
      kind: 'integer',
      primaryKey: true,
      generated: true,
      required: false,
      unique: true,
      indexed: true,
    });
    expect(field('requester_email')).toMatchObject({
      kind: 'text',
      title: 'Requester email',
      description: 'Who asked',
      required: true,
      unique: true,
      indexed: true,
      limits: { maxLength: 200 },
      suggestions: [{ kind: 'format', format: 'email' }],
    });
    expect(field('status')).toMatchObject({
      kind: 'choice',
      choices: ['open', 'closed'],
      required: false,
      defaultValue: { value: 'open' },
      indexed: true,
    });
    expect(field('urgent')?.suggestions).toEqual([{ kind: 'boolean' }]);
    expect(field('total')?.limits).toEqual({ min: 0, max: 999999.99 });
    expect(field('password_hash')).toMatchObject({
      restricted: true,
      suggestions: [{ kind: 'restricted' }],
    });
    expect(field('customer_id')?.link).toEqual({
      schema: 'erp',
      tableName: 'customers',
      column: 'id',
    });
    expect(field('created_at')).toMatchObject({
      required: false,
      indexed: false,
      defaultValue: { expression: 'CURRENT_TIMESTAMP' },
    });
    expect(field('photo')).toMatchObject({ kind: 'other', hidden: true });

    const chosen = applyChoices(draft, {
      title: 'Chamados',
      fields: {
        requester_email: { accept: ['format'], title: 'E-mail' },
        urgent: { accept: ['boolean'] },
        status: { restricted: true },
        photo: { hidden: false },
        id: { hidden: true },
      },
    });
    const chosenField = (name: string) =>
      chosen.fields.find((candidate) => candidate.name === name);
    expect(chosen.title).toBe('Chamados');
    expect(chosenField('requester_email')).toMatchObject({
      title: 'E-mail',
      format: 'email',
      suggestions: [],
    });
    expect(chosenField('urgent')).toMatchObject({
      kind: 'boolean',
      suggestions: [],
    });
    expect(chosenField('status')?.restricted).toBe(true);
    expect(chosenField('photo')?.hidden).toBe(true);
    expect(chosenField('id')?.hidden).toBe(false);
  });

  it('shows a view, and a table without a primary key, read only, and says what the database could not report', () => {
    const view = inferTable('erp', physical({ kind: 'view' }));
    expect(view).toMatchObject({ kind: 'view', readOnlyReason: 'view' });
    const keyless = inferTable(
      'erp',
      physical({
        inspection: {
          aspects: {
            ...physical().inspection.aspects,
            checkConstraints: 'partial',
            comments: 'unsupported',
          },
          warnings: [],
        },
      }),
    );
    expect(keyless).toMatchObject({
      readOnlyReason: 'noPrimaryKey',
      gaps: ['checkConstraints', 'comments'],
    });
  });

  it('notices a change to the schema', () => {
    const before = inferTable(
      'erp',
      physical({ columns: [column({ columnName: 'a' })] }),
    );
    const after = inferTable(
      'erp',
      physical({
        columns: [column({ columnName: 'a' }), column({ columnName: 'b' })],
      }),
    );
    expect(before.fingerprint).not.toBe(after.fingerprint);
  });

  it('shows the values the drivers answer', () => {
    const field = (kind: ExternalFieldView['kind']) =>
      ({ kind }) as ExternalFieldView;
    expect(normalizeValue(field('boolean'), 1)).toBe(true);
    expect(normalizeValue(field('boolean'), Buffer.from([0]))).toBe(false);
    expect(normalizeValue(field('integer'), '9007199254740993')).toBe(
      '9007199254740993',
    );
    expect(normalizeValue(field('integer'), '12')).toBe(12);
    expect(normalizeValue(field('decimal'), '10.50')).toBe('10.50');
    expect(normalizeValue(field('date'), new Date(2026, 11, 31))).toBe(
      '2026-12-31',
    );
    expect(
      normalizeValue(field('datetime'), new Date('2026-12-10T12:00:00Z')),
    ).toBe('2026-12-10T12:00:00.000Z');
    expect(normalizeValue(field('json'), { a: 1 })).toBe('{"a":1}');
    expect(normalizeValue(field('text'), null)).toBeNull();
  });
});

/** The external tables of a test, reading the test database as the external connection `legacy`. */
function externalOf(
  connection: DatabaseConnection,
  allowed: readonly string[] = ['legacy'],
) {
  return new VisualBuilderExternalTables(
    () => connection,
    () => connection,
    () => ({
      connections: {
        main: { dialect: connection.dialect, schemaManagement: 'managed' },
        legacy: {
          dialect: connection.dialect,
          database: 'erp',
          schemaManagement: 'external',
        },
        other: { dialect: connection.dialect, schemaManagement: 'external' },
      } as never,
      allowed,
    }),
  );
}

/** Two tables another system owns, with names the builder's own naming would never produce. */
async function legacySchema(connection: DatabaseConnection): Promise<Knex> {
  const knex = await connection.client<Knex>();
  await knex.schema.createTable('Clientes', (table) => {
    table.increments('ClienteID').primary();
    table.string('Nome', 120).notNullable();
    table.string('email', 200).unique();
    table.string('senha', 100);
    table.index(['Nome'], 'clientes_nome_idx');
  });
  await knex.schema.createTable('pedidos', (table) => {
    table.increments('id').primary();
    table
      .integer('cliente_id')
      .unsigned()
      .notNullable()
      .references('ClienteID')
      .inTable('Clientes');
    table.string('situacao', 20).notNullable().defaultTo('aberto');
    table.decimal('total', 10, 2).notNullable();
    table.text('obs');
    table.index(['situacao'], 'pedidos_situacao_idx');
  });
  return knex;
}

describe('external tables', () => {
  test('offers only the external connections the configuration lists', ({
    connection,
  }) => {
    expect(externalOf(connection).connections()).toEqual([
      {
        name: 'legacy',
        dialect: connection.dialect,
        ...(connection.dialect === 'sqlite' ? {} : { databaseName: 'erp' }),
      },
    ]);
    expect(externalOf(connection, ['main', 'missing']).connections()).toEqual(
      [],
    );
  });

  test('refuses a connection the configuration does not list', async ({
    connection,
  }) => {
    await legacySchema(connection);
    const external = externalOf(connection, []);
    expect(await reason(external.physicalTables('legacy'))).toBe(
      'EXTERNAL_CONNECTION_NOT_FOUND',
    );
    expect(await reason(external.inspect('main', 'main', 'pedidos'))).toBe(
      'EXTERNAL_CONNECTION_NOT_FOUND',
    );
  });

  test('adds tables with the rules their schema implies, and reads their records page by page', async ({
    connection,
  }) => {
    const knex = await legacySchema(connection);
    const external = externalOf(connection);

    const { tables } = await external.physicalTables('legacy');
    const clientes = tables.find((table) => table.tableName === 'Clientes');
    const pedidos = tables.find((table) => table.tableName === 'pedidos');
    expect(clientes).toMatchObject({ kind: 'table' });
    expect(pedidos).toMatchObject({ kind: 'table' });
    const schema = clientes?.schema ?? '';

    const draft = await external.inspect('legacy', schema, 'pedidos');
    const field = (name: string) =>
      draft.fields.find((candidate) => candidate.name === name);
    expect(field('cliente_id')).toMatchObject({
      kind: 'integer',
      required: true,
      link: { tableName: 'Clientes', column: 'ClienteID' },
    });
    expect(field('situacao')).toMatchObject({
      required: false,
      indexed: true,
      defaultValue: { value: 'aberto' },
      limits: { maxLength: 20 },
    });
    expect(field('obs')?.kind).toBe('longText');
    expect(await reason(external.inspect('legacy', schema, 'nada'))).toBe(
      'PHYSICAL_TABLE_NOT_FOUND',
    );

    expect(
      await reason(
        external.register('legacy', [
          { schema, tableName: 'pedidos', fields: { nada: { hidden: true } } },
        ]),
      ),
    ).toBe('INVALID_INPUT');

    const added = await external.register('legacy', [
      { schema, tableName: 'Clientes', title: 'Clientes do ERP' },
      { schema, tableName: 'pedidos' },
    ]);
    expect(added.map((table) => table.name)).toEqual([
      'legacyClientes',
      'legacyPedidos',
    ]);
    expect(
      added[0]?.fields.find((candidate) => candidate.name === 'senha'),
    ).toMatchObject({ restricted: true });
    expect(
      added[1]?.fields.find((candidate) => candidate.name === 'cliente_id')
        ?.link?.table,
    ).toBe('legacyClientes');
    expect(
      await reason(
        external.register('legacy', [{ schema, tableName: 'pedidos' }]),
      ),
    ).toBe('EXTERNAL_TABLE_EXISTS');
    expect(
      (await external.physicalTables('legacy')).tables.find(
        (table) => table.tableName === 'pedidos',
      )?.registered,
    ).toBe('legacyPedidos');

    await knex('Clientes').insert([
      { Nome: 'Ana', email: 'ana@example.com', senha: 'x' },
      { Nome: 'Bia_%', email: 'bia@example.com', senha: 'y' },
    ]);
    await knex('pedidos').insert(
      Array.from({ length: 45 }, (_, index) => ({
        cliente_id: index % 2 === 0 ? 1 : 2,
        situacao: index < 5 ? 'fechado' : 'aberto',
        total: (index + 1) * 1.5,
      })),
    );

    const everyone = { hidden: new Set<string>() };
    const pages = [];
    let cursor: string | undefined;
    do {
      const page = await external.records(
        'legacyPedidos',
        { pageSize: 20, ...(cursor ? { cursor } : {}) },
        everyone,
        () => Promise.resolve(everyone),
      );
      pages.push(page);
      cursor = page.nextCursor;
    } while (cursor);
    expect(pages.map((page) => page.records.length)).toEqual([20, 20, 5]);
    const ids = pages.flatMap((page) =>
      page.records.map((record) => record.values.id),
    );
    expect(ids).toEqual(Array.from({ length: 45 }, (_, index) => 45 - index));
    expect(pages[0]?.records[0]).toMatchObject({
      key: '[45]',
      values: { cliente_id: 1, situacao: 'aberto' },
    });
    expect(pages[0]?.labels).toEqual({
      cliente_id: { '1': 'Ana', '2': 'Bia_%' },
    });

    const closed = await external.records(
      'legacyPedidos',
      {
        sort: 'situacao',
        direction: 'asc',
        conditions: [{ field: 'situacao', operator: 'eq', value: 'fechado' }],
      },
      everyone,
    );
    expect(closed.records.map((record) => record.values.id)).toEqual([
      1, 2, 3, 4, 5,
    ]);
    expect(closed.labels).toEqual({});

    const prefixed = await external.records(
      'legacyClientes',
      {
        conditions: [{ field: 'Nome', operator: 'startsWith', value: 'Bia_' }],
      },
      everyone,
    );
    expect(prefixed.records.map((record) => record.values.Nome)).toEqual([
      'Bia_%',
    ]);
    const literal = await external.records(
      'legacyClientes',
      { conditions: [{ field: 'Nome', operator: 'startsWith', value: 'A%' }] },
      everyone,
    );
    expect(literal.records).toEqual([]);

    expect(
      await reason(
        external.records(
          'legacyPedidos',
          { conditions: [{ field: 'total', operator: 'gt', value: 1 }] },
          everyone,
        ),
      ),
    ).toBe('INVALID_INPUT');
    expect(
      await reason(
        external.records('legacyClientes', { sort: 'email' }, everyone),
      ),
    ).toBe('INVALID_INPUT');
    expect(
      await reason(
        external.records('legacyPedidos', { cursor: 'not-a-cursor' }, everyone),
      ),
    ).toBe('INVALID_CURSOR');

    const restricted = await external.records(
      'legacyClientes',
      {},
      { hidden: new Set(['senha']) },
    );
    expect(Object.keys(restricted.records[0]?.values ?? {}).sort()).toEqual([
      'ClienteID',
      'Nome',
      'email',
    ]);

    expect(
      await external.record('legacyClientes', '[2]', everyone),
    ).toMatchObject({ key: '[2]', values: { Nome: 'Bia_%' } });
    expect(
      await reason(external.record('legacyClientes', '[99]', everyone)),
    ).toBe('RECORD_NOT_FOUND');
    expect(
      await reason(external.record('legacyClientes', 'nope', everyone)),
    ).toBe('RECORD_NOT_FOUND');
  });

  test('notices when a table changes in its database, and infers it again', async ({
    connection,
  }) => {
    const knex = await legacySchema(connection);
    const external = externalOf(connection);
    const schema =
      (await external.physicalTables('legacy')).tables[0]?.schema ?? '';
    await external.register('legacy', [
      {
        schema,
        tableName: 'Clientes',
        fields: { Nome: { title: 'Nome completo' } },
      },
    ]);
    expect((await external.check('legacyClientes')).schemaState).toBe(
      'current',
    );

    await knex.schema.alterTable('Clientes', (table) => {
      table.string('telefone', 20);
    });
    expect((await external.check('legacyClientes')).schemaState).toBe(
      'changed',
    );

    const refreshed = await external.refresh('legacyClientes');
    expect(refreshed.added).toEqual(['telefone']);
    expect(refreshed.removed).toEqual([]);
    expect(
      refreshed.table.fields.find((field) => field.name === 'Nome')?.title,
    ).toBe('Nome completo');
    expect(
      refreshed.table.fields.find((field) => field.name === 'telefone')
        ?.suggestions,
    ).toEqual([{ kind: 'format', format: 'phone' }]);
    expect((await external.check('legacyClientes')).schemaState).toBe(
      'current',
    );

    const updated = await external.update('legacyClientes', {
      fields: { telefone: { accept: ['format'] } },
    });
    expect(
      updated.fields.find((field) => field.name === 'telefone')?.format,
    ).toBe('phone');

    await external.remove('legacyClientes');
    expect(await external.list()).toEqual([]);
    expect(await reason(external.get('legacyClientes'))).toBe(
      'EXTERNAL_TABLE_NOT_FOUND',
    );
    // The external table itself is untouched.
    expect(await knex.schema.hasTable('Clientes')).toBe(true);
  });
});

/** A table with the types each database adds of its own: enumerations, UUIDs, bits and the like. */
async function nativeTypes(connection: DatabaseConnection): Promise<void> {
  const knex = await connection.client<Knex>();
  switch (connection.dialect) {
    case 'postgres':
      await knex.raw(`CREATE TYPE "fatura_status" AS ENUM ('novo', 'pago')`);
      await knex.raw(`CREATE TABLE "Faturas" (
        id uuid PRIMARY KEY,
        status fatura_status NOT NULL DEFAULT 'novo',
        situacao varchar(10) CHECK (situacao IN ('a', 'b')),
        nota integer CHECK (nota BETWEEN 0 AND 10),
        ativo boolean NOT NULL DEFAULT true,
        valor bigint
      )`);
      await knex.raw(
        `INSERT INTO "Faturas" (id, status, situacao, nota, valor) VALUES ('7c9e6679-7425-40de-944b-e07fc1f90ae7', 'pago', 'a', 5, 9007199254740993)`,
      );
      return;
    case 'mssql':
      await knex.raw(`CREATE TABLE [Faturas] (
        id uniqueidentifier PRIMARY KEY,
        situacao nvarchar(10) CHECK (situacao IN ('a', 'b')),
        nota int CHECK (nota BETWEEN 0 AND 10),
        ativo bit NOT NULL DEFAULT 1,
        valor bigint
      )`);
      await knex.raw(
        `INSERT INTO [Faturas] (id, situacao, nota, valor) VALUES ('7C9E6679-7425-40DE-944B-E07FC1F90AE7', 'a', 5, 9007199254740993)`,
      );
      return;
    case 'mysql':
      await knex.raw(`CREATE TABLE \`Faturas\` (
        id char(36) PRIMARY KEY,
        status enum('novo', 'pago') NOT NULL DEFAULT 'novo',
        situacao varchar(10) CHECK (situacao IN ('a', 'b')),
        nota int CHECK (nota BETWEEN 0 AND 10),
        ativo tinyint(1) NOT NULL DEFAULT 1,
        valor bigint
      )`);
      await knex.raw(
        `INSERT INTO \`Faturas\` (id, status, situacao, nota, valor) VALUES ('7c9e6679-7425-40de-944b-e07fc1f90ae7', 'pago', 'a', 5, 9007199254740993)`,
      );
      return;
    default:
      await knex.raw(`CREATE TABLE "Faturas" (
        id text PRIMARY KEY,
        situacao varchar(10) CHECK (situacao IN ('a', 'b')),
        nota integer CHECK (nota BETWEEN 0 AND 10),
        ativo boolean NOT NULL DEFAULT 1,
        valor bigint
      )`);
      await knex.raw(
        `INSERT INTO "Faturas" (id, situacao, nota, valor) VALUES ('7c9e6679-7425-40de-944b-e07fc1f90ae7', 'a', 5, 9007199254740993)`,
      );
  }
}

describe('the types each database adds', () => {
  test('infers choices, limits and yes or no from each dialect, and reads and filters their values', async ({
    connection,
  }) => {
    await nativeTypes(connection);
    const external = externalOf(connection);
    const schema =
      (await external.physicalTables('legacy')).tables.find(
        (table) => table.tableName === 'Faturas',
      )?.schema ?? '';
    const draft = await external.inspect('legacy', schema, 'Faturas');
    const field = (name: string) =>
      draft.fields.find((candidate) => candidate.name === name);

    expect(field('situacao')).toMatchObject({ kind: 'choice' });
    expect([...(field('situacao')?.choices ?? [])].sort()).toEqual(['a', 'b']);
    expect(field('nota')?.limits).toMatchObject({ min: 0, max: 10 });
    if (connection.dialect === 'postgres' || connection.dialect === 'mysql')
      expect(field('status')).toMatchObject({
        kind: 'choice',
        choices: ['novo', 'pago'],
        defaultValue: { value: 'novo' },
        hidden: false,
      });
    if (connection.dialect === 'postgres' || connection.dialect === 'mssql')
      expect(field('ativo')).toMatchObject({
        kind: 'boolean',
        defaultValue: { value: true },
      });
    if (connection.dialect === 'mysql')
      expect(field('ativo')?.suggestions).toEqual([{ kind: 'boolean' }]);

    await external.register('legacy', [
      {
        schema,
        tableName: 'Faturas',
        ...(connection.dialect === 'mysql'
          ? { fields: { ativo: { accept: ['boolean'] as const } } }
          : {}),
      },
    ]);
    const everyone = { hidden: new Set<string>() };
    const page = await external.records('legacyFaturas', {}, everyone);
    expect(page.records).toHaveLength(1);
    const values = page.records[0]?.values ?? {};
    expect(String(values.id).toLowerCase()).toBe(
      '7c9e6679-7425-40de-944b-e07fc1f90ae7',
    );
    expect(values.situacao).toBe('a');
    expect(values.nota).toBe(5);
    // A big integer keeps every digit.
    expect(values.valor).toBe('9007199254740993');
    if (connection.dialect !== 'sqlite') expect(values.ativo).toBe(true);
    if (connection.dialect === 'postgres' || connection.dialect === 'mysql')
      expect(values.status).toBe('pago');

    const key = page.records[0]?.key ?? '';
    expect((await external.record('legacyFaturas', key, everyone)).key).toBe(
      key,
    );
    const prefixed = await external.records(
      'legacyFaturas',
      { conditions: [{ field: 'id', operator: 'startsWith', value: '7c9e' }] },
      everyone,
    );
    expect(prefixed.records).toHaveLength(1);
    if (connection.dialect === 'postgres' || connection.dialect === 'mssql')
      expect(
        await reason(
          external.records(
            'legacyFaturas',
            { conditions: [{ field: 'id', operator: 'eq', value: 'nope' }] },
            everyone,
          ),
        ),
      ).toBe('INVALID_INPUT');
  });
});
