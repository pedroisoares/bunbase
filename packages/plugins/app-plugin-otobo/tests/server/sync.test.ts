import { createRequire } from 'node:module';
import path from 'node:path';

import { visualBuilderServices } from '@nocobase/app-plugin-visual-builder/server';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { createDatabaseTest } from '@nocobase/app-testing/server';
import { databaseManagerToken, type DatabaseConnection } from '@nocobase/db';
import { ServiceContainer } from '@nocobase/service-provider';
import type { Knex } from 'knex';
import { describe, expect } from 'vitest';

import { resolveOtoboConfig } from '../../server/config.js';
import { KnexOtoboSource } from '../../server/source.js';
import { OtoboSync } from '../../server/sync.js';

const builder = path.dirname(
  createRequire(import.meta.url).resolve(
    '@nocobase/app-plugin-visual-builder/package.json',
  ),
);

const test = createDatabaseTest({
  migrations: [
    {
      packageName: '@nocobase/app-plugin-visual-builder',
      directory: path.join(builder, 'database/migrations'),
    },
  ],
});

/** The four OTOBO tables the copy reads, with the columns it reads, in the test database. */
async function otobo(knex: Knex): Promise<void> {
  await knex.schema.createTable('ticket', (table) => {
    table.bigInteger('id').primary();
    table.string('tn', 50);
    table.string('title', 255);
    table.integer('queue_id');
    table.integer('ticket_state_id');
    table.string('create_time', 19);
  });
  await knex.schema.createTable('article', (table) => {
    table.bigInteger('id').primary();
    table.bigInteger('ticket_id');
    table.string('create_time', 19);
  });
  await knex.schema.createTable('article_data_mime', (table) => {
    table.bigInteger('id').primary();
    table.bigInteger('article_id');
    table.text('a_from');
    table.text('a_subject');
    table.text('a_body');
  });
  await knex.schema.createTable('article_data_mime_attachment', (table) => {
    table.bigInteger('id').primary();
    table.bigInteger('article_id');
    table.string('filename', 250);
    table.string('content_type', 450);
    table.string('disposition', 15);
  });
}

async function desk(connection: DatabaseConnection, locale = 'pt-BR') {
  const knex = await connection.client<Knex>();
  await otobo(knex);
  const container = new ServiceContainer();
  container.instance(databaseManagerToken, {
    connection: () => connection,
  } as never);
  const app = { container } as unknown as AppPluginApplication;
  const { tables, records } = visualBuilderServices(app);
  const config = resolveOtoboConfig({
    database: { host: 'otobo', database: 'otobo', user: 'reader' },
    queues: ['37=Suporte', '48=Redes', '49'],
    timeZone: 'America/Sao_Paulo',
    ticketUrl:
      'https://otobo.example/otobo/index.pl?Action=AgentTicketZoom;TicketID={id}',
  })!;
  const sync = new OtoboSync(
    config,
    new KnexOtoboSource(() => knex),
    tables,
    records,
    locale,
  );
  const all = async () =>
    (
      await records.list('otoboTickets', { page: 1, pageSize: 100 })
    ).records.toSorted((a, b) => Number(a.otoboId) - Number(b.otoboId));
  return { knex, sync, tables, records, all };
}

