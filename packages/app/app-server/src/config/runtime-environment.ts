export interface RuntimeEnvironmentVariable {
  readonly name: string;
  readonly description: string;
}

/**
 * Environment variables the runtime reads itself rather than through a section's `env`. With the sections'
 * declarations they are everything an application can be configured with from its environment, which is what
 * `bun run nocobase config env` lists and what `.env.example` may name.
 */
export const RUNTIME_ENVIRONMENT_VARIABLES: readonly RuntimeEnvironmentVariable[] =
  [
    {
      name: 'APP_BASE_PATH',
      description:
        'The path the application is served under; its name follows from it.',
    },
    {
      name: 'APP_CONFIG_FILE',
      description:
        'The configuration file to read instead of config.yml in the deployment root.',
    },
    {
      name: 'APP_PASSWORD_HASH',
      description:
        'The algorithm of new password hashes: argon2id (Bun.password, the default on Bun) or scrypt (the default on Node.js).',
    },
    {
      name: 'APP_SERVER_ADAPTER',
      description:
        'The HTTP server a standalone application listens with on Bun: bun (Bun.serve, the default there) or node.',
    },
    {
      name: 'APP_SQLITE_DRIVER',
      description:
        'The library a SQLite connection opens its file with on Bun: bun (bun:sqlite, the default there) or better-sqlite3.',
    },
    {
      name: 'NOCOBASE_STRICT_STARTUP',
      description: 'Set to true to exit the process as soon as startup fails.',
    },
    {
      name: 'APP_POSTGRES_DRIVER',
      description:
        'The driver PostgreSQL connections use: pg (the default) or bun (Bun.SQL, experimental, Bun only).',
    },
  ];
