// @vitest-environment node
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  createRestartableProcess,
  isWatchedSourceChange,
  resolveDevServerLaunch,
  resolveServerWatchTargets,
  watchServerSources,
} from '../../src/tools/scripts/dev/server-watch.mjs';

const bunBinary = process.env.BUN_BINARY ?? 'bun';
const hasBun =
  spawnSync(bunBinary, ['--version'], { stdio: 'ignore' }).status === 0;

const roots: string[] = [];
const children: ChildProcess[] = [];

afterEach(async () => {
  for (const child of children.splice(0))
    if (child.exitCode === null && child.signalCode === null)
      child.kill('SIGKILL');
  for (const root of roots.splice(0))
    await rm(root, { recursive: true, force: true });
});

async function tempRoot(): Promise<string> {
  const root = await mkdtemp(path.join(tmpdir(), 'dev-server-watch-'));
  roots.push(root);
  return root;
}

/** A child that prints `start <pid>`, and on SIGTERM prints `stopping`, then `stopped` after `delayMs`, and exits. */
function script(delayMs: number, ignoreTerm = false): string {
  return [
    `console.log('start ' + process.pid);`,
    ignoreTerm
      ? `process.on('SIGTERM', () => console.log('ignored'));`
      : `process.on('SIGTERM', () => { console.log('stopping'); setTimeout(() => { console.log('stopped'); process.exit(0); }, ${delayMs}); });`,
    `setInterval(() => {}, 1000);`,
  ].join('\n');
}

function track(command: string, args: string[], output: string[]) {
  return () => {
    const child = spawn(command, args, {
      stdio: ['ignore', 'pipe', 'inherit'],
    });
    children.push(child);
    child.stdout!.on('data', (chunk: Buffer) => {
      for (const line of chunk.toString().split('\n'))
        if (line) output.push(line);
    });
    return child;
  };
}

describe('resolveDevServerLaunch', () => {
  it('runs tsx watch on Node.js and the running Bun without a loader on Bun', () => {
    const node = resolveDevServerLaunch({
      bun: false,
      strictStartup: false,
      rootDir: '/app',
      pluginWatchIncludes: ['packages/p/server/**/*'],
    });
    expect(node.command).toBe('tsx');
    expect(node.args).toEqual(
      expect.arrayContaining(['watch', '--include', 'packages/p/server/**/*']),
    );
    expect(node.watch).toBe(false);

    const bun = resolveDevServerLaunch({
      bun: true,
      execPath: '/usr/local/bin/bun',
      strictStartup: false,
      rootDir: '/app',
    });
    expect(bun).toEqual({
      command: '/usr/local/bin/bun',
      args: [
        '--tsconfig-override=tsconfig.server.json',
        'server/standalone.ts',
      ],
      watch: true,
    });
    expect(
      resolveDevServerLaunch({
        bun: true,
        strictStartup: true,
        rootDir: '/app',
      }).watch,
    ).toBe(false);
  });
});

describe('resolveServerWatchTargets', () => {
  it('watches the application sources and the include patterns that exist', async () => {
    const root = await tempRoot();
    await mkdir(path.join(root, 'server'));
    await mkdir(path.join(root, 'database'));
    await mkdir(path.join(root, 'packages/p/server'), { recursive: true });
    await writeFile(path.join(root, 'tsconfig.server.json'), '{}');
    await writeFile(path.join(root, 'packages/p/package.json'), '{}');

    const targets = resolveServerWatchTargets(root, [
      'packages/p/package.json',
      'packages/p/server/**/*',
      'packages/p/dist/**/*',
    ]);
    expect(targets.directories.sort()).toEqual(
      [
        path.join(root, 'database'),
        path.join(root, 'packages/p/server'),
        path.join(root, 'server'),
      ].sort(),
    );
    expect(targets.files.sort()).toEqual(
      [
        path.join(root, 'packages/p/package.json'),
        path.join(root, 'tsconfig.server.json'),
      ].sort(),
    );
  });

  it('ignores installed packages and the Git directory', () => {
    expect(isWatchedSourceChange('routes/app.ts')).toBe(true);
    expect(isWatchedSourceChange('node_modules/x/index.js')).toBe(false);
    expect(isWatchedSourceChange('a/.git/HEAD')).toBe(false);
  });

  it('reports a change below a watched directory', async () => {
    const root = await tempRoot();
    await mkdir(path.join(root, 'server/routes'), { recursive: true });
    const changes: string[] = [];
    const watcher = watchServerSources(
      resolveServerWatchTargets(root),
      (file: string) => changes.push(file),
    );
    try {
      await new Promise((resolve) => setTimeout(resolve, 100));
      await writeFile(path.join(root, 'server/routes/app.ts'), 'export {};');
      await vi.waitFor(() =>
        expect(changes).toContain(path.join(root, 'server/routes/app.ts')),
      );
    } finally {
      watcher.close();
    }
  });
});

