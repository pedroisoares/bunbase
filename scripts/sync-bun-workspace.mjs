// Mirrors the pnpm workspace settings into the root package.json fields Bun reads, so `bun install` resolves the same
// workspace, catalog and overrides as pnpm and runs the same install scripts.
//
// pnpm-workspace.yaml and pnpm-lock.yaml stay the source of truth. Bun has no reader for pnpm-workspace.yaml: it takes
// `workspaces.packages`, `workspaces.catalog`, `overrides` and `trustedDependencies` from package.json. Without them a
// first `bun install` migrates pnpm-workspace.yaml into package.json by itself and leaves the checkout dirty, and it
// never learns which packages `allowBuilds` lets run an install script. pnpm ignores all four fields.
//
// Usage:
//   bun scripts/sync-bun-workspace.mjs          write the fields
//   bun scripts/sync-bun-workspace.mjs --check  fail when they are out of date
//
// It also runs under Node once dependencies are installed, through the root `yaml` dependency.
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

async function parseYaml(text) {
  if (globalThis.Bun?.YAML) return globalThis.Bun.YAML.parse(text);
  const { parse } = await import('yaml');
  return parse(text);
}

/**
 * The package.json fields Bun needs, derived from the parsed pnpm-workspace.yaml.
 *
 * `allowBuilds: true` becomes `trustedDependencies`; a `false` entry is left out, which is how Bun already treats a
 * package it does not trust. Override keys are copied verbatim, as Bun's own pnpm migration does: the versions they
 * select are pinned by pnpm-lock.yaml, which Bun migrates whenever no bun.lock exists.
 */
export function bunWorkspaceFields(workspace) {
  const fields = {
    workspaces: {
      packages: [...(workspace.packages ?? [])],
      catalog: { ...(workspace.catalog ?? {}) },
    },
  };
  if (workspace.overrides && Object.keys(workspace.overrides).length > 0) {
    fields.overrides = { ...workspace.overrides };
  }
  const trusted = Object.entries(workspace.allowBuilds ?? {})
    .filter(([, allowed]) => allowed === true)
    .map(([name]) => name)
    .sort();
  if (trusted.length > 0) fields.trustedDependencies = trusted;
  return fields;
}

/** Returns package.json with the Bun fields replaced, keeping every other field and its order. */
export function applyBunWorkspaceFields(manifest, fields) {
  const next = { ...manifest };
  for (const key of ['workspaces', 'overrides', 'trustedDependencies']) {
    if (key in fields) next[key] = fields[key];
    else delete next[key];
  }
  return next;
}

async function main() {
  const check = process.argv.includes('--check');
  const manifestPath = path.join(ROOT, 'package.json');
  const workspace = await parseYaml(
    await readFile(path.join(ROOT, 'pnpm-workspace.yaml'), 'utf8'),
  );
  const current = await readFile(manifestPath, 'utf8');
  const next = `${JSON.stringify(
    applyBunWorkspaceFields(JSON.parse(current), bunWorkspaceFields(workspace)),
    null,
    2,
  )}\n`;

  if (current === next) {
    console.log('package.json Bun workspace fields are up to date.');
    return;
  }
  if (check) {
    console.error(
      'package.json Bun workspace fields are out of date with pnpm-workspace.yaml. Run: bun scripts/sync-bun-workspace.mjs',
    );
    process.exitCode = 1;
    return;
  }
  await writeFile(manifestPath, next);
  console.log('Updated the Bun workspace fields in package.json.');
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  await main();
}
