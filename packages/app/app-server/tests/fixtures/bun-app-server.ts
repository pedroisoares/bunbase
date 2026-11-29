// Runs on Bun, started by tests/bun-server.test.ts: an upstream server, and an application served by the Bun adapter
// that proxies `/upstream/*` to it. Prints one JSON line with both ports once listening, and `app closed` when the
// application's close runs during shutdown.
import {
  BunServerProxy,
  startBunAppServer,
  type BunAppServerHandle,
} from '../../src/bun/index.js';
import type { ClosableNodeAppServer } from '../../src/node/index.js';

interface BunUpstream {
  readonly port: number;
  stop(force?: boolean): Promise<void>;
}

const bun = (
  globalThis as unknown as {
    Bun: {
      serve(options: unknown): BunUpstream;
      sleep(ms: number): Promise<void>;
    };
  }
).Bun;

const upstream = bun.serve({
  hostname: '127.0.0.1',
  port: 0,
  fetch: (
    request: Request,
    server: {
      upgrade(request: Request, options: unknown): boolean;
    },
  ): Response | undefined => {
    const url = new URL(request.url);
    if (request.headers.get('upgrade')?.toLowerCase() === 'websocket') {
      const protocol = request.headers
        .get('sec-websocket-protocol')
        ?.split(',')
        .map((value) => value.trim())
        .find((value) => value === 'relay');
      const upgraded = server.upgrade(request, {
        headers: protocol ? { 'sec-websocket-protocol': protocol } : {},
        data: { host: request.headers.get('host') },
      });
      return upgraded ? undefined : new Response(null, { status: 400 });
    }
    return Response.json({
      path: url.pathname,
      host: request.headers.get('host'),
      forwardedHost: request.headers.get('x-forwarded-host'),
    });
  },
  websocket: {
    open: (ws: { send(data: string): void; data: { host: string } }) =>
      ws.send(`upstream-open:${ws.data.host}`),
    message: (ws: { send(data: string): void }, message: string) =>
      ws.send(`upstream:${message}`),
  },
});

const controller = new AbortController();
const encoder = new TextEncoder();

const app: ClosableNodeAppServer = {
  signal: controller.signal,
  proxy: new BunServerProxy({
    match: (pathname) => pathname.startsWith('/upstream/'),
    target: () => new URL(`http://127.0.0.1:${upstream.port}`),
  }),
  close: async (): Promise<void> => {
    controller.abort();
    await upstream.stop(true);
    console.log('app closed');
  },
  fetch: async (request) => {
    const url = new URL(request.url);
    if (url.pathname === '/slow') {
      await bun.sleep(Number(url.searchParams.get('ms') ?? 1500));
      return new Response('slow done');
    }
    if (url.pathname === '/stream') {
      let sent = 0;
      return new Response(
        new ReadableStream<Uint8Array>({
          async pull(stream): Promise<void> {
            await bun.sleep(400);
            stream.enqueue(encoder.encode(`chunk${sent}\n`));
            sent += 1;
            if (sent === 8) stream.close();
          },
        }),
        { headers: { 'content-type': 'text/plain', connection: 'keep-alive' } },
      );
    }
    if (url.pathname === '/upload') {
      let bytes = 0;
      for await (const chunk of request.body ?? []) bytes += chunk.byteLength;
      return Response.json({ bytes });
    }
    return Response.json({
      path: url.pathname,
      host: request.headers.get('host'),
    });
  },
  websocket: (request) => {
    const url = new URL(request.url);
    if (url.pathname === '/denied')
      return new Response('no', {
        status: 403,
        headers: { 'x-denied': 'yes' },
      });
    if (url.pathname !== '/ws') return null;
    return {
      maxMessageBytes: 16,
      onOpen: (_event, ws) => ws.send(`open:${ws.protocol ?? ''}`),
      onMessage: (event, ws) => {
        if (typeof event.data === 'string') ws.send(`echo:${event.data}`);
        else ws.send(`binary:${event.data.byteLength}`);
      },
    };
  },
};

const handle: BunAppServerHandle = await startBunAppServer(app, {
  hostname: '127.0.0.1',
  port: 0,
  // Short enough that a test proves a slow handler or a long stream is not cut by it.
  idleTimeoutSeconds: 1,
  httpDrainTimeoutMs: Number(process.env.TEST_DRAIN_MS ?? 5_000),
  forceExitTimeoutMs: 15_000,
  onListen: (info) =>
    console.log(
      JSON.stringify({ port: info.port, upstreamPort: upstream.port }),
    ),
});
void handle.closed.then(() => console.log('listener stopped'));
