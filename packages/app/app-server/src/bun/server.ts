import { withoutConnectionHeaders } from '../node/connection-headers.js';
import {
  DEFAULT_FORCE_EXIT_TIMEOUT_MS,
  DEFAULT_HTTP_DRAIN_TIMEOUT_MS,
  type ClosableNodeAppServer,
  type NodeAppServerLogger,
  type NodeShutdownOptions,
} from '../node/server.js';
import { BunServerProxy } from './proxy.js';
import { bunRuntime, type BunServer } from './types.js';
import {
  BunAppWebSocketSession,
  DEFAULT_MAX_MESSAGE_BYTES,
  selectWebSocketProtocol,
  type BunWebSocketSession,
} from './websocket.js';

/**
 * Seconds a connection may stay silent before its request has reached the application: the window for the request
 * line and headers, which Node bounds with its 60 second `headersTimeout`. Once the application has the request it
 * runs without one, as on Node, because Bun counts the idle timeout across a whole streamed response rather than
 * between writes and would cut an AI response stream that is still sending.
 */
export const DEFAULT_BUN_IDLE_TIMEOUT_SECONDS: number = 60;

export type BunAppHttpServer = BunServer<BunWebSocketSession>;

export interface BunListenInfo {
  readonly address: string;
  readonly port: number;
}

export interface StartBunAppServerOptions extends NodeShutdownOptions {
  readonly hostname: string;
  readonly port: number;
  readonly onListen?: (info: BunListenInfo) => void;
  readonly registerProcessSignals?: boolean;
  /** Seconds, at most 255, a connection may stay silent before its request reaches the application; `0` turns it off. */
  readonly idleTimeoutSeconds?: number;
  /** Largest request body Bun accepts. Bun's own default is 128 MB; the application enforces its own limits. */
  readonly maxRequestBodySize?: number;
}

/** A running Bun listener and what its shutdown has to close besides it. */
export interface BunAppServerHandle {
  readonly server: BunAppHttpServer;
  /** Closes the application's own WebSockets, which Bun's graceful stop would otherwise wait for. */
  closeWebSockets(): void;
  /** Resolves once the listener has stopped, however it was stopped. */
  readonly closed: Promise<void>;
  /** Stops listening; `force` also closes the requests still in flight. */
  stop(force?: boolean): Promise<void>;
}

const defaultLogger: NodeAppServerLogger = {
  error: (message: string, error?: unknown): void => {
    if (error === undefined) console.error(message);
    else console.error(message, error);
  },
};

/**
 * Serves an application with `Bun.serve` and Bun's native WebSocket server, the counterpart of `startNodeAppServer`.
 * Shutdown follows the Node adapter's: proxied and application WebSockets close first, in-flight requests get the
 * drain period, then the application closes, all within the force-exit budget.
 */
export function startBunAppServer(
  app: ClosableNodeAppServer,
  options: StartBunAppServerOptions,
): Promise<BunAppServerHandle> {
  const bun = bunRuntime();
  if (!bun) {
    return Promise.reject(
      new Error('The Bun app server adapter needs the Bun runtime.'),
    );
  }

  const logger = options.logger ?? defaultLogger;
  const proxy = app.proxy instanceof BunServerProxy ? app.proxy : undefined;
  if (app.proxy && !proxy) {
    return Promise.reject(
      new Error(
        'The Bun app server adapter needs the standalone proxy created for Bun (BunServerProxy).',
      ),
    );
  }
  const fetch = withoutConnectionHeaders(app.fetch);
  const sessions = new Set<BunAppWebSocketSession>();
  const signal =
    'signal' in app && app.signal instanceof AbortSignal
      ? app.signal
      : undefined;

  const handleWebSocket = async (
    request: Request,
    server: BunAppHttpServer,
  ): Promise<Response | undefined> => {
    const pathname = new URL(request.url).pathname;
    if (proxy?.matches(pathname))
      return proxy.upgradeWebSocket(request, server);

    const websocket = app.websocket;
    if (!websocket) return new Response(null, { status: 404 });

    const result = await websocket(request, { signal });
    if (result instanceof Response) return withoutBody(result);
    if (!result) return new Response(null, { status: 404 });

    const protocol = selectWebSocketProtocol(request);
    const session = new BunAppWebSocketSession({
      request,
      events: result,
      protocol,
      signal,
      onClosed: (closed) => sessions.delete(closed),
    });
    const headers = new Headers();
    if (protocol) headers.set('sec-websocket-protocol', protocol);
    if (!server.upgrade(request, { headers, data: session }))
      return new Response(null, { status: 400 });
    sessions.add(session);
    return undefined;
  };

  return new Promise<BunAppServerHandle>((resolve, reject) => {
    let server: BunAppHttpServer;
    try {
      server = bun.serve<BunWebSocketSession>({
        hostname: options.hostname,
        port: options.port,
        idleTimeout:
          options.idleTimeoutSeconds ?? DEFAULT_BUN_IDLE_TIMEOUT_SECONDS,
        maxRequestBodySize:
          options.maxRequestBodySize ?? Number.MAX_SAFE_INTEGER,
        development: false,
        fetch: async (request, bunServer) => {
          bunServer.timeout(request, 0);
          if (isWebSocketUpgrade(request)) {
            try {
              return await handleWebSocket(request, bunServer);
            } catch (error) {
              logger.error('WebSocket upgrade dispatch failed.', error);
              return new Response(null, { status: 500 });
            }
          }
          if (proxy?.matches(new URL(request.url).pathname))
            return proxy.fetch(request);
          return fetch(request, undefined, undefined);
        },
        error: (error) => {
          logger.error('Bun app server request failed.', error);
          return new Response(null, { status: 500 });
        },
        websocket: {
          maxPayloadLength: DEFAULT_MAX_MESSAGE_BYTES,
          // Each connection runs its own heartbeat with the interval its events ask for.
          idleTimeout: 0,
          sendPings: false,
          open: (ws) => ws.data.open(ws),
          message: (ws, message) => ws.data.message(ws, message),
          close: (ws, code, reason) => ws.data.close(ws, code, reason),
          pong: (ws) => ws.data.pong?.(ws),
        },
      });
    } catch (error) {
      reject(toError(error));
      return;
    }

    let resolveClosed = (): void => undefined;
    const closed = new Promise<void>((done) => {
      resolveClosed = done;
    });
    const handle: BunAppServerHandle = {
      server,
      closed,
      closeWebSockets: (): void => {
        for (const session of sessions) session.shutdown();
        sessions.clear();
      },
      stop: (force = false): Promise<void> =>
        server.stop(force).finally(() => {
          proxy?.close();
          resolveClosed();
        }),
    };

    const unregisterShutdownHandlers =
      options.registerProcessSignals === false
        ? (): void => undefined
        : registerBunShutdownHandlers(app, handle, options);

    try {
      options.onListen?.({ address: server.hostname, port: server.port });
      resolve(handle);
    } catch (error) {
      const listenError = toError(error);
      unregisterShutdownHandlers();
      handle.stop(true).then(
        () => reject(listenError),
        (closeError: unknown) =>
          reject(
            new AggregateError(
              [listenError, closeError],
              'Bun app server listen callback and cleanup failed',
              { cause: closeError },
            ),
          ),
      );
    }
  });
}

