import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

/** The SQLite driver that opens a connection's file: Bun's built-in `bun:sqlite`, or the `better-sqlite3` addon. */
export type SqliteNativeDriver = 'bun' | 'better-sqlite3';

/** Chooses the SQLite driver; read when a connection's Knex client is created. */
export const SQLITE_DRIVER_ENV = 'APP_SQLITE_DRIVER';

function isBunRuntime(): boolean {
  return typeof process.versions.bun === 'string';
}

/**
 * The driver a connection opens its file with. On Bun it is `bun:sqlite` unless `APP_SQLITE_DRIVER=better-sqlite3`
 * asks for the addon; on Node.js it is always `better-sqlite3`, and asking for `bun` there is an error rather than a
 * silent fallback.
 */
export function resolveSqliteNativeDriver(
  env: Readonly<Record<string, string | undefined>> = process.env,
  onBun: boolean = isBunRuntime(),
): SqliteNativeDriver {
  const requested = env[SQLITE_DRIVER_ENV]?.trim().toLowerCase();
  if (!requested) return onBun ? 'bun' : 'better-sqlite3';
  if (requested === 'better-sqlite3') return 'better-sqlite3';
  if (requested === 'bun' || requested === 'bun:sqlite') {
    if (onBun) return 'bun';
    throw new Error(
      `${SQLITE_DRIVER_ENV}=bun needs the Bun runtime; this process runs on Node.js. Start it with bun, or unset ${SQLITE_DRIVER_ENV}.`,
    );
  }
  throw new Error(
    `${SQLITE_DRIVER_ENV} must be bun or better-sqlite3, not ${JSON.stringify(env[SQLITE_DRIVER_ENV])}.`,
  );
}

type Row = Record<string, unknown>;
type SqlFunction = (...args: unknown[]) => unknown;

// The part of `bun:sqlite` this module uses, declared here so the package builds on Node.js without `@types/bun`.
interface BunStatement {
  readonly reader: boolean;
  readonly columnNames: string[];
  readonly declaredTypes: (string | null)[];
  safeIntegers(enabled?: boolean): BunStatement;
  all(...bindings: unknown[]): Row[];
  get(...bindings: unknown[]): Row | null;
  run(...bindings: unknown[]): {
    changes: number;
    lastInsertRowid: number | bigint;
  };
  iterate(...bindings: unknown[]): IterableIterator<Row>;
}
interface BunDatabase {
  readonly inTransaction: boolean;
  prepare(sql: string): BunStatement;
  exec(sql: string): unknown;
  close(throwOnError?: boolean): void;
  function(name: string, options: object, fn: SqlFunction): unknown;
  aggregate(name: string, options: object): unknown;
  loadExtension(file: string, entryPoint?: string): void;
}
interface BunSqliteModule {
  Database: new (
    filename: string,
    options?: { readonly?: boolean; create?: boolean; readwrite?: boolean },
  ) => BunDatabase;
}

/** What better-sqlite3 opens a database with; `timeout` is its busy timeout, 5 seconds unless given. */
export interface BunSqliteOptions {
  readonly readonly?: boolean;
  readonly fileMustExist?: boolean;
  readonly timeout?: number;
  /** better-sqlite3's addon path. Accepted and ignored, as Knex passes it. */
  readonly nativeBinding?: unknown;
}

/** better-sqlite3's column description: the declared type, or null for an expression. */
export interface BunSqliteColumn {
  readonly name: string;
  readonly column: null;
  readonly table: null;
  readonly database: null;
  readonly type: string | null;
}

function toBindings(bindings: readonly unknown[]): unknown[] {
  // better-sqlite3 takes one array of positional values (Knex's form) as well as separate ones.
  if (bindings.length === 1 && Array.isArray(bindings[0]))
    return bindings[0] as unknown[];
  return [...bindings];
}

// better-sqlite3 returns a BLOB as a Buffer, bun:sqlite as a plain Uint8Array; code written for the former tests
// `Buffer.isBuffer` and calls Buffer methods on it.
function bufferValue(value: unknown): unknown {
  return value instanceof Uint8Array && !Buffer.isBuffer(value)
    ? Buffer.from(value.buffer, value.byteOffset, value.byteLength)
    : value;
}

function bufferBlobs(row: Row): Row {
  for (const key of Object.keys(row)) row[key] = bufferValue(row[key]);
  return row;
}

/** A prepared statement with the better-sqlite3 API Knex and this package use, over a `bun:sqlite` statement. */
export class BunSqliteStatement {
  readonly #statement: BunStatement;
  readonly source: string;
  #raw = false;

  constructor(statement: BunStatement, source: string) {
    this.#statement = statement;
    this.source = source;
  }

  get reader(): boolean {
    return this.#statement.reader;
  }

  safeIntegers(enabled = true): this {
    this.#statement.safeIntegers(enabled);
    return this;
  }

  /** Rows as arrays of values, as better-sqlite3's `raw()` returns them. */
  raw(enabled = true): this {
    this.#raw = enabled;
    return this;
  }

