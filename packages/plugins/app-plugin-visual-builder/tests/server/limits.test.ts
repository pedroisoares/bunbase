import path from 'node:path';

import { ApiError } from '@nocobase/app-server/router';
import { createDatabaseTest } from '@nocobase/app-testing/server';
import { describe, expect, it } from 'vitest';

import { VisualBuilderImport } from '../../server/tables/import.js';
import { VisualBuilderRecords } from '../../server/tables/records.js';
import { VisualBuilderTables } from '../../server/tables/service.js';
import { limitProblem, limitsProblem } from '../../shared/limits.js';

describe('limitsProblem', () => {
  it('takes characters for texts, numbers for numbers and days or today for dates', () => {
    expect(limitsProblem('text', { min: 3, max: 255 })).toBeUndefined();
    expect(limitsProblem('text', { max: 256 })).toMatch(/1 to 255/u);
    expect(limitsProblem('longText', { min: 0 })).toBeDefined();
    expect(limitsProblem('integer', { min: -5, max: 10 })).toBeUndefined();
    expect(limitsProblem('decimal', { min: 'today' })).toBeDefined();
    expect(limitsProblem('date', { min: '2026-02-30' })).toBeDefined();
    expect(
      limitsProblem('date', { max: 'today', timeZone: 'America/Sao_Paulo' }),
    ).toBeUndefined();
    expect(limitsProblem('date', { max: 'today' })).toMatch(/time zone/u);
    expect(limitsProblem('integer', { min: 10, max: 1 })).toMatch(
      /greater than/u,
    );
    expect(limitsProblem('boolean', { min: 1 })).toBeDefined();
    expect(limitsProblem('text', {})).toBeDefined();
  });
});

describe('limitProblem', () => {
  it('says which end a value breaks, and leaves empty values to the requirement', () => {
    expect(limitProblem('text', { min: 3 }, 'ab')).toBe(
      'Expected at least 3 characters.',
    );
    expect(limitProblem('text', { max: 3 }, 'açaí')).toBe(
      'Expected at most 3 characters.',
    );
    expect(limitProblem('text', { min: 3 }, '')).toBeUndefined();
    expect(limitProblem('integer', { min: 1, max: 5 }, 0)).toBe(
      'Expected 1 or more.',
    );
    expect(limitProblem('decimal', { max: 9.99 }, 10)).toBe(
      'Expected 9.99 or less.',
    );
    const at = new Date('2026-12-10T02:00:00Z');
    // Still 9 December in São Paulo.
    const today = { max: 'today', timeZone: 'America/Sao_Paulo' };
    expect(limitProblem('date', today, '2026-12-09', at)).toBeUndefined();
    expect(limitProblem('date', today, '2026-12-10', at)).toBe(
      'Expected 2026-12-09 or earlier.',
    );
    expect(limitProblem('date', { min: '2026-01-01' }, '2025-12-31')).toBe(
      'Expected 2026-01-01 or later.',
    );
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

async function failure(promise: Promise<unknown>): Promise<string[]> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof ApiError)
      return [
        error.reason,
        ...(error.fieldViolations ?? []).map(({ field }) => field),
      ];
    throw error;
  }
  return [];
}

test('a field keeps its values within its limits on save and on import', async ({
  connection,
}) => {
  const tables = new VisualBuilderTables(() => connection);
  const records = new VisualBuilderRecords(tables, () => connection);
  const importer = new VisualBuilderImport(tables, () => connection);
  await tables.apply({
    type: 'createTable',
    name: 'loans',
    title: 'Empréstimos',
    fields: [
      { name: 'summary', kind: 'text', title: 'Resumo', required: true },
      { name: 'copies', kind: 'integer', title: 'Cópias' },
      { name: 'borrowedOn', kind: 'date', title: 'Retirado em' },
      { name: 'flag', kind: 'boolean', title: 'Marcado' },
    ],
  });
  const old = await records.create('loans', { summary: 'x', copies: 99 });

  expect(
    await failure(tables.updateField('loans', 'flag', { limits: { min: 1 } })),
  ).toEqual(['INVALID_INPUT', 'limits']);
  expect(
    await failure(
      tables.updateField('loans', 'copies', { limits: { min: 5, max: 1 } }),
    ),
  ).toEqual(['INVALID_INPUT', 'limits']);
  await tables.updateField('loans', 'summary', { limits: { min: 5 } });
  await tables.updateField('loans', 'copies', { limits: { min: 1, max: 10 } });
  const table = await tables.updateField('loans', 'borrowedOn', {
    limits: { min: '2026-01-01', max: 'today', timeZone: 'UTC' },
  });
  expect(table.fields.find(({ name }) => name === 'copies')?.limits).toEqual({
    min: 1,
    max: 10,
  });
  // A default must stay within the limits.
  expect(
    await failure(
      tables.updateField('loans', 'copies', {
        defaultValue: { kind: 'value', value: 20 },
      }),
    ),
  ).toEqual(['INVALID_INPUT', 'defaultValue']);

  expect(
    await failure(
      records.create('loans', {
        summary: 'Livr',
        copies: 11,
        borrowedOn: '2099-01-01',
      }),
    ),
  ).toEqual([
    'INVALID_INPUT',
    'values.summary',
    'values.copies',
    'values.borrowedOn',
  ]);
  await records.create('loans', {
    summary: 'Livro de redes',
    copies: 2,
    borrowedOn: '2026-03-01',
  });

  // A record saved before keeps its value until the field is written again.
  await records.update('loans', old.id, { borrowedOn: '2026-02-01' });
  expect(await failure(records.update('loans', old.id, { copies: 0 }))).toEqual(
    ['INVALID_INPUT', 'values.copies'],
  );

  const result = await importer.run('loans', {
    csv: 'Resumo;Cópias\nLivro de banco;3\nCurto;30\nAbc;2',
    dryRun: true,
  });
  expect(result.problems).toEqual([
    { row: 3, field: 'copies', code: 'limit', value: '30' },
    { row: 4, field: 'summary', code: 'limit', value: 'Abc' },
  ]);

  // Dropping the limits accepts any value again.
  const cleared = await tables.updateField('loans', 'copies', { limits: null });
  expect(
    cleared.fields.find(({ name }) => name === 'copies')?.limits,
  ).toBeUndefined();
  await records.update('loans', old.id, { copies: 0 });
});
