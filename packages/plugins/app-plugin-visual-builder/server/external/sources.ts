/**
 * The external connections registered on screen, kept in `visualBuilderExternalSources` beside those the configuration
 * file declares. A connection may reach only a server the configuration lists in `visualBuilder.externalHosts`, so the
 * screen never turns the application into a way to probe its network; its password is sealed with the application's
 * secrets, bound to the connection's name, and never answered. Each connection is opened through the same database
 * drivers the configuration file's connections use, with `schemaManagement: external`, so the builder never changes its
 * structure.
 *
 * Every process keeps the connections it opened and reads the list again at most every few seconds, so a connection
 * registered, changed or removed by another instance of the application is picked up without a restart.
 */
import { ApiError } from '@nocobase/app-server/router';
import type { ConnectionConfig, DatabaseConnection } from '@nocobase/db';

import { VISUAL_BUILDER_NAMESPACE } from '../../shared/access.js';
import {
  EXTERNAL_SOURCES_COLLECTION,
  EXTERNAL_SOURCE_TEST_TIMEOUT,
  MAX_EXTERNAL_SOURCES,
  type ExternalSourceInput,
  type ExternalSourcesState,
  type ExternalSourceView,
} from '../../shared/external.js';

const domain = VISUAL_BUILDER_NAMESPACE;

/** What the secrets are sealed for; part of every sealed password. */
export const EXTERNAL_SOURCE_SECRET_PURPOSE = 'visual-builder.external-source';

/** How long the list of connections read from the database is trusted before it is read again, in milliseconds. */
const REFRESH_INTERVAL = 3_000;

/** Seals and opens the passwords, each bound to its connection's name. */
export interface ExternalSourceSealer {
  readonly ready: boolean;
  seal(plaintext: string, aad: readonly string[]): string;
  open(sealed: string, aad: readonly string[]): string;
}

/** Opens a connection to an external database from its configuration; the application's drivers do. */
export type ExternalSourceConnector = (
  name: string,
  config: ConnectionConfig,
) => Promise<DatabaseConnection>;

export interface ExternalSourcesConfig {
  /** `visualBuilder.externalHosts`: the servers a connection registered on screen may reach. */
  readonly hosts: readonly string[];
  /** The names the configuration file already gives its connections, which the screen may not take. */
  readonly reserved: readonly string[];
}

/** A connection registered on screen, as the external tables use it. */
export interface ExternalSourceSnapshot {
  readonly name: string;
  readonly dialect: string;
  readonly database: string;
  readonly writable: boolean;
}

interface StoredSource {
  readonly name: string;
  readonly title: string | null;
  readonly dialect: string;
  readonly host: string;
  readonly port: number | null;
  readonly databaseName: string;
  readonly username: string;
  readonly passwordSealed: string;
  readonly options: unknown;
  readonly writable: boolean | number;
  readonly createdBy: string | null;
  readonly updatedBy: string | null;
  readonly createdAt: unknown;
  readonly updatedAt: unknown;
}

interface SourceOptions {
  readonly ssl?: boolean;
  readonly encrypt?: boolean;
  readonly trustServerCertificate?: boolean;
}

interface Opened {
  readonly stamp: string;
  readonly connection?: DatabaseConnection;
  readonly error?: unknown;
}

/** A server name or an IP address: letters, digits, dots, hyphens and the colons of IPv6. */
const HOST =
  /^(?=.{1,255}$)[A-Za-z0-9](?:[A-Za-z0-9.-]*[A-Za-z0-9])?$|^\[?[0-9A-Fa-f:.]+\]?$/;

/**
 * Whether `host` is one `visualBuilder.externalHosts` lists: by its exact name or address, any name under a domain
 * listed as `*.domain`, or anything when the list holds `*`. Names are compared as written, never resolved, so what
 * the operator listed is what the screen may reach.
 */
export function hostAllowed(host: string, hosts: readonly string[]): boolean {
  const name = host.toLowerCase().replace(/^\[|\]$/g, '');
  return hosts.some((pattern) => {
    const allowed = pattern
      .trim()
      .toLowerCase()
      .replace(/^\[|\]$/g, '');
    if (allowed === '*') return true;
    if (allowed.startsWith('*.'))
      return (
        name.endsWith(allowed.slice(1)) && name.length > allowed.length - 1
      );
    return name === allowed;
  });
}

function instant(value: unknown): string {
  return value instanceof Date
    ? value.toISOString()
    : new Date(String(value)).toISOString();
}

function json<T>(value: unknown): T {
  return (typeof value === 'string' ? JSON.parse(value) : value) as T;
}

