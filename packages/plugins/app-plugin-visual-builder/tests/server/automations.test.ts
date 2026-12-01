import path from 'node:path';

import { ApiError } from '@nocobase/app-server/router';
import { createDatabaseTest } from '@nocobase/app-testing/server';
import type { DatabaseConnection } from '@nocobase/db';
import { expect } from 'vitest';

import { VisualBuilderImport } from '../../server/tables/import.js';
import { VisualBuilderPages } from '../../server/pages/service.js';
import type { RecipientDirectory } from '../../server/rules/directory.js';
import {
  VisualBuilderRuleRunner,
  type RuleNotification,
} from '../../server/rules/runner.js';
import { VisualBuilderRules } from '../../server/rules/service.js';
import {
  VisualBuilderRecords,
  type RecordAutomation,
} from '../../server/tables/records.js';
import { VisualBuilderTables } from '../../server/tables/service.js';
import type { BuilderRecord } from '../../shared/data.js';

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

const directory: RecipientDirectory = {
  roles: () => Promise.resolve([{ id: 'support', title: 'Suporte' }]),
  searchUsers: () => Promise.resolve([]),
  users: (ids) => Promise.resolve(ids.map((id) => ({ id, title: id }))),
  membersOf: () => Promise.resolve(['7', '8']),
  mayRead: () => Promise.resolve(true),
};

const NOW = new Date('2026-12-01T13:00:00.000Z');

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
  // eslint-disable-next-line prefer-const -- the records and the runner refer to each other.
  let runner: VisualBuilderRuleRunner;
  const records: VisualBuilderRecords = new VisualBuilderRecords(
    tables,
    () => connection,
    (): RecordAutomation => (change) => runner.prepare(change),
  );
  runner = new VisualBuilderRuleRunner(
    rules,
    pages,
    () => directory,
    () => (notification) => {
      sent.push(notification);
      return Promise.resolve();
    },
    () => NOW,
    () => records,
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
        choices: ['Aberto', 'Em atendimento', 'Fechado'],
      },
      { name: 'solution', kind: 'longText', title: 'Solução' },
      { name: 'closedAt', kind: 'datetime', title: 'Fechado em' },
      { name: 'code', kind: 'integer', title: 'Número' },
    ],
  });
  await tables.apply({
    type: 'createTable',
    name: 'history',
    title: 'Histórico',
    fields: [
      { name: 'text', kind: 'text', title: 'Texto', required: true },
      { name: 'ticket', kind: 'link', title: 'Chamado', target: 'tickets' },
      { name: 'at', kind: 'datetime', title: 'Quando' },
    ],
  });
  /** Saves a change the way the routes do: the record first, then the rules. */
  const change = async (
    event: 'created' | 'updated',
    values: Record<string, string | number | boolean | null>,
    id?: number,
  ): Promise<BuilderRecord> => {
    const before = id ? await records.get('tickets', id) : undefined;
    const after =
      id === undefined
        ? await records.create('tickets', values)
        : await records.update('tickets', id, values);
    await runner.fire(
      {
        table: await tables.get('tickets'),
        event,
        ...(before ? { before } : {}),
        after,
        actor: '7',
      },
      (_, error) => {
        throw error;
      },
    );
    return after;
  };
  return { tables, records, rules, runner, sent, change, connection };
}

