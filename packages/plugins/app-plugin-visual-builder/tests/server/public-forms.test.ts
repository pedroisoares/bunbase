import path from 'node:path';

import { ApiError } from '@nocobase/app-server/router';
import { createDatabaseTest } from '@nocobase/app-testing/server';
import { describe, expect, it } from 'vitest';

import { VisualBuilderPublicForms } from '../../server/public-forms/service.js';
import { VisualBuilderRecords } from '../../server/tables/records.js';
import { VisualBuilderTables } from '../../server/tables/service.js';
import {
  CHALLENGE_LIFETIME,
  answers,
  leadingZeroBits,
  publicFormFields,
  solveChallenge,
  type FormChallenge,
} from '../../shared/public-forms.js';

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

const DIFFICULTY = 4;

describe('a form challenge', () => {
  it('counts the zero bits a hash starts with', () => {
    expect(leadingZeroBits(new Uint8Array([0, 0x1f, 0xff]))).toBe(11);
    expect(leadingZeroBits(new Uint8Array([0x80]))).toBe(0);
    expect(leadingZeroBits(new Uint8Array([0, 0]))).toBe(16);
  });

  it('is answered by the number the browser finds', async () => {
    const challenge = { salt: 'a'.repeat(32), difficulty: 8 };
    const nonce = await solveChallenge(challenge);
    expect(nonce).toBeDefined();
    expect(await answers(challenge, nonce ?? '')).toBe(true);
    expect(await answers({ ...challenge, difficulty: 30 }, nonce ?? '')).toBe(
      false,
    );
  });
});

test('a public form offers only what a stranger may fill in, and every required field', async ({
  connection,
}) => {
  const tables = new VisualBuilderTables(() => connection);
  const records = new VisualBuilderRecords(tables, () => connection);
  const forms = new VisualBuilderPublicForms(
    tables,
    () => connection,
    () => records,
  );
  await tables.apply({
    type: 'createTable',
    name: 'tickets',
    title: 'Chamados',
    fields: [
      { name: 'summary', kind: 'text', title: 'Resumo', required: true },
      { name: 'email', kind: 'text', title: 'E-mail' },
      { name: 'secret', kind: 'text', title: 'Sigilo' },
      { name: 'owner', kind: 'user', title: 'Responsável' },
    ],
  });
  await tables.updateField('tickets', 'secret', { restricted: true });
  expect(
    publicFormFields((await tables.get('tickets')).fields).map(
      (field) => field.name,
    ),
  ).toEqual(['summary', 'email']);
  const input = {
    name: 'support',
    title: 'Suporte',
    table: 'tickets',
    fields: ['summary', 'email'],
    enabled: true,
  };
  expect(await failure(forms.create({ ...input, fields: ['email'] }))).toEqual([
    'INVALID_INPUT',
    'fields',
  ]);
  expect(
    await failure(forms.create({ ...input, fields: ['summary', 'secret'] })),
  ).toEqual(['INVALID_INPUT', 'fields']);
  expect(
    await failure(forms.create({ ...input, fields: ['summary', 'owner'] })),
  ).toEqual(['INVALID_INPUT', 'fields']);
  expect(await failure(forms.create({ ...input, table: 'missing' }))).toEqual([
    'INVALID_INPUT',
    'table',
  ]);
  const created = await forms.create(input);
  expect(created).toMatchObject({
    ...input,
    hourlyLimit: 5,
    dailyLimit: 200,
    submissions: 0,
  });
  expect(created).not.toHaveProperty('secret');
  expect(await failure(forms.create(input))).toEqual(['FORM_EXISTS']);
  expect(
    await forms.update('support', { enabled: false, message: 'Obrigado!' }),
  ).toMatchObject({ enabled: false, message: 'Obrigado!' });
  expect(await failure(forms.open('support'))).toEqual(['FORM_NOT_FOUND']);
  await forms.update('support', { enabled: true });
  const open = await forms.open('support');
  expect(open.fields.map((field) => field.name)).toEqual(['summary', 'email']);
  expect(open).not.toHaveProperty('table');
  await tables.apply({ type: 'dropTable', table: 'tickets' }, 'tickets');
  await forms.deleteTable('tickets');
  expect(await forms.list()).toEqual([]);
});

