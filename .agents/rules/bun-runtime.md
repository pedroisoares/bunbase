# Bun Runtime

Read this before running the repository or an application with Bun, changing `packages/app/app-server/src/bun/`, `packages/libs/db-sqlite/src/bun-sqlite.ts`, `packages/app/app-cli/src/tools/scripts/dev/server-watch.mjs`, the app-host supervisor's drivers, `scripts/smoke-bun-runtime.mjs`, `.github/workflows/v3-bun-runtime.yml` or `.github/workflows/v3-bun-db-integration.yml`, or using a Node.js API that Bun may not implement.

## Status

The repository runs on both Node.js 24+ and Bun 1.4+. Node.js remains the reference runtime: the Quality checks and the test suites run on it. Bun is supported for installing the workspace, the CLI (`nocobase config`, `db`, `dev`, `build`, `start`), the development tools, which run on Bun without tsx, the application server, where a standalone server listens with `Bun.serve`, and production deployments (Docker image, pm2, a `dist/` built for Bun). `.github/workflows/v3-bun-runtime.yml` keeps that working, and `.github/workflows/v3-bun-db-integration.yml` runs every dialect's integration suite on Bun. Bun is also the package manager: the root `package.json` declares the workspace, `bun.lock` is the only lockfile, and the build of a deployment `dist/` installs it with `bun install --production`. [workspace-manifest.md](workspace-manifest.md) describes the manifest fields.

## Installing

`bun install` installs the workspace from `bun.lock`; CI runs `bun install --frozen-lockfile`. The repository has no npm or pnpm lockfile, and the root `overrides` keys use selectors (`name@range`, `parent>child`) that npm rejects: do not run `npm install` or `npx` from the repository root.

Install and package scripts call `node` by name, and the CLI refuses a Node.js older than 24. If the `node` on `PATH` is older, or absent, put Bun first under that name, as the workflow does:

```bash
mkdir -p ~/.bun-node && ln -sf "$(command -v bun)" ~/.bun-node/node
export PATH="$HOME/.bun-node:$PATH"
bun install
```

Bun then reports itself as a Node.js 24+ compatible version. Its `node` name does not accept `node -v` or `node --version`; use `node -p process.version`.

## Building the Workspace

The root `bun run build` runs `scripts/run-workspaces.mjs`, which builds the packages in dependency order at most four at a time. `bun run --filter '*' build` has no such limit and starts every package's `tsc` at once, which exhausts the memory of a 16 GB machine; build the workspace with the root script, or one package with `bun run --filter <package> build`.

## Running

From an application directory, `bun --bun nocobase <command>` runs the CLI and `bun server/standalone.ts` starts the server from its sources. Keep `--bun`: the CLI's bin starts with `#!/usr/bin/env node`, so `bun nocobase` without it runs the CLI on the `node` on `PATH`, which is Node.js whenever one is installed; with it, Bun runs the CLI and every process it starts, so `bun --bun run dev` runs Vite and the API server on Bun too. `bun scripts/smoke-bun-runtime.mjs` (`bun run bun:smoke`) configures the default template for SQLite, starts it on Bun and checks health, sign-in, an authenticated API read and the realtime WebSocket, then restores the template.

## Development on Bun

Bun loads TypeScript itself, so nothing that runs on Bun loads tsx. `nocobase dev` drops `--import tsx` from its processes, the CLI imports an application's `cli/` sources without registering tsx, and the server starts as `bun --tsconfig-override=tsconfig.server.json server/standalone.ts` instead of under `tsx watch`; Vite still starts from its own bin.

The development server is not run with `bun --watch`. Bun's watch mode restarts the process as soon as its SIGTERM handlers have been called, without waiting for the shutdown they start, which skips closing the database and releasing the migration lock. On Bun the dev script restarts the server itself (`server-watch.mjs`): it watches `server/`, `database/`, `cli/`, `shared/`, `tsconfig.server.json`, `tsconfig.json` and the plugin and workspace patterns it passes tsx as `--include`, ignoring `node_modules`; after 150 ms without further changes it sends SIGTERM, waits up to five seconds as `tsx watch` does, kills the server if it is still running, and starts it again. Enter restarts it, as under tsx, and so do the configuration and dependency watchers. A server that exits on its own leaves the dev run up and starts again on the next change. tsx follows the files the server imports, so a source outside those directories that the server imports restarts it under tsx but not on Bun; keep server code in them. A `NOCOBASE_STRICT_STARTUP=true` run is not watched on either runtime.

