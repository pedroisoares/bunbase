import path from 'node:path';

import { ApiError } from '@nocobase/app-server/router';
import { createDatabaseTest } from '@nocobase/app-testing/server';
import type { DatabaseConnection } from '@nocobase/db';
import { describe, expect, it } from 'vitest';

import type { RuleSchedule } from '../../shared/rules.js';
import { lastDue, nextDue } from '../../shared/schedule.js';
import { VisualBuilderPages } from '../../server/pages/service.js';
import type { RecipientDirectory } from '../../server/rules/directory.js';
import {
  VisualBuilderRuleRunner,
  type RuleMail,
  type RuleNotification,
} from '../../server/rules/runner.js';
import { VisualBuilderRules } from '../../server/rules/service.js';
import { emailChannelOf } from '../../server/services.js';
import {
  VisualBuilderRecords,
  type RecordAutomation,
} from '../../server/tables/records.js';
import { VisualBuilderTables } from '../../server/tables/service.js';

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

describe('the times a schedule is due', () => {
  const at = (iso: string) => new Date(iso);
  const daily: RuleSchedule = {
    every: 'day',
    at: '08:00',
    timezone: 'America/Sao_Paulo',
  };

  it('counts in the schedule’s time zone', () => {
    expect(lastDue(daily, at('2026-12-01T11:00:00Z')).toISOString()).toBe(
      '2026-12-01T11:00:00.000Z',
    );
    expect(lastDue(daily, at('2026-12-01T10:59:00Z')).toISOString()).toBe(
      '2026-11-30T11:00:00.000Z',
    );
    expect(nextDue(daily, at('2026-12-01T11:00:00Z')).toISOString()).toBe(
      '2026-12-02T11:00:00.000Z',
    );
  });

  it('runs hourly, weekly and monthly', () => {
    const hourly: RuleSchedule = { ...daily, every: 'hour', at: '00:15' };
    expect(lastDue(hourly, at('2026-12-01T11:10:00Z')).toISOString()).toBe(
      '2026-12-01T10:15:00.000Z',
    );
    expect(nextDue(hourly, at('2026-12-01T11:10:00Z')).toISOString()).toBe(
      '2026-12-01T11:15:00.000Z',
    );
    // 2026-12-01 is a Tuesday; Monday 08:00 was the day before.
    const weekly: RuleSchedule = { ...daily, every: 'week', weekday: 1 };
    expect(lastDue(weekly, at('2026-12-01T12:00:00Z')).toISOString()).toBe(
      '2026-11-30T11:00:00.000Z',
    );
    expect(nextDue(weekly, at('2026-12-01T12:00:00Z')).toISOString()).toBe(
      '2026-12-07T11:00:00.000Z',
    );
    const monthly: RuleSchedule = { ...daily, every: 'month', day: 5 };
    expect(lastDue(monthly, at('2026-12-01T12:00:00Z')).toISOString()).toBe(
      '2026-11-05T11:00:00.000Z',
    );
    expect(nextDue(monthly, at('2026-12-01T12:00:00Z')).toISOString()).toBe(
      '2026-12-05T11:00:00.000Z',
    );
  });

  it('follows a change of clocks', () => {
    // Berlin moves from UTC+1 to UTC+2 on 2026-03-29.
    const berlin: RuleSchedule = { ...daily, timezone: 'Europe/Berlin' };
    expect(lastDue(berlin, at('2026-03-28T12:00:00Z')).toISOString()).toBe(
      '2026-03-28T07:00:00.000Z',
    );
    expect(lastDue(berlin, at('2026-03-30T12:00:00Z')).toISOString()).toBe(
      '2026-03-30T06:00:00.000Z',
    );
  });
});

