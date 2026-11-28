// Starts an application template on the Bun runtime from its sources and checks that it serves requests: health,
// email sign-in, an authenticated API read and a realtime WebSocket connection.
//
// Usage (under Bun, after `bun install`):
//   bun scripts/smoke-bun-runtime.mjs [--app packages/templates/app-template-default] [--port 13000]
//
// The application must not have a config.yml yet: this writes one for SQLite with `nocobase config init`, applies its
// migrations and seeds, and afterwards removes the configuration and the database and restores package.json and
// pnpm-lock.yaml, which `config init` edits to declare and install the dialect's driver, unless --keep is given.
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
const origin = `http://127.0.0.1:${port}`;
const generated = [
  'config.yml',
  'database.sqlite',
  'database.sqlite-wal',
  'database.sqlite-shm',
];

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
  const result = spawnSync(process.execPath, ['nocobase', ...args], {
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

const manifestPath = path.join(appDir, 'package.json');
const manifest = readFileSync(manifestPath, 'utf8');
// `config init` installs the driver it declares, which rewrites the repository lockfile too.
const lockfilePath = path.join(ROOT, 'pnpm-lock.yaml');
const lockfile = readFileSync(lockfilePath, 'utf8');

let server;
try {
  step(`Configure ${path.relative(ROOT, appDir)} for SQLite`);
  nocobase('config', 'init', '--dialect', 'sqlite');
  const config = readFileSync(path.join(appDir, 'config.yml'), 'utf8');
  const email = /email:\s*(\S+)/u.exec(config)?.[1];
  const password = /password:\s*(\S+)/u.exec(config)?.[1];
  if (!email || !password)
    throw new Error('config.yml names no initial administrator.');
  nocobase('config', 'check');

  step('Apply migrations and seeds');
  nocobase('db', 'apply');

  step(
    `Start the server on Bun ${process.versions.bun} from server/standalone.ts`,
  );
  server = spawn(process.execPath, ['server/standalone.ts'], {
    cwd: appDir,
    env: { ...process.env, APP_SERVER_PORT: String(port) },
    stdio: ['ignore', 'inherit', 'inherit'],
  });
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

  console.log('\nBun runtime smoke test passed.');
} catch (error) {
  console.error(`\nBun runtime smoke test failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  if (server && server.exitCode === null) {
    server.kill('SIGTERM');
    await new Promise((resolve) => {
      const timer = setTimeout(() => {
        server.kill('SIGKILL');
        resolve();
      }, 10_000);
      server.once('exit', () => {
        clearTimeout(timer);
        resolve();
      });
    });
  }
  if (!keep) {
    writeFileSync(manifestPath, manifest);
    writeFileSync(lockfilePath, lockfile);
    for (const file of generated)
      rmSync(path.join(appDir, file), { force: true });
  }
}