- **app-host.** `driver: 'auto'` on sources selects `bun` on Bun, which runs the source CLI with the Bun running the supervisor; a managed Host talks to it over the same IPC. A standalone Host on the `bun` driver restarts with `bun --watch`, which does not wait for its shutdown either. `driver: 'bun'` on Node.js is an error; `releases.host.driver` and `releases.docker.driver` accept it.
- **agent-runner.** The daemon, its workers and the npm launcher start with `process.execPath` and the runner's own flags, so a runner started with Bun runs them all on Bun, and its `--import` of `bin/source-hooks.js` installs nothing there. The `node` an agent gets with `agent-tools runner` is then Bun; `config set agent-tools system` leaves the machine's Node.js on `PATH`.
- **Repository scripts.** `package.json` keeps `node ./scripts/*.mjs`, because Node.js is the reference runtime; `bun --bun run <script>` runs them on Bun, and the Bun runtime workflow runs the check scripts that way. `i18n:check`, `test:db` and `openapi:check` import TypeScript through tsx only on Node.js. `scripts:test` uses `node:test`, which `bun test` runs only in part, so run it on Node.js. The database packages' `test:integration` keeps `node --import tsx`; Bun runs it as `.github/workflows/v3-bun-db-integration.yml` does.

`scripts/smoke-bun-runtime.mjs --dev` starts the default template with `nocobase dev` on Bun, checks it as the production smoke does, changes `server/app.ts`, and checks that the previous server finished its shutdown before the restarted one answered.

## The Bun.serve Adapter

`packages/app/app-server/src/bun/` (`@nocobase/app-server/bun`) is the counterpart of `src/node/`: `startBunAppServer` serves the application with `Bun.serve` and Bun's native WebSocket server, `BunServerProxy` forwards a standalone listener's proxied paths, and `registerBunShutdownHandlers` and `shutdownBunAppServer` follow the Node adapter's shutdown. A standalone server (`defineStandaloneServer`) listens with it whenever it runs on Bun; `APP_SERVER_ADAPTER=node` keeps the Node adapter, which Bun runs through its `node:http`, and `APP_SERVER_ADAPTER=bun` on Node.js is a startup error. The directory declares the part of Bun's API it uses in `types.ts`, so the package typechecks and builds on Node.js without `@types/bun`, and nothing there touches the `Bun` global at import time.

Behaviour that differs from `node:http` and that the adapter accounts for:

- **Timeouts.** Bun's `idleTimeout` (default 10 s) is not reset by a response's writes, so it cuts off a long handler or a streamed AI response while it is still sending. The adapter keeps it, at 60 seconds, only for the window before a request reaches the application, and calls `server.timeout(request, 0)` for every request, as Node runs handlers without a deadline. A connection then stays open while its client keeps it, as an idle keep-alive connection does on Node, so put the deployment behind a proxy or load balancer that closes idle connections.
- **Request bodies.** Bun refuses a body over 128 MB by default; the adapter lifts the limit and leaves size limits to the application, as on Node.
- **WebSockets.** Bun's message limit is one value per server, so each connection enforces its events' `maxMessageBytes` itself and closes with 1009, as `ws` does. Bun's own idle check is off; each connection pings at its events' `heartbeatIntervalMs`. The first offered subprotocol is selected, as `ws` does.
- **Shutdown.** `server.stop()` waits for open WebSockets as well as requests, so shutdown closes the application's and the proxy's WebSockets with 1001 first, then drains requests for the drain period, closes what remains, and closes the application, within `APP_SHUTDOWN_TIMEOUT_MS`.
- **Proxy upgrades.** Bun hands the application a `Request`, not a socket, so `BunServerProxy` cannot tunnel bytes as `NodeServerProxy` does. It opens the upstream WebSocket itself with the public `Host` preserved, accepts the downstream one with the subprotocol the upstream chose, and relays messages and closes. Extensions are negotiated on each side separately, and an upstream that refuses the handshake answers 503 rather than its own status. Proxied HTTP requests go through `NodeServerProxy`'s `node:http` client.

The suites run on Node.js, so `packages/app/app-server/tests/bun-server.test.ts` starts `tests/fixtures/bun-app-server.ts` in a Bun process and tests it over the network; without a `bun` on `PATH` it is skipped.

## PostgreSQL on Bun

PostgreSQL connections use `pg` on both runtimes. `APP_POSTGRES_DRIVER=bun` switches them to Bun's built-in driver, `Bun.SQL`, which is experimental; `APP_POSTGRES_DRIVER=bun` on Node.js is an error. `packages/libs/db-postgres/src/bun-sql.ts` is a `pg`-compatible client that Knex's `pg` dialect receives as its driver, so the dialect, the pool and the SQL are unchanged:

- **One connection per client.** Knex keeps its own pool and holds session state (the search path, an open transaction) on a connection, so each client is a `Bun.SQL` with `max: 1`, with `Bun.SQL`'s idle and lifetime timeouts off; `pg_backend_pid()` gives `processID` for Knex's `cancelQuery`.
- **Unprepared statements.** Statements go out unprepared (`prepare: false`), as `pg` sends them. A prepared `Bun.SQL` statement encodes a parameter by the type the server describes, so the JSON string Knex binds to a `jsonb` column would be stored as a JSON string rather than parsed.
- **Results and errors.** Results take `pg`'s shape (`command`, `rowCount`, `rows`, `fields`, an array of them for a query with several statements, `rowMode: 'array'`), and errors carry the SQLSTATE in `code`, with Bun's own code in `bunCode`. The value types match `pg`'s defaults: `int8` and `numeric` as strings, `json` and `jsonb` parsed, `bytea` as a Buffer.
- **Streaming.** `pg-query-stream` needs a `pg` connection, so `.stream()` declares a `WITH HOLD` cursor and fetches it in batches.

`backup`'s PostgreSQL export and the knowledge plugin's pgvector backend open their own `pg` connections and keep doing so. `.github/workflows/v3-bun-db-integration.yml` runs the PostgreSQL suite on both drivers, and `bun scripts/smoke-bun-runtime.mjs --dialect postgres` with `APP_POSTGRES_DRIVER=bun` starts an application on it.

## Production on Bun

- **Build.** `bun run build --target <platform> --runtime bun` (or `nocobase build`, `nocobase dist retarget`) fetches native binaries for the Node.js line Bun presents (Node 26, ABI 147 for Bun 1.4) and records `runtime: bun` in `dist/package.json`'s `nocobase.buildTarget`. A `--target current` build takes the runtime running it, so a build run on Bun records Bun with its `bunVersion`. Bun loads Node-API addons, which is what better-sqlite3, sqlite-vec and the other drivers ship; an addon built against V8's own API may not load.
- **Docker.** The templates' `Dockerfile` takes `--build-arg RUNTIME=bun`. The build stage installs and builds with Bun, runs the build's tools on Node.js, and builds with `--runtime bun`; the runtime stage is Debian bookworm with the Bun binary copied from `oven/bun:${BUN_VERSION}-slim`, whose own image is Debian trixie, so the database client tools stay identical to the Node.js image's. `node` is Bun in that image, for the health check. A prebuilt `dist/` must have been built with `--runtime bun`.
- **pm2.** The templates' `ecosystem.config.js` runs the server with `bun` when `dist/package.json` records `runtime: bun`, or when `APP_PM2_RUNTIME=bun`.
- **Standalone CLI executables.** `nocobase cli build --compile` packs each platform target as an executable compiled with `bun build --compile --splitting`, which carries Bun and the CLI client in one file, `bin/<bin>`, instead of a Node.js binary, a launcher and `node_modules/`; the universal target stays a launcher for the machine's Node.js. The tarball keeps `package.json`, with `nocobase.standalone` set to `bun-<version>`, and `skills/` beside the executable. oclif loads the command table, the `command_not_found` hook and the help class by path, so they are compiled as extra entries (`CLIENT_PATH_LOADED_MODULES` in `cli-pack.ts`), and the generated entry calls `useEmbeddedClientPackage` with their virtual root and the client's manifest before it runs the CLI; a new module oclif loads by path joins that list. The executable restarts itself for ACP with `process.execPath` alone, and `<bin> update` does not pin a Node.js for a standalone version. `--compile` with `--runner` is a usage error, because the runner starts its workers as scripts of its own Node.js. The build needs a Bun on `PATH` when it runs on Node.js.

## SQLite on Bun

On Bun, `@nocobase/db-sqlite` opens a connection's file with Bun's built-in `bun:sqlite` rather than the `better-sqlite3` addon; `APP_SQLITE_DRIVER=better-sqlite3` keeps the addon, and Node.js always uses it (`APP_SQLITE_DRIVER=bun` there is a startup error). `packages/libs/db-sqlite/src/bun-sqlite.ts` gives `bun:sqlite` the part of better-sqlite3's API that Knex's `better-sqlite3` dialect and the package use: statements take one array of bindings, report `reader` and `columns()`, and return BLOBs as Buffers; the connection waits 5 seconds for a lock (`busy_timeout`), as better-sqlite3 does; it enforces foreign keys from the start, as better-sqlite3 is compiled to, so an `ON DELETE` action runs; and closing it rolls back an open transaction first, because `bun:sqlite` closes a connection only once the statements it prepared are gone, which would otherwise keep the transaction's locks. `bun:sqlite` does not refuse SQL that holds more than one statement in `prepare`, as better-sqlite3 does; it runs the first.

