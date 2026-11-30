import type { ViteUserConfig } from 'vitest/config';
import { mergeConfig } from 'vitest/config';

import { sharedHookTimeout, sharedTestTimeout } from './timeouts.js';

const nodeConfig: ViteUserConfig = {
  test: {
    environment: 'node',
    exclude: ['**/node_modules/**', '**/dist/**', '**/build/**'],
    testTimeout: sharedTestTimeout,
    hookTimeout: sharedHookTimeout,
    server: {
      deps: {
        // Bun answers `true` to `"__esModule" in ns` for every ES module namespace, so Vitest's interop on Bun
        // replaces zod's namespace with its default export and `import { z } from 'zod'` is undefined. Inlining
        // zod sends it through Vite's transform instead. Remove once https://github.com/oven-sh/bun/issues/49751 is fixed.
        inline: ['zod'],
      },
    },
  },
};

export const createNodeVitestConfig: (
  localConfig?: ViteUserConfig,
) => ViteUserConfig = (localConfig = {}) =>
  mergeConfig(nodeConfig, localConfig);
