import path from 'node:path';

import { createDatabaseTest } from '@nocobase/app-testing/server';
import { describe, expect, it } from 'vitest';

import { VisualBuilderImport, parseCsv } from '../../server/tables/import.js';
import { VisualBuilderRecords } from '../../server/tables/records.js';
import { VisualBuilderTables } from '../../server/tables/service.js';

const test = createDatabaseTest({
  migrations: [
    {
      packageName: '@nocobase/app-plugin-visual-builder',
      directory: path.resolve(import.meta.dirname, '../../database/migrations'),
    },
  ],
});

describe('reading CSV', () => {
  it('finds the separator from the header, and reads quoted cells and line breaks inside them', () => {
    expect(
      parseCsv(
        '﻿Resumo;Valor\r\n"Sem rede; sala 2";"1.234,50"\r\n"Diz ""oi""\nde novo";3\r\n\r\n',
      ),
    ).toEqual([
      ['Resumo', 'Valor'],
      ['Sem rede; sala 2', '1.234,50'],
      ['Diz "oi"\nde novo', '3'],
    ]);
    expect(parseCsv('a,b\n1,2')).toEqual([
      ['a', 'b'],
      ['1', '2'],
    ]);
    expect(parseCsv('a\tb\n1\t2')).toEqual([
      ['a', 'b'],
      ['1', '2'],
    ]);
  });
});

async function desk(
  connection: Parameters<Parameters<typeof test>[1]>[0]['connection'],
) {
  const tables = new VisualBuilderTables(() => connection);
  const records = new VisualBuilderRecords(tables, () => connection);
  const importer = new VisualBuilderImport(tables, () => connection);
  await tables.apply({
    type: 'createTable',
    name: 'places',
    title: 'Locais',
    fields: [{ name: 'acronym', kind: 'text', title: 'Sigla', required: true }],
  });
  await tables.apply({
    type: 'createTable',
    name: 'tickets',
    title: 'Chamados',
    fields: [
      { name: 'code', kind: 'integer', title: 'Número', unique: true },
      { name: 'summary', kind: 'text', title: 'Resumo', required: true },
      { name: 'place', kind: 'link', title: 'Local', target: 'places' },
      {
        name: 'status',
        kind: 'choice',
        title: 'Situação',
        choices: ['Aberto', 'Em atendimento', 'Fechado'],
      },
      { name: 'cost', kind: 'decimal', title: 'Custo' },
      { name: 'urgent', kind: 'boolean', title: 'Urgente' },
      { name: 'openedOn', kind: 'date', title: 'Abertura' },
      { name: 'closedAt', kind: 'datetime', title: 'Fechado em' },
      { name: 'evidence', kind: 'attachment', title: 'Evidências' },
    ],
  });
  const room = await records.create('places', { acronym: 'SALA2' });
  await records.create('places', { acronym: 'HALL' });
  await records.create('tickets', { code: 7, summary: 'Já existe' });
  return { records, importer, room };
}

test('imports every row, reading cells as people write them', async ({
  connection,
}) => {
  const { records, importer, room } = await desk(connection);
  const csv = [
    'Número;resumo;LOCAL;Situação;Custo;Urgente;Abertura;Fechado em;Evidências;Observação',
    '1;Sem rede;sala2;em atendimento;1.234,56;sim;31/12/2026;31/12/2026 14:30;foto.png;ignorada',
    `2;Impressora;#${room.id};Fechado;10.5;Não;2026-01-02;2026-01-02T10:00:00Z;;`,
    '3;Monitor;;;;;;;;',
  ].join('\n');

  const preview = await importer.run('tickets', {
    csv,
    dryRun: true,
    timeZoneOffset: 180,
  });
  expect(preview).toMatchObject({ rows: 3, created: 0, problemCount: 0 });
  expect(preview.columns).toEqual([
    { column: 'Número', field: 'code' },
    { column: 'resumo', field: 'summary' },
    { column: 'LOCAL', field: 'place' },
    { column: 'Situação', field: 'status' },
    { column: 'Custo', field: 'cost' },
    { column: 'Urgente', field: 'urgent' },
    { column: 'Abertura', field: 'openedOn' },
    { column: 'Fechado em', field: 'closedAt' },
    { column: 'Evidências', field: null },
    { column: 'Observação', field: null },
  ]);
  expect((await records.list('tickets', { page: 1, pageSize: 20 })).total).toBe(
    1,
  );

  expect(
    await importer.run('tickets', { csv, timeZoneOffset: 180 }),
  ).toMatchObject({ rows: 3, created: 3 });
  const list = await records.list('tickets', {
    page: 1,
    pageSize: 20,
    sort: { field: 'code', direction: 'asc' },
  });
  expect(
    list.records.map((record) => [
      record.code,
      record.summary,
      record.place,
      record.status,
      record.cost,
      record.urgent,
      record.openedOn,
      record.closedAt,
    ]),
  ).toEqual([
    [
      1,
      'Sem rede',
      room.id,
      'Em atendimento',
      1234.56,
      true,
      '2026-12-31',
      '2026-12-31T17:30:00.000Z',
    ],
    [
      2,
      'Impressora',
      room.id,
      'Fechado',
      10.5,
      false,
      '2026-01-02',
      '2026-01-02T10:00:00.000Z',
    ],
    [3, 'Monitor', null, null, null, null, null, null],
    [7, 'Já existe', null, null, null, null, null, null],
  ]);
});

test('adds nothing when any cell cannot be imported, and says which and why', async ({
  connection,
}) => {
  const { records, importer } = await desk(connection);
  const result = await importer.run('tickets', {
    csv: [
      'Número,Resumo,Local,Situação,Custo,Urgente,Abertura',
      '1,Sem rede,Sala 9,Pendente,abc,talvez,31/02/2026',
      '1,,HALL,,,,',
      '7,Repetido,,,,,',
    ].join('\n'),
  });
  expect(result.created).toBe(0);
  expect(result.problems).toEqual([
    { row: 2, field: 'place', code: 'linkNotFound', value: 'Sala 9' },
    { row: 2, field: 'status', code: 'unknownChoice', value: 'Pendente' },
    { row: 2, field: 'cost', code: 'invalid', value: 'abc' },
    { row: 2, field: 'urgent', code: 'invalid', value: 'talvez' },
    { row: 2, field: 'openedOn', code: 'invalid', value: '31/02/2026' },
    { row: 3, field: 'code', code: 'repeatedInFile', value: '1' },
    { row: 3, field: 'summary', code: 'required' },
    { row: 4, field: 'code', code: 'alreadyExists', value: '7' },
  ]);
  expect(result.problemCount).toBe(8);
  expect((await records.list('tickets', { page: 1, pageSize: 20 })).total).toBe(
    1,
  );

  expect(
    (await importer.run('tickets', { csv: 'Local\nHALL' })).problems,
  ).toEqual([{ row: 1, field: 'summary', code: 'missingColumn' }]);
});
