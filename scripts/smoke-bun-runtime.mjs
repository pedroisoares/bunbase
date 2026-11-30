// Starts an application template on the Bun runtime from its sources and checks that it serves requests: health,
// email sign-in, an authenticated API read and a realtime WebSocket connection, then that it shuts down cleanly on
// SIGTERM.
//
// --dev runs `nocobase dev` instead, which on Bun starts the server without tsx under the dev script's own watcher, and
// also checks that a change to a server source restarts the server, which then answers again.
//
// Usage (under Bun, after `bun install`):
//   bun scripts/smoke-bun-runtime.mjs [--app packages/templates/app-template-default] [--port 13000]
//     [--dialect sqlite|postgres] [--adapter bun|node] [--dev]
//
// --adapter selects the HTTP server through APP_SERVER_ADAPTER: bun (Bun.serve, the default on Bun) or node
// (@hono/node-server on Bun's node:http). --dialect postgres connects to an empty database named by SMOKE_PG_HOST,
// SMOKE_PG_PORT, SMOKE_PG_DATABASE, SMOKE_PG_USER and SMOKE_PG_PASSWORD (default 127.0.0.1:5432, nocobase for the
// rest).
//
// The application must not have a config.yml yet: this writes one with `nocobase config init`, applies its
// migrations and seeds, and afterwards removes the configuration and the database and restores package.json and
// bun.lock, which `config init` edits when the dialect's driver is not yet a runtime dependency (the Default template
// already declares SQLite as one), unless --keep is given.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function option(name, fallback) {
  const index = process.argv.indexOf(`--${name}`);
  return index === -1 ? fallback : process.argv[index + 1];
}

const appDir = path.resolve(
  ROOT,
  option('app', 'packages/templates/app-template-default'),
);
const port = Number(option('port', '13000'));
const keep = process.argv.includes('--keep');
const dialect = option('dialect', 'sqlite');
const adapter = option('adapter', 'bun');
const dev = process.argv.includes('--dev');
// The source the --dev check touches to restart the server; restored afterwards.
const touchedSourcePath = path.join(appDir, 'server/app.ts');
const touchedSource = readFileSync(touchedSourcePath, 'utf8');
const origin = `http://127.0.0.1:${port}`;
const generated = [
  'config.yml',
  'database.sqlite',
  'database.sqlite-wal',
  'database.sqlite-shm',
];

if (!['sqlite', 'postgres'].includes(dialect)) {
  console.error(`--dialect must be sqlite or postgres, not ${dialect}.`);
  process.exit(1);
}
if (!['bun', 'node'].includes(adapter)) {
  console.error(`--adapter must be bun or node, not ${adapter}.`);
  process.exit(1);
}
if (!process.versions.bun) {
  console.error('Run this script with Bun: bun scripts/smoke-bun-runtime.mjs');
  process.exit(1);
}
if (existsSync(path.join(appDir, 'config.yml'))) {
  console.error(
    `${path.relative(ROOT, appDir)}/config.yml already exists; the smoke test only runs against a fresh application.`,
  );
  process.exit(1);
}

function step(title) {
  console.log(`\n> ${title}`);
}

function nocobase(...args) {
  const result = spawnSync(process.execPath, ['--bun', 'nocobase', ...args], {
    cwd: appDir,
    stdio: 'inherit',
  });
  if (result.status !== 0)
    throw new Error(`nocobase ${args.join(' ')} exited with ${result.status}`);
}

async function waitForHealth(server, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (server.exitCode !== null)
      throw new Error(
        `The server exited with ${server.exitCode} before it became healthy.`,
      );
    try {
      const response = await fetch(`${origin}/main/api/healthz`);
      if (response.ok) return await response.json();
    } catch {
      // Not listening yet.
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(
    `The server did not answer /main/api/healthz within ${timeoutMs} ms.`,
  );
}

function expect(condition, message) {
  if (!condition) throw new Error(message);
  console.log(`  ok: ${message}`);
}

function openWebSocket(cookie) {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(`ws://127.0.0.1:${port}/main/ws`, {
      headers: { origin, cookie },
    });
    const timer = setTimeout(() => {
      socket.close();
      reject(new Error('The WebSocket did not open within 10 s.'));
    }, 10_000);
    socket.onopen = () => {
      clearTimeout(timer);
      socket.close();
      resolve();
    };
    socket.onerror = (event) => {
      clearTimeout(timer);
      reject(new Error(`The WebSocket failed: ${event.message ?? 'error'}`));
    };
  });
}

/** Sends SIGTERM and resolves with the exit code, or `null` when the server had to be killed after 15 s. */
function stopServer(child) {
  if (child.exitCode !== null) return Promise.resolve(child.exitCode);
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      child.kill('SIGKILL');
      resolve(null);
    }, 15_000);
    child.once('exit', (code) => {
      clearTimeout(timer);
      resolve(code);
    });
    child.kill('SIGTERM');
  });
}

const manifestPath = path.join(appDir, 'package.json');
const manifest = readFileSync(manifestPath, 'utf8');
// `config init` installs the driver it declares, which rewrites the repository lockfile too.
const lockfilePath = path.join(ROOT, 'bun.lock');
const lockfile = readFileSync(lockfilePath, 'utf8');

