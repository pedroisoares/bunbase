# Bun Runtime

Read this before running the repository or an application with Bun, changing `packages/app/app-server/src/bun/`, `packages/app/app-cli/src/tools/scripts/dev/server-watch.mjs`, the app-host supervisor's drivers, `scripts/sync-bun-workspace.mjs`, `scripts/smoke-bun-runtime.mjs`, `.github/workflows/v3-bun-runtime.yml` or `.github/workflows/v3-bun-db-integration.yml`, or using a Node.js API that Bun may not implement.

## Status

The repository runs on both Node.js 24+ and Bun 1.4+. Node.js remains the reference runtime: the Quality checks and the test suites run on it. Bun is supported for installing the workspace, the CLI (`nocobase config`, `db`, `dev`, `build`, `start`), the development tools, which run on Bun without tsx, the application server, where a standalone server listens with `Bun.serve`, and production deployments (Docker image, pm2, a `dist/` built for Bun). `.github/workflows/v3-bun-runtime.yml` keeps that working, and `.github/workflows/v3-bun-db-integration.yml` runs every dialect's integration suite on Bun. pnpm remains the package manager of record: `pnpm-workspace.yaml` and `pnpm-lock.yaml` are the only sources of truth, and the build of a deployment `dist/` still installs with pnpm.

## Installing with Bun

Bun has no reader for `pnpm-workspace.yaml`. It takes `workspaces.packages`, `workspaces.catalog`, `overrides` and `trustedDependencies` from the root `package.json`, so `scripts/sync-bun-workspace.mjs` mirrors them there, and `pnpm deps:check` fails when they drift. After changing `packages`, `catalog`, `overrides` or `allowBuilds` in `pnpm-workspace.yaml`, run `bun run bun:workspace` (or `node scripts/sync-bun-workspace.mjs` once dependencies are installed) and commit the result. `allowBuilds: true` becomes a `trustedDependencies` entry; a `false` entry is left out, which Bun treats as untrusted, so the same install scripts run under both package managers. pnpm ignores all four fields.

`bun.lock` is not committed. Without one, `bun install` migrates `pnpm-lock.yaml`, so both package managers install the same versions. Delete a local `bun.lock` after `pnpm-lock.yaml` changes. The root `overrides` keys use pnpm's selector syntax (`name@range`, `parent>child`), which npm rejects: do not run `npm` or `npx` from the repository root.

Install and package scripts call `node` by name, and the CLI refuses a Node.js older than 24. If the `node` on `PATH` is older, or absent, put Bun first under that name, as the workflow does:

```bash
mkdir -p ~/.bun-node && ln -sf "$(command -v bun)" ~/.bun-node/node
export PATH="$HOME/.bun-node:$PATH"
bun install
```

Bun then reports itself as a Node.js 24+ compatible version. Its `node` name does not accept `node -v` or `node --version`; use `node -p process.version`.

## Building the Workspace

`pnpm -r build` (the root `pnpm build`) builds at most four packages at a time. `bun run --filter '*' build` has no such limit and starts every package's `tsc` at once, which exhausts the memory of a 16 GB machine; build the workspace with pnpm, or build one package with `bun run --filter <package> build`.

## Running

From an application directory, `bun --bun nocobase <command>` runs the CLI and `bun server/standalone.ts` starts the server from its sources. Keep `--bun`: the CLI's bin starts with `#!/usr/bin/env node`, so `bun nocobase` without it runs the CLI on the `node` on `PATH`, which is Node.js whenever one is installed; with it, Bun runs the CLI and every process it starts, so `bun --bun run dev` runs Vite and the API server on Bun too. `bun scripts/smoke-bun-runtime.mjs` (`bun run bun:smoke`) configures the default template for SQLite, starts it on Bun and checks health, sign-in, an authenticated API read and the realtime WebSocket, then restores the template.

## Development on Bun

Bun loads TypeScript itself, so nothing that runs on Bun loads tsx. `nocobase dev` drops `--import tsx` from its processes, the CLI imports an application's `cli/` sources without registering tsx, and the server starts as `bun --tsconfig-override=tsconfig.server.json server/standalone.ts` instead of under `tsx watch`; Vite still starts from its own bin.

