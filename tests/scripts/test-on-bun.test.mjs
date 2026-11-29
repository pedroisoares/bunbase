import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';

import {
  listWorkspacePackages,
  selectWorkspacePackages,
} from '../../scripts/lib/workspace.mjs';
import { parseRunWorkspacesArguments } from '../../scripts/run-workspaces.mjs';
import {
  bunTestOptions,
  readBunTestExclusions,
} from '../../scripts/test-on-bun.mjs';

test('run-workspaces runs scripts on Node.js unless --bun is passed', () => {
  assert.equal(parseRunWorkspacesArguments(['test']).bun, false);
  assert.equal(parseRunWorkspacesArguments(['test', '--bun']).bun, true);
});

test('the Bun run tests every package on Bun except the excluded ones', () => {
  const options = bunTestOptions(['--filter', '@nocobase/db*'], {
    '@nocobase/db-testing': 'reason',
  });
  assert.deepEqual(options.filters, ['@nocobase/db*', '!@nocobase/db-testing']);
  assert.equal(options.script, 'test');
  assert.equal(options.bun, true);
  assert.equal(options.bail, false);
  assert.equal(options.sort, false);
});

test('every excluded package exists and has a reason', () => {
  const exclusions = readBunTestExclusions();
  const names = new Set(listWorkspacePackages().map(({ name }) => name));
  for (const name of Object.keys(exclusions)) assert.ok(names.has(name), name);
  const selected = selectWorkspacePackages(
    listWorkspacePackages(),
    bunTestOptions([], exclusions).filters,
  ).map(({ name }) => name);
  for (const name of Object.keys(exclusions))
    assert.ok(!selected.includes(name), name);
  assert.ok(selected.length > Object.keys(exclusions).length);
});

test('an exclusion without a reason is refused', () => {
  const directory = mkdtempSync(path.join(tmpdir(), 'bun-test-exclusions-'));
  try {
    const file = path.join(directory, 'exclusions.json');
    writeFileSync(file, JSON.stringify({ '@nocobase/db': ' ' }));
    assert.throws(() => readBunTestExclusions(file), /needs the reason/);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
