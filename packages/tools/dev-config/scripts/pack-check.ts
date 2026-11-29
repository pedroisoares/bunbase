import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const packageRoot: string = path.resolve(import.meta.dirname, '..');
const packDirectoryValue: string | undefined = process.env.PACK_DIR;

if (!packDirectoryValue) {
  throw new Error('PACK_DIR must be set before running pack:check.');
}

const packDirectory: string = path.resolve(packDirectoryValue);
const checkedArchive: string = path.join(
  packDirectory,
  'nocobase-dev-config.tgz',
);

const run = (
  command: string,
  args: string[],
  cwd: string = packageRoot,
): Promise<void> =>
  new Promise<void>((resolve, reject) => {
    const child = spawn(command, args, {
      cwd,
      stdio: 'inherit',
    });

    child.once('error', reject);
    child.once('exit', (code, signal) => {
      if (code === 0) {
        resolve();
        return;
      }

      reject(
        new Error(
          `${command} ${args.join(' ')} failed with ${
            signal ? `signal ${signal}` : `exit code ${code}`
          }.`,
        ),
      );
    });
  });

const bun: string = process.versions.bun ? process.execPath : 'bun';

await mkdir(packDirectory, { recursive: true });
// The repository's pack wrapper applies `publishConfig` as `pnpm pack` did; `bun pm pack` alone does not.
await run(bun, [
  path.join(packageRoot, '../../../scripts/lib/pack.mjs'),
  '--out',
  checkedArchive,
]);

const smokeDirectory: string = await mkdtemp(
  path.join(packageRoot, '.pack-check-'),
);

try {
  await run('tar', ['-xzf', checkedArchive, '-C', smokeDirectory]);

  const runtimeEntries: string[] = [
    'eslint/index.js',
    'prettier/index.js',
    'vitest/node.js',
    'vitest/react.js',
    'vite/app.js',
    'database/database-manifests.js',
  ];

  for (const runtimeEntry of runtimeEntries) {
    const entryUrl = pathToFileURL(
      path.join(smokeDirectory, 'package', 'dist', runtimeEntry),
    );
    await import(entryUrl.href);
  }
} finally {
  await rm(smokeDirectory, { force: true, recursive: true });
}

await run(bun, ['run', 'publint', '.']);
await run(bun, [
  'run',
  'attw',
  checkedArchive,
  '--profile',
  'esm-only',
  '--entrypoints',
  'eslint',
  'prettier',
  'vitest/node',
  'vitest/react',
  'vitest/react-setup',
  'vite/app',
  'build/database-manifests',
]);
