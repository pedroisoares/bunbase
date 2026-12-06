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

  it('reads a file MySQL wrote, with backslash escapes and \\N for NULL', () => {
    expect(
      parseCsv(
        'id,solucao,obs\n1,"Trocou o cabo \\"azul\\"\\nem 2 salas","ok"\n2,\\N,"Linha 1\\\nlinha 2"\n3,"C:\\\\temp",\\N\n',
      ),
    ).toEqual([
      ['id', 'solucao', 'obs'],
      ['1', 'Trocou o cabo "azul"\nem 2 salas', 'ok'],
      ['2', '', 'Linha 1\nlinha 2'],
      ['3', 'C:\\temp', ''],
    ]);
  });

  it('keeps backslashes as written in an ordinary file', () => {
    expect(
      parseCsv('caminho;nota\n"C:\\temp\\";"Diz ""oi"""\nD:\\dados;\\n'),
    ).toEqual([
      ['caminho', 'nota'],
      ['C:\\temp\\', 'Diz "oi"'],
      ['D:\\dados', '\\n'],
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

test('imports long texts as long as a MySQL MEDIUMTEXT holds', async ({
  connection,
}) => {
  const { records, importer } = await desk(connection);
  await new VisualBuilderTables(() => connection).apply({
    type: 'createTable',
    name: 'notes',
    title: 'Notas',
    fields: [{ name: 'body', kind: 'longText', title: 'Solução' }],
  });
  const body = `<div style="direction:ltr">${'x'.repeat(300_000)}</div>`;
  expect(
    await importer.run('notes', {
      csv: `Solução\n"${body.replace(/"/gu, '""')}"`,
    }),
  ).toMatchObject({ created: 1, problemCount: 0 });
  const [note] = (await records.list('notes', { page: 1, pageSize: 1 }))
    .records;
  expect(note?.body).toBe(body);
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

test('reads yes and no however a spreadsheet writes them, and flags anything else', async ({
  connection,
}) => {
  const { records, importer } = await desk(connection);
  // "Não" as Excel saves it in Windows-1252, decoded the way the import dialog decodes such a file.
  const windows = new TextDecoder('windows-1252').decode(
    new Uint8Array([0x4e, 0xe3, 0x6f]),
  );
  const yes = [
    'Sim',
    'SIM',
    'sim',
    ' S ',
    's',
    '1',
    'true',
    'TRUE',
    'Verdadeiro',
    '​Sim',
    '"Sim"',
  ];
  const no = [
    'Não',
    'NÃO',
    'nao',
    'Não',
    windows,
    'N',
    'n',
    '0',
    'false',
    'Falso',
  ];
  const csv = [
    'Número;Resumo;Urgente',
    ...[...yes, ...no].map(
      (value, index) => `${index + 10};Linha ${index + 10};${value}`,
    ),
  ].join('\r\n');
  expect(await importer.run('tickets', { csv })).toMatchObject({
    created: yes.length + no.length,
    problemCount: 0,
  });
  const list = await records.list('tickets', {
    page: 1,
    pageSize: 50,
    sort: { field: 'code', direction: 'asc' },
  });
  expect(
    list.records
      .filter((record) => record.code !== 7)
      .map((record) => record.urgent),
  ).toEqual([...yes.map(() => true), ...no.map(() => false)]);

  const wrong = await importer.run('tickets', {
    csv: 'Número;Resumo;Urgente\n100;A;Talvez\n101;B;Ativo',
  });
  expect(wrong.created).toBe(0);
  expect(wrong.problems).toEqual([
    { row: 2, field: 'urgent', code: 'invalid', value: 'Talvez' },
    { row: 3, field: 'urgent', code: 'invalid', value: 'Ativo' },
  ]);
});

test('stops when a column was most likely meant for a field no column fills', async ({
  connection,
}) => {
  const { records, importer } = await desk(connection);
  const typo = await importer.run('tickets', {
    csv: 'Resumo;Urgentes;Observação\nSem rede;Sim;nada',
  });
  expect(typo.created).toBe(0);
  expect(typo.columns).toEqual([
    { column: 'Resumo', field: 'summary' },
    { column: 'Urgentes', field: null },
    { column: 'Observação', field: null },
  ]);
  expect(typo.problems).toEqual([
    { row: 1, field: 'urgent', code: 'columnNameMismatch', value: 'Urgentes' },
  ]);

  expect(
    (await importer.run('tickets', { csv: 'Resumo;fl_urgente\nSem rede;1' }))
      .problems,
  ).toEqual([
    {
      row: 1,
      field: 'urgent',
      code: 'columnNameMismatch',
      value: 'fl_urgente',
    },
  ]);

  // A column that repeats one already read, or names nothing close, is still only ignored.
  expect(
    await importer.run('tickets', {
      csv: 'Resumo;Urgente;urgent;Observação\nSem rede;Sim;Não;nada',
    }),
  ).toMatchObject({ created: 1, problemCount: 0 });
  expect((await records.list('tickets', { page: 1, pageSize: 20 })).total).toBe(
    2,
  );

  // A required field whose column is mistyped is named once, by the mistyped column.
  expect(
    (await importer.run('tickets', { csv: 'Resumos;Urgente\nSem rede;Sim' }))
      .problems,
  ).toEqual([
    { row: 1, field: 'summary', code: 'columnNameMismatch', value: 'Resumos' },
  ]);
});