let server;
try {
  step(`Configure ${path.relative(ROOT, appDir)} for ${dialect}`);
  nocobase('config', 'init', '--dialect', dialect);
  if (dialect === 'postgres') {
    const env = process.env;
    const connection = {
      host: env.SMOKE_PG_HOST ?? '127.0.0.1',
      port: env.SMOKE_PG_PORT ?? '5432',
      database: env.SMOKE_PG_DATABASE ?? 'nocobase',
      username: env.SMOKE_PG_USER ?? 'nocobase',
      password: env.SMOKE_PG_PASSWORD ?? 'nocobase',
    };
    for (const [key, value] of Object.entries(connection))
      nocobase('config', 'set', `database.connections.main.${key}=${value}`);
  }
  const config = readFileSync(path.join(appDir, 'config.yml'), 'utf8');
  const email = /email:\s*(\S+)/u.exec(config)?.[1];
  const password = /password:\s*(\S+)/u.exec(config)?.[1];
  if (!email || !password)
    throw new Error('config.yml names no initial administrator.');
  nocobase('config', 'check');

  step('Apply migrations and seeds');
  nocobase('db', 'apply');

  let output = '';
  if (dev) {
    step(
      `Start \`nocobase dev\` on Bun ${process.versions.bun} with the ${adapter} adapter`,
    );
    server = spawn(process.execPath, ['--bun', 'nocobase', 'dev'], {
      cwd: appDir,
      env: {
        ...process.env,
        APP_SERVER_PORT: String(port),
        APP_SERVER_ADAPTER: adapter,
      },
      stdio: ['ignore', 'pipe', 'inherit'],
    });
    server.stdout.on('data', (chunk) => {
      process.stdout.write(chunk);
      output += chunk.toString();
    });
  } else {
    step(
      `Start the server on Bun ${process.versions.bun} from server/standalone.ts with the ${adapter} adapter`,
    );
    server = spawn(process.execPath, ['server/standalone.ts'], {
      cwd: appDir,
      env: {
        ...process.env,
        APP_SERVER_PORT: String(port),
        APP_SERVER_ADAPTER: adapter,
      },
      stdio: ['ignore', 'inherit', 'inherit'],
    });
  }
  const started = Date.now();
  const health = await waitForHealth(server, 60_000);
  expect(health.ok === true, `healthz answered in ${Date.now() - started} ms`);

  step('Sign in and read the API');
  const signIn = await fetch(`${origin}/main/api/auth/sign-in/email`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin },
    body: JSON.stringify({ email, password }),
  });
  expect(signIn.ok, `sign-in answered ${signIn.status}`);
  const cookie = signIn.headers
    .getSetCookie()
    .map((value) => value.split(';')[0])
    .join('; ');
  expect(cookie.length > 0, 'sign-in set a session cookie');
  const users = await fetch(`${origin}/main/api/users?pageSize=1`, {
    headers: { cookie },
  });
  const body = await users.json();
  expect(
    users.ok && Array.isArray(body.data) && body.data.length === 1,
    `GET /api/users answered ${users.status} with the administrator`,
  );

  step('Open the realtime WebSocket');
  await openWebSocket(cookie);
  expect(true, 'WebSocket /main/ws opened');

  if (dev) {
    step('Restart the development server on a source change');
    const restarted = Date.now();
    writeFileSync(touchedSourcePath, `${touchedSource}\n// smoke restart\n`);
    const restartLine = 'server/app.ts changed; restarting server';
    while (!output.includes(restartLine)) {
      if (Date.now() - restarted > 30_000)
        throw new Error(`The dev script did not report "${restartLine}".`);
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
    // The previous server's shutdown has to run to its end, which closes the notification manager last; only then does
    // the next server start, so the health check that follows is answered by the restarted one.
    const closedMarker = '"event":"notification.manager.closed"';
    const restartAt = output.indexOf(restartLine);
    while (!output.slice(restartAt).includes(closedMarker)) {
      if (Date.now() - restarted > 30_000)
        throw new Error('The previous server did not finish its shutdown.');
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
    const healthAfter = await waitForHealth(server, 60_000);
    expect(
      healthAfter.ok === true && !output.includes('exited; code='),
      `the server restarted and answered in ${Date.now() - restarted} ms`,
    );
  }

  step('Shut down on SIGTERM');
  const stopped = Date.now();
  const exitCode = await stopServer(server);
  expect(
    exitCode === 0,
    `the server exited with ${exitCode} after ${Date.now() - stopped} ms`,
  );

  console.log('\nBun runtime smoke test passed.');
} catch (error) {
  console.error(`\nBun runtime smoke test failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  if (server && server.exitCode === null) await stopServer(server);
  writeFileSync(touchedSourcePath, touchedSource);
  if (!keep) {
    writeFileSync(manifestPath, manifest);
    writeFileSync(lockfilePath, lockfile);
    for (const file of generated)
      rmSync(path.join(appDir, file), { force: true });
  }
}
