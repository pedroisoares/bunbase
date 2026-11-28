import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';

import {
  applyBunWorkspaceFields,
  bunWorkspaceFields,
} from '../../scripts/sync-bun-workspace.mjs';

test('root package.json carries the Bun workspace fields of pnpm-workspace.yaml', () => {
  const result = execFileSync(
    process.execPath,
    ['scripts/sync-bun-workspace.mjs', '--check'],
    { cwd: new URL('../../', import.meta.url), encoding: 'utf8' },
  );
  assert.match(result, /up to date/u);
});

test('allowBuilds true entries become trustedDependencies and false entries stay untrusted', () => {
  const fields = bunWorkspaceFields({
    packages: ['packages/*'],
    catalog: { react: '^19.0.0' },
    overrides: { 'a@<2': '^2.0.0' },
    allowBuilds: { esbuild: true, 'better-sqlite3': false, '@swc/core': true },
  });
  assert.deepEqual(fields, {
    workspaces: { packages: ['packages/*'], catalog: { react: '^19.0.0' } },
    overrides: { 'a@<2': '^2.0.0' },
    trustedDependencies: ['@swc/core', 'esbuild'],
  });
});

test('fields absent from the workspace are removed and every other field keeps its place', () => {
  const next = applyBunWorkspaceFields(
    { name: 'x', overrides: { old: '1' }, scripts: {} },
    bunWorkspaceFields({ packages: [] }),
  );
  assert.deepEqual(Object.keys(next), ['name', 'scripts', 'workspaces']);
});
