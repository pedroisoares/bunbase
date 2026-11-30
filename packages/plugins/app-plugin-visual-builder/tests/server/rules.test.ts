import { describe, expect, it } from 'vitest';

import { fires, written } from '../../server/rules/runner.js';
import { ruleViolations } from '../../server/rules/service.js';
import type { BuilderRecord } from '../../shared/data.js';
import { fillTemplate, placeholdersOf } from '../../shared/rules.js';
import type { RuleView } from '../../shared/rules.js';
import type { TableView } from '../../shared/tables.js';

const table = {
  name: 'loanRequests',
  fields: [
    { name: 'id', kind: 'system' },
    { name: 'borrower', kind: 'text', required: true },
    { name: 'status', kind: 'choice', choices: ['Pedido', 'Aprovado'] },
    { name: 'urgent', kind: 'boolean' },
    { name: 'notes', kind: 'longText' },
    { name: 'returnedAt', kind: 'datetime' },
  ],
} as unknown as TableView;

const rule = (overrides: Partial<RuleView> = {}): RuleView => ({
  name: 'approved',
  title: 'Aprovado',
  table: 'loanRequests',
  event: 'updated',
  condition: { field: 'status', equals: 'Aprovado' },
  recipients: { roles: ['loans'], users: [] },
  message: { title: '{{borrower}}' },
  enabled: true,
  createdAt: '',
  updatedAt: '',
  ...overrides,
});

const record = (status: string): BuilderRecord =>
  ({ id: 1, borrower: 'Ana', status }) as unknown as BuilderRecord;

describe('fires', () => {
  it('fires a change rule when the record comes to meet its condition, not while it still does', () => {
    const change = (before: string, after: string) => ({
      table,
      event: 'updated' as const,
      before: record(before),
      after: record(after),
    });
    expect(fires(rule(), change('Pedido', 'Aprovado'))).toBe(true);
    expect(fires(rule(), change('Aprovado', 'Aprovado'))).toBe(false);
    expect(fires(rule(), change('Aprovado', 'Pedido'))).toBe(false);
    expect(
      fires(rule({ condition: undefined }), change('Aprovado', 'Aprovado')),
    ).toBe(true);
    expect(fires(rule({ enabled: false }), change('Pedido', 'Aprovado'))).toBe(
      false,
    );
  });

  it('judges a creation by the new record and a deletion by the old one', () => {
    expect(
      fires(rule({ event: 'created' }), {
        table,
        event: 'created',
        after: record('Aprovado'),
      }),
    ).toBe(true);
    expect(
      fires(rule({ event: 'deleted' }), {
        table,
        event: 'deleted',
        before: record('Pedido'),
      }),
    ).toBe(false);
    expect(
      fires(rule({ event: 'deleted' }), {
        table,
        event: 'updated',
        before: record('Aprovado'),
        after: record('Aprovado'),
      }),
    ).toBe(false);
  });

  it('never fires on a field the table no longer has', () => {
    expect(
      fires(rule({ condition: { field: 'gone', equals: 'x' } }), {
        table,
        event: 'updated',
        before: record('Pedido'),
        after: record('Aprovado'),
      }),
    ).toBe(false);
  });
});

describe('messages', () => {
  it('writes each placeholder with the record value, and nothing for a missing one', () => {
    expect(placeholdersOf('{{borrower}} pediu {{ status }}')).toEqual([
      'borrower',
      'status',
    ]);
    expect(
      fillTemplate('{{borrower}}: {{gone}}', (name) =>
        name === 'borrower' ? 'Ana' : '',
      ),
    ).toBe('Ana: ');
    const fields = new Map(table.fields.map((field) => [field.name, field]));
    expect(written(fields.get('urgent'), true)).toBe('✓');
    expect(written(fields.get('urgent'), false)).toBe('✗');
    expect(written(fields.get('returnedAt'), '2026-12-02T14:30:00.000Z')).toBe(
      '2026-12-02 14:30 UTC',
    );
    expect(written(fields.get('borrower'), null)).toBe('');
  });

  it('refuses a condition or placeholder that does not fit the table', () => {
    expect(
      ruleViolations(
        table,
        { field: 'notes', equals: 'x' },
        { title: '{{borrower}} {{nickname}}', body: '{{id}}' },
      ).map(({ field }) => field),
    ).toEqual(['condition.field', 'message.title']);
    expect(
      ruleViolations(
        table,
        { field: 'urgent', equals: 'yes' },
        { title: 'Ok' },
      ).map(({ field, description }) => `${field}: ${description}`),
    ).toEqual(['condition.equals: Expected true or false.']);
    expect(
      ruleViolations(
        table,
        { field: 'status', equals: 'Pedido' },
        { title: 'Ok' },
      ),
    ).toEqual([]);
  });
});
