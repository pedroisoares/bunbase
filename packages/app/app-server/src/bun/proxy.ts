import { NodeServerProxy } from '../node/proxy.js';
import { forwardedHeaders, retryHeaders } from '../node/proxy-headers.js';
import type {
  BunServer,
  BunServerWebSocket,
  BunWebSocketClientOptions,
} from './types.js';
import type { BunWebSocketSession } from './websocket.js';

/** How long the upstream may take to accept a WebSocket handshake, as on Node. */
const UPSTREAM_HANDSHAKE_TIMEOUT_MS = 30_000;

/** Handshake headers the WebSocket client writes itself; forwarding the downstream's would corrupt the handshake. */
const HANDSHAKE_HEADERS: readonly string[] = [
  'sec-websocket-key',
  'sec-websocket-version',
  'sec-websocket-extensions',
  'sec-websocket-protocol',
];

type BunWebSocketClientConstructor = new (
  url: string | URL,
  options?: BunWebSocketClientOptions,
) => WebSocket;

/**
 * A standalone listener's proxy on Bun. HTTP requests go through {@link NodeServerProxy}, whose `node:http` client
 * Bun implements with the agent semantics the proxy relies on. A WebSocket upgrade cannot: Bun.serve hands the
 * application a `Request`, not a socket to tunnel, so the proxy opens the upstream WebSocket itself, accepts the
 * downstream one with the subprotocol the upstream chose, and relays messages and closes between the two.
 *
 * Unlike the byte tunnel on Node, extensions are negotiated separately on each side and an upstream that refuses the
 * handshake is reported as 503 rather than with its own status, which Bun's WebSocket client does not expose.
 */
export class BunServerProxy extends NodeServerProxy {
  private readonly relays = new Set<BunProxyWebSocketSession>();

  public async upgradeWebSocket(
    request: Request,
    server: BunServer<BunWebSocketSession>,
  ): Promise<Response | undefined> {
    if (this.closed || this.upgradesClosed) return unavailable();

    let target: URL | null;
    try {
      target = await this.resolveTarget(request);
    } catch {
      return unavailable();
    }
    if (!target || this.closed || this.upgradesClosed) return unavailable();

    target.protocol = target.protocol === 'https:' ? 'wss:' : 'ws:';
    const headers = forwardedHeaders(request);
    for (const name of HANDSHAKE_HEADERS) headers.delete(name);
    const protocols = (request.headers.get('sec-websocket-protocol') ?? '')
      .split(',')
      .map((protocol) => protocol.trim())
      .filter(Boolean);

    const WebSocketClient =
      globalThis.WebSocket as unknown as BunWebSocketClientConstructor;
    let upstream: WebSocket;
    try {
      upstream = new WebSocketClient(target, {
        headers: Object.fromEntries(headers),
        protocols,
      });
    } catch {
      return unavailable();
    }
    upstream.binaryType = 'arraybuffer';

    const session = new BunProxyWebSocketSession(upstream, (closed) =>
      this.relays.delete(closed),
    );
    const opened = await session.waitForUpstream(
      UPSTREAM_HANDSHAKE_TIMEOUT_MS,
      request.signal,
    );
    if (!opened || this.closed || this.upgradesClosed) {
      session.shutdown();
      return unavailable();
    }

    const responseHeaders = new Headers();
    if (upstream.protocol)
      responseHeaders.set('sec-websocket-protocol', upstream.protocol);
    if (!server.upgrade(request, { headers: responseHeaders, data: session })) {
      session.shutdown();
      return new Response(null, { status: 400 });
    }
    this.relays.add(session);
    return undefined;
  }

  /** Stop relayed connections before draining HTTP, as on Node; Bun's graceful stop would otherwise wait for them. */
  public override closeWebSockets(): void {
    super.closeWebSockets();
    for (const relay of this.relays) relay.shutdown();
    this.relays.clear();
  }
}

class BunProxyWebSocketSession implements BunWebSocketSession {
  private downstream: BunServerWebSocket<BunWebSocketSession> | undefined;
  /** Upstream messages that arrive between the upstream opening and the downstream connection opening. */
  private readonly pending: (string | ArrayBuffer)[] = [];
  private finished = false;

  public constructor(
    private readonly upstream: WebSocket,
    private readonly onClosed: (session: BunProxyWebSocketSession) => void,
  ) {
    upstream.addEventListener('message', (event) => {
      const data = event.data as string | ArrayBuffer;
      if (this.downstream) this.downstream.send(data);
      else this.pending.push(data);
    });
    upstream.addEventListener('close', (event) => {
      if (this.downstream)
        forwardClose(this.downstream, event.code, event.reason);
      this.finish();
    });
  }

  public waitForUpstream(
    timeoutMs: number,
    signal: AbortSignal,
  ): Promise<boolean> {
    return new Promise<boolean>((resolve) => {
      const settle = (opened: boolean): void => {
        clearTimeout(timer);
        signal.removeEventListener('abort', onAbort);
        resolve(opened);
      };
      const onAbort = (): void => settle(false);
      const timer = setTimeout(() => settle(false), timeoutMs);
      timer.unref?.();
      signal.addEventListener('abort', onAbort, { once: true });
      this.upstream.addEventListener('open', () => settle(true), {
        once: true,
      });
      this.upstream.addEventListener('error', () => settle(false), {
        once: true,
      });
      this.upstream.addEventListener('close', () => settle(false), {
        once: true,
      });
    });
  }

  public open(ws: BunServerWebSocket<BunWebSocketSession>): void {
    if (this.finished) {
      ws.close(1001, 'upstream closed');
      return;
    }
    this.downstream = ws;
    for (const data of this.pending.splice(0)) ws.send(data);
  }

  public message(
    _ws: BunServerWebSocket<BunWebSocketSession>,
    message: string | Buffer,
  ): void {
    if (this.upstream.readyState !== WebSocket.OPEN) return;
    // A copy into a fresh ArrayBuffer: a Buffer's own backing store may be a SharedArrayBuffer in the types, which
    // the DOM WebSocket's send does not accept.
    this.upstream.send(
      typeof message === 'string' ? message : new Uint8Array(message),
    );
  }

  public close(
    _ws: BunServerWebSocket<BunWebSocketSession>,
    code: number,
    reason: string,
  ): void {
    this.downstream = undefined;
    if (this.upstream.readyState === WebSocket.OPEN) {
      forwardClose(this.upstream, code, reason);
    }
    this.finish();
  }

  public shutdown(): void {
    this.downstream?.close(1001, 'server shutting down');
    if (
      this.upstream.readyState === WebSocket.OPEN ||
      this.upstream.readyState === WebSocket.CONNECTING
    ) {
      this.upstream.close(1001, 'server shutting down');
    }
    this.finish();
  }

  private finish(): void {
    if (this.finished) return;
    this.finished = true;
    this.onClosed(this);
  }
}

/**
 * Passes a close on to the other side. 1005, 1006 and 1015 describe a close that carried no code, or no close frame at
 * all, and may not be sent, so those become a plain close.
 */
function forwardClose(
  target: { close(code?: number, reason?: string): void },
  code: number,
  reason: string,
): void {
  const sendable =
    code === 1000 ||
    (code >= 1001 && code <= 1014 && code !== 1005 && code !== 1006) ||
    (code >= 3000 && code <= 4999);
  if (sendable) target.close(code, reason);
  else target.close();
}

function unavailable(): Response {
  return new Response(null, { status: 503, headers: retryHeaders() });
}
