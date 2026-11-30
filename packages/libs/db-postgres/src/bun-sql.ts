// A `pg`-compatible client over Bun's built-in PostgreSQL driver (`Bun.SQL`), for Knex's `pg` dialect. Knex keeps its
// own pool and asks the driver for one connection at a time, so each `BunPgClient` is a `Bun.SQL` limited to a single
// connection: the session state Knex relies on (the search path, an open transaction) stays on it. Statements are not
// prepared, as `pg` sends them, so the server infers each parameter's type from its text: a JSON string bound to a
// `jsonb` column is parsed there, where a prepared statement would store it as a JSON string.
import { EventEmitter } from 'node:events';
import { Readable } from 'node:stream';

/** The PostgreSQL driver Knex connects with: `pg`, or Bun's built-in `Bun.SQL`. */
export type PostgresNativeDriver = 'pg' | 'bun';

/** Chooses the PostgreSQL driver; read when a connection's Knex client is created. */
export const POSTGRES_DRIVER_ENV = 'APP_POSTGRES_DRIVER';

function isBunRuntime(): boolean {
  return typeof process.versions.bun === 'string';
}

/**
 * The driver a connection uses. It is `pg` on both runtimes unless `APP_POSTGRES_DRIVER=bun` asks for `Bun.SQL`, which
 * is experimental; asking for it on Node.js is an error rather than a silent fallback.
 */
export function resolvePostgresNativeDriver(
  env: Readonly<Record<string, string | undefined>> = process.env,
  onBun: boolean = isBunRuntime(),
): PostgresNativeDriver {
  const requested = env[POSTGRES_DRIVER_ENV]?.trim().toLowerCase();
  if (!requested || requested === 'pg') return 'pg';
  if (requested === 'bun' || requested === 'bun:sql') {
    if (onBun) return 'bun';
    throw new Error(
      `${POSTGRES_DRIVER_ENV}=bun needs the Bun runtime; this process runs on Node.js. Start it with bun, or unset ${POSTGRES_DRIVER_ENV}.`,
    );
  }
  throw new Error(
    `${POSTGRES_DRIVER_ENV} must be pg or bun, not ${JSON.stringify(env[POSTGRES_DRIVER_ENV])}.`,
  );
}

type Row = Record<string, unknown>;

// The part of `Bun.SQL` this module uses, declared here so the package builds on Node.js without `@types/bun`.
interface BunSqlResult extends Array<unknown> {
  readonly count?: number | null;
  readonly command?: string;
  readonly columns?: readonly { name: string; type: number }[];
}
interface BunSqlQuery extends PromiseLike<BunSqlResult> {
  values(): BunSqlQuery;
}
interface BunSql {
  connect(): Promise<unknown>;
  close(options?: { timeout?: number }): Promise<void>;
  unsafe(text: string, values?: readonly unknown[]): BunSqlQuery;
}
type BunSqlConstructor = new (options: Record<string, unknown>) => BunSql;

function bunSql(): BunSqlConstructor {
  const bun = (globalThis as { Bun?: { SQL?: BunSqlConstructor } }).Bun;
  if (!bun?.SQL)
    throw new Error(`${POSTGRES_DRIVER_ENV}=bun needs the Bun runtime.`);
  return bun.SQL;
}

/** What Knex passes `pg.Client`: the dialect's flattened connection settings plus any `driverOptions`. */
export interface PgConnectionSettings {
  readonly host?: string;
  readonly port?: number | string;
  readonly user?: string;
  readonly password?: string;
  readonly database?: string;
  readonly ssl?: boolean | Record<string, unknown>;
  readonly application_name?: string;
  readonly statement_timeout?: number;
  readonly idle_in_transaction_session_timeout?: number;
  readonly lock_timeout?: number;
  readonly options?: string;
  readonly connectionTimeoutMillis?: number;
}

