import { isBunRuntime } from './types.js';

/** Chooses the HTTP adapter of a standalone server: `node` (`@hono/node-server`) or `bun` (`Bun.serve`). */
export const SERVER_ADAPTER_ENV = 'APP_SERVER_ADAPTER';

export type StandaloneServerAdapter = 'node' | 'bun';

/**
 * The adapter a standalone server listens with. On Bun it is `Bun.serve` unless `APP_SERVER_ADAPTER=node` asks for
 * the Node adapter, which Bun runs through its `node:http`; on Node.js it is always the Node adapter, and asking for
 * `bun` there is an error rather than a silent fallback.
 */
export function resolveStandaloneServerAdapter(
  env: Readonly<Record<string, string | undefined>>,
  onBun: boolean = isBunRuntime(),
): StandaloneServerAdapter {
  const requested = env[SERVER_ADAPTER_ENV]?.trim().toLowerCase();
  if (!requested) return onBun ? 'bun' : 'node';
  if (requested === 'node') return 'node';
  if (requested === 'bun') {
    if (onBun) return 'bun';
    throw new Error(
      `${SERVER_ADAPTER_ENV}=bun needs the Bun runtime; this process runs on Node.js. Start it with bun, or unset ${SERVER_ADAPTER_ENV}.`,
    );
  }
  throw new Error(
    `${SERVER_ADAPTER_ENV} must be node or bun, not ${JSON.stringify(env[SERVER_ADAPTER_ENV])}.`,
  );
}
