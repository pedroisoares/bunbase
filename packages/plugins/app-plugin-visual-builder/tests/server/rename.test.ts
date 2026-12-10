import path from 'node:path';

import { ApiError } from '@nocobase/app-server/router';
import { createDatabaseTest } from '@nocobase/app-testing/server';
import type { DatabaseConnection } from '@nocobase/db';
import { describe, expect, it } from 'vitest';

import { VisualBuilderDocuments } from '../../server/documents/service.js';
import { VisualBuilderPages } from '../../server/pages/service.js';
import { VisualBuilderPublicForms } from '../../server/public-forms/service.js';
import type { RecipientDirectory } from '../../server/rules/directory.js';
import { VisualBuilderRules } from '../../server/rules/service.js';
import { VisualBuilderRecords } from '../../server/tables/records.js';
import {
  fieldRenameEnabled,
  renameField,
  renamePageBlocks,
  renameRule,
  renameTemplate,
} from '../../server/tables/rename.js';
import { VisualBuilderTables } from '../../server/tables/service.js';
import { VisualBuilderTemplates } from '../../server/templates/service.js';
import { FIELD_BEHAVIOURS_COLLECTION } from '../../shared/tables.js';

const test = createDatabaseTest({
  migrations: [
    {
      packageName: '@nocobase/app-plugin-visual-builder',
      directory: path.resolve(import.meta.dirname, '../../database/migrations'),
    },
  ],
});

const directory: RecipientDirectory = {
  roles: () => Promise.resolve([{ id: 'support', title: 'Suporte' }]),
  searchUsers: () => Promise.resolve([]),
  users: (ids) => Promise.resolve(ids.map((id) => ({ id, title: id }))),
  membersOf: () => Promise.resolve([]),
  mayRead: () => Promise.resolve(true),
};

async function reason(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof ApiError) return error.reason;
    throw error;
  }
  return 'NONE';
}

/** Equipment, and repairs that link to it through `equipamentoDoChamado`. */
async function desk(connection: DatabaseConnection) {
  const tables = new VisualBuilderTables(() => connection);
  const records = new VisualBuilderRecords(tables, () => connection);
  const pages = new VisualBuilderPages(tables, () => connection);
  const rules = new VisualBuilderRules(
    tables,
    pages,
    () => directory,
    () => connection,
  );
  const documents = new VisualBuilderDocuments(tables, () => connection);
  await tables.apply({
    type: 'createTable',
    name: 'equipamentos',
    title: 'Equipamentos',
    fields: [
      { name: 'patrimonio', kind: 'text', title: 'Patrimônio', required: true },
    ],
  });
  await tables.apply({
    type: 'createTable',
    name: 'reparos',
    title: 'Reparos',
    fields: [
      { name: 'defeito', kind: 'text', title: 'Defeito', required: true },
      {
        name: 'situacao',
        kind: 'choice',
        title: 'Situação',
        choices: ['Aberto', 'Fechado'],
        indexed: true,
      },
      {
        name: 'equipamentoDoChamado',
        kind: 'link',
        title: 'Equipamento',
        target: 'equipamentos',
        required: true,
      },
      { name: 'solucao', kind: 'text', title: 'Solução' },
    ],
  });
  return { tables, records, pages, rules, documents };
}

describe('fieldRenameEnabled', () => {
  it('is on only when switched on, and never in production', () => {
    expect(fieldRenameEnabled(undefined, 'development')).toBe(false);
    expect(fieldRenameEnabled({}, 'development')).toBe(false);
    expect(fieldRenameEnabled({ allowFieldRename: true }, 'development')).toBe(
      true,
    );
    expect(fieldRenameEnabled({ allowFieldRename: true }, 'test')).toBe(true);
    expect(fieldRenameEnabled({ allowFieldRename: true }, undefined)).toBe(
      true,
    );
    expect(fieldRenameEnabled({ allowFieldRename: true }, 'production')).toBe(
      false,
    );
  });
});