export function registerBunShutdownHandlers(
  app: ClosableNodeAppServer,
  handle: BunAppServerHandle,
  options: NodeShutdownOptions = {},
): () => void {
  const logger = options.logger ?? defaultLogger;
  let shutdownPromise: Promise<void> | undefined;

  const handleShutdown = (signal: NodeJS.Signals): void => {
    if (shutdownPromise) {
      logger.error(
        `Received ${signal} during app server shutdown; forcing exit.`,
      );
      void handle.stop(true);
      process.exit(1);
    }

    shutdownPromise = shutdownBunAppServer(app, handle, signal, options);
    void shutdownPromise
      .catch((error: unknown) => {
        logger.error('App server shutdown failed.', error);
        process.exitCode = 1;
      })
      .finally(unregister);
  };
  const handleSigint = (): void => handleShutdown('SIGINT');
  const handleSigterm = (): void => handleShutdown('SIGTERM');
  const unregister = (): void => {
    process.off('SIGINT', handleSigint);
    process.off('SIGTERM', handleSigterm);
  };

  process.on('SIGINT', handleSigint);
  process.on('SIGTERM', handleSigterm);
  void handle.closed.then(() => {
    if (!shutdownPromise) unregister();
  });
  return unregister;
}

export async function shutdownBunAppServer(
  app: ClosableNodeAppServer,
  handle: BunAppServerHandle,
  signal: NodeJS.Signals,
  options: NodeShutdownOptions = {},
): Promise<void> {
  const logger = options.logger ?? defaultLogger;
  const forceExitTimeoutMs =
    options.forceExitTimeoutMs ?? DEFAULT_FORCE_EXIT_TIMEOUT_MS;
  const forceExitTimer = setTimeout(() => {
    logger.error(
      `App server shutdown after ${signal} exceeded ${forceExitTimeoutMs}ms; forcing exit.`,
    );
    void handle.stop(true);
    process.exit(1);
  }, forceExitTimeoutMs);
  forceExitTimer.unref();

  try {
    app.proxy?.closeWebSockets();
    handle.closeWebSockets();
    await stopBunServerWithGracePeriod(
      handle,
      options.httpDrainTimeoutMs ?? DEFAULT_HTTP_DRAIN_TIMEOUT_MS,
      logger,
    );
  } finally {
    try {
      await app.close();
    } finally {
      clearTimeout(forceExitTimer);
    }
  }
}

/** Stops listening and waits for in-flight requests, then closes whatever is still open when the period ends. */
export async function stopBunServerWithGracePeriod(
  handle: BunAppServerHandle,
  timeoutMs: number,
  logger: NodeAppServerLogger = defaultLogger,
): Promise<void> {
  let timeout: ReturnType<typeof setTimeout> | undefined;
  const drained = handle.stop(false).then(() => true);
  const timedOut = new Promise<boolean>((resolve) => {
    timeout = setTimeout(() => resolve(false), timeoutMs);
    timeout.unref?.();
  });

  try {
    if (await Promise.race([drained, timedOut])) return;
    logger.error(
      `HTTP server did not drain within ${timeoutMs}ms; closing active connections.`,
    );
    await handle.stop(true);
  } finally {
    clearTimeout(timeout);
  }
}

function isWebSocketUpgrade(request: Request): boolean {
  return request.headers.get('upgrade')?.toLowerCase() === 'websocket';
}

/** A refused upgrade answers with the application's status and headers, without a body to send on a handshake. */
function withoutBody(response: Response): Response {
  void response.body?.cancel();
  return new Response(null, {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers,
  });
}

function toError(value: unknown): Error {
  return value instanceof Error
    ? value
    : new Error(String(value), { cause: value });
}
