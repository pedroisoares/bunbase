/**
 * The part of Bun's API the Bun adapter uses, declared here so the package typechecks and builds on Node.js without
 * `@types/bun`. Only what this directory calls is described; each member follows Bun 1.4's own declaration.
 */

export interface BunServerWebSocket<TData> {
  readonly data: TData;
  readonly readyState: 0 | 1 | 2 | 3;
  readonly remoteAddress: string;
  send(data: string | ArrayBuffer | Uint8Array, compress?: boolean): number;
  close(code?: number, reason?: string): void;
  terminate(): void;
  ping(data?: string | ArrayBuffer | Uint8Array): number;
  getBufferedAmount(): number;
}

export interface BunWebSocketHandler<TData> {
  open?(ws: BunServerWebSocket<TData>): void | Promise<void>;
  message(
    ws: BunServerWebSocket<TData>,
    message: string | Buffer,
  ): void | Promise<void>;
  close?(
    ws: BunServerWebSocket<TData>,
    code: number,
    reason: string,
  ): void | Promise<void>;
  pong?(ws: BunServerWebSocket<TData>, data: Buffer): void | Promise<void>;
  /** Largest message Bun assembles before it closes the connection with 1009. */
  maxPayloadLength?: number;
  /** Seconds a connection may stay silent; `0` turns Bun's own check off. */
  idleTimeout?: number;
  /** Whether Bun answers its own idle check with pings. */
  sendPings?: boolean;
  perMessageDeflate?: boolean;
}

export interface BunServer<TData> {
  readonly port: number;
  readonly hostname: string;
  readonly url: URL;
  readonly pendingRequests: number;
  readonly pendingWebSockets: number;
  /** `false` waits for in-flight requests and open WebSockets; `true` closes them. */
  stop(closeActiveConnections?: boolean): Promise<void>;
  upgrade(
    request: Request,
    options?: { headers?: Headers | Record<string, string>; data?: TData },
  ): boolean;
  /** Seconds this request's connection may stay silent; `0` turns the idle timeout off for it. */
  timeout(request: Request, seconds: number): void;
  requestIP(request: Request): { address: string; port: number } | null;
}

export interface BunServeOptions<TData> {
  hostname: string;
  port: number;
  /** Seconds a connection may stay silent, at most 255; `0` turns it off. */
  idleTimeout?: number;
  /** Largest request body Bun accepts, in bytes. */
  maxRequestBodySize?: number;
  development?: boolean;
  fetch(
    request: Request,
    server: BunServer<TData>,
  ): Response | undefined | Promise<Response | undefined>;
  error?(error: Error): Response | Promise<Response>;
  websocket?: BunWebSocketHandler<TData>;
}

export interface BunWebSocketClientOptions {
  headers?: Record<string, string>;
  protocols?: string | string[];
}

export interface BunGlobal {
  readonly version: string;
  serve<TData>(options: BunServeOptions<TData>): BunServer<TData>;
}

/** The `Bun` global, or `undefined` on Node.js. */
export function bunRuntime(): BunGlobal | undefined {
  return (globalThis as { Bun?: BunGlobal }).Bun;
}

export function isBunRuntime(): boolean {
  return bunRuntime() !== undefined;
}
