import path from 'node:path';

import { ApiError } from '@nocobase/app-server/router';
import { createDatabaseTest } from '@nocobase/app-testing/server';
import { describe, expect, it } from 'vitest';

import { VisualBuilderImport } from '../../server/tables/import.js';
import { VisualBuilderRecords } from '../../server/tables/records.js';
import { renameField } from '../../server/tables/rename.js';
import { VisualBuilderTables } from '../../server/tables/service.js';
import {
  checkFormula,
  evaluateFormula,
  formulaOrder,
  renameInFormula,
  withFormulas,
} from '../../shared/formulas.js';
import type { FieldView } from '../../shared/tables.js';

const test = createDatabaseTest({
  migrations: [
    {
      packageName: '@nocobase/app-plugin-visual-builder',
      directory: path.resolve(import.meta.dirname, '../../database/migrations'),
    },
  ],
});

/** Every failure reason, then each field it names. */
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

function field(
  name: string,
  kind: FieldView['kind'],
  expression?: string,
): FieldView {
  return {
    name,
    kind,
    title: name,
    required: false,
    unique: false,
    ...(expression ? { formula: { expression } } : {}),
  } as FieldView;
}

const fields: FieldView[] = [
  field('id', 'system'),
  field('quantity', 'integer'),
  field('unitPrice', 'decimal'),
  field('name', 'text'),
  field('paid', 'boolean'),
  field('openedOn', 'date'),
  field('closedOn', 'date'),
  field('notes', 'longText'),
  field('file', 'attachment'),
];

describe('the formula language', () => {
  it('checks the type of an expression and the fields it reads', () => {
    expect(checkFormula('{quantity} * {unitPrice}', fields, 'number')).toEqual({
      ok: true,
      type: 'number',
      fields: ['quantity', 'unitPrice'],
    });
    expect(
      checkFormula('IF({paid}, "Pago", "Em aberto")', fields, 'text'),
    ).toMatchObject({ ok: true, type: 'text' });
    expect(checkFormula('DAYS({closedOn}, {openedOn})', fields)).toMatchObject({
      ok: true,
      type: 'number',
    });
  });

  it('refuses what it cannot use, saying where', () => {
    for (const expression of [
      '',
      '{quantity} *',
      '{missing} + 1',
      '{name} * 2',
      '{file}',
      'EVAL("1")',
      'ROUND()',
      'IF({paid}, 1, "a")',
      '"open',
      '(1 + 2',
      `${'('.repeat(60)}1${')'.repeat(60)}`,
      'x'.repeat(1001),
    ])
      expect({ expression, ...checkFormula(expression, fields) }).toMatchObject(
        {
          ok: false,
        },
      );
    expect(checkFormula('{quantity} * 2', fields, 'text')).toMatchObject({
      ok: false,
    });
    expect(checkFormula('1 + * 2', fields)).toMatchObject({
      ok: false,
      at: 4,
    });
  });

  it('works out a value as the field holds it', () => {
    const record = {
      quantity: 3,
      unitPrice: 2.505,
      name: '  Ana ',
      paid: false,
      openedOn: '2026-01-30',
      closedOn: '2026-02-02T10:00:00.000Z',
    };
    expect(evaluateFormula('{quantity} * {unitPrice}', 'decimal', record)).toBe(
      7.52,
    );
    expect(evaluateFormula('{quantity} / 2', 'integer', record)).toBe(2);
    expect(evaluateFormula('{quantity} / 0', 'decimal', record)).toBeNull();
    expect(evaluateFormula('UPPER(TRIM({name})) & "!"', 'text', record)).toBe(
      'ANA!',
    );
    expect(
      evaluateFormula('DAYS({closedOn}, {openedOn})', 'integer', record),
    ).toBe(3);
    expect(evaluateFormula('ADD_DAYS({openedOn}, 2)', 'date', record)).toBe(
      '2026-02-01',
    );
    expect(
      evaluateFormula('IF({paid}, "Pago", "Em aberto")', 'text', record),
    ).toBe('Em aberto');
    expect(evaluateFormula('{missing} + 1', 'integer', {})).toBeNull();
    expect(evaluateFormula('COALESCE({missing}, 5)', 'integer', record)).toBe(
      5,
    );
    expect(evaluateFormula('ISBLANK({missing})', 'boolean', {})).toBe(true);
    expect(evaluateFormula('MAX(1, {quantity}, 2)', 'integer', record)).toBe(3);
  });

  it('follows a rename and orders calculated fields after what they read', () => {
    expect(
      renameInFormula(
        '{quantity} * { quantity } + {quantityMax}',
        'quantity',
        'qty',
      ),
    ).toBe('{qty} * {qty} + {quantityMax}');

    const total = field('total', 'decimal', '{subtotal} + 10');
    const subtotal = field('subtotal', 'decimal', '{quantity} * {unitPrice}');
    expect(
      formulaOrder([...fields, total, subtotal])?.map(({ name }) => name),
    ).toEqual(['subtotal', 'total']);
    expect(
      withFormulas([...fields, total, subtotal], {
        quantity: 2,
        unitPrice: 5,
      }),
    ).toEqual({ subtotal: 10, total: 20 });
    expect(
      formulaOrder([
        ...fields,
        field('a', 'integer', '{b} + 1'),
        field('b', 'integer', '{a} + 1'),
      ]),
    ).toBeUndefined();
  });
});

