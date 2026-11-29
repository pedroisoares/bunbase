import type {
  AppWebSocket,
  AppWebSocketEvents,
  AppWebSocketReadyState,
  AppWebSocketSendOptions,
} from '@nocobase/app-websocket';

import type { BunServerWebSocket } from './types.js';

/**
 * Largest message Bun assembles for any connection, the same default `ws` applies on Node. A connection whose events
 * ask for less is held to its own limit by {@link BunAppWebSocket}, because Bun's limit is one value per server.
 */
export const DEFAULT_MAX_MESSAGE_BYTES: number = 100 * 1024 * 1024;

/** One accepted connection's behaviour, stored as the connection's `data` so one Bun handler serves every kind. */
export interface BunWebSocketSession {
  open(ws: BunServerWebSocket<BunWebSocketSession>): void;
  message(
    ws: BunServerWebSocket<BunWebSocketSession>,
    message: string | Buffer,
  ): void;
  close(
    ws: BunServerWebSocket<BunWebSocketSession>,
    code: number,
    reason: string,
  ): void;
  pong?(ws: BunServerWebSocket<BunWebSocketSession>): void;
  /** Ends the connection for a server shutdown. */
  shutdown(): void;
}

export interface BunAppWebSocketSessionOptions {
  readonly request: Request;
  readonly events: AppWebSocketEvents;
  /** The subprotocol the upgrade response selected, if any. */
  readonly protocol: string | null;
  readonly signal?: AbortSignal;
  /** Called when the connection closes, for the server's own bookkeeping. */
  readonly onClosed?: (session: BunAppWebSocketSession) => void;
}

/** Bridges an application's {@link AppWebSocketEvents} to a Bun server WebSocket, as `WsAppWebSocket` does for `ws`. */
export class BunAppWebSocketSession implements BunWebSocketSession {
  private connection: BunAppWebSocket | undefined;

  public constructor(private readonly options: BunAppWebSocketSessionOptions) {}

  public open(ws: BunServerWebSocket<BunWebSocketSession>): void {
    this.connection = new BunAppWebSocket(ws, this.options);
  }

  public message(
    _ws: BunServerWebSocket<BunWebSocketSession>,
    message: string | Buffer,
  ): void {
    this.connection?.handleMessage(message);
  }

  public close(
    _ws: BunServerWebSocket<BunWebSocketSession>,
    code: number,
    reason: string,
  ): void {
    this.connection?.handleClose(code, reason);
    this.options.onClosed?.(this);
  }

  public pong(): void {
    this.connection?.handlePong();
  }

  public shutdown(): void {
    this.connection?.close(1001, 'server shutting down');
  }
}

class BunAppWebSocket implements AppWebSocket {
  public readonly url: URL;
  public readonly protocol: string | null;
  private heartbeat: ReturnType<typeof setInterval> | undefined;
  private alive = true;
  private closed = false;
  private readonly events: AppWebSocketEvents;
  private readonly signal: AbortSignal | undefined;

  public constructor(
    private readonly socket: BunServerWebSocket<BunWebSocketSession>,
    options: BunAppWebSocketSessionOptions,
  ) {
    this.url = new URL(options.request.url);
    this.protocol = options.protocol;
    this.events = options.events;
    this.signal = options.signal;
    // Bun's own idle check is off for the server; the transport keepalive is this per-connection ping instead, with
    // the interval the events ask for, as on Node.
    const interval = this.events.heartbeatIntervalMs ?? 30_000;
    if (interval > 0) {
      this.heartbeat = setInterval(() => {
        if (!this.alive) {
          this.socket.terminate();
          return;
        }
        this.alive = false;
        if (this.socket.readyState === 1) this.socket.ping();
      }, interval);
      this.heartbeat.unref();
    }
    if (this.signal?.aborted) {
      this.handleAbort();
      return;
    }
    this.signal?.addEventListener('abort', this.handleAbort, { once: true });
    this.invoke(this.events.onOpen, { type: 'open' });
  }

  public get readyState(): AppWebSocketReadyState {
    return this.socket.readyState;
  }

  public get bufferedAmount(): number {
    return this.socket.getBufferedAmount();
  }

  public send(
    data: string | ArrayBuffer | Uint8Array,
    options: AppWebSocketSendOptions = {},
  ): void {
    if (this.socket.readyState !== 1) return;
    this.socket.send(data, options.compress);
  }

  public close(code?: number, reason?: string): void {
    this.socket.close(code, reason);
  }

  public handleMessage(message: string | Buffer): void {
    this.alive = true;
    const limit = this.events.maxMessageBytes ?? DEFAULT_MAX_MESSAGE_BYTES;
    const size =
      typeof message === 'string'
        ? Buffer.byteLength(message)
        : message.byteLength;
    if (size > limit) {
      // The close code `ws` sends for the same case on Node.
      this.close(1009, 'Max payload size exceeded');
      return;
    }
    this.invoke(this.events.onMessage, {
      type: 'message',
      data: typeof message === 'string' ? message : toArrayBuffer(message),
    });
  }

  public handleClose(code: number, reason: string): void {
    if (this.closed) return;
    this.closed = true;
    clearInterval(this.heartbeat);
    this.heartbeat = undefined;
    this.signal?.removeEventListener('abort', this.handleAbort);
    this.invoke(this.events.onClose, {
      type: 'close',
      code,
      reason,
      wasClean: code !== 1006,
    });
  }

  public handlePong(): void {
    this.alive = true;
  }

  private readonly handleAbort = (): void => {
    this.close(1001, 'app runtime closed');
  };

  private handleError(error: Error): void {
    this.invoke(this.events.onError, { type: 'error', error }, false);
  }

  private invoke<TEvent>(
    handler:
      ((event: TEvent, ws: AppWebSocket) => void | Promise<void>) | undefined,
    event: TEvent,
    reportError: boolean = true,
  ): void {
    if (!handler) return;

    try {
      Promise.resolve(handler(event, this)).catch((error: unknown) => {
        if (reportError) this.handleError(asError(error));
      });
    } catch (error) {
      if (reportError) this.handleError(asError(error));
    }
  }
}

/** The first subprotocol the client offered, which is what `ws` selects on Node when the application names none. */
export function selectWebSocketProtocol(request: Request): string | null {
  const offered = request.headers.get('sec-websocket-protocol');
  const first = offered?.split(',')[0]?.trim();
  return first || null;
}

function toArrayBuffer(data: Buffer): ArrayBuffer {
  return data.buffer.slice(
    data.byteOffset,
    data.byteOffset + data.byteLength,
  ) as ArrayBuffer;
}

function asError(error: unknown): Error {
  return error instanceof Error ? error : new Error(String(error));
}
