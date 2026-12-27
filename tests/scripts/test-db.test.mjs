import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  dbTestingPackages,
  parseTestDbArguments,
  testDbCommand,
  TestDbUsageError,
} from '../../scripts/test-db.mjs';

test('runs each filtered package test script with the remaining arguments', () => {
  const parsed = parseTestDbArguments([
    'postgres',
    '--filter',
    '@nocobase/app-plugin-scheduler',
    '--filter=@nocobase/db-testing',
    '--',
    'tests/database.test.ts',
  ]);
  assert.deepEqual(parsed, {
    dialect: 'postgres',
    all: false,
    filters: ['@nocobase/app-plugin-scheduler', '@nocobase/db-testing'],
    excluded: [],
    testArguments: ['tests/database.test.ts'],
  });
  const { command, args } = testDbCommand(parsed);
  assert.equal(command, process.versions.bun ? process.execPath : 'bun');
  assert.deepEqual(args.slice(1), [
    'test',
    '--filter',
    '@nocobase/app-plugin-scheduler',
    '--filter',
    '@nocobase/db-testing',
    '--concurrency=1',
    '--no-bail',
    '--no-sort',
    '--',
    'tests/database.test.ts',
  ]);
  assert.match(args[0], /scripts[\\/]run-workspaces\.mjs$/u);
});

test('accepts --all in place of filters', () => {
  assert.deepEqual(parseTestDbArguments(['mysql', '--all']), {
    dialect: 'mysql',
    all: true,
    filters: [],
    excluded: [],
    testArguments: [],
  });
  assert.deepEqual(
    parseTestDbArguments(['mysql', '--all', '--exclude', 'x']).excluded,
    ['x'],
  );
});

test('refuses to run the whole workspace or a malformed request', () => {
  for (const argv of [
    [],
    ['--filter', 'x'],
    ['postgres'],
    ['Postgres;', '--filter', 'x'],
    ['postgres', '--filter'],
    ['postgres', '--filter', 'x', 'tests/a.test.ts'],
    ['postgres', '--all', '--filter', 'x'],
    ['postgres', '--filter', 'x', '--exclude', 'y'],
    ['postgres', '--all', '--exclude'],
  ]) {
    assert.throws(
      () => parseTestDbArguments(argv),
      TestDbUsageError,
      argv.join(' '),
    );
  }
});

test('--all selects the packages that take their database from db-testing, directly or through app-testing', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'test-db-'));
  try {
    const write = (directory, manifest) => {
      mkdirSync(path.join(root, 'packages', directory), { recursive: true });
      writeFileSync(
        path.join(root, 'packages', directory, 'package.json'),
        JSON.stringify(manifest),
      );
    };
    write('libs/db-testing', { name: '@nocobase/db-testing' });
    write('plugins/a', {
      name: '@nocobase/app-plugin-a',
      devDependencies: { '@nocobase/db-testing': 'workspace:*' },
    });
    write('tools/app-testing', {
      name: '@nocobase/app-testing',
      dependencies: { '@nocobase/db-testing': 'workspace:*' },
    });
    write('plugins/b', {
      name: '@nocobase/app-plugin-b',
      dependencies: { '@nocobase/app-plugin-a': 'workspace:*' },
    });
    write('plugins/c', {
      name: '@nocobase/app-plugin-c',
      devDependencies: { '@nocobase/app-testing': 'workspace:*' },
    });
    mkdirSync(path.join(root, 'packages/plugins/empty'));
    assert.deepEqual(dbTestingPackages(root), [
      '@nocobase/app-plugin-a',
      '@nocobase/app-plugin-c',
      '@nocobase/app-testing',
      '@nocobase/db-testing',
    ]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('--all finds the ported packages in this repository', () => {
  const names = dbTestingPackages();
  assert.ok(names.includes('@nocobase/db-testing'));
  assert.ok(names.includes('@nocobase/app-testing'));
  assert.ok(names.includes('@nocobase/app-plugin-scheduler'));
  assert.ok(names.includes('@nocobase/app-template-default'));
  assert.equal(new Set(names).size, names.length);
});
