import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  BunSqliteDatabase,
  resolveSqliteNativeDriver,
  sqliteNativeDriver,
} from '../src/bun-sqlite.js';

const onBun = typeof process.versions.bun === 'string';

describe('SQLite driver selection', () => {
  it('opens files with bun:sqlite on Bun unless APP_SQLITE_DRIVER asks for better-sqlite3', () => {
    expect(resolveSqliteNativeDriver({}, true)).toBe('bun');
    expect(resolveSqliteNativeDriver({}, false)).toBe('better-sqlite3');
    expect(
      resolveSqliteNativeDriver(
        { APP_SQLITE_DRIVER: ' Better-SQLite3 ' },
        true,
      ),
    ).toBe('better-sqlite3');
    expect(
      resolveSqliteNativeDriver({ APP_SQLITE_DRIVER: 'bun:sqlite' }, true),
    ).toBe('bun');
    expect(() =>
      resolveSqliteNativeDriver({ APP_SQLITE_DRIVER: 'bun' }, false),
    ).toThrow('APP_SQLITE_DRIVER=bun needs the Bun runtime');
    expect(() =>
      resolveSqliteNativeDriver({ APP_SQLITE_DRIVER: 'sqlite3' }, true),
    ).toThrow('APP_SQLITE_DRIVER must be bun or better-sqlite3');
  });

  it('hands Knex the driver the runtime selects', () => {
    expect(sqliteNativeDriver('bun')).toBe(BunSqliteDatabase);
    expect(sqliteNativeDriver('better-sqlite3')).not.toBe(BunSqliteDatabase);
  });
});

describe.runIf(onBun)('bun:sqlite with the better-sqlite3 API', () => {
  it('reads, writes and describes columns as better-sqlite3 does', () => {
    const db = new BunSqliteDatabase(':memory:');
    db.exec(
      'create table items (id integer primary key, amount bigint, data blob, name text)',
    );
    const insert = db.prepare(
      'insert into items (amount, data, name) values (?, ?, ?)',
    );
    expect(insert.reader).toBe(false);
    expect(insert.run([9007199254740993n, Buffer.from('ab'), 'a'])).toEqual({
      changes: 1,
      lastInsertRowid: 1,
    });
    const select = db
      .prepare('select id, amount, data, name, 1 + 1 as two from items')
      .safeIntegers(true);
    expect(select.reader).toBe(true);
    expect(select.columns().map(({ name, type }) => [name, type])).toEqual([
      ['id', 'INTEGER'],
      ['amount', 'bigint'],
      ['data', 'BLOB'],
      ['name', 'TEXT'],
      ['two', null],
    ]);
    const [row] = select.all([]) as Record<string, unknown>[];
    expect(row).toMatchObject({ id: 1n, amount: 9007199254740993n, two: 2n });
    expect(Buffer.isBuffer(row?.data)).toBe(true);
    expect(db.prepare('select name from items where id = ?').get(1)).toEqual({
      name: 'a',
    });
    expect(db.prepare('select name from items where id = ?').get(2)).toBe(
      undefined,
    );
    expect(db.prepare('select id, name from items').raw().all()).toEqual([
      [1, 'a'],
    ]);
    expect(db.pragma('foreign_keys', { simple: true })).toBe(1);
    db.close();
    expect(db.open).toBe(false);
  });

  it('registers functions and aggregates, and waits for a lock as better-sqlite3 does', () => {
    const db = new BunSqliteDatabase(':memory:');
    db.function('twice', { deterministic: true }, (value) => Number(value) * 2);
    db.aggregate('joined', {
      start: () => '',
      step: (state: string, value: unknown) => state + String(value),
    });
    expect(db.prepare('select twice(21) as value').get()).toEqual({
      value: 42,
    });
    expect(
      db
        .prepare(
          "select joined(value) as value from (select 'a' as value union all select 'b')",
        )
        .get(),
    ).toEqual({ value: 'ab' });
    expect(db.pragma('busy_timeout', { simple: true })).toBe(5000);
    db.close();
  });

  it('enforces foreign keys from the start, as better-sqlite3 does', () => {
    const db = new BunSqliteDatabase(':memory:');
    expect(db.pragma('foreign_keys', { simple: true })).toBe(1);
    db.exec(
      'create table parent (id integer primary key); create table child (id integer primary key, parent integer references parent (id) on delete set null)',
    );
    db.prepare('insert into parent (id) values (1)').run();
    db.prepare('insert into child (id, parent) values (1, 1)').run();
    db.prepare('delete from parent where id = 1').run();
    expect(db.prepare('select parent from child').get()).toEqual({
      parent: null,
    });
    db.close();
  });

  it('rolls back an open transaction when it closes, releasing its locks', () => {
    const directory = mkdtempSync(path.join(tmpdir(), 'nb-bun-sqlite-'));
    try {
      const file = path.join(directory, 'locks.sqlite');
      const first = new BunSqliteDatabase(file);
      first.exec('create table items (id integer primary key)');
      // A statement left unfinalized keeps bun:sqlite from closing at once.
      first.prepare('select * from items').all();
      first.exec('begin immediate');
      first.exec('insert into items values (1)');
      first.close();
      const second = new BunSqliteDatabase(file, { timeout: 0 });
      second.exec('begin immediate');
      expect(
        second.prepare('select count(*) as count from items').get(),
      ).toEqual({ count: 0 });
      second.exec('rollback');
      second.close();
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });
});
