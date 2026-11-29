import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

// Runs the check of every internal package the workspace declares under packages/, never the root application.
// The packages are read from `workspaces` in package.json, exclusions included, so this selects exactly what
// `bun run --filter` below runs.
const root = path.resolve(import.meta.dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(root, 'package.json'), 'utf8'),
);
const declared = Array.isArray(manifest.workspaces)
  ? manifest.workspaces
  : (manifest.workspaces?.packages ?? []);
const included = declared.filter((pattern) => !pattern.startsWith('!'));
const excluded = declared
  .filter((pattern) => pattern.startsWith('!'))
  .map((pattern) => pattern.slice(1));
const packages = [
  ...new Set(
    included.flatMap((pattern) => fs.globSync(pattern, { cwd: root })),
  ),
]
  .map((directory) => directory.split(path.sep).join('/'))
  .filter(
    (directory) =>
      directory.startsWith('packages/') &&
      !excluded.some((pattern) => path.matchesGlob(directory, pattern)) &&
      fs.existsSync(path.join(root, directory, 'package.json')),
  )
  .sort();

const missing = packages.filter((directory) => {
  const packageManifest = JSON.parse(
    fs.readFileSync(path.join(root, directory, 'package.json'), 'utf8'),
  );
  return (
    typeof packageManifest.scripts?.check !== 'string' ||
    !packageManifest.scripts.check.trim()
  );
});
if (missing.length > 0) {
  console.error(
    'Every internal package must provide a non-empty check script:',
  );
  for (const directory of missing) console.error(`  ${directory}`);
  process.exit(1);
}
if (packages.length > 0) {
  const bun = process.versions.bun ? process.execPath : 'bun';
  const result = spawnSync(
    bun,
    [
      'run',
      ...packages.flatMap((directory) => ['--filter', `./${directory}`]),
      'check',
    ],
    { cwd: root, stdio: 'inherit' },
  );
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
}