describe('the e-mail channel rules send through', () => {
  it('is the first switched-on e-mail channel', () => {
    expect(emailChannelOf(undefined)).toBeUndefined();
    expect(
      emailChannelOf({ channels: { inbox: { type: 'in-app' } } }),
    ).toBeUndefined();
    expect(
      emailChannelOf({
        channels: {
          inbox: { type: 'in-app' },
          old: { type: 'email', enabled: false },
          legacy: { provider: 'smtp' },
          system: { type: 'email' },
        },
      }),
    ).toBe('legacy');
  });
});

const directory: RecipientDirectory = {
  roles: () => Promise.resolve([{ id: 'support', title: 'Suporte' }]),
  searchUsers: () => Promise.resolve([]),
  users: (ids) => Promise.resolve(ids.map((id) => ({ id, title: id }))),
  membersOf: () => Promise.resolve(['7', '8']),
  mayRead: () => Promise.resolve(true),
};

const NOW = new Date('2026-12-01T11:00:00.000Z');

async function desk(connection: DatabaseConnection) {
  const tables = new VisualBuilderTables(() => connection);
  const pages = new VisualBuilderPages(tables, () => connection);
  const rules = new VisualBuilderRules(
    tables,
    pages,
    () => directory,
    () => connection,
  );
  const sent: RuleNotification[] = [];
  const mails: RuleMail[] = [];
  // eslint-disable-next-line prefer-const -- the records and the runner refer to each other.
  let runner: VisualBuilderRuleRunner;
  const records: VisualBuilderRecords = new VisualBuilderRecords(
    tables,
    () => connection,
    (): RecordAutomation => (change) => runner.prepare(change),
  );
  let now = NOW;
  runner = new VisualBuilderRuleRunner(
    rules,
    pages,
    () => directory,
    () => (notification) => {
      sent.push(notification);
      return Promise.resolve();
    },
    () => now,
    () => records,
    () => (message) => {
      mails.push(message);
      return Promise.resolve();
    },
  );
  await tables.apply({
    type: 'createTable',
    name: 'tickets',
    title: 'Chamados',
    fields: [
      { name: 'summary', kind: 'text', title: 'Resumo', required: true },
      {
        name: 'status',
        kind: 'choice',
        title: 'Situação',
        choices: ['Aberto', 'Atrasado', 'Fechado'],
      },
      { name: 'requester', kind: 'text', title: 'E-mail do solicitante' },
      { name: 'openedAt', kind: 'datetime', title: 'Aberto em' },
      { name: 'due', kind: 'date', title: 'Prazo' },
      { name: 'notes', kind: 'longText', title: 'Notas' },
    ],
  });
  return {
    tables,
    records,
    rules,
    runner,
    sent,
    mails,
    setNow: (instant: Date) => {
      now = instant;
    },
  };
}

test('a scheduled rule is checked when it is saved', async ({ connection }) => {
  const { rules } = await desk(connection);
  const base = {
    name: 'late',
    title: 'Atrasados',
    table: 'tickets',
    recipients: { roles: ['support'], users: [] },
    message: { title: '{{summary}} está atrasado' },
    enabled: true,
  };
  expect(await failure(rules.create({ ...base, event: 'scheduled' }))).toEqual([
    'INVALID_INPUT',
    'schedule',
  ]);
  expect(
    await failure(
      rules.create({
        ...base,
        event: 'created',
        schedule: { every: 'day', at: '08:00', timezone: 'UTC' },
      }),
    ),
  ).toEqual(['INVALID_INPUT', 'schedule']);
  expect(
    await failure(
      rules.create({
        ...base,
        event: 'scheduled',
        schedule: {
          every: 'week',
          at: '25:00',
          timezone: 'Mars/Olympus',
          date: { field: 'summary', is: 'olderThan', days: 2 },
        },
      }),
    ),
  ).toEqual([
    'INVALID_INPUT',
    'schedule.at',
    'schedule.weekday',
    'schedule.timezone',
    'schedule.date.field',
  ]);
  expect(
    await failure(
      rules.create({
        ...base,
        event: 'created',
        actions: [
          {
            type: 'email',
            to: { addresses: ['not an address'], fields: ['notes'] },
            subject: '{{missing}}',
            body: '',
          },
          {
            type: 'email',
            to: { addresses: [], fields: [] },
            subject: 'Novo',
            body: '',
          },
        ],
      }),
    ),
  ).toEqual([
    'INVALID_INPUT',
    'actions.0.to.addresses',
    'actions.0.to.fields',
    'actions.0.subject',
    'actions.1.to',
  ]);

  const rule = await rules.create({
    ...base,
    event: 'scheduled',
    schedule: { every: 'day', at: '08:00', timezone: 'America/Sao_Paulo' },
  });
  expect(rule.lastRunAt, 'it runs from the next time it is due').toBeTruthy();
  // A rule that stops being scheduled forgets its schedule.
  const changed = await rules.update('late', { event: 'created' });
  expect(changed.schedule).toBeUndefined();
  expect(await failure(rules.update('late', { event: 'scheduled' }))).toEqual([
    'INVALID_INPUT',
    'schedule',
  ]);
});