test('a submission needs its challenge answered once, and stays under the limits', async ({
  connection,
}) => {
  let now = new Date('2026-12-01T12:00:00Z');
  const tables = new VisualBuilderTables(() => connection);
  const records = new VisualBuilderRecords(tables, () => connection);
  const forms = new VisualBuilderPublicForms(
    tables,
    () => connection,
    () => records,
    () => now,
    DIFFICULTY,
  );
  await tables.apply({
    type: 'createTable',
    name: 'tickets',
    title: 'Chamados',
    fields: [
      { name: 'summary', kind: 'text', title: 'Resumo', required: true },
      { name: 'secret', kind: 'text', title: 'Sigilo' },
    ],
  });
  await forms.create({
    name: 'support',
    title: 'Suporte',
    table: 'tickets',
    fields: ['summary'],
    enabled: true,
    hourlyLimit: 2,
    dailyLimit: 3,
    message: 'Recebemos o seu chamado.',
  });
  const send = async (
    address: string,
    change: (challenge: FormChallenge) => FormChallenge = (c) => c,
    extra: { values?: Record<string, string>; website?: string } = {},
  ) => {
    const { challenge } = await forms.open('support');
    const nonce = (await solveChallenge(challenge)) ?? '';
    return forms.submit(
      'support',
      {
        values: extra.values ?? { summary: 'Sem rede' },
        challenge: change(challenge),
        nonce,
        ...(extra.website ? { website: extra.website } : {}),
      },
      address,
    );
  };

  expect(await send('10.0.0.1')).toMatchObject({
    table: 'tickets',
    message: 'Recebemos o seu chamado.',
    record: { summary: 'Sem rede' },
  });

  // A robot fills in the field people do not see.
  expect(
    await failure(send('10.0.0.9', undefined, { website: 'http://spam' })),
  ).toEqual(['CHALLENGE_FAILED']);
  // A challenge it made up, an easier one, or one that expired.
  expect(
    await failure(send('10.0.0.9', (c) => ({ ...c, salt: 'b'.repeat(32) }))),
  ).toEqual(['CHALLENGE_FAILED']);
  expect(
    await failure(send('10.0.0.9', (c) => ({ ...c, difficulty: 1 }))),
  ).toEqual(['CHALLENGE_FAILED']);
  const { challenge } = await forms.open('support');
  const nonce = (await solveChallenge(challenge)) ?? '';
  now = new Date(now.getTime() + CHALLENGE_LIFETIME + 1);
  expect(
    await failure(
      forms.submit(
        'support',
        { values: { summary: 'Tarde' }, challenge, nonce },
        '10.0.0.9',
      ),
    ),
  ).toEqual(['CHALLENGE_FAILED']);
  // A field the form does not offer.
  expect(
    await failure(
      send('10.0.0.9', undefined, {
        values: { summary: 'x', secret: 'y' },
      }),
    ),
  ).toEqual(['INVALID_INPUT', 'values.secret']);

  // The same answer twice.
  const again = await forms.open('support');
  const answer = (await solveChallenge(again.challenge)) ?? '';
  const submission = {
    values: { summary: 'Uma vez' },
    challenge: again.challenge,
    nonce: answer,
  };
  await forms.submit('support', submission, '10.0.0.2');
  expect(
    await failure(forms.submit('support', submission, '10.0.0.3')),
  ).toEqual(['CHALLENGE_FAILED']);

  // Two an hour from one address.
  await send('10.0.0.1');
  expect(await failure(send('10.0.0.1'))).toEqual(['TOO_MANY_SUBMISSIONS']);
  // Three a day from everyone.
  expect(await failure(send('10.0.0.4'))).toEqual(['TOO_MANY_SUBMISSIONS']);
  expect((await forms.get('support')).submissions).toBe(3);

  // A day later, the form takes submissions again.
  now = new Date(now.getTime() + 25 * 60 * 60 * 1000);
  await send('10.0.0.1');
  expect((await forms.get('support')).submissions).toBe(1);
  expect((await records.list('tickets', { page: 1, pageSize: 20 })).total).toBe(
    4,
  );
});
