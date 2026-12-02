/**
 * The `otobo` configuration section: where OTOBO's database is, which of its queues and states hold the tickets the
 * service desk triaged, how often they are copied and into which visual builder table.
 */
import {
  defineAppConfig,
  envInteger,
  envString,
  envStrings,
  type AppConfigFactory,
} from '@nocobase/app-server/config';

/** A read-only account on OTOBO's MySQL or MariaDB database. */
export interface OtoboDatabaseConfig {
  readonly host?: string;
  readonly port?: number;
  readonly database?: string;
  readonly user?: string;
  readonly password?: string;
}

export interface OtoboConfig {
  /** OTOBO's database; without a host nothing is copied and the schedule is not defined. */
  readonly database?: OtoboDatabaseConfig;
  /**
   * The queues whose tickets are copied, each `id` or `id=Title` (`37=Suporte`); the title is what the table shows
   * as the ticket's queue, and the id when it has none.
   */
  readonly queues?: readonly string[];
  /** The ticket states whose tickets are copied, by id; OTOBO's `new` (1) and `open` (4) by default. */
  readonly states?: readonly (number | string)[];
  /** When the copy runs, as a cron expression; every two minutes by default. */
  readonly schedule?: string;
  /** The visual builder table the tickets are copied into, made on the first copy when it does not exist. */
  readonly table?: string;
  /** The IANA time zone the copied messages show their dates in; OTOBO keeps them in UTC. */
  readonly timeZone?: string;
  /** The address of a ticket in OTOBO's agent interface, with `{id}` for the ticket's id. */
  readonly ticketUrl?: string;
}

export const DEFAULT_STATES: readonly number[] = [1, 4];
export const DEFAULT_SCHEDULE = '*/2 * * * *';
export const DEFAULT_TABLE = 'otoboTickets';

/** One queue the copy reads, and the title the table shows for it. */
export interface OtoboQueue {
  readonly id: number;
  readonly title: string;
}

/** The configuration as the copy uses it, every default applied. */
export interface ResolvedOtoboConfig {
  readonly database: Required<Omit<OtoboDatabaseConfig, 'password'>> & {
    readonly password: string;
  };
  readonly queues: readonly OtoboQueue[];
  readonly states: readonly number[];
  readonly schedule: string;
  readonly table: string;
  readonly timeZone: string;
  readonly ticketUrl?: string;
}

/** The queue `entry` names, `37` or `37=Suporte`, or undefined when it names none. */
export function queueOf(entry: string): OtoboQueue | undefined {
  const match = /^\s*(\d+)\s*(?:=\s*(.*?)\s*)?$/u.exec(entry);
  if (!match) return undefined;
  const id = Number(match[1]);
  return { id, title: match[2] || String(id) };
}

function isTimeZone(value: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

/** What is wrong with `config`, by path; empty when it can be used or when it names no database. */
export function problemsOf(config: OtoboConfig): [string, string][] {
  const problems: [string, string][] = [];
  if (!config.database?.host) return problems;
  if (!config.database.database)
    problems.push(['database.database', 'must name OTOBO’s database.']);
  if (!config.database.user)
    problems.push(['database.user', 'must name a read-only database user.']);
  if (!config.queues?.length)
    problems.push(['queues', 'must list at least one OTOBO queue id.']);
  for (const [index, entry] of (config.queues ?? []).entries())
    if (!queueOf(String(entry)))
      problems.push([
        `queues.${index}`,
        'must be a queue id, optionally followed by =Title, such as 37=Suporte.',
      ]);
  for (const [index, state] of (config.states ?? []).entries())
    if (!/^\d+$/u.test(String(state).trim()))
      problems.push([`states.${index}`, 'must be a ticket state id.']);
  if (config.timeZone && !isTimeZone(config.timeZone))
    problems.push(['timeZone', 'must be an IANA time zone, such as UTC.']);
  if (config.ticketUrl && !/^https?:\/\//u.test(config.ticketUrl))
    problems.push(['ticketUrl', 'must be an http or https address.']);
  return problems;
}

/** `config` with its defaults, or undefined when it names no database to copy from or cannot be used. */
export function resolveOtoboConfig(
  config: OtoboConfig | undefined,
): ResolvedOtoboConfig | undefined {
  if (!config?.database?.host || problemsOf(config).length) return undefined;
  const { database } = config;
  return {
    database: {
      host: database.host!,
      port: database.port ?? 3306,
      database: database.database!,
      user: database.user!,
      password: database.password ?? '',
    },
    queues: (config.queues ?? []).flatMap((entry) => {
      const queue = queueOf(String(entry));
      return queue ? [queue] : [];
    }),
    states: config.states?.length
      ? config.states.map((state) => Number(String(state).trim()))
      : DEFAULT_STATES,
    schedule: config.schedule?.trim() || DEFAULT_SCHEDULE,
    table: config.table?.trim() || DEFAULT_TABLE,
    timeZone: config.timeZone?.trim() || 'UTC',
    ...(config.ticketUrl ? { ticketUrl: config.ticketUrl } : {}),
  };
}

/**
 * Declares the `otobo` section for an application's `server/config`. Every setting can come from the environment, so
 * the database password never has to be written in `config.yml`.
 */
export function defineOtoboConfig(): AppConfigFactory<OtoboConfig> {
  return defineAppConfig<OtoboConfig>({
    defaults: {},
    env: {
      OTOBO_DB_HOST: envString('database.host', {
        description:
          'The host of OTOBO’s MySQL or MariaDB database; the OTOBO triage copy runs only when it is set.',
        required: false,
      }),
      OTOBO_DB_PORT: envInteger('database.port', {
        description: 'The port of OTOBO’s database; 3306 when unset.',
        required: false,
      }),
      OTOBO_DB_DATABASE: envString('database.database', {
        description: 'The name of OTOBO’s database, such as otobo.',
        required: false,
      }),
      OTOBO_DB_USERNAME: envString('database.user', {
        description:
          'A database user that may only read OTOBO’s ticket and article tables.',
        required: false,
      }),
      OTOBO_DB_PASSWORD: envString('database.password', {
        description: 'The password of that database user.',
        required: false,
        secret: true,
      }),
      OTOBO_QUEUES: envStrings('queues', ',', {
        description:
          'The OTOBO queues whose tickets are copied, each an id or id=Title, separated by commas, such as 37=Suporte,48=Redes.',
        required: false,
      }),
      OTOBO_STATES: envStrings('states', ',', {
        description:
          'The OTOBO ticket state ids whose tickets are copied; 1,4 (new and open) when unset.',
        required: false,
      }),
      OTOBO_SYNC_SCHEDULE: envString('schedule', {
        description:
          'When the copy runs, as a cron expression; every two minutes when unset.',
        required: false,
      }),
      OTOBO_TABLE: envString('table', {
        description:
          'The visual builder table the tickets are copied into; otoboTickets when unset.',
        required: false,
      }),
      OTOBO_TIME_ZONE: envString('timeZone', {
        description:
          'The time zone the copied messages show their dates in, such as America/Sao_Paulo; UTC when unset.',
        required: false,
      }),
      OTOBO_TICKET_URL: envString('ticketUrl', {
        description:
          'The address of a ticket in OTOBO, with {id} for its id, such as https://otobo.example/otobo/index.pl?Action=AgentTicketZoom;TicketID={id}.',
        required: false,
      }),
    },
    validate: (value, context) => {
      for (const [path, message] of problemsOf(value))
        context.error(path, message);
    },
  });
}