describe('the rewriters', () => {
  const rename = { table: 'reparos', from: 'equipamento', to: 'item' };
  const links = (table: string) =>
    new Map(
      table === 'reparos'
        ? [['equipamento', 'equipamentos']]
        : table === 'chamados'
          ? [['reparo', 'reparos']]
          : [],
    );

  it('renames placeholders on the table, through its links, and leaves others alone', () => {
    expect(
      renameTemplate(
        '{{equipamento}} {{ equipamento.patrimonio }} {{equipamentoX}} {{id}}',
        'reparos',
        rename,
        links,
      ),
    ).toBe('{{item}} {{ item.patrimonio }} {{equipamentoX}} {{id}}');
    expect(
      renameTemplate(
        '{{reparo.equipamento}} {{equipamento}}',
        'chamados',
        rename,
        links,
      ),
    ).toBe('{{reparo.item}} {{equipamento}}');
  });

  it('renames fields wherever a block of the table names them', () => {
    const [table, related, other] = renamePageBlocks(
      'reparos',
      [
        {
          kind: 'table',
          fields: ['equipamento', 'defeito'],
          views: [
            {
              title: 'Com equipamento',
              conditions: [{ field: 'equipamento', op: 'notEmpty' }],
              sort: { field: 'equipamento', direction: 'asc' },
            },
          ],
          colors: { equipamento: {} },
          filter: [{ field: 'equipamento', op: 'notEmpty' }],
        },
        {
          kind: 'related',
          table: 'reparos',
          via: 'equipamento',
          fields: ['equipamento'],
        },
        {
          kind: 'related',
          table: 'outros',
          via: 'equipamento',
          fields: ['equipamento'],
        },
      ],
      rename,
    );
    expect(table).toMatchObject({
      fields: ['item', 'defeito'],
      views: [
        {
          conditions: [{ field: 'item', op: 'notEmpty' }],
          sort: { field: 'item' },
        },
      ],
      colors: { item: {} },
      filter: [{ field: 'item', op: 'notEmpty' }],
    });
    expect(related).toMatchObject({ via: 'item', fields: ['item'] });
    expect(other).toMatchObject({
      via: 'equipamento',
      fields: ['equipamento'],
    });
  });

  it('renames the field a chart groups by, on its table or through a link to it', () => {
    const chart = (groupBy: string) => ({
      kind: 'chart' as const,
      fields: ['id'],
      groupBy,
      chart: { type: 'bars' as const, total: 'count' as const },
    });
    // `chamados` links to `reparos` through `reparo`; `reparos` itself names its link `equipamento`.
    expect(
      renamePageBlocks(
        'chamados',
        [chart('reparo.equipamento'), chart('reparo.defeito')],
        rename,
        links,
      ).map((block) => block.groupBy),
    ).toEqual(['reparo.item', 'reparo.defeito']);
    expect(
      renamePageBlocks(
        'reparos',
        [chart('equipamento.tipo'), chart('equipamento')],
        rename,
        links,
      ).map((block) => block.groupBy),
    ).toEqual(['item.tipo', 'item']);
  });

  it('renames a rule’s condition, message and actions, and the fields it writes on the table', () => {
    expect(
      renameRule(
        {
          table: 'reparos',
          condition: { field: 'equipamento', equals: 1 },
          message: { title: '{{equipamento.patrimonio}}' },
          actions: [
            { type: 'set', field: 'equipamento', to: { field: 'equipamento' } },
            {
              type: 'email',
              to: { addresses: [], fields: ['equipamento'] },
              subject: '{{equipamento}}',
              body: '',
            },
          ],
        },
        rename,
        links,
      ),
    ).toEqual({
      condition: { field: 'item', equals: 1 },
      schedule: undefined,
      message: { title: '{{item.patrimonio}}' },
      actions: [
        { type: 'set', field: 'item', to: { field: 'item' } },
        {
          type: 'email',
          to: { addresses: [], fields: ['item'] },
          subject: '{{item}}',
          body: '',
        },
      ],
    });
    expect(
      renameRule(
        {
          table: 'chamados',
          actions: [
            {
              type: 'create',
              table: 'reparos',
              values: { equipamento: { field: 'equipamento' } },
            },
            {
              type: 'update',
              via: 'reparo',
              values: { equipamento: { template: '{{reparo.equipamento}}' } },
            },
          ],
        },
        rename,
        links,
      ).actions,
    ).toEqual([
      {
        type: 'create',
        table: 'reparos',
        values: { item: { field: 'equipamento' } },
      },
      {
        type: 'update',
        via: 'reparo',
        values: { item: { template: '{{reparo.item}}' } },
      },
    ]);
  });
});