/** `pg`'s query result, as far as Knex and the dialect read it. */
export interface PgResult {
  command: string | undefined;
  rowCount: number | null;
  rows: unknown[];
  fields: { name: string; dataTypeID: number }[];
  oid: null;
}

interface PgQueryConfig {
  text: string;
  values?: readonly unknown[];
  rowMode?: 'array';
}

type Callback = (error: Error | null, result?: PgResult | PgResult[]) => void;

/** What `Bun.SQL` connects with, from `pg`'s settings. */
export function bunSqlOptions(
  settings: PgConnectionSettings,
): Record<string, unknown> {
  const runtime: Record<string, string> = {};
  for (const key of [
    'application_name',
    'statement_timeout',
    'idle_in_transaction_session_timeout',
    'lock_timeout',
    'options',
  ] as const)
    if (settings[key] !== undefined) runtime[key] = String(settings[key]);
  return {
    hostname: settings.host,
    port: settings.port === undefined ? undefined : Number(settings.port),
    username: settings.user,
    password: settings.password,
    database: settings.database,
    ...(settings.ssl ? { tls: settings.ssl } : {}),
    ...(Object.keys(runtime).length > 0 ? { connection: runtime } : {}),
    ...(settings.connectionTimeoutMillis
      ? { connectionTimeout: settings.connectionTimeoutMillis / 1000 }
      : {}),
    max: 1,
    prepare: false,
    // Knex's pool decides when a connection is idle or old.
    idleTimeout: 0,
    maxLifetime: 0,
  };
}

/**
 * `pg`'s errors carry the SQLSTATE in `code`; `Bun.SQL`'s carry it in `errno` and a Bun code in `code`. The error is
 * kept, with `code` set to the SQLSTATE and Bun's code moved to `bunCode`.
 */
export function toPgError(error: unknown): Error {
  if (!(error instanceof Error)) return new Error(String(error));
  const fields = error as Error & {
    errno?: unknown;
    code?: unknown;
    bunCode?: unknown;
  };
  if (typeof fields.errno === 'string' && /^[0-9A-Z]{5}$/u.test(fields.errno)) {
    fields.bunCode = fields.code;
    fields.code = fields.errno;
  }
  return error;
}

function toPgResult(result: BunSqlResult): PgResult {
  return {
    command: result.command,
    rowCount: typeof result.count === 'number' ? result.count : null,
    rows: [...result],
    fields: (result.columns ?? []).map((column) => ({
      name: column.name,
      dataTypeID: column.type,
    })),
    oid: null,
  };
}

/** A simple query with several statements answers with one result per statement, as `pg` does. */
function toPgResults(result: BunSqlResult): PgResult | PgResult[] {
  if (
    result.command === undefined &&
    result.length > 0 &&
    result.every(isResult)
  )
    return result.map(toPgResult);
  return toPgResult(result);
}

function isResult(value: unknown): value is BunSqlResult {
  return Array.isArray(value) && 'command' in value;
}

let cursorSequence = 0;

/** A `pg.Client` for Knex: one `Bun.SQL` connection with `pg`'s callback API, events and result shape. */
export class BunPgClient extends EventEmitter {
  readonly #settings: PgConnectionSettings;
  #sql: BunSql | undefined;
  #ending = false;
  /** The backend's process id, which Knex's `cancelQuery` passes to `pg_cancel_backend`. */
  processID: number | undefined;

  constructor(settings: PgConnectionSettings = {}) {
    super();
    this.#settings = settings;
  }

