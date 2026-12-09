import { expect, it } from 'vitest';

import { defaultOf, sameDefault } from '../../client/lib/field-behaviour.js';
import { inputsOf } from '../../client/lib/record-values.js';
import type { FieldView } from '../../shared/tables.js';

const status: FieldView = {
  name: 'status',
  kind: 'choice',
  title: 'Status',
  required: true,
  choices: ['Open', 'Closed'],
  defaultValue: { kind: 'value', value: 'Open' },
};
const urgent: FieldView = {
  name: 'urgent',
  kind: 'boolean',
  title: 'Urgent',
  required: false,
  defaultValue: { kind: 'value', value: true },
};
const contact: FieldView = {
  name: 'contact',
  kind: 'text',
  title: 'Contact',
  required: false,
  format: 'email',
};

it('fills a new record’s form with the defaults and a saved record’s with its values', () => {
  expect(inputsOf([status, urgent, contact])).toEqual({
    status: 'Open',
    urgent: true,
    contact: '',
  });
  expect(
    inputsOf([status, urgent], {
      id: 1,
      createdAt: '2026-12-01T10:00:00.000Z',
      updatedAt: '2026-12-01T10:00:00.000Z',
      status: 'Closed',
      urgent: false,
    }),
  ).toEqual({ status: 'Closed', urgent: false });
});

it('reads a default from its editor, refusing one outside the field’s format', () => {
  expect(defaultOf(contact, { on: false, mode: 'value', input: '' })).toBe(
    null,
  );
  expect(
    defaultOf(contact, { on: true, mode: 'value', input: 'nobody' }),
  ).toBeUndefined();
  expect(
    defaultOf(contact, { on: true, mode: 'value', input: 'desk@example.com' }),
  ).toEqual({ kind: 'value', value: 'desk@example.com' });
  expect(
    defaultOf(status, { on: true, mode: 'today', input: '' }),
  ).toMatchObject({ kind: 'today' });
  expect(
    sameDefault({ kind: 'value', value: 'Open' }, status.defaultValue),
  ).toBe(true);
  expect(sameDefault(null, status.defaultValue)).toBe(false);
});