test('a calculated field is worked out on every write and nobody writes it', async ({
  connection,
}) => {
  const tables = new VisualBuilderTables(() => connection);
  const records = new VisualBuilderRecords(tables, () => connection);
  const importer = new VisualBuilderImport(tables, () => connection);
  await tables.apply({
    type: 'createTable',
    name: 'orders',
    title: 'Pedidos',
    fields: [
      { name: 'item', kind: 'text', title: 'Item', required: true },
      { name: 'quantity', kind: 'integer', title: 'Quantidade' },
      { name: 'unitPrice', kind: 'decimal', title: 'Preço' },
      { name: 'total', kind: 'decimal', title: 'Total' },
      { name: 'label', kind: 'text', title: 'Rótulo' },
      { name: 'code', kind: 'text', title: 'Código', required: true },
    ],
  });
  const existing = await records.create('orders', {
    item: 'Caneta',
    quantity: 3,
    unitPrice: 1.5,
    code: 'A1',
  });

  // What cannot be saved.
  expect(
    await failure(
      tables.updateField('orders', 'total', {
        formula: { expression: '{item} * 2' },
      }),
    ),
  ).toEqual(['INVALID_INPUT', 'formula']);
  expect(
    await failure(
      tables.updateField('orders', 'total', {
        formula: { expression: '{total} + 1' },
      }),
    ),
  ).toEqual(['INVALID_INPUT', 'formula']);
  expect(
    await failure(
      tables.updateField('orders', 'code', {
        formula: { expression: 'UPPER({item})' },
      }),
    ),
  ).toEqual(['INVALID_INPUT', 'formula']);
  expect(
    await failure(
      tables.updateField('orders', 'total', {
        formula: { expression: '{quantity} * {unitPrice}' },
        defaultValue: { kind: 'value', value: 1 },
      }),
    ),
  ).toEqual(['INVALID_INPUT', 'formula']);

  // Saved, and the records already there are worked out.
  const table = await tables.updateField('orders', 'total', {
    formula: { expression: '{quantity} * {unitPrice}' },
  });
  expect(table.fields.find(({ name }) => name === 'total')).toMatchObject({
    formula: { expression: '{quantity} * {unitPrice}' },
  });
  await tables.updateField('orders', 'label', {
    formula: { expression: 'UPPER({item}) & " = " & {total}' },
  });
  expect(await records.recalculate('orders')).toBe(1);
  expect(await records.get('orders', existing.id)).toMatchObject({
    total: 4.5,
    label: 'CANETA = 4.5',
  });

  // Two calculated fields may not read each other.
  expect(
    await failure(
      tables.updateField('orders', 'total', {
        formula: { expression: '{quantity} * LEN({label})' },
      }),
    ),
  ).toEqual(['INVALID_INPUT', 'formula']);

  // Worked out on create and update, and refused when written.
  const created = await records.create('orders', {
    item: 'Lápis',
    quantity: 4,
    unitPrice: 0.25,
    code: 'B2',
  });
  expect(created).toMatchObject({ total: 1, label: 'LÁPIS = 1' });
  const updated = await records.update('orders', created.id, { quantity: 10 });
  expect(updated).toMatchObject({ total: 2.5, label: 'LÁPIS = 2.5' });
  expect(
    await failure(
      records.create('orders', { item: 'X', code: 'C3', total: 99 }),
    ),
  ).toEqual(['INVALID_INPUT', 'values.total']);
  expect(
    await failure(records.update('orders', created.id, { label: 'oi' })),
  ).toEqual(['INVALID_INPUT', 'values.label']);

  // An import skips the calculated columns and works them out.
  const result = await importer.run('orders', {
    csv: 'Item;Quantidade;Preço;Total;Código\nBorracha;2;3;999;D4',
  });
  expect(result.problems).toEqual([]);
  const listed = await records.list('orders', { page: 1, pageSize: 10 });
  expect(listed.records.find(({ item }) => item === 'Borracha')).toMatchObject({
    total: 6,
    label: 'BORRACHA = 6',
  });

  // A field a formula reads cannot be dropped, and a rename rewrites the formula.
  expect(
    await failure(
      tables.apply(
        { type: 'dropField', table: 'orders', field: 'unitPrice' },
        'unitPrice',
      ),
    ),
  ).toEqual(['FIELD_IN_FORMULA']);
  const renamed = await renameField(tables, () => connection, {
    table: 'orders',
    from: 'unitPrice',
    to: 'price',
  });
  expect(
    renamed.table.fields.find(({ name }) => name === 'total'),
  ).toMatchObject({ formula: { expression: '{quantity} * {price}' } });
  expect(
    await records.update('orders', created.id, { price: 1 }),
  ).toMatchObject({ total: 10 });

  // Turning the formula off makes the field writable again and keeps its value.
  await tables.updateField('orders', 'label', { formula: null });
  expect(
    await records.update('orders', created.id, { label: 'livre' }),
  ).toMatchObject({ label: 'livre' });
});