  columns(): BunSqliteColumn[] {
    const types = this.#statement.declaredTypes;
    return this.#statement.columnNames.map((name, index) => ({
      name,
      column: null,
      table: null,
      database: null,
      type: types[index] ?? null,
    }));
  }

  all(...bindings: unknown[]): unknown[] {
    const rows = this.#statement.all(...toBindings(bindings)).map(bufferBlobs);
    return this.#raw ? rows.map((row) => Object.values(row)) : rows;
  }

  get(...bindings: unknown[]): unknown {
    const row = this.#statement.get(...toBindings(bindings));
    if (row === null) return undefined;
    bufferBlobs(row);
    return this.#raw ? Object.values(row) : row;
  }

  *iterate(...bindings: unknown[]): IterableIterator<unknown> {
    for (const row of this.#statement.iterate(...toBindings(bindings))) {
      bufferBlobs(row);
      yield this.#raw ? Object.values(row) : row;
    }
  }

  run(...bindings: unknown[]): {
    changes: number;
    lastInsertRowid: number | bigint;
  } {
    const { changes, lastInsertRowid } = this.#statement.run(
      ...toBindings(bindings),
    );
    return { changes, lastInsertRowid };
  }
}

/**
 * A SQLite connection with the part of better-sqlite3's `Database` API that Knex's `better-sqlite3` dialect and this
 * package use, opened with Bun's built-in `bun:sqlite`. It needs no native addon, so a Bun deployment does not depend
 * on a prebuilt `better-sqlite3` binary for its platform.
 */
export class BunSqliteDatabase {
  readonly #db: BunDatabase;
  readonly name: string;
  readonly readonly: boolean;
  readonly memory: boolean;
  #open = true;

  constructor(filename = '', options: BunSqliteOptions = {}) {
    const { Database } = require('bun:sqlite') as BunSqliteModule;
    this.name = filename;
    this.readonly = options.readonly === true;
    this.memory = filename === '' || filename === ':memory:';
    this.#db = new Database(
      filename === '' ? ':memory:' : filename,
      this.readonly
        ? { readonly: true }
        : { readwrite: true, create: options.fileMustExist !== true },
    );
    // better-sqlite3 waits up to 5 s for a lock another connection holds; bun:sqlite fails at once by default.
    const timeout = options.timeout ?? 5000;
    this.#db.exec(`PRAGMA busy_timeout = ${Math.max(0, Math.trunc(timeout))}`);
    // better-sqlite3 is compiled with SQLITE_DEFAULT_FOREIGN_KEYS=1, so its connections enforce foreign keys (and their
    // ON DELETE actions) from the start; bun:sqlite's start with them off.
    this.#db.exec('PRAGMA foreign_keys = ON');
  }

  get open(): boolean {
    return this.#open;
  }

  get inTransaction(): boolean {
    return this.#db.inTransaction;
  }

  prepare(sql: string): BunSqliteStatement {
    return new BunSqliteStatement(this.#db.prepare(sql), sql);
  }

  exec(sql: string): this {
    this.#db.exec(sql);
    return this;
  }

  /** better-sqlite3's `pragma()`: the rows, or with `simple` the first column of the first row. */
  pragma(source: string, options: { simple?: boolean } = {}): unknown {
    const statement = this.prepare(`PRAGMA ${source}`);
    if (!options.simple) return statement.all();
    const row = statement.get() as Row | undefined;
    return row === undefined ? undefined : Object.values(row)[0];
  }

  function(
    name: string,
    options: object | SqlFunction,
    fn?: SqlFunction,
  ): this {
    const implementation: SqlFunction | undefined =
      typeof options === 'function' ? (options as SqlFunction) : fn;
    if (implementation === undefined)
      throw new TypeError('Expected a function');
    const wrapped: SqlFunction = (...args) =>
      implementation(...args.map(bufferValue));
    // bun:sqlite, like better-sqlite3, takes the SQL function's argument count from the JavaScript function's.
    Object.defineProperty(wrapped, 'length', { value: implementation.length });
    this.#db.function(
      name,
      typeof options === 'function' ? {} : options,
      wrapped,
    );
    return this;
  }

  aggregate(name: string, options: object): this {
    this.#db.aggregate(name, options);
    return this;
  }

  loadExtension(file: string, entryPoint?: string): this {
    this.#db.loadExtension(file, entryPoint);
    return this;
  }

  /** better-sqlite3's `transaction()`: a function that runs `fn` inside BEGIN … COMMIT, rolling back on a throw. */
  transaction<A extends unknown[], R>(
    fn: (...args: A) => R,
  ): (...args: A) => R {
    return (...args: A): R => {
      if (this.inTransaction) return fn(...args);
      this.#db.exec('BEGIN');
      try {
        const result = fn(...args);
        this.#db.exec('COMMIT');
        return result;
      } catch (error) {
        if (this.inTransaction) this.#db.exec('ROLLBACK');
        throw error;
      }
    };
  }

  /** better-sqlite3 applies it to every new statement; this package turns it on per statement instead. */
  defaultSafeIntegers(_enabled = true): this {
    return this;
  }

  close(): this {
    if (this.#open) {
      // bun:sqlite closes lazily while a statement it prepared is alive, and an open transaction would keep its locks
      // until then; better-sqlite3 closes at once, which rolls the transaction back.
      if (this.#db.inTransaction) {
        try {
          this.#db.exec('ROLLBACK');
        } catch {
          // Closing discards the transaction anyway.
        }
      }
      this.#db.close(false);
      this.#open = false;
    }
    return this;
  }
}

/** The better-sqlite3-compatible constructor a connection opens its file with. */
export function sqliteNativeDriver(
  driver: SqliteNativeDriver = resolveSqliteNativeDriver(),
): unknown {
  return driver === 'bun' ? BunSqliteDatabase : require('better-sqlite3');
}