function sourceNotFound(name: string): ApiError {
  return new ApiError({
    status: 'NOT_FOUND',
    reason: 'EXTERNAL_SOURCE_NOT_FOUND',
    domain,
    message: `No external connection "${name}" is registered on screen.`,
  });
}

function invalid(field: string, description: string): ApiError {
  return new ApiError({
    status: 'INVALID_ARGUMENT',
    reason: 'INVALID_INPUT',
    domain,
    message: description,
    fieldViolations: [{ field, description }],
  });
}

/** The configuration a connection registered on screen opens with: always external, never managed by the builder. */
export function sourceConnectionConfig(
  source: {
    readonly dialect: string;
    readonly host: string;
    readonly port?: number | null;
    readonly database: string;
    readonly username: string;
    readonly ssl?: boolean;
    readonly encrypt?: boolean;
    readonly trustServerCertificate?: boolean;
  },
  password: string,
): ConnectionConfig {
  const common = {
    dialect: source.dialect,
    host: source.host,
    ...(source.port ? { port: source.port } : {}),
    database: source.database,
    username: source.username,
    password,
    schemaManagement: 'external' as const,
  };
  switch (source.dialect) {
    case 'oracle': {
      // Oracle names the database by its service, and connects over TLS only through a wallet the server holds.
      const { database: serviceName, ...rest } = common;
      return { ...rest, serviceName } as ConnectionConfig;
    }
    case 'mssql':
      return {
        ...common,
        encrypt: source.encrypt ?? false,
        trustServerCertificate: source.trustServerCertificate ?? false,
      } as ConnectionConfig;
    default:
      return {
        ...common,
        ...(source.ssl ? { ssl: true } : {}),
      };
  }
}

export class VisualBuilderExternalSources {
  private readonly opened = new Map<string, Opened>();
  private snapshot: readonly ExternalSourceSnapshot[] = [];
  private refreshedAt = 0;
  private refreshing: Promise<void> | undefined;

  public constructor(
    private readonly main: () => DatabaseConnection,
    private readonly sealer: () => ExternalSourceSealer | undefined,
    private readonly config: () => ExternalSourcesConfig,
    private readonly connector: ExternalSourceConnector,
    private readonly now: () => Date = () => new Date(),
  ) {}

  /** Whether connections may be registered on screen, and the servers they may reach. */
  public state(): ExternalSourcesState {
    const { hosts } = this.config();
    if (!hosts.length) return { enabled: false, reason: 'noHosts', hosts };
    if (!this.sealer()?.ready)
      return { enabled: false, reason: 'noSecrets', hosts };
    return { enabled: true, hosts };
  }