test('renames a link field: its column, values, index, pages, rules, documents and conditions', async ({
  connection,
}) => {
  const { tables, records, pages, rules, documents } = await desk(connection);
  const printer = await records.create('equipamentos', { patrimonio: 'P-1' });
  const repair = await records.create('reparos', {
    defeito: 'Não liga',
    situacao: 'Aberto',
    equipamentoDoChamado: printer.id,
  });
  await tables.updateField('reparos', 'solucao', {
    requiredWhen: { field: 'situacao', equals: 'Fechado' },
  });
  await pages.create({
    name: 'reparos',
    title: 'Reparos',
    table: 'reparos',
    blocks: [{ kind: 'table', fields: ['defeito', 'equipamentoDoChamado'] }],
  });
  await pages.create({
    name: 'equipamento',
    title: 'Equipamento',
    table: 'equipamentos',
    blocks: [
      {
        kind: 'related',
        table: 'reparos',
        via: 'equipamentoDoChamado',
        fields: ['defeito'],
      },
    ],
  });
  await rules.create({
    name: 'aberto',
    title: 'Aberto',
    table: 'reparos',
    event: 'created',
    recipients: { roles: ['support'], users: [] },
    message: { title: 'Reparo de {{equipamentoDoChamado.patrimonio}}' },
    enabled: true,
  });
  await documents.create({
    name: 'laudo',
    title: 'Laudo',
    table: 'reparos',
    body: 'Equipamento: {{equipamentoDoChamado.patrimonio}}',
  });

  const result = await renameField(tables, () => connection, {
    table: 'reparos',
    from: 'equipamentoDoChamado',
    to: 'item',
  });

  expect(result.table.fields.map((field) => field.name)).toEqual([
    'id',
    'defeito',
    'situacao',
    'item',
    'solucao',
    'createdAt',
    'updatedAt',
  ]);
  expect(
    result.table.fields.find((field) => field.name === 'item'),
  ).toMatchObject({
    kind: 'link',
    target: 'equipamentos',
    required: true,
    title: 'Equipamento',
  });
  expect(result.updated).toMatchObject({ pages: 2, rules: 1, documents: 1 });
  expect(await records.get('reparos', repair.id)).toMatchObject({
    item: printer.id,
  });
  expect(await records.get('reparos', repair.id)).not.toHaveProperty(
    'equipamentoDoChamado',
  );
  expect((await pages.get('reparos')).blocks[0]?.fields).toEqual([
    'defeito',
    'item',
  ]);
  expect((await pages.get('equipamento')).blocks[0]?.via).toBe('item');
  expect((await rules.get('aberto')).message?.title).toBe(
    'Reparo de {{item.patrimonio}}',
  );
  expect((await documents.get('laudo')).body).toBe(
    'Equipamento: {{item.patrimonio}}',
  );

  // A new record links through the new name, and dropping the field later finds its index.
  await records.create('reparos', { defeito: 'Sem tinta', item: printer.id });
  await tables.apply(
    { type: 'dropField', table: 'reparos', field: 'item' },
    'item',
  );
  expect(
    (await tables.get('reparos')).fields.map((field) => field.name),
  ).not.toContain('item');
});