  async connect(callback?: (error: Error | null) => void): Promise<void> {
    try {
      const SQL = bunSql();
      const sql = new SQL({
        ...bunSqlOptions(this.#settings),
        onclose: (error: unknown) => {
          if (this.#ending) return;
          if (error) this.emit('error', toPgError(error));
          this.emit('end');
        },
      });
      this.#sql = sql;
      await sql.connect();
      const [row] = (await sql.unsafe(
        'select pg_backend_pid() as pid',
      )) as unknown as Row[];
      this.processID = Number(row?.pid);
      callback?.(null);
    } catch (error) {
      const failure = toPgError(error);
      if (callback) callback(failure);
      else throw failure;
    }
  }

  query(
    config: string | PgQueryConfig,
    values?: readonly unknown[] | Callback,
    callback?: Callback,
  ): Promise<PgResult | PgResult[]> | undefined {
    const query: PgQueryConfig =
      typeof config === 'string'
        ? { text: config, values: Array.isArray(values) ? values : undefined }
        : config;
    const done = typeof values === 'function' ? values : callback;
    const promise = this.#run(query);
    if (!done) return promise;
    promise.then(
      (result) => done(null, result),
      (error: unknown) => done(error as Error),
    );
    return undefined;
  }

  async #run(query: PgQueryConfig): Promise<PgResult | PgResult[]> {
    const sql = this.#connection();
    const values =
      query.values && query.values.length > 0 ? query.values : undefined;
    try {
      const statement = sql.unsafe(query.text, values);
      const result = await (query.rowMode === 'array'
        ? statement.values()
        : statement);
      return toPgResults(result);
    } catch (error) {
      throw toPgError(error);
    }
  }

  /**
   * Streams a query's rows through a server-side cursor, `batchSize` rows at a time, for Knex's `.stream()`. The cursor
   * is declared `WITH HOLD`, so it works inside and outside a transaction, and it is closed when the stream ends,
   * fails or is destroyed.
   */
  stream(
    text: string,
    values: readonly unknown[] | undefined,
    options: { batchSize?: number; highWaterMark?: number } = {},
  ): Readable {
    const sql = this.#connection();
    const cursor = `nb_cursor_${process.pid}_${++cursorSequence}`;
    const batchSize = options.batchSize ?? 100;
    let declared: Promise<unknown> | undefined;
    let finished = false;
    let fetching = false;
    const close = async (): Promise<void> => {
      if (!declared || finished) return;
      finished = true;
      await declared.then(
        () => sql.unsafe(`close ${cursor}`),
        () => undefined,
      );
    };
    return new Readable({
      objectMode: true,
      highWaterMark: options.highWaterMark ?? batchSize,
      read() {
        // Node.js may ask again while a batch is still on its way; one fetch at a time.
        if (fetching || finished) return;
        fetching = true;
        declared ??= Promise.resolve(
          sql.unsafe(
            `declare ${cursor} no scroll cursor with hold for ${text}`,
            values && values.length > 0 ? values : undefined,
          ),
        );
        declared
          .then(() => sql.unsafe(`fetch forward ${batchSize} from ${cursor}`))
          .then(
            async (rows) => {
              const last = rows.length < batchSize;
              if (last) await close();
              fetching = false;
              for (const row of rows) this.push(row);
              if (last) this.push(null);
            },
            (error: unknown) => {
              fetching = false;
              this.destroy(toPgError(error));
            },
          );
      },
      destroy(error, callback) {
        close().then(
          () => callback(error),
          () => callback(error),
        );
      },
    });
  }

  /** Closes the connection: with a callback, as Knex calls it through `promisify`, or as a promise without one. */
  end(callback?: (error?: Error) => void): Promise<void> | undefined {
    this.#ending = true;
    const sql = this.#sql;
    this.#sql = undefined;
    const closed = Promise.resolve(sql?.close({ timeout: 0 })).catch(
      (error: unknown) => {
        throw toPgError(error);
      },
    );
    if (!callback) return closed;
    closed.then(
      () => callback(),
      (error: unknown) => callback(error as Error),
    );
    return undefined;
  }

  #connection(): BunSql {
    if (!this.#sql) throw new Error('The connection is not open.');
    return this.#sql;
  }
}

/** The `pg` module Knex's dialect reads `Client` from. */
export const bunPgDriver: { readonly Client: typeof BunPgClient } =
  Object.freeze({ Client: BunPgClient });
