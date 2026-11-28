import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { once } from 'node:events';
import { connect } from 'node:net';
import path from 'node:path';
import { createInterface } from 'node:readline';

import { afterEach, describe, expect, it } from 'vitest';

import { resolveStandaloneServerAdapter } from '../src/bun/adapter.js';

// The Bun adapter runs only on Bun, and the suites run on Node.js (see .agents/rules/bun-runtime.md), so these tests
// start tests/fixtures/bun-app-server.ts in a Bun process and talk to it over the network. Without a `bun` on PATH
// they are skipped; the Bun runtime workflow installs one and runs them.
const bunBinary = process.env.BUN_BINARY ?? 'bun';
const hasBun =
  spawnSync(bunBinary, ['--version'], { stdio: 'ignore' }).status === 0;
const fixture = path.join(import.meta.dirname, 'fixtures/bun-app-server.ts');

interface RunningFixture {
  readonly child: ChildProcess;
  readonly url: string;
  readonly lines: string[];
  readonly exited: Promise<number | null>;
}

const running: RunningFixture[] = [];

afterEach(() => {
  for (const { child } of running.splice(0)) {
    if (child.exitCode === null) child.kill('SIGKILL');
  }
});

async function startFixture(
  env: Record<string, string> = {},
): Promise<RunningFixture> {
  const child = spawn(bunBinary, [fixture], {
    env: { ...process.env, ...env },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const lines: string[] = [];
  const exited = once(child, 'exit').then(([code]) => code as number | null);
  const reader = createInterface({ input: child.stdout! });
  const first = new Promise<string>((resolve, reject) => {
    reader.on('line', (line) => {
      if (!lines.length) resolve(line);
      lines.push(line);
    });
    void exited.then(() => reject(new Error('The Bun fixture exited.')));
  });
  const { port } = JSON.parse(await first) as { port: number };
  const started = { child, url: `http://127.0.0.1:${port}`, lines, exited };
  running.push(started);
  return started;
}

function openWebSocket(url: string, protocols?: string[]): WebSocket {
  return new WebSocket(url.replace(/^http/u, 'ws'), protocols);
}

function nextMessage(ws: WebSocket): Promise<string> {
  return new Promise((resolve, reject) => {
    ws.addEventListener('message', (event) => resolve(String(event.data)), {
      once: true,
    });
    ws.addEventListener('close', () => reject(new Error('closed')), {
      once: true,
    });
  });
}

/** Sends a WebSocket handshake by hand, since fetch refuses upgrade headers, and reads the response head. */
async function rawUpgrade(
  url: string,
  pathname: string,
): Promise<{ status: number; headers: Headers }> {
  const { hostname, port } = new URL(url);
  const socket = connect(Number(port), hostname);
  socket.write(
    [
      `GET ${pathname} HTTP/1.1`,
      `Host: ${hostname}:${port}`,
      'Connection: Upgrade',
      'Upgrade: websocket',
      'Sec-WebSocket-Version: 13',
      'Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==',
      '',
      '',
    ].join('\r\n'),
  );
  let head = '';
  for await (const chunk of socket) {
    head += String(chunk);
    if (head.includes('\r\n\r\n')) break;
  }
  socket.destroy();
  const [statusLine = '', ...headerLines] = head
    .split('\r\n\r\n')[0]!
    .split('\r\n');
  const headers = new Headers();
  for (const line of headerLines) {
    const separator = line.indexOf(':');
    headers.append(line.slice(0, separator), line.slice(separator + 1).trim());
  }
  return { status: Number(statusLine.split(' ')[1]), headers };
}

function closed(ws: WebSocket): Promise<{ code: number; reason: string }> {
  return new Promise((resolve) => {
    ws.addEventListener(
      'close',
      (event) => resolve({ code: event.code, reason: event.reason }),
      { once: true },
    );
  });
}

describe('resolveStandaloneServerAdapter', () => {
  it('listens with Bun.serve on Bun unless APP_SERVER_ADAPTER asks for node', () => {
    expect(resolveStandaloneServerAdapter({}, true)).toBe('bun');
    expect(resolveStandaloneServerAdapter({}, false)).toBe('node');
    expect(
      resolveStandaloneServerAdapter({ APP_SERVER_ADAPTER: 'node' }, true),
    ).toBe('node');
    expect(
      resolveStandaloneServerAdapter({ APP_SERVER_ADAPTER: ' Bun ' }, true),
    ).toBe('bun');
  });

  it('refuses bun on Node.js and an unknown adapter', () => {
    expect(() =>
      resolveStandaloneServerAdapter({ APP_SERVER_ADAPTER: 'bun' }, false),
    ).toThrow(/needs the Bun runtime/u);
    expect(() =>
      resolveStandaloneServerAdapter({ APP_SERVER_ADAPTER: 'deno' }, true),
    ).toThrow(/must be node or bun/u);
  });
});

describe.skipIf(!hasBun)('Bun app server', { timeout: 30_000 }, () => {
  it('serves requests, long handlers, streams and large uploads', async () => {
    const { url } = await startFixture();

    const plain = await fetch(`${url}/healthz`);
    expect(plain.status).toBe(200);
    expect(await plain.json()).toMatchObject({ path: '/healthz' });

    // The fixture's idle timeout is one second: neither a handler nor a stream that outlasts it is cut off.
    const slow = await fetch(`${url}/slow?ms=2500`);
    expect(await slow.text()).toBe('slow done');

    const stream = await fetch(`${url}/stream`);
    expect(stream.headers.get('connection')).not.toBe('keep-alive');
    expect((await stream.text()).trim().split('\n')).toHaveLength(8);

    // Above Bun's 128 MB default request body limit.
    const upload = await fetch(`${url}/upload`, {
      method: 'POST',
      body: new Uint8Array(150 * 1024 * 1024),
    });
    expect(await upload.json()).toEqual({ bytes: 150 * 1024 * 1024 });
  });

  it('bridges application WebSockets with their subprotocol and message limit', async () => {
    const { url } = await startFixture();
    const ws = openWebSocket(`${url}/ws`, ['chat', 'other']);
    const opened = nextMessage(ws);
    expect(await opened).toBe('open:chat');
    expect(ws.protocol).toBe('chat');

    const echo = nextMessage(ws);
    ws.send('hi');
    expect(await echo).toBe('echo:hi');

    const binary = nextMessage(ws);
    ws.send(new Uint8Array(4));
    expect(await binary).toBe('binary:4');

    const close = closed(ws);
    ws.send('x'.repeat(40));
    expect((await close).code).toBe(1009);
  });

  it('answers a refused upgrade with the application status and no WebSocket', async () => {
    const { url } = await startFixture();
    const refused = await rawUpgrade(url, '/denied');
    expect(refused.status).toBe(403);
    expect(refused.headers.get('x-denied')).toBe('yes');

    expect((await rawUpgrade(url, '/nowhere')).status).toBe(404);
  });

  it('proxies HTTP and WebSockets with the public host preserved', async () => {
    const { url } = await startFixture();
    const host = new URL(url).host;

    const response = await fetch(`${url}/upstream/hello`);
    expect(await response.json()).toEqual({
      path: '/upstream/hello',
      host,
      forwardedHost: host,
    });

    const ws = openWebSocket(`${url}/upstream/socket`, ['relay']);
    expect(await nextMessage(ws)).toBe(`upstream-open:${host}`);
    expect(ws.protocol).toBe('relay');
    const relayed = nextMessage(ws);
    ws.send('ping');
    expect(await relayed).toBe('upstream:ping');
    ws.close();
  });

  it('drains in-flight requests on SIGTERM after closing WebSockets, then closes the application', async () => {
    const { child, url, lines, exited } = await startFixture();
    const app = openWebSocket(`${url}/ws`);
    await nextMessage(app);
    const relay = openWebSocket(`${url}/upstream/socket`);
    await nextMessage(relay);
    const appClosed = closed(app);
    const relayClosed = closed(relay);

    const slow = fetch(`${url}/slow?ms=1500`).then((r) => r.text());
    await new Promise((resolve) => setTimeout(resolve, 200));
    child.kill('SIGTERM');

    expect(await appClosed).toEqual({
      code: 1001,
      reason: 'server shutting down',
    });
    expect((await relayClosed).code).toBe(1001);
    expect(await slow).toBe('slow done');
    expect(await exited).toBe(0);
    expect(lines.slice(1)).toEqual(['listener stopped', 'app closed']);
  });

  it('closes requests the drain period leaves and still closes the application', async () => {
    const { child, url, lines, exited } = await startFixture({
      TEST_DRAIN_MS: '300',
    });
    const slow = fetch(`${url}/slow?ms=5000`).then(
      () => 'completed',
      () => 'cut',
    );
    await new Promise((resolve) => setTimeout(resolve, 200));
    child.kill('SIGTERM');

    expect(await slow).toBe('cut');
    expect(await exited).toBe(0);
    expect(lines).toContain('app closed');
  });
});