  /** The connections registered on screen, by name, without their passwords. */
  public async list(): Promise<ExternalSourceView[]> {
    const rows = (await this.rows().findMany({})) as unknown as StoredSource[];
    return rows
      .map((row) => this.view(row))
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  public async get(name: string): Promise<ExternalSourceView> {
    const row = await this.row(name);
    if (!row) throw sourceNotFound(name);
    return this.view(row);
  }

  /** Registers a connection once it answers. */
  public async create(
    input: ExternalSourceInput,
    actor?: string,
  ): Promise<ExternalSourceView> {
    this.enabled();
    this.check(input);
    if (
      this.config().reserved.includes(input.name) ||
      (await this.row(input.name))
    )
      throw new ApiError({
        status: 'ALREADY_EXISTS',
        reason: 'EXTERNAL_SOURCE_EXISTS',
        domain,
        message: `An external connection is already named "${input.name}".`,
      });
    if (input.password === undefined || input.password === '')
      throw invalid('password', 'The connection needs its password.');
    if ((await this.rows().count({})) >= MAX_EXTERNAL_SOURCES)
      throw new ApiError({
        status: 'FAILED_PRECONDITION',
        reason: 'EXTERNAL_SOURCE_LIMIT',
        domain,
        message: `At most ${String(MAX_EXTERNAL_SOURCES)} external connections may be registered on screen.`,
      });
    await this.test(input);
    const at = this.now();
    await this.rows().createOne({
      values: {
        ...this.columns(input, input.password),
        createdBy: actor ?? null,
        updatedBy: actor ?? null,
        createdAt: at,
        updatedAt: at,
      } as never,
    });
    this.refreshedAt = 0;
    return this.get(input.name);
  }

  /**
   * Changes a connection. When where it points or how it signs in changes, it must answer first; without a new
   * password the saved one stays.
   */
  public async update(
    name: string,
    input: Omit<ExternalSourceInput, 'name'>,
    actor?: string,
  ): Promise<ExternalSourceView> {
    this.enabled();
    const row = await this.row(name);
    if (!row) throw sourceNotFound(name);
    const next = { ...input, name };
    this.check(next);
    const password =
      input.password === undefined || input.password === ''
        ? this.password(row)
        : input.password;
    const before = this.view(row);
    const reaches =
      before.dialect !== next.dialect ||
      before.host !== next.host ||
      (before.port ?? null) !== (next.port ?? null) ||
      before.database !== next.database ||
      before.username !== next.username ||
      password !== this.password(row) ||
      !!before.ssl !== !!next.ssl ||
      !!before.encrypt !== !!next.encrypt ||
      !!before.trustServerCertificate !== !!next.trustServerCertificate;
    if (reaches) await this.test({ ...next, password });
    await this.rows().updateOne({
      filter: { name } as never,
      values: {
        ...this.columns(next, password),
        updatedBy: actor ?? null,
        updatedAt: this.now(),
      } as never,
    });
    this.refreshedAt = 0;
    return this.get(name);
  }

  /** Forgets a connection and closes it. The external database is not touched. */
  public async remove(name: string): Promise<void> {
    if (!(await this.row(name))) throw sourceNotFound(name);
    await this.rows().deleteOne({ filter: { name } as never });
    await this.close(name);
    this.refreshedAt = 0;
  }

  /**
   * Opens a connection from `input`, lists one table and closes it, refusing with what the database answered when it
   * does not. With a connection's name and no password, the saved password is used.
   */
  public async test(input: ExternalSourceInput): Promise<void> {
    this.enabled();
    this.check(input);
    let password = input.password;
    if (password === undefined || password === '') {
      const row = await this.row(input.name);
      if (!row) throw invalid('password', 'The connection needs its password.');
      password = this.password(row);
    }
    let connection: DatabaseConnection | undefined;
    try {
      connection = await this.connector(
        `visualBuilderTest_${input.name}`,
        sourceConnectionConfig(input, password),
      );
      const opened = connection;
      await within(EXTERNAL_SOURCE_TEST_TIMEOUT, () =>
        opened.schemaInspector.listPhysicalCollections({ limit: 1 }),
      );
    } catch (error) {
      throw new ApiError({
        status: 'FAILED_PRECONDITION',
        reason: 'EXTERNAL_SOURCE_UNREACHABLE',
        domain,
        message: `The database could not be reached: ${describe(error)}`,
      });
    } finally {
      await connection?.disconnect().catch(() => undefined);
    }
  }

  /** The connections registered on screen, as last read; `refresh` reads them again. */
  public sources(): readonly ExternalSourceSnapshot[] {
    return this.snapshot;
  }

  /** The opened connection `name`, which `refresh` opened; it throws why it could not be opened. */
  public connection(name: string): DatabaseConnection {
    const opened = this.opened.get(name);
    if (!opened) throw sourceNotFound(name);
    if (opened.error !== undefined || !opened.connection) throw opened.error;
    return opened.connection;
  }

  /**
   * Reads the connections again, unless they were read in the last few seconds, opening the new and changed ones and
   * closing those removed. Concurrent calls share one read.
   */
  public async refresh(force = false): Promise<void> {
    if (!force && Date.now() - this.refreshedAt < REFRESH_INTERVAL) return;
    this.refreshing ??= this.load().finally(() => {
      this.refreshing = undefined;
    });
    await this.refreshing;
  }

  /** Closes every connection opened, when the application stops. */
  public async close(name?: string): Promise<void> {
    const names = name === undefined ? [...this.opened.keys()] : [name];
    for (const each of names) {
      const opened = this.opened.get(each);
      this.opened.delete(each);
      await opened?.connection?.disconnect().catch(() => undefined);
    }
  }

  private async load(): Promise<void> {
    const rows = (await this.rows().findMany({})) as unknown as StoredSource[];
    const seen = new Set<string>();
    for (const row of rows) {
      seen.add(row.name);
      const stamp = instant(row.updatedAt);
      if (this.opened.get(row.name)?.stamp === stamp) continue;
      await this.close(row.name);
      try {
        const view = this.view(row);
        const connection = await this.connector(
          row.name,
          sourceConnectionConfig(
            {
              dialect: view.dialect,
              host: row.host,
              port: row.port,
              database: row.databaseName,
              username: row.username,
              ...json<SourceOptions>(row.options),
            },
            this.password(row),
          ),
        );
        this.opened.set(row.name, { stamp, connection });
      } catch (error) {
        this.opened.set(row.name, {
          stamp,
          error: new ApiError({
            status: 'UNAVAILABLE',
            reason: 'EXTERNAL_UNAVAILABLE',
            domain,
            message: `The database of "${row.name}" could not be opened: ${describe(error)}`,
          }),
        });
      }
    }
    for (const name of [...this.opened.keys()])
      if (!seen.has(name)) await this.close(name);
    this.snapshot = rows.map((row) => ({
      name: row.name,
      dialect: row.dialect,
      database: row.databaseName,
      writable: row.writable === true || row.writable === 1,
    }));
    this.refreshedAt = Date.now();
  }

  private enabled(): void {
    const state = this.state();
    if (!state.enabled)
      throw new ApiError({
        status: 'FAILED_PRECONDITION',
        reason: 'EXTERNAL_SOURCES_DISABLED',
        domain,
        message:
          state.reason === 'noHosts'
            ? 'List the servers external connections may reach in visualBuilder.externalHosts to register them on screen.'
            : 'Configure the application secrets to register external connections on screen: their passwords are kept encrypted.',
      });
  }

  /** Refuses a connection the configuration does not let the screen reach. */
  private check(input: ExternalSourceInput): void {
    if (!HOST.test(input.host))
      throw invalid('host', 'Write the server as a name or an IP address.');
    if (!hostAllowed(input.host, this.config().hosts))
      throw new ApiError({
        status: 'PERMISSION_DENIED',
        reason: 'EXTERNAL_HOST_NOT_ALLOWED',
        domain,
        message: `"${input.host}" is not a server visualBuilder.externalHosts lists.`,
        fieldViolations: [
          {
            field: 'host',
            description: `"${input.host}" is not a server visualBuilder.externalHosts lists.`,
          },
        ],
      });
  }

  private columns(input: ExternalSourceInput, password: string) {
    const options: SourceOptions =
      input.dialect === 'mssql'
        ? {
            encrypt: input.encrypt ?? false,
            trustServerCertificate: input.trustServerCertificate ?? false,
          }
        : input.dialect === 'oracle'
          ? {}
          : { ssl: input.ssl ?? false };
    const sealer = this.sealer();
    if (!sealer?.ready) this.enabled();
    return {
      name: input.name,
      title: input.title?.trim() || null,
      dialect: input.dialect,
      host: input.host,
      port: input.port ?? null,
      databaseName: input.database,
      username: input.username,
      passwordSealed: (sealer as ExternalSourceSealer).seal(password, [
        input.name,
      ]),
      options,
      writable: input.writable ?? false,
    };
  }

  private password(row: StoredSource): string {
    const sealer = this.sealer();
    if (!sealer?.ready)
      throw new ApiError({
        status: 'FAILED_PRECONDITION',
        reason: 'EXTERNAL_SOURCES_DISABLED',
        domain,
        message: `The password of "${row.name}" cannot be opened: the application secrets are not configured.`,
      });
    return sealer.open(row.passwordSealed, [row.name]);
  }

  private view(row: StoredSource): ExternalSourceView {
    const options = json<SourceOptions>(row.options);
    return {
      name: row.name,
      origin: 'screen',
      ...(row.title ? { title: row.title } : {}),
      dialect: row.dialect,
      host: row.host,
      ...(row.port ? { port: Number(row.port) } : {}),
      database: row.databaseName,
      username: row.username,
      ...(row.dialect === 'mssql'
        ? {
            encrypt: options.encrypt === true,
            trustServerCertificate: options.trustServerCertificate === true,
          }
        : { ssl: options.ssl === true }),
      writable: row.writable === true || row.writable === 1,
      ...(row.createdBy ? { createdBy: row.createdBy } : {}),
      ...(row.updatedBy ? { updatedBy: row.updatedBy } : {}),
      createdAt: instant(row.createdAt),
      updatedAt: instant(row.updatedAt),
    };
  }

  private async row(name: string): Promise<StoredSource | undefined> {
    return (await this.rows().findOne({
      filter: { name } as never,
    })) as unknown as StoredSource | undefined;
  }

  private rows() {
    return this.main().repository(EXTERNAL_SOURCES_COLLECTION);
  }
}

/** What went wrong, in one line, without a stack. */
/** What the database said: the innermost cause, since a driver's own reason is wrapped by the inspector's. */
function describe(error: unknown): string {
  let current: unknown = error;
  for (let depth = 0; depth < 5; depth += 1) {
    const cause: unknown =
      current instanceof Error
        ? (current as { cause?: unknown }).cause
        : undefined;
    if (cause === undefined || cause === null) break;
    current = cause;
  }
  const text = current instanceof Error ? current.message : String(current);
  return text.split('\n')[0]?.slice(0, 300) ?? '';
}

async function within<T>(
  milliseconds: number,
  work: () => Promise<T>,
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      work(),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          reject(
            new Error(
              `no answer within ${String(milliseconds / 1000)} seconds`,
            ),
          );
        }, milliseconds);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}
