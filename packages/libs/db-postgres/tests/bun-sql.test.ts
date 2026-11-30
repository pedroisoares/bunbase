import { describe, expect, it } from 'vitest';

import { bunSqlOptions, toPgError } from '../src/bun-sql.js';
import {
  POSTGRES_DRIVER_ENV,
  resolvePostgresNativeDriver,
} from '../src/index.js';

describe('the PostgreSQL driver', () => {
  it('is pg on both runtimes unless Bun.SQL is asked for on Bun', () => {
    expect(resolvePostgresNativeDriver({}, false)).toBe('pg');
    expect(resolvePostgresNativeDriver({}, true)).toBe('pg');
    expect(
      resolvePostgresNativeDriver({ [POSTGRES_DRIVER_ENV]: 'pg' }, true),
    ).toBe('pg');
    expect(
      resolvePostgresNativeDriver({ [POSTGRES_DRIVER_ENV]: ' Bun ' }, true),
    ).toBe('bun');
    expect(() =>
      resolvePostgresNativeDriver({ [POSTGRES_DRIVER_ENV]: 'bun' }, false),
    ).toThrow('needs the Bun runtime');
    expect(() =>
      resolvePostgresNativeDriver(
        { [POSTGRES_DRIVER_ENV]: 'postgres.js' },
        true,
      ),
    ).toThrow('must be pg or bun');
  });

  it('connects Bun.SQL with one unprepared connection that the Knex pool times out', () => {
    expect(
      bunSqlOptions({
        host: 'db',
        port: '5433',
        user: 'app',
        password: 'secret',
        database: 'app',
        ssl: { rejectUnauthorized: false },
        application_name: 'nocobase',
        statement_timeout: 1000,
      }),
    ).toEqual({
      hostname: 'db',
      port: 5433,
      username: 'app',
      password: 'secret',
      database: 'app',
      tls: { rejectUnauthorized: false },
      connection: { application_name: 'nocobase', statement_timeout: '1000' },
      max: 1,
      prepare: false,
      idleTimeout: 0,
      maxLifetime: 0,
    });
    expect(bunSqlOptions({ ssl: false })).not.toHaveProperty('tls');
  });

  it("reports the SQLSTATE in code, as pg's errors do", () => {
    const unique = Object.assign(new Error('duplicate key'), {
      code: 'ERR_POSTGRES_SERVER_ERROR',
      errno: '23505',
      constraint: 'users_email_key',
    });
    expect(toPgError(unique)).toBe(unique);
    expect(unique).toMatchObject({
      code: '23505',
      bunCode: 'ERR_POSTGRES_SERVER_ERROR',
      constraint: 'users_email_key',
    });
    const closed = Object.assign(new Error('Connection closed'), {
      code: 'ERR_POSTGRES_CONNECTION_CLOSED',
    });
    expect(toPgError(closed)).toMatchObject({
      code: 'ERR_POSTGRES_CONNECTION_CLOSED',
    });
  });
});