test('a choice field changes only as its states allow, and a field is required while another holds a value', async ({
  connection,
}) => {
  const { tables, records } = await desk(connection);
  expect(
    await failure(
      tables.updateField('tickets', 'status', {
        transitions: { Aberto: ['Encerrado'] },
      }),
    ),
  ).toEqual(['INVALID_INPUT', 'transitions']);
  expect(
    await failure(
      tables.updateField('tickets', 'summary', {
        requiredWhen: { field: 'status', equals: 'Fechado' },
      }),
    ),
  ).toEqual(['INVALID_INPUT', 'requiredWhen']);
  expect(
    await failure(
      tables.updateField('tickets', 'solution', {
        requiredWhen: { field: 'status', equals: 'Pendente' },
      }),
    ),
  ).toEqual(['INVALID_INPUT', 'requiredWhen.equals']);

  await tables.updateField('tickets', 'status', {
    transitions: {
      Aberto: ['Em atendimento', 'Fechado'],
      'Em atendimento': ['Aberto', 'Fechado'],
    },
  });
  const table = await tables.updateField('tickets', 'solution', {
    requiredWhen: { field: 'status', equals: 'Fechado' },
  });
  expect(table.fields.find(({ name }) => name === 'status')).toMatchObject({
    transitions: { Aberto: ['Em atendimento', 'Fechado'] },
  });
  expect(table.fields.find(({ name }) => name === 'solution')).toMatchObject({
    required: false,
    requiredWhen: { field: 'status', equals: 'Fechado' },
  });

  // A new record may start in any state, but a closed one needs its solution.
  expect(
    await failure(
      records.create('tickets', { summary: 'Sem rede', status: 'Fechado' }),
    ),
  ).toEqual(['INVALID_INPUT', 'values.solution']);
  const ticket = await records.create('tickets', {
    summary: 'Sem rede',
    status: 'Aberto',
  });
  expect(
    await failure(records.update('tickets', ticket.id, { status: 'Fechado' })),
  ).toEqual(['INVALID_INPUT', 'values.solution']);
  await records.update('tickets', ticket.id, {
    status: 'Fechado',
    solution: 'Cabo trocado',
  });
  // Closed is final: it does not go back, and the solution stays required.
  expect(
    await failure(records.update('tickets', ticket.id, { status: 'Aberto' })),
  ).toEqual(['INVALID_INPUT', 'values.status']);
  expect(
    await failure(records.update('tickets', ticket.id, { solution: '' })),
  ).toEqual(['INVALID_INPUT', 'values.solution']);
  // Other fields still change.
  expect(
    await records.update('tickets', ticket.id, { code: 12 }),
  ).toMatchObject({ code: 12, status: 'Fechado' });

  // Importing checks the condition too.
  const importer = new VisualBuilderImport(tables, () => connection);
  expect(
    (
      await importer.run('tickets', {
        csv: 'Resumo;Situação;Solução\nImpressora;Fechado;\nMonitor;Fechado;Trocado\n',
        dryRun: true,
      })
    ).problems,
  ).toEqual([{ row: 2, field: 'solution', code: 'required' }]);

  // Dropping a field forgets what was kept about it; one the condition compares makes the condition go.
  await tables.apply(
    { type: 'dropField', table: 'tickets', field: 'status' },
    'status',
  );
  const after = await tables.get('tickets');
  expect(
    after.fields.find(({ name }) => name === 'solution')?.requiredWhen,
  ).toBeUndefined();
  await records.create('tickets', { summary: 'Teclado' });
});

