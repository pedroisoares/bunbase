// Packs a workspace package into an npm tarball with Bun, the way `pnpm pack` did.
//
// `bun pm pack` replaces `workspace:` and `catalog:` ranges with the versions they resolve to, but two things differ
// from pnpm, and this module makes up for both:
//
// - It does not apply `publishConfig`. pnpm replaced `exports`, `main`, `bin` and the other entry-point fields with
//   their `publishConfig` counterparts in the packed manifest, which is how every package here points its development
//   exports at `src/` and its published ones at `dist/`. The manifest is rewritten for the duration of the pack and
//   restored afterwards, even when packing fails.
// - It runs `prepare` as well as `prepack` and `postpack`, which pnpm does not. The lifecycle scripts are run here,
//   `prepack` before the manifest is rewritten and `postpack` after it is restored, and the pack itself ignores them.
import { spawn } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** The fields pnpm takes from `publishConfig` when it packs a package. */
export const PUBLISH_CONFIG_FIELDS = [
  'bin',
  'main',
  'exports',
  'imports',
  'types',
  'typings',
  'module',
  'browser',
  'esnext',
  'es2015',
  'unpkg',
  'umd:main',
  'typesVersions',
  'cpu',
  'os',
];

/** The manifest as it is published: `publishConfig`'s entry-point fields replace the top-level ones. */
export function applyPublishConfig(manifest) {
  const publishConfig = manifest.publishConfig;
  if (!publishConfig || typeof publishConfig !== 'object') return manifest;
  const next = { ...manifest };
  const remaining = { ...publishConfig };
  for (const field of PUBLISH_CONFIG_FIELDS) {
    if (!(field in publishConfig)) continue;
    next[field] = publishConfig[field];
    delete remaining[field];
  }
  if (Object.keys(remaining).length > 0) next.publishConfig = remaining;
  else delete next.publishConfig;
  return next;
}

export function bunExecutable() {
  return process.versions.bun ? process.execPath : 'bun';
}

function run(command, args, options) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: 'inherit', ...options });
    child.on('error', reject);
    child.on('close', (code, signal) => {
      if (code === 0) resolve();
      else
        reject(
          new Error(
            `${command} ${args.join(' ')} failed in ${options.cwd} with ${signal ?? `exit code ${code}`}.`,
          ),
        );
    });
  });
}

/**
 * Packs the package in `directory` to `archivePath`. `ignoreScripts` skips `prepack` and `postpack`, as
 * `pnpm pack --config.ignore-scripts=true` did.
 */
export async function packWorkspacePackage({
  directory,
  archivePath,
  ignoreScripts = false,
  env = process.env,
}) {
  const manifestPath = path.join(directory, 'package.json');
  const source = await readFile(manifestPath, 'utf8');
  const manifest = JSON.parse(source);
  const bun = bunExecutable();

  if (!ignoreScripts && manifest.scripts?.prepack) {
    await run(bun, ['run', 'prepack'], { cwd: directory, env });
  }

  const published = applyPublishConfig(manifest);
  const rewrite = published !== manifest;
  if (rewrite) {
    await writeFile(manifestPath, `${JSON.stringify(published, null, 2)}\n`);
  }
  try {
    await run(
      bun,
      [
        'pm',
        'pack',
        '--ignore-scripts',
        '--quiet',
        '--filename',
        path.resolve(archivePath),
      ],
      { cwd: directory, env, stdio: ['ignore', 'ignore', 'inherit'] },
    );
  } finally {
    if (rewrite) await writeFile(manifestPath, source);
  }

  if (!ignoreScripts && manifest.scripts?.postpack) {
    await run(bun, ['run', 'postpack'], { cwd: directory, env });
  }
}

// `bun <repo>/scripts/lib/pack.mjs --out <archive> [--ignore-scripts]` packs the package in the current directory,
// for package scripts that used `pnpm pack --out`.
if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const argv = process.argv.slice(2);
  const outIndex = argv.indexOf('--out');
  const archivePath = outIndex === -1 ? undefined : argv[outIndex + 1];
  if (!archivePath) {
    console.error(
      'Usage: bun scripts/lib/pack.mjs --out <archive> [--ignore-scripts]',
    );
    process.exitCode = 2;
  } else {
    await packWorkspacePackage({
      directory: process.cwd(),
      archivePath,
      ignoreScripts: argv.includes('--ignore-scripts'),
    });
  }
}
