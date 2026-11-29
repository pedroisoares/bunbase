import { describe, expect, it } from 'vitest';
import {
  parseDatabaseIntegrationArguments,
  vitestCommand,
} from '../../src/integration-arguments.js';

describe('parseDatabaseIntegrationArguments', () => {
  it('extracts repeated test-file and pause options', () => {
    expect(
      parseDatabaseIntegrationArguments([
        '--test-file',
        'tests/integration/schema/inspector.test.ts',
        '--test-file=tests/integration/query/count.test.ts',
        '--pause-on-failure',
        '-t',
        'indexes',
      ]),
    ).toEqual({
      testFiles: [
        'tests/integration/schema/inspector.test.ts',
        'tests/integration/query/count.test.ts',
      ],
      vitestArguments: ['-t', 'indexes'],
      pauseOnFailure: true,
    });
  });

  it('rejects a missing test-file value', () => {
    expect(() =>
      parseDatabaseIntegrationArguments(['--test-file', '--pause-on-failure']),
    ).toThrow('--test-file requires a file path.');
  });
});

describe('vitestCommand', () => {
  it('runs Vitest through pnpm on Node.js unless NOCOBASE_TEST_RUNTIME selects Bun', () => {
    expect(vitestCommand(['run', 'a.test.ts'], {})).toEqual({
      command: 'pnpm',
      args: ['exec', 'vitest', 'run', 'a.test.ts'],
    });
    expect(
      vitestCommand(['run'], { NOCOBASE_TEST_RUNTIME: 'node' }).command,
    ).toBe('pnpm');
    expect(vitestCommand(['run'], { NOCOBASE_TEST_RUNTIME: 'bun' })).toEqual({
      command: 'bun',
      args: ['--bun', 'vitest', 'run'],
    });
  });

  it('refuses an unknown runtime', () => {
    expect(() =>
      vitestCommand(['run'], { NOCOBASE_TEST_RUNTIME: 'deno' }),
    ).toThrow(/must be node or bun/u);
  });
});