test('renames a scalar field with its states, condition and index', async ({
  connection,
}) => {
  const { tables, records } = await desk(connection);
  await tables.updateField('reparos', 'situacao', {
    transitions: { Aberto: ['Fechado'], Fechado: [] },
  });
  await tables.updateField('reparos', 'solucao', {
    requiredWhen: { field: 'situacao', equals: 'Fechado' },
  });
  const printer = await records.create('equipamentos', { patrimonio: 'P-1' });
  await records.create('reparos', {
    defeito: 'Não liga',
    situacao: 'Aberto',
    equipamentoDoChamado: printer.id,
  });
  const templates = new VisualBuilderTemplates(tables, () => connection);
  await templates.create({
    name: 'aberto',
    title: 'Aberto',
    table: 'reparos',
    values: { situacao: 'Aberto', defeito: 'Não liga' },
  });

  const result = await renameField(tables, () => connection, {
    table: 'reparos',
    from: 'situacao',
    to: 'estado',
  });
  expect(result.updated.templates).toBe(1);
  expect((await templates.get('aberto')).values).toEqual({
    defeito: 'Não liga',
    estado: 'Aberto',
  });
  const estado = result.table.fields.find((field) => field.name === 'estado');
  expect(estado).toMatchObject({
    kind: 'choice',
    choices: ['Aberto', 'Fechado'],
    indexed: true,
    transitions: { Aberto: ['Fechado'], Fechado: [] },
  });
  expect(
    result.table.fields.find((field) => field.name === 'solucao')?.requiredWhen,
  ).toEqual({ field: 'estado', equals: 'Fechado' });
  expect(result.updated.behaviours).toBe(2);
  const rows = await connection
    .repository(FIELD_BEHAVIOURS_COLLECTION)
    .findMany({ filter: { builderTable: 'reparos' } as never });
  expect(rows.map((row) => row.field).sort()).toEqual(['estado', 'solucao']);
  const [record] = (await records.list('reparos', { page: 1, pageSize: 10 }))
    .records;
  expect(record).toMatchObject({ estado: 'Aberto' });
});

test('refuses a name that is taken, invalid, or a field that does not exist', async ({
  connection,
}) => {
  const { tables } = await desk(connection);
  const rename = (from: string, to: string) =>
    reason(
      renameField(tables, () => connection, { table: 'reparos', from, to }),
    );
  expect(await rename('situacao', 'defeito')).toBe('FIELD_EXISTS');
  expect(await rename('situacao', 'equipamentoDoChamadoId')).toBe(
    'FIELD_EXISTS',
  );
  expect(await rename('situacao', 'Estado')).toBe('INVALID_INPUT');
  expect(await rename('situacao', 'createdAt')).toBe('INVALID_INPUT');
  expect(await rename('id', 'codigo')).toBe('FIELD_NOT_FOUND');
  expect(await rename('nada', 'algo')).toBe('FIELD_NOT_FOUND');
});

test('renames a field a public form offers', async ({ connection }) => {
  const tables = new VisualBuilderTables(() => connection);
  const records = new VisualBuilderRecords(tables, () => connection);
  const forms = new VisualBuilderPublicForms(
    tables,
    () => connection,
    () => records,
  );
  await tables.apply({
    type: 'createTable',
    name: 'pedidos',
    title: 'Pedidos',
    fields: [
      { name: 'assunto', kind: 'text', title: 'Assunto', required: true },
      { name: 'email', kind: 'text', title: 'E-mail' },
    ],
  });
  await forms.create({
    name: 'contato',
    title: 'Contato',
    table: 'pedidos',
    fields: ['email', 'assunto'],
    enabled: true,
  });

  const result = await renameField(tables, () => connection, {
    table: 'pedidos',
    from: 'assunto',
    to: 'resumo',
  });

  expect(result.updated).toMatchObject({ forms: 1 });
  expect((await forms.get('contato')).fields).toEqual(['email', 'resumo']);
});