Two SQLite libraries in one process do not see each other's POSIX locks: a connection made with one does not block the other, and closing a file drops every lock the process holds on it. Everything that opens the application's database, or a file it locks, therefore uses the same library as the dialect. `@nocobase/backup` reads and copies with `bun:sqlite` on Bun: `VACUUM INTO` takes the snapshot, and, since `bun:sqlite` has no backup API, a restore replaces the target's tables, rows, `sqlite_sequence`, indexes, views, triggers, `user_version` and `application_id` from the snapshot in one transaction, keeping the target's page size and journal mode. `@nocobase/drive`'s storage lock opens its lock file with `bun:sqlite` too; between processes the two libraries do see each other's locks, so a Node.js process and a Bun process still exclude each other. The knowledge plugin's `sqlite-vec` index stays on better-sqlite3: it is a file of its own, and it needs `loadExtension`, which `bun:sqlite` on macOS only offers with a custom SQLite library. The deployment still installs better-sqlite3, which Node.js needs.

## Tests on Bun

The Node.js run (`bun run test`) is the reference for every package. `bun run test:bun` runs the same `test` scripts with Vitest on the Bun runtime (`bun --bun run test` in each package), except the packages listed in `scripts/bun-test-exclusions.json`, each with the reason its suite does not pass on Bun yet; the `unit` job of `.github/workflows/v3-bun-runtime.yml` runs it. A new package is tested on Bun by default: when its suite cannot pass there, add it to the exclusions with the tests that fail and why, and take a package out of the list once its suite passes.

Vitest 4 needs the patch in `patches/vitest@4.1.10.patch`, applied through `patchedDependencies` in the root `package.json`, to run on Bun. Bun 1.4 answers `true` to `"__esModule" in ns` for every ES module namespace object, and Vitest's interop took that to mean a transpiled CommonJS module, swapping in the namespace of the module's default export: `import { z } from 'zod'`, whose default export is a namespace, was `undefined`. The patch tests `ns.__esModule` instead, as Vitest 5 does; drop it when the workspace moves to Vitest 5 or Bun fixes the operator. A dependency whose ESM entry default-imports its own CommonJS build (`import m from './index.js'`, as officeparser does) has the same problem outside Vitest: Bun gives that build's `exports.default` rather than `module.exports`, so load it with `createRequire(import.meta.url)` instead.

Bun's own test runner (`bun test`) is not used: it runs a small package's plain suite in milliseconds rather than Vitest's second, but it has no jsdom environment, implements a different mock and timer API, and ignores the packages' Vitest configuration, so the workspace would carry two test dialects. The database dialect suites also run on Bun: `NOCOBASE_TEST_RUNTIME=bun bun --bun run test:integration` in `packages/libs/db-<dialect>`, which `.github/workflows/v3-bun-db-integration.yml` runs for all five.

## Passwords on Bun

On Bun, `@nocobase/app-plugin-authentication` hashes new passwords with argon2id through `Bun.password` (64 MiB, two passes) instead of Better Auth's scrypt; `APP_PASSWORD_HASH=scrypt` keeps scrypt, and on Node.js scrypt stays the default. A stored hash is verified by its own format, so scrypt hashes, including the ones seeds write with Better Auth's `hashPassword`, keep working, and an argon2id hash written on Bun verifies on Node.js 24.7 or newer through `crypto.argon2` (`APP_PASSWORD_HASH=argon2id` hashes with it there too). An older Node.js cannot verify argon2id hashes: switch a database whose users signed up on Bun to such a Node.js only with `APP_PASSWORD_HASH=scrypt` from the start. A password is NFKC-normalized before either algorithm, as Better Auth's scrypt does. `emailAndPassword.password` in the application's auth configuration still replaces both. The code is in `packages/plugins/app-plugin-authentication/server/password-hashing.ts`.

## Node.js APIs Bun Does Not Implement

Bun 1.4 does not implement `module.registerHooks` or `module.findPackageJSON`. Code that runs on both runtimes reaches them through the module namespace and treats them as optional, as `packages/app/agent-runner/bin/source-hooks.js` and `packages/libs/db-testkit/src/collection-cache-contract.ts` do. The `.js`-to-`.ts` resolve hook those entries install is unnecessary on Bun, which maps the extension itself. Check any new `node:module`, `node:vm` or loader API against Bun before depending on it at runtime.