describe('the copy of the tickets triaged in OTOBO', () => {
  test('adds the tickets waiting in the triage queues, with their messages', async ({
    connection,
  }) => {
    const { knex, sync, tables, all } = await desk(connection);
    await knex('ticket').insert([
      {
        id: 1,
        tn: '2026120210000011',
        title: 'Sem rede no 2º andar',
        queue_id: 37,
        ticket_state_id: 1,
        create_time: '2026-12-02 12:30:00',
      },
      {
        id: 2,
        tn: '2026120210000022',
        title: 'Ramal mudo',
        queue_id: 48,
        ticket_state_id: 4,
        create_time: '2026-12-02 13:00:00',
      },
      {
        id: 3,
        tn: '2026120210000033',
        title: 'Fechado',
        queue_id: 37,
        ticket_state_id: 2,
        create_time: '2026-12-02 13:10:00',
      },
      {
        id: 4,
        tn: '2026120210000044',
        title: 'Outra fila',
        queue_id: 99,
        ticket_state_id: 1,
        create_time: '2026-12-02 13:20:00',
      },
    ]);
    await knex('article').insert([
      { id: 10, ticket_id: 1, create_time: '2026-12-02 12:30:00' },
      { id: 11, ticket_id: 1, create_time: '2026-12-02 12:45:00' },
      { id: 20, ticket_id: 2, create_time: '2026-12-02 13:00:00' },
    ]);
    await knex('article_data_mime').insert([
      {
        id: 100,
        article_id: 10,
        a_from: '"Ana Souza" <ana@example.com>',
        a_subject: 'Sem rede',
        a_body: 'A rede caiu.',
      },
      {
        id: 101,
        article_id: 11,
        a_from: 'Nível 0 <n0@example.com>',
        a_subject: 'RE: Sem rede',
        a_body: '<p>Qual o patrimônio?</p><p>Obrigado &amp; até</p>',
      },
      {
        id: 200,
        article_id: 20,
        a_from: 'bruno@example.com',
        a_subject: 'Ramal',
        a_body: 'Mudo desde ontem.',
      },
    ]);
    await knex('article_data_mime_attachment').insert([
      {
        id: 1000,
        article_id: 10,
        filename: 'foto.jpg',
        content_type: 'image/jpeg',
        disposition: 'inline',
      },
      {
        id: 1001,
        article_id: 10,
        filename: 'file-2',
        content_type: 'text/html',
        disposition: 'inline',
      },
      {
        id: 1002,
        article_id: 11,
        filename: 'termo.pdf',
        content_type: 'application/pdf',
        disposition: 'attachment',
      },
    ]);

    expect(await sync.run()).toEqual({
      waiting: 2,
      added: 2,
      changed: 0,
      left: 0,
      truncated: false,
    });

    const table = await tables.get('otoboTickets');
    expect(table.title).toBe('Tickets do OTOBO');
    expect(
      table.fields.find((field) => field.name === 'status')?.choices,
    ).toEqual(['Pendente', 'Chamado aberto', 'Saiu da triagem']);
    const [first, second] = await all();
    expect(first).toMatchObject({
      otoboId: 1,
      number: '2026120210000011',
      subject: 'Sem rede no 2º andar',
      sender: 'Ana Souza <ana@example.com>',
      queue: 'Suporte',
      status: 'Pendente',
      link: 'https://otobo.example/otobo/index.pl?Action=AgentTicketZoom;TicketID=1',
    });
    expect(new Date(String(first!.openedAt)).toISOString()).toBe(
      '2026-12-02T12:30:00.000Z',
    );
    // OTOBO keeps UTC; the messages read in the configured time zone, three hours behind.
    expect(first!.messages).toBe(
      [
        '— 02/12/2026 09:30 · Ana Souza <ana@example.com>',
        'Sem rede',
        '',
        'A rede caiu.',
        '',
        'Anexos: foto.jpg',
        '',
        '— 02/12/2026 09:45 · Nível 0 <n0@example.com>',
        'RE: Sem rede',
        '',
        'Qual o patrimônio?\nObrigado & até',
        '',
        'Anexos: termo.pdf',
      ].join('\n'),
    );
    expect(second).toMatchObject({
      otoboId: 2,
      queue: 'Redes',
      status: 'Pendente',
    });

    // Nothing changed in OTOBO, so nothing changes here.
    expect(await sync.run()).toEqual({
      waiting: 2,
      added: 0,
      changed: 0,
      left: 0,
      truncated: false,
    });
  });

  test('follows OTOBO, and keeps what people did', async ({ connection }) => {
    const { knex, sync, records, all } = await desk(connection);
    await knex('ticket').insert([
      {
        id: 1,
        tn: '1001',
        title: 'Impressora',
        queue_id: 37,
        ticket_state_id: 1,
        create_time: '2026-12-02 12:00:00',
      },
      {
        id: 2,
        tn: '1002',
        title: 'Monitor',
        queue_id: 37,
        ticket_state_id: 1,
        create_time: '2026-12-02 12:05:00',
      },
      {
        id: 3,
        tn: '1003',
        title: 'Rede',
        queue_id: 49,
        ticket_state_id: 4,
        create_time: '2026-12-02 12:10:00',
      },
    ]);
    await sync.run();
    const opened = (await all())[0]!;
    // Someone opened a ticket of the application from the first one: a rule marks it.
    await records.update('otoboTickets', opened.id, {
      status: 'Chamado aberto',
    });

    // The opened ticket stays in the queue, the second leaves it, the third changes and a fourth arrives.
    await knex('ticket').where({ id: 2 }).update({ queue_id: 43 });
    await knex('ticket').where({ id: 3 }).update({ title: 'Rede lenta' });
    await knex('ticket').insert({
      id: 4,
      tn: '1004',
      title: 'Teclado',
      queue_id: 48,
      ticket_state_id: 1,
      create_time: '2026-12-02 12:20:00',
    });
    expect(await sync.run()).toEqual({
      waiting: 3,
      added: 1,
      changed: 1,
      left: 1,
      truncated: false,
    });
    expect(
      (await all()).map((record) => [
        record.otoboId,
        record.subject,
        record.queue,
        record.status,
      ]),
    ).toEqual([
      [1, 'Impressora', 'Suporte', 'Chamado aberto'],
      [2, 'Monitor', 'Suporte', 'Saiu da triagem'],
      [3, 'Rede lenta', '49', 'Pendente'],
      [4, 'Teclado', 'Redes', 'Pendente'],
    ]);

    // The opened ticket leaving the queue stays opened; the one that left and came back is pending again.
    await knex('ticket').where({ id: 1 }).update({ ticket_state_id: 2 });
    await knex('ticket').where({ id: 2 }).update({ queue_id: 37 });
    await sync.run();
    expect((await all()).map((record) => record.status)).toEqual([
      'Chamado aberto',
      'Pendente',
      'Pendente',
      'Pendente',
    ]);
  });

  test('makes the table in English for another language, and refuses a table it cannot fill', async ({
    connection,
  }) => {
    const { sync, tables } = await desk(connection, 'en-US');
    await sync.run();
    const table = await tables.get('otoboTickets');
    expect(table.title).toBe('OTOBO tickets');
    expect(table.fields.find((field) => field.name === 'number')?.title).toBe(
      'Ticket number',
    );

    await tables.apply(
      { type: 'dropField', table: 'otoboTickets', field: 'messages' },
      'messages',
    );
    await expect(sync.run()).rejects.toThrow(
      /lacks the fields the OTOBO copy fills: messages \(longText\)/u,
    );
  });
});
