import { createRequire } from 'node:module';
import { BackupError, checkAbort } from './errors.js';
import { emptySnapshot, quoteIdentifier, serverMajor } from './engines.js';
import type { DatabaseEngine } from './engines.js';
import type {
  BackupReader,
  BackupTable,
  ServerInfo,
  SqliteBackupConnection,
} from './types.js';

const require = createRequire(import.meta.url);

type Row = Record<string, unknown>;

interface SqliteStatement {
  get(...bindings: unknown[]): Row | undefined | null;
  all(...bindings: unknown[]): Row[];
  iterate(...bindings: unknown[]): IterableIterator<Row>;
}

/** The part of better-sqlite3's `Database` this engine uses, which `bun:sqlite` also provides. */
interface SqliteDatabase {
  readonly inTransaction: boolean;
  prepare(sql: string): SqliteStatement;
  exec(sql: string): unknown;
  close(): unknown;
  backup?(
    destination: string,
    options?: { progress?: () => number },
  ): Promise<unknown>;
}

/**
 * Whether files open with `bun:sqlite`, as `@nocobase/db-sqlite` opens the application's database on Bun unless
 * `APP_SQLITE_DRIVER=better-sqlite3`. A backup must use the same SQLite library as the connection it copies: two
 * libraries in one process do not see each other's POSIX locks, so a copy made with the other one could read pages a
 * checkpoint is overwriting, and closing it would drop the connection's own locks.
 */
export function usesBunSqlite(
  env: Readonly<Record<string, string | undefined>> = process.env,
): boolean {
  if (typeof process.versions.bun !== 'string') return false;
  return env.APP_SQLITE_DRIVER?.trim().toLowerCase() !== 'better-sqlite3';
}

export async function openSqlite(
  file: string,
  options: { readonly: boolean },
): Promise<SqliteDatabase> {
  if (usesBunSqlite()) {
    const { Database } = require('bun:sqlite') as {
      Database: new (
        file: string,
        options: { readonly?: boolean; readwrite?: boolean; create?: boolean },
      ) => SqliteDatabase;
    };
    const db = new Database(
      file,
      options.readonly ? { readonly: true } : { readwrite: true, create: true },
    );
    db.exec('PRAGMA busy_timeout = 5000');
    return db;
  }
  const { default: Database } = await import('better-sqlite3');
  return new Database(file, {
    readonly: options.readonly,
    fileMustExist: options.readonly,
  }) as unknown as SqliteDatabase;
}

function pragma(db: SqliteDatabase, source: string): unknown {
  const row = db.prepare(`PRAGMA ${source}`).get();
  return row ? Object.values(row)[0] : undefined;
}

async function withSqlite<T>(
  file: string,
  use: (db: SqliteDatabase) => T | Promise<T>,
): Promise<T> {
  const db = await openSqlite(file, { readonly: true });
  try {
    return await use(db);
  } finally {
    db.close();
  }
}

function quoteLiteral(value: string): string {
  return `'${value.replaceAll("'", "''")}'`;
}

/**
 * Copies the database in `source` into `destination` without SQLite's backup API, which `bun:sqlite` lacks:
 * `VACUUM INTO` writes a consistent snapshot of a live database, WAL included, into a new file.
 */
export function vacuumInto(source: SqliteDatabase, destination: string): void {
  source.exec(`VACUUM INTO ${quoteLiteral(destination)}`);
}

/**
 * Replaces the contents of the database `target` with the snapshot in `snapshot` in one transaction, as the backup
 * API does: every table, its rows and `sqlite_sequence`, then the indexes, views and triggers in the order the
 * snapshot created them, and `user_version` and `application_id`. Page size and journal mode stay the target's.
 */