test('a scheduled rule acts once each time it is due on the records that meet its conditions', async ({
  connection,
}) => {
  const { rules, records, runner, sent, mails, setNow } =
    await desk(connection);
  const old = await records.create('tickets', {
    summary: 'Sem rede',
    status: 'Aberto',
    requester: 'ana@example.com',
    openedAt: '2026-11-25T12:00:00.000Z',
  });
  await records.create('tickets', {
    summary: 'Impressora',
    status: 'Aberto',
    openedAt: '2026-11-30T12:00:00.000Z',
  });
  await records.create('tickets', {
    summary: 'Monitor',
    status: 'Fechado',
    openedAt: '2026-11-20T12:00:00.000Z',
  });
  await rules.create({
    name: 'late',
    title: 'Atrasados',
    table: 'tickets',
    event: 'scheduled',
    condition: { field: 'status', equals: 'Aberto' },
    schedule: {
      every: 'day',
      at: '08:00',
      timezone: 'America/Sao_Paulo',
      date: { field: 'openedAt', is: 'olderThan', days: 2 },
    },
    recipients: { roles: ['support'], users: [] },
    message: { title: '{{summary}} está atrasado' },
    actions: [
      { type: 'set', field: 'status', to: { value: 'Atrasado' } },
      {
        type: 'email',
        to: { addresses: ['suporte@example.com'], fields: ['requester'] },
        subject: 'Chamado {{summary}} atrasado',
        body: 'Situação: {{status}}',
      },
    ],
    enabled: true,
  });
  await rules.ran('late', new Date('2026-11-30T12:00:00.000Z'));

  setNow(new Date('2026-12-01T10:59:00.000Z'));
  expect(await runner.runScheduled(), 'not yet 08:00 in São Paulo').toEqual([]);
  setNow(NOW);
  expect(
    await runner.runScheduled((_, error) => {
      throw error;
    }),
  ).toEqual(['late']);
  expect(await records.get('tickets', old.id)).toMatchObject({
    status: 'Atrasado',
  });
  // The record's history names the rule that changed it.
  const { changes } = await records.changes('tickets', old.id, {
    page: 1,
    pageSize: 10,
  });
  expect(changes[0]).toMatchObject({
    event: 'updated',
    rule: 'late',
    changes: [{ field: 'status', to: 'Atrasado' }],
  });
  expect(changes[0]).not.toHaveProperty('actorId');
  expect(sent.map(({ to, data }) => [to, data.title])).toEqual([
    [['7', '8'], 'Sem rede está atrasado'],
  ]);
  expect(mails.map(({ to, subject, text }) => [to, subject, text])).toEqual([
    [
      ['suporte@example.com', 'ana@example.com'],
      'Chamado Sem rede atrasado',
      'Situação: Atrasado',
    ],
  ]);
  expect((await rules.get('late')).lastRunAt).toBe(NOW.toISOString());

  // Due once: a later tick the same day does nothing, and the changed record no longer meets the condition.
  setNow(new Date('2026-12-01T11:05:00.000Z'));
  expect(await runner.runScheduled()).toEqual([]);
  expect(await runner.run(await rules.get('late'))).toBe(0);
  expect(sent).toHaveLength(1);
});

