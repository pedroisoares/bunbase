import { mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { setTimeout } from 'node:timers/promises';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

export type ReleaseStorageLock = () => void;

const pendingLocks = new Map<string, Promise<void>>();

interface LockConnection {
  exec(sql: string): unknown;
  prepare(sql: string): { get(): unknown; run(): unknown };
  close(): unknown;
}

/**
 * Opens the lock file with the SQLite library `@nocobase/db-sqlite` uses in this process: `bun:sqlite` on Bun unless
 * `APP_SQLITE_DRIVER=better-sqlite3`, better-sqlite3 otherwise. SQLite only sees the locks of connections made with the
 * same library in a process; between processes either library sees the other's.
 */
function openLockFile(file: string): LockConnection {
  if (
    typeof process.versions.bun === 'string' &&
    process.env.APP_SQLITE_DRIVER?.trim().toLowerCase() !== 'better-sqlite3'
  ) {
    const { Database } = require('bun:sqlite') as {
      Database: new (file: string) => LockConnection & {
        readonly inTransaction: boolean;
      };
    };
    // bun:sqlite, like better-sqlite3 with `timeout: 0`, reports a held lock at once (busy_timeout 0). It closes a
    // connection only once the statements it prepared are gone, so the transaction is ended first to give the lock back.
    const connection = new Database(file);
    return {
      exec: (sql) => connection.exec(sql),
      prepare: (sql) => connection.prepare(sql),
      close: () => {
        if (connection.inTransaction) connection.prepare('ROLLBACK').run();
        connection.close();
      },
    };
  }
  const Sqlite = require('better-sqlite3') as new (
    file: string,
    options: { timeout: number },
  ) => LockConnection;
  return new Sqlite(file, { timeout: 0 });
}

function isBusy(error: unknown): boolean {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === 'string' && code.startsWith('SQLITE_BUSY');
}

/**
 * Use SQLite's process-scoped file locks, with no application data in the file.
 * A read transaction holds a shared lock until released. The OS releases either
 * mode if the holder exits, including on SIGKILL.
 */
export async function tryStorageLock(
  file: string,
  mode: 'shared' | 'exclusive',
): Promise<ReleaseStorageLock | undefined> {
  await mkdir(dirname(file), { recursive: true, mode: 0o700 });
  const connection = openLockFile(file);
  try {
    connection.exec(mode === 'exclusive' ? 'BEGIN EXCLUSIVE' : 'BEGIN');
    connection.prepare('PRAGMA schema_version').get();
    let open = true;
    return () => {
      if (!open) return;
      open = false;
      connection.close();
    };
  } catch (error) {
    connection.close();
    if (isBusy(error)) return undefined;
    throw error;
  }
}

export async function withStorageLock<T>(
  file: string,
  operation: () => Promise<T>,
): Promise<T> {
  // Only the head of the local queue probes SQLite. Other processes still
  // coordinate through the same exclusive transaction.
  const path = resolve(file);
  const previous = pendingLocks.get(path) ?? Promise.resolve();
  const current = previous.then(async () => {
    let release: ReleaseStorageLock | undefined;
    while (!(release = await tryStorageLock(path, 'exclusive'))) {
      await setTimeout(25);
    }
    try {
      return await operation();
    } finally {
      release();
    }
  });
  const settled = current.then(
    () => {},
    () => {},
  );
  pendingLocks.set(path, settled);
  try {
    return await current;
  } finally {
    if (pendingLocks.get(path) === settled) pendingLocks.delete(path);
  }
}