test('rules fill fields as part of a change and add records once it is saved', async ({
  connection,
}) => {
  const { tables, rules, sent, change, records } = await desk(connection);
  await tables.updateField('tickets', 'closedAt', {
    requiredWhen: { field: 'status', equals: 'Fechado' },
  });

  // What an action gives a field is checked against the field when the rule is saved.
  expect(
    await failure(
      rules.create({
        name: 'broken',
        title: 'Quebrada',
        table: 'tickets',
        event: 'deleted',
        recipients: { roles: [], users: [] },
        actions: [
          { type: 'set', field: 'closedAt', to: { now: true } },
          { type: 'set', field: 'code', to: { now: true } },
          {
            type: 'create',
            table: 'history',
            values: { ticket: { field: 'summary' }, at: { record: true } },
          },
        ],
        enabled: true,
      }),
    ),
  ).toEqual([
    'INVALID_INPUT',
    'actions.0',
    'actions.1',
    'actions.2.values.ticket',
    'actions.2.values.at',
    'actions.2.values.text',
  ]);
  expect(
    await failure(
      rules.create({
        name: 'nothing',
        title: 'Nada',
        table: 'tickets',
        event: 'created',
        recipients: { roles: [], users: [] },
        enabled: true,
      }),
    ),
  ).toEqual(['INVALID_INPUT', 'message']);

  await rules.create({
    name: 'close',
    title: 'Encerrar',
    table: 'tickets',
    event: 'updated',
    condition: { field: 'status', equals: 'Fechado' },
    recipients: { roles: [], users: [] },
    actions: [
      { type: 'set', field: 'closedAt', to: { now: true } },
      {
        type: 'set',
        field: 'solution',
        to: { template: 'Encerrado: {{summary}}' },
      },
      {
        type: 'create',
        table: 'history',
        values: {
          text: { template: '{{summary}} fechado' },
          ticket: { record: true },
          at: { field: 'closedAt' },
        },
      },
    ],
    enabled: true,
  });
  const created = await rules.create({
    name: 'opened',
    title: 'Aberto',
    table: 'tickets',
    event: 'created',
    recipients: { roles: ['support'], users: [] },
    message: { title: 'Novo: {{summary}}' },
    actions: [{ type: 'set', field: 'status', to: { value: 'Aberto' } }],
    enabled: true,
  });
  expect(created.actions).toHaveLength(1);
  expect(
    (await rules.get('close')).message,
    'a rule that only acts has no message',
  ).toBeUndefined();

  const ticket = await change('created', { summary: 'Sem rede' });
  expect(ticket.status).toBe('Aberto');
  expect(sent.map(({ to, data }) => [to, data.title])).toEqual([
    [['8'], 'Novo: Sem rede'],
  ]);

  // The required instant is filled by the rule, so closing passes; the history entry links to the ticket.
  const closed = await change('updated', { status: 'Fechado' }, ticket.id);
  expect(closed).toMatchObject({
    status: 'Fechado',
    closedAt: NOW.toISOString(),
    solution: 'Encerrado: Sem rede',
  });
  const history = await records.list('history', { page: 1, pageSize: 20 });
  expect(
    history.records.map(({ text, ticket: link, at }) => [text, link, at]),
  ).toEqual([['Sem rede fechado', ticket.id, NOW.toISOString()]]);

  // A later change while it stays closed does not fire the rule again.
  await change('updated', { code: 3 }, ticket.id);
  expect((await records.list('history', { page: 1, pageSize: 20 })).total).toBe(
    1,
  );

  // A rule can stop notifying and only act.
  const quiet = await rules.update('opened', { message: null });
  expect(quiet.message).toBeUndefined();
  expect(quiet.recipients).toEqual({ roles: [], users: [] });
});

