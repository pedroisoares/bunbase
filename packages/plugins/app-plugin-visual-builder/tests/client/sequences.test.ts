import { expect, it } from 'vitest';

import {
  mayNumber,
  sameSequence,
  sequenceDraftOf,
  sequenceOf,
} from '../../client/lib/field-behaviour.js';
import { sequenceValue } from '../../shared/sequences.js';
import type { FieldView } from '../../shared/tables.js';

const protocol: FieldView = {
  name: 'protocol',
  kind: 'text',
  title: 'Protocol',
  required: false,
  unique: true,
};

it('numbers only a unique text field and reads the numbering from its editor', () => {
  expect(mayNumber(protocol)).toBe(true);
  expect(mayNumber({ ...protocol, unique: false })).toBe(false);
  const draft = { ...sequenceDraftOf(protocol), on: true, prefix: 'CH-' };
  const sequence = sequenceOf(protocol, draft);
  expect(sequence).toMatchObject({ prefix: 'CH-', digits: 6, yearly: true });
  expect(sequenceOf(protocol, { ...draft, digits: '11' })).toBeUndefined();
  expect(sequenceOf(protocol, { ...draft, prefix: '<b>' })).toBeUndefined();
  expect(sequenceOf(protocol, { ...draft, on: false })).toBeNull();
  expect(sameSequence(sequence, sequence)).toBe(true);
  expect(
    sequenceValue(
      { prefix: 'OS ', digits: 4, yearly: false, timeZone: 'UTC' },
      '',
      42,
    ),
  ).toBe('OS 0042');
});
