// db-test-portability: sqlite-only — exercise the copy bun:sqlite uses in place of SQLite's backup API.
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { openSqlite, restoreLogically, vacuumInto } from '../src/sqlite.js';

describe('SQLite copy without the backup API', () => {
  let root: string;
  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'backup-sqlite-copy-'));
  });
  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
  });

  it('snapshots a live WAL database and restores every object into a used one', async () => {
    const source = join(root, 'source.sqlite');
    const snapshot = join(root, 'snapshot.sqlite');
    const db = await openSqlite(source, { readonly: false });
    db.exec(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE parents (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL);
      CREATE TABLE children (
        id INTEGER PRIMARY KEY,
        parent_id INTEGER REFERENCES parents (id),
        price REAL,
        doubled REAL GENERATED ALWAYS AS (price * 2) STORED
      );
      CREATE UNIQUE INDEX parents_name ON parents (name);
      CREATE VIEW parent_names AS SELECT name FROM parents;
      CREATE TABLE audit (message TEXT);
      CREATE TRIGGER parents_audit AFTER INSERT ON parents BEGIN INSERT INTO audit VALUES (NEW.name); END;
      INSERT INTO parents (name) VALUES ('a'), ('b');
      DELETE FROM parents WHERE name = 'b';
      INSERT INTO children (id, parent_id, price) VALUES (1, 1, 1.5);
      PRAGMA user_version = 7;
    `);
    vacuumInto(db, snapshot);
    db.close();

    const target = join(root, 'target.sqlite');
    const live = await openSqlite(target, { readonly: false });
    live.exec(`
      CREATE TABLE parents (id INTEGER PRIMARY KEY AUTOINCREMENT, stale TEXT);
      CREATE TABLE leftovers (id INTEGER);
      INSERT INTO parents (stale) VALUES ('x'), ('y'), ('z');
    `);
    restoreLogically(live, snapshot);

    const all = (sql: string) => live.prepare(sql).all();
    expect(all('SELECT id, name FROM parents')).toEqual([{ id: 1, name: 'a' }]);
    expect(all('SELECT id, price, doubled FROM children')).toEqual([
      { id: 1, price: 1.5, doubled: 3 },
    ]);
    expect(all('SELECT name FROM parent_names')).toEqual([{ name: 'a' }]);
    expect(
      all(
        "SELECT name FROM sqlite_schema WHERE name = 'leftovers' OR name = 'parents_name'",
      ),
    ).toEqual([{ name: 'parents_name' }]);
    expect(all('SELECT seq FROM sqlite_sequence')).toEqual([{ seq: 2 }]);
    expect(all('PRAGMA user_version')).toEqual([{ user_version: 7 }]);
    live.exec("INSERT INTO parents (name) VALUES ('c')");
    expect(all("SELECT id FROM parents WHERE name = 'c'")).toEqual([{ id: 3 }]);
    expect(all('SELECT message FROM audit')).toEqual([
      { message: 'a' },
      { message: 'b' },
      { message: 'c' },
    ]);
    expect(() => live.exec("INSERT INTO parents (name) VALUES ('a')")).toThrow(
      /UNIQUE/,
    );
    expect(all('PRAGMA foreign_key_check')).toEqual([]);
    live.close();
  });

  it('leaves the target as it was when the copy fails', async () => {
    const snapshot = join(root, 'snapshot.sqlite');
    const source = await openSqlite(snapshot, { readonly: false });
    // A row its own table's CHECK refuses, so the copy fails after the target's tables are dropped.
    source.exec(`
      PRAGMA ignore_check_constraints = ON;
      CREATE TABLE items (id INTEGER PRIMARY KEY CHECK (id < 0));
      INSERT INTO items VALUES (1);
    `);
    source.close();
    const target = await openSqlite(join(root, 'target.sqlite'), {
      readonly: false,
    });
    target.exec('CREATE TABLE kept (id INTEGER); INSERT INTO kept VALUES (9);');
    expect(() => restoreLogically(target, snapshot)).toThrow(/CHECK/);
    expect(target.inTransaction).toBe(false);
    expect(target.prepare('SELECT id FROM kept').all()).toEqual([{ id: 9 }]);
    expect(target.prepare('PRAGMA database_list').all()).toHaveLength(1);
    target.close();
  });
});