The development server is not run with `bun --watch`. Bun's watch mode restarts the process as soon as its SIGTERM handlers have been called, without waiting for the shutdown they start, which skips closing the database and releasing the migration lock. On Bun the dev script restarts the server itself (`server-watch.mjs`): it watches `server/`, `database/`, `cli/`, `shared/`, `tsconfig.server.json`, `tsconfig.json` and the plugin and workspace patterns it passes tsx as `--include`, ignoring `node_modules`; after 150 ms without further changes it sends SIGTERM, waits up to five seconds as `tsx watch` does, kills the server if it is still running, and starts it again. Enter restarts it, as under tsx, and so do the configuration and dependency watchers. A server that exits on its own leaves the dev run up and starts again on the next change. tsx follows the files the server imports, so a source outside those directories that the server imports restarts it under tsx but not on Bun; keep server code in them. A `NOCOBASE_STRICT_STARTUP=true` run is not watched on either runtime.

- **app-host.** `driver: 'auto'` on sources selects `bun` on Bun, which runs the source CLI with the Bun running the supervisor; a managed Host talks to it over the same IPC. A standalone Host on the `bun` driver restarts with `bun --watch`, which does not wait for its shutdown either. `driver: 'bun'` on Node.js is an error; `releases.host.driver` and `releases.docker.driver` accept it.
- **agent-runner.** The daemon, its workers and the npm launcher start with `process.execPath` and the runner's own flags, so a runner started with Bun runs them all on Bun, and its `--import` of `bin/source-hooks.js` installs nothing there. The `node` an agent gets with `agent-tools runner` is then Bun; `config set agent-tools system` leaves the machine's Node.js on `PATH`.
- **Repository scripts.** `package.json` keeps `node ./scripts/*.mjs`, because Node.js is the reference and pnpm the package manager; `bun --bun run <script>` runs them on Bun, and the Bun runtime workflow runs the check scripts that way. `i18n:check`, `test:db` and `openapi:check` import TypeScript through tsx only on Node.js. `scripts:test` uses `node:test`, which `bun test` runs only in part, so run it on Node.js. The database packages' `test:integration` keeps `node --import tsx`; Bun runs it as `.github/workflows/v3-bun-db-integration.yml` does.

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

## Production on Bun

- **Build.** `pnpm build --target <platform> --runtime bun` (or `nocobase build`, `nocobase dist retarget`) fetches native binaries for the Node.js line Bun presents (Node 26, ABI 147 for Bun 1.4) and records `runtime: bun` in `dist/package.json`'s `nocobase.buildTarget`. A `--target current` build takes the runtime running it, so a build run on Bun records Bun with its `bunVersion`. Bun loads Node-API addons, which is what better-sqlite3, sqlite-vec and the other drivers ship; an addon built against V8's own API may not load.
- **Docker.** The templates' `Dockerfile` takes `--build-arg RUNTIME=bun`. The build stage still runs on Node.js with pnpm and builds with `--runtime bun`; the runtime stage is Debian bookworm with the Bun binary copied from `oven/bun:${BUN_VERSION}-slim`, whose own image is Debian trixie, so the database client tools stay identical to the Node.js image's. `node` is Bun in that image, for the health check. A prebuilt `dist/` must have been built with `--runtime bun`.
- **pm2.** The templates' `ecosystem.config.js` runs the server with `bun` when `dist/package.json` records `runtime: bun`, or when `APP_PM2_RUNTIME=bun`.

## Tests on Bun

Running the Vitest suites on the Bun runtime (`bun --bun vitest`) is not supported in general: inside Vitest on Bun, `import { z } from 'zod'` resolves to `undefined`, while the same import works when Bun runs the code directly. Run the tests on Node.js. The database dialect suites are the exception, because they do not import zod: `NOCOBASE_TEST_RUNTIME=bun bun --bun run test:integration` in `packages/libs/db-<dialect>` runs a suite with Vitest, the ORM and the driver on Bun, and `.github/workflows/v3-bun-db-integration.yml` runs all five that way.

## Node.js APIs Bun Does Not Implement

Bun 1.4 does not implement `module.registerHooks` or `module.findPackageJSON`. Code that runs on both runtimes reaches them through the module namespace and treats them as optional, as `packages/app/agent-runner/bin/source-hooks.js` and `packages/libs/db-testkit/src/collection-cache-contract.ts` do. The `.js`-to-`.ts` resolve hook those entries install is unnecessary on Bun, which maps the extension itself. Check any new `node:module`, `node:vm` or loader API against Bun before depending on it at runtime.