test('a rule changes the record a link field links to once the change is saved', async ({
  connection,
}) => {
  const { tables, rules, runner, records, change } = await desk(connection);
  await tables.updateField('tickets', 'status', {
    transitions: { Aberto: ['Fechado'], Fechado: [] },
  });

  // The link must be a link field of the rule's table, and each value must fit the linked table's field.
  expect(
    await failure(
      rules.create({
        name: 'broken',
        title: 'Quebrada',
        table: 'history',
        event: 'created',
        recipients: { roles: [], users: [] },
        actions: [
          { type: 'update', via: 'text', values: { status: { value: 'X' } } },
          {
            type: 'update',
            via: 'ticket',
            values: {
              status: { value: 'Perdido' },
              closedAt: { now: true },
              nothing: { value: 1 },
            },
          },
        ],
        enabled: true,
      }),
    ),
  ).toEqual([
    'INVALID_INPUT',
    'actions.0.via',
    'actions.1.values.status',
    'actions.1.values.nothing',
  ]);

  await rules.create({
    name: 'closing',
    title: 'Fechamento',
    table: 'history',
    event: 'created',
    condition: { field: 'text', equals: 'FECHAMENTO' },
    recipients: { roles: [], users: [] },
    actions: [
      {
        type: 'update',
        via: 'ticket',
        values: {
          status: { value: 'Fechado' },
          closedAt: { field: 'at' },
          solution: { template: 'Fechado pelo histórico {{id}}' },
        },
      },
    ],
    enabled: true,
  });
  const ticket = await change('created', {
    summary: 'Sem rede',
    status: 'Aberto',
  });
  const add = async (values: Record<string, string | number>) => {
    const entry = await records.create('history', values);
    const errors: unknown[] = [];
    await runner.fire(
      { table: await tables.get('history'), event: 'created', after: entry },
      (_, error) => errors.push(error),
    );
    return errors;
  };

  // An entry that does not meet the condition, or links to nothing, changes nothing.
  expect(await add({ text: 'OBSERVACAO', ticket: ticket.id })).toEqual([]);
  expect(await add({ text: 'FECHAMENTO' })).toEqual([]);
  expect((await records.get('tickets', ticket.id)).status).toBe('Aberto');

  expect(
    await add({
      text: 'FECHAMENTO',
      ticket: ticket.id,
      at: '2026-12-01T12:00:00.000Z',
    }),
  ).toEqual([]);
  expect(await records.get('tickets', ticket.id)).toMatchObject({
    status: 'Fechado',
    closedAt: '2026-12-01T12:00:00.000Z',
    solution: expect.stringMatching(/^Fechado pelo histórico \d+$/),
  });

  // The linked record must still meet its states: a closed ticket stays closed, and the failure is reported.
  await rules.update('closing', {
    actions: [
      {
        type: 'update',
        via: 'ticket',
        values: { status: { value: 'Aberto' } },
      },
    ],
  });
  const errors = await add({ text: 'FECHAMENTO', ticket: ticket.id });
  expect(errors).toHaveLength(1);
  expect((await records.get('tickets', ticket.id)).status).toBe('Fechado');
});

test('a rule writes the fields of the record a link field links to', async ({
  connection,
}) => {
  const { tables, rules, runner, records, sent, change } =
    await desk(connection);
  expect(
    await failure(
      rules.create({
        name: 'broken',
        title: 'Quebrada',
        table: 'history',
        event: 'created',
        recipients: { roles: ['support'], users: [] },
        message: { title: '{{ticket.nothing}} {{text.summary}}' },
        actions: [
          {
            type: 'email',
            to: { addresses: [], fields: ['ticket.code'] },
            subject: '{{ticket.summary}}',
            body: '',
          },
        ],
        enabled: true,
      }),
    ),
  ).toEqual([
    'INVALID_INPUT',
    'message.title',
    'message.title',
    'actions.0.to.fields',
  ]);

  await rules.create({
    name: 'noted',
    title: 'Anotado',
    table: 'history',
    event: 'created',
    recipients: { roles: ['support'], users: [] },
    message: {
      title: 'Chamado {{ticket}}: {{ticket.summary}}',
      body: '{{text}} ({{ticket.status}})',
    },
    actions: [
      {
        type: 'update',
        via: 'ticket',
        values: { solution: { template: '{{ticket.summary}}: {{text}}' } },
      },
    ],
    enabled: true,
  });
  const ticket = await change('created', {
    summary: 'Sem rede',
    status: 'Aberto',
  });
  sent.length = 0;
  const entry = await records.create('history', {
    text: 'Cabo trocado',
    ticket: ticket.id,
  });
  await runner.fire(
    { table: await tables.get('history'), event: 'created', after: entry },
    (_, error) => {
      throw error;
    },
  );
  expect(sent.map(({ data }) => data)).toEqual([
    {
      title: `Chamado ${String(ticket.id)}: Sem rede`,
      body: 'Cabo trocado (Aberto)',
    },
  ]);
  expect((await records.get('tickets', ticket.id)).solution).toBe(
    'Sem rede: Cabo trocado',
  );
});