export function restoreLogically(
  target: SqliteDatabase,
  snapshot: string,
): void {
  target.exec('PRAGMA foreign_keys = OFF');
  target.exec(`ATTACH DATABASE ${quoteLiteral(snapshot)} AS nb_snapshot`);
  try {
    target.exec('BEGIN IMMEDIATE');
    try {
      const current = target
        .prepare(
          "SELECT type, name FROM main.sqlite_schema WHERE name NOT LIKE 'sqlite_%' AND type IN ('table', 'view', 'trigger')",
        )
        .all() as { type: string; name: string }[];
      for (const kind of ['trigger', 'view', 'table'])
        for (const object of current.filter(({ type }) => type === kind))
          target.exec(
            `DROP ${kind.toUpperCase()} IF EXISTS main.${quoteIdentifier(object.name, '"')}`,
          );
      const schema = target
        .prepare(
          "SELECT type, name, sql FROM nb_snapshot.sqlite_schema WHERE name NOT LIKE 'sqlite_%' AND sql IS NOT NULL ORDER BY rowid",
        )
        .all() as { type: string; name: string; sql: string }[];
      for (const table of schema.filter(({ type }) => type === 'table')) {
        target.exec(table.sql);
        const columns = (
          target
            .prepare('SELECT name, hidden FROM pragma_table_xinfo(?, ?)')
            .all(table.name, 'nb_snapshot') as {
            name: string;
            hidden: number;
          }[]
        )
          .filter(({ hidden }) => Number(hidden) === 0)
          .map(({ name }) => quoteIdentifier(name, '"'))
          .join(', ');
        const name = quoteIdentifier(table.name, '"');
        target.exec(
          `INSERT INTO main.${name} (${columns}) SELECT ${columns} FROM nb_snapshot.${name}`,
        );
      }
      const hasSequence = (database: string): boolean =>
        target
          .prepare(
            `SELECT 1 FROM ${database}.sqlite_schema WHERE name = 'sqlite_sequence'`,
          )
          .get() != null;
      if (hasSequence('main')) target.exec('DELETE FROM main.sqlite_sequence');
      if (hasSequence('nb_snapshot') && hasSequence('main'))
        target.exec(
          'INSERT INTO main.sqlite_sequence SELECT * FROM nb_snapshot.sqlite_sequence',
        );
      for (const object of schema.filter(({ type }) => type !== 'table'))
        target.exec(object.sql);
      for (const name of ['user_version', 'application_id'])
        target.exec(
          `PRAGMA main.${name} = ${Number(pragma(target, `nb_snapshot.${name}`) ?? 0)}`,
        );
      target.exec('COMMIT');
    } catch (error) {
      if (target.inTransaction) target.exec('ROLLBACK');
      throw error;
    }
  } finally {
    target.exec('DETACH DATABASE nb_snapshot');
    target.exec('PRAGMA foreign_keys = ON');
  }
}

function serverInfo(db: SqliteDatabase): ServerInfo {
  const { version } = db
    .prepare('SELECT sqlite_version() AS version')
    .get() as { version: string };
  const charset = String(pragma(db, 'encoding'));
  return {
    type: 'sqlite',
    version,
    majorVersion: serverMajor(version),
    charset,
  };
}

function sqliteReader(db: SqliteDatabase): BackupReader {
  function name(table: BackupTable): string {
    if (table.schema && table.schema !== 'main') {
      throw new BackupError(
        'BACKUP_INVALID_TARGET',
        'A SQLite backup only contains the main database.',
      );
    }
    return quoteIdentifier(table.name, '"');
  }
  return {
    async findTables(columns) {
      const tables = db
        .prepare(
          "SELECT name FROM sqlite_schema WHERE type = 'table' AND name NOT LIKE 'sqlite_%'",
        )
        .all() as { name: string }[];
      const lookup = db.prepare('SELECT name FROM pragma_table_info(?)');
      return tables.filter((table) => {
        const names = new Set(
          (lookup.all(table.name) as { name: string }[]).map(
            ({ name }) => name,
          ),
        );
        return columns.every((column) => names.has(column));
      });
    },
    async hasTable(table) {
      name(table);
      return (
        db
          .prepare('SELECT 1 FROM sqlite_schema WHERE type = ? AND name = ?')
          .get('table', table.name) != null
      );
    },
    async *readRows(table, columns) {
      if (!columns.length) return;
      const projection = columns
        .map((column) => quoteIdentifier(column, '"'))
        .join(', ');
      yield* db
        .prepare(`SELECT ${projection} FROM main.${name(table)}`)
        .iterate();
    },
  };
}

export const sqliteEngine: DatabaseEngine<SqliteBackupConnection> = {
  async export(connection, file, options) {
    return withSqlite(connection.filename, async (db) => {
      const time = new Date().toISOString();
      if (db.backup)
        await db.backup(file, {
          progress: () => {
            checkAbort(options.signal);
            return 100;
          },
        });
      else {
        checkAbort(options.signal);
        vacuumInto(db, file);
      }
      return withSqlite(file, async (snapshot) => ({
        server: serverInfo(snapshot),
        snapshot: { time },
        ...((await options.collect?.(sqliteReader(snapshot))) ?? emptySnapshot),
      }));
    });
  },
  async verify(file) {
    await withSqlite(file, (db) => {
      const rows = db.prepare('PRAGMA integrity_check').all() as {
        integrity_check: string;
      }[];
      if (rows.length !== 1 || rows[0]?.integrity_check !== 'ok') {
        throw new BackupError(
          'BACKUP_SQLITE_INTEGRITY',
          'SQLite integrity_check failed for the backup.',
        );
      }
    });
  },
  async probe(connection) {
    return withSqlite(connection.filename, serverInfo);
  },
  async restore(connection, file) {
    // The backup API updates the destination in a SQLite transaction, including WAL databases. bun:sqlite has no
    // backup API; there the target connection copies the snapshot in one transaction instead.
    if (!usesBunSqlite()) {
      await withSqlite(file, (db) => db.backup!(connection.filename));
      return;
    }
    const target = await openSqlite(connection.filename, { readonly: false });
    try {
      restoreLogically(target, file);
    } finally {
      target.close();
    }
  },
  async read(connection, use) {
    return withSqlite(connection.filename, (db) => use(sqliteReader(db)));
  },
};