describe('createRestartableProcess', () => {
  it('waits for a graceful exit before starting the next process', async () => {
    const output: string[] = [];
    const onExit = vi.fn();
    const server = createRestartableProcess({
      start: track(process.execPath, ['-e', script(300)], output),
      onExit,
    });
    server.start();
    await vi.waitFor(() => expect(output).toHaveLength(1));

    // Requests during a restart are folded into it.
    await Promise.all([server.restart(), server.restart(), server.restart()]);
    await vi.waitFor(() => expect(output).toHaveLength(4));
    expect(output[1]).toBe('stopping');
    expect(output[2]).toBe('stopped');
    expect(output[3]).toMatch(/^start /u);
    expect(output[3]).not.toBe(output[0]);
    expect(onExit).not.toHaveBeenCalled();
    await server.stop();
  });

  it('kills a process that outlives the budget', async () => {
    const output: string[] = [];
    const server = createRestartableProcess({
      start: track(process.execPath, ['-e', script(0, true)], output),
      forceKillMs: 300,
    });
    const first = server.start();
    await vi.waitFor(() => expect(output).toHaveLength(1));
    await server.restart();
    expect(first.signalCode).toBe('SIGKILL');
    await vi.waitFor(() => expect(output.at(-1)).toMatch(/^start /u));
    await server.stop();
  });

  it('reports a process that exits on its own and does not start it again', async () => {
    const onExit = vi.fn();
    const server = createRestartableProcess({
      start: track(process.execPath, ['-e', 'process.exit(3)'], []),
      onExit,
    });
    server.start();
    await vi.waitFor(() => expect(onExit).toHaveBeenCalledWith(3, null));
    expect(server.child).toBeUndefined();
  });
});

describe.skipIf(!hasBun)(
  'the Bun development server',
  { timeout: 30_000 },
  () => {
    it('restarts a Bun server on a source change after its shutdown finishes', async () => {
      const root = await tempRoot();
      await mkdir(path.join(root, 'server'));
      await writeFile(
        path.join(root, 'server/value.ts'),
        'export const value: number = 1;\n',
      );
      await writeFile(
        path.join(root, 'server/standalone.ts'),
        `import { value } from './value.js';\n${script(300).replace(`'start ' + process.pid`, `'start ' + value`)}\n`,
      );
      await writeFile(path.join(root, 'tsconfig.server.json'), '{}');

      const output: string[] = [];
      const launch = resolveDevServerLaunch({
        bun: true,
        execPath: bunBinary,
        strictStartup: false,
        rootDir: root,
      });
      const server = createRestartableProcess({
        start: () => {
          const child = spawn(launch.command, launch.args, {
            cwd: root,
            stdio: ['ignore', 'pipe', 'inherit'],
          });
          children.push(child);
          child.stdout.on('data', (chunk: Buffer) => {
            for (const line of chunk.toString().split('\n'))
              if (line) output.push(line);
          });
          return child;
        },
      });
      const watcher = watchServerSources(
        resolveServerWatchTargets(root),
        () => {
          void server.restart();
        },
      );
      try {
        server.start();
        await vi.waitFor(() => expect(output).toEqual(['start 1']));
        await writeFile(
          path.join(root, 'server/value.ts'),
          'export const value: number = 2;\n',
        );
        await vi.waitFor(() => expect(output.at(-1)).toBe('start 2'), {
          timeout: 10_000,
        });
        // The handler's shutdown ran to the end before the new server started.
        expect(output.slice(1, 3)).toEqual(['stopping', 'stopped']);
      } finally {
        watcher.close();
        await server.stop();
      }
    });
  },
);
