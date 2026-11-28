# Bun Runtime

Read this before running the repository or an application with Bun, changing `scripts/sync-bun-workspace.mjs`, `scripts/smoke-bun-runtime.mjs` or `.github/workflows/v3-bun-runtime.yml`, or using a Node.js API that Bun may not implement.

## Status

The repository runs on both Node.js 24+ and Bun 1.4+. Node.js remains the reference runtime: the Quality checks, the test suites and deployments run on it. Bun is supported for installing the workspace, the CLI (`nocobase config`, `db`, `dev`, `build`, `start`) and the application server, and `.github/workflows/v3-bun-runtime.yml` keeps that working. pnpm remains the package manager of record: `pnpm-workspace.yaml` and `pnpm-lock.yaml` are the only sources of truth, and the build of a deployment `dist/` still installs with pnpm.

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

## Running

From an application directory, `bun --bun nocobase <command>` runs the CLI and `bun server/standalone.ts` starts the server from its sources. Keep `--bun`: the CLI's bin starts with `#!/usr/bin/env node`, so `bun nocobase` without it runs the CLI on the `node` on `PATH`, which is Node.js whenever one is installed; with it, Bun runs the CLI and every process it starts, so `bun --bun run dev` runs Vite and the API server on Bun too. `bun scripts/smoke-bun-runtime.mjs` (`bun run bun:smoke`) configures the default template for SQLite, starts it on Bun and checks health, sign-in, an authenticated API read and the realtime WebSocket, then restores the template.

Running the Vitest suites on the Bun runtime (`bun --bun vitest`) is not supported: inside Vitest on Bun, `import { z } from 'zod'` resolves to `undefined`, while the same import works when Bun runs the code directly. Run the tests on Node.js.

## Node.js APIs Bun Does Not Implement

Bun 1.4 does not implement `module.registerHooks` or `module.findPackageJSON`. Code that runs on both runtimes reaches them through the module namespace and treats them as optional, as `packages/app/agent-runner/bin/source-hooks.js` and `packages/libs/db-testkit/src/collection-cache-contract.ts` do. The `.js`-to-`.ts` resolve hook those entries install is unnecessary on Bun, which maps the extension itself. Check any new `node:module`, `node:vm` or loader API against Bun before depending on it at runtime.
