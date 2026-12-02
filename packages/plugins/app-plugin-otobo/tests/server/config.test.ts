import { describe, expect, it } from 'vitest';

import {
  problemsOf,
  queueOf,
  resolveOtoboConfig,
} from '../../server/config.js';
import { plainText } from '../../server/messages.js';
import { utcOf } from '../../server/source.js';

describe('the otobo configuration', () => {
  it('does nothing without a database host', () => {
    expect(resolveOtoboConfig(undefined)).toBeUndefined();
    expect(resolveOtoboConfig({ queues: ['37'] })).toBeUndefined();
    expect(problemsOf({ queues: ['x'] })).toEqual([]);
  });

  it('applies its defaults', () => {
    expect(
      resolveOtoboConfig({
        database: {
          host: 'db',
          database: 'otobo',
          user: 'reader',
          password: 's',
        },
        queues: ['37=Suporte', ' 48 ', '49 = Telefonia'],
      }),
    ).toEqual({
      database: {
        host: 'db',
        port: 3306,
        database: 'otobo',
        user: 'reader',
        password: 's',
      },
      queues: [
        { id: 37, title: 'Suporte' },
        { id: 48, title: '48' },
        { id: 49, title: 'Telefonia' },
      ],
      states: [1, 4],
      schedule: '*/2 * * * *',
      table: 'otoboTickets',
      timeZone: 'UTC',
    });
  });

  it('names what is wrong', () => {
    expect(
      problemsOf({
        database: { host: 'db' },
        queues: ['Suporte'],
        states: ['open'],
        timeZone: 'Brasil',
        ticketUrl: 'otobo.example',
      }).map(([path]) => path),
    ).toEqual([
      'database.database',
      'database.user',
      'queues.0',
      'states.0',
      'timeZone',
      'ticketUrl',
    ]);
    expect(queueOf('37=Suporte N1')).toEqual({ id: 37, title: 'Suporte N1' });
    expect(queueOf('37;Suporte')).toBeUndefined();
  });
});

describe('reading OTOBO', () => {
  it('reads its times as UTC and its HTML bodies as text', () => {
    expect(utcOf('2026-12-02 12:30:00').toISOString()).toBe(
      '2026-12-02T12:30:00.000Z',
    );
    expect(
      plainText('Linha 1<br>Linha&nbsp;2<style>p{}</style><div>&#233;</div>'),
    ).toBe('Linha 1\nLinha 2é');
    expect(plainText('  texto simples  ')).toBe('texto simples');
  });
});
