import path from 'node:path';

import { createDatabaseTest } from '@nocobase/app-testing/server';
import { describe, expect, it } from 'vitest';

import {
  csvCell,
  csvColumns,
  csvFileName,
  csvHeader,
  csvLines,
} from '../../server/tables/csv-export.js';
import { VisualBuilderImport } from '../../server/tables/import.js';
import { VisualBuilderRecords } from '../../server/tables/records.js';
import { VisualBuilderTables } from '../../server/tables/service.js';
import type { FieldView, TableView } from '../../shared/tables.js';

const test = createDatabaseTest({
  migrations: [
    {
      packageName: '@nocobase/app-plugin-visual-builder',
      directory: path.resolve(import.meta.dirname, '../../database/migrations'),
    },
  ],
});

const field = (name: string, kind: FieldView['kind'], title = name) =>
  ({ name, kind, title, required: false, unique: false }) as FieldView;

const table = {
  name: 'tickets',
  fields: [
    field('id', 'system', 'ID'),
    field('summary', 'text', 'Resumo'),
    field('evidence', 'attachment', 'Evidência'),
    field('openedAt', 'datetime', 'Aberto em'),
    field('place', 'link', 'Local'),
    field('owner', 'user', 'Responsável'),
    field('createdAt', 'system', 'Criado em'),
    field('updatedAt', 'system', 'Atualizado em'),
  ],
} as unknown as TableView;

describe('the CSV of an export', () => {
  it('writes id, the fields with a value and the times, or the fields asked for', () => {
    expect(csvColumns(table).map(({ name }) => name)).toEqual([
      'id',
      'summary',
      'openedAt',
      'place',
      'owner',
      'createdAt',
      'updatedAt',
    ]);
    expect(
      csvColumns(table, ['owner', 'summary', 'owner', 'evidence']).map(
        ({ name }) => name,
      ),
    ).toEqual(['owner', 'summary']);
    expect(() => csvColumns(table, ['secret'])).toThrow(
      'The export names fields the table does not have.',
    );
  });

  it('writes each value as the import reads it back, and no cell a spreadsheet would run', () => {
    const options = { timeZoneOffset: 180 };
    const [, summary, , openedAt, place, owner] = table.fields as [
      FieldView,
      FieldView,
      FieldView,
      FieldView,
      FieldView,
      FieldView,
    ];
    const labels = { place: { '3': 'Sala 1' }, owner: { 'u-ana': 'Ana' } };
    expect(csvCell(openedAt, '2026-12-09T15:04:05.000Z', labels, options)).toBe(
      '2026-12-09 12:04:05',
    );
    expect(csvCell(place, 3, labels, options)).toBe('Sala 1');
    expect(csvCell(place, 4, labels, options)).toBe('#4');
    expect(csvCell(owner, 'u-ana', labels, options)).toBe('Ana');
    for (const text of ['=1+1', '+1', '-1', '@SUM(A1)', '\tx'])
      expect(csvCell(summary, text, labels, options)).toMatch(/^"?'/u);
    expect(csvCell(summary, 'a\nb', labels, options)).toBe('"a\nb"');
    expect(csvCell(summary, null, labels, options)).toBe('');
    expect(csvHeader([summary, place])).toBe('Resumo;Local\r\n');
    expect(
      csvLines(
        [summary, place],
        [{ id: 1, summary: 'x', place: 3 }],
        labels,
        options,
      ),
    ).toBe('x;Sala 1\r\n');
    expect(csvFileName('tickets"\r\nX-Evil: 1')).toBe('ticketsXEvil1.csv');
  });
});

test('a file exported and imported again gives the same values', async ({
  connection,
}) => {
  const tables = new VisualBuilderTables(() => connection);
  const records = new VisualBuilderRecords(tables, () => connection);
  const importer = new VisualBuilderImport(tables, () => connection);
  await tables.apply({
    type: 'createTable',
    name: 'tickets',
    title: 'Chamados',
    fields: [
      { name: 'summary', kind: 'text', title: 'Resumo', required: true },
      { name: 'cost', kind: 'decimal', title: 'Custo' },
      { name: 'urgent', kind: 'boolean', title: 'Urgente' },
      { name: 'openedAt', kind: 'datetime', title: 'Aberto em' },
    ],
  });
  const values = [
    {
      summary: '=cmd|"/c calc"!A1',
      cost: 1234.5,
      urgent: true,
      openedAt: '2026-12-09T15:04:05.000Z',
    },
    {
      summary: 'Impressora; sem toner',
      cost: -3,
      urgent: false,
      openedAt: null,
    },
  ];
  for (const value of values) await records.create('tickets', value);
  const view = await tables.get('tickets');
  const columns = csvColumns(view);
  const listed = await records.list('tickets', { page: 1, pageSize: 10 });
  const options = { timeZoneOffset: 180, language: 'pt-BR' };
  const csv = `\uFEFF${csvHeader(columns)}${csvLines(columns, listed.records, {}, options)}`;
  expect(csv).toContain(
    `"'=cmd|""/c calc""!A1";1234,5;Sim;2026-12-09 12:04:05`,
  );

  const result = await importer.run('tickets', {
    csv,
    replace: true,
    confirm: 'tickets',
    timeZoneOffset: 180,
  });
  expect(result.problems).toEqual([]);
  const again = await records.list('tickets', { page: 1, pageSize: 10 });
  expect(
    again.records.map(({ summary, cost, urgent, openedAt }) => ({
      summary,
      cost: Number(cost),
      urgent,
      openedAt: openedAt ? new Date(String(openedAt)).toISOString() : null,
    })),
  ).toEqual(
    // The import adds the rows in the file's order, newest first, so the list now shows them the other way round.
    values,
  );
});
