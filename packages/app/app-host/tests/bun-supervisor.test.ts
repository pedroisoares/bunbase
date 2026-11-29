/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

import { AppHostSupervisor } from '../src/supervisor.ts';

// The suites run on Node.js, so the Bun driver is tested by running tests/fixtures/bun-supervisor.ts in a Bun process.
// Without a `bun` on PATH that test is skipped; the Bun runtime workflow installs one.
const bunBinary = process.env.BUN_BINARY ?? 'bun';
const hasBun =
  spawnSync(bunBinary, ['--version'], { stdio: 'ignore' }).status === 0;

describe('the bun app-host driver', () => {
  it('needs the Bun runtime', () => {
    expect(() =>
      AppHostSupervisor.initialize({ mode: 'managed', driver: 'bun' }),
    ).toThrow(/needs the Bun runtime/u);
  });

  it.skipIf(!hasBun)(
    'is what auto selects on Bun, and runs a managed Host child on Bun',
    { timeout: 60_000 },
    async () => {
      const child = spawn(
        bunBinary,
        [path.join(import.meta.dirname, 'fixtures/bun-supervisor.ts')],
        { stdio: ['ignore', 'pipe', 'inherit'] },
      );
      let output = '';
      child.stdout.on('data', (chunk: Buffer) => {
        output += chunk.toString();
      });
      const [code] = await once(child, 'exit');
      expect(code).toBe(0);
      const line = output
        .split('\n')
        .find((candidate) => candidate.startsWith('{"driver"'));
      expect(line).toBeDefined();
      const result = JSON.parse(line!) as {
        driver: string;
        observedState: string;
        runtime: { nodeAbi: number };
      };
      expect(result.driver).toBe('bun');
      expect(result.observedState).toBe('running');
      // Bun presents a newer Node.js ABI than the Node.js running this test, so the child ran on Bun.
      expect(result.runtime.nodeAbi).not.toBe(Number(process.versions.modules));
    },
  );
});