test('a date field counts whole days, and a rule can be run by hand', async ({
  connection,
}) => {
  const { rules, records, runner } = await desk(connection);
  for (const [summary, due] of [
    ['Hoje', '2026-12-01'],
    ['Em três dias', '2026-12-04'],
    ['Em quatro dias', '2026-12-05'],
    ['Ontem', '2026-11-30'],
  ] as const)
    await records.create('tickets', { summary, due });
  await rules.create({
    name: 'soon',
    title: 'Vencendo',
    table: 'tickets',
    event: 'scheduled',
    schedule: {
      every: 'week',
      at: '09:00',
      weekday: 1,
      timezone: 'America/Sao_Paulo',
      date: { field: 'due', is: 'within', days: 3 },
    },
    actions: [
      {
        type: 'set',
        field: 'notes',
        to: { template: 'Vence em {{due}}' },
      },
    ],
    enabled: true,
  });
  expect(await runner.run(await rules.get('soon'))).toBe(2);
  const { records: rows } = await records.list('tickets', {
    page: 1,
    pageSize: 20,
    sort: { field: 'id', direction: 'asc' },
  });
  expect(rows.map(({ summary, notes }) => [summary, notes])).toEqual([
    ['Hoje', 'Vence em 2026-12-01'],
    ['Em três dias', 'Vence em 2026-12-04'],
    ['Em quatro dias', null],
    ['Ontem', null],
  ]);
});

test('a change sends the e-mail its rule writes, and a missing channel is reported', async ({
  connection,
}) => {
  const { rules, records, runner, mails } = await desk(connection);
  await rules.create({
    name: 'opened',
    title: 'Aberto',
    table: 'tickets',
    event: 'created',
    actions: [
      {
        type: 'email',
        to: { addresses: [], fields: ['requester'] },
        subject: 'Recebemos: {{summary}}',
        body: 'Número {{id}}',
      },
    ],
    enabled: true,
  });
  const ticket = await records.create('tickets', {
    summary: 'Sem rede',
    requester: 'ana@example.com; bia@example.com',
  });
  expect(
    await runner.fire({
      table: await records.table('tickets'),
      event: 'created',
      after: ticket,
    }),
  ).toEqual(['opened']);
  expect(mails.map(({ to, subject, text }) => [to, subject, text])).toEqual([
    [
      ['ana@example.com', 'bia@example.com'],
      'Recebemos: Sem rede',
      `Número ${ticket.id}`,
    ],
  ]);

  // Without an address in the record nothing is sent; without a channel the action fails and is reported.
  const quiet = await records.create('tickets', { summary: 'Teclado' });
  expect(
    await runner.fire({
      table: await records.table('tickets'),
      event: 'created',
      after: quiet,
    }),
  ).toEqual([]);
  const errors: string[] = [];
  const withoutChannel = new VisualBuilderRuleRunner(
    rules,
    new VisualBuilderPages(
      new VisualBuilderTables(() => connection),
      () => connection,
    ),
    () => directory,
    () => undefined,
    () => NOW,
    () => records,
    () => undefined,
  );
  expect(
    await withoutChannel.fire(
      {
        table: await records.table('tickets'),
        event: 'created',
        after: ticket,
      },
      (rule, error) => errors.push(`${rule}: ${String(error)}`),
    ),
  ).toEqual([]);
  expect(errors).toEqual([
    'opened: Error: No e-mail channel is configured in the notification settings.',
  ]);
});
