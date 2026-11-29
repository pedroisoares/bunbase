// @vitest-environment node

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import {
  findWorkspaceRoot,
  listWorkspacePackages,
} from '../../src/tools/scripts/utils/workspace-packages.mjs';

const temporaryDirectories: string[] = [];

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

function createDirectory(): string {
  const directory = mkdtempSync(
    path.join(os.tmpdir(), 'nocobase-workspace-packages-'),
  );
  temporaryDirectories.push(directory);
  return directory;
}

function writePackage(directory: string, name: string): string {
  mkdirSync(directory, { recursive: true });
  writeFileSync(path.join(directory, 'package.json'), JSON.stringify({ name }));
  return directory;
}

/** A monorepo whose product application sits at the repository root, beside `packages/`. */
function createMonorepo(patterns: readonly string[]): string {
  const root = createDirectory();
  writeFileSync(
    path.join(root, 'package.json'),
    JSON.stringify({ private: true, workspaces: patterns }),
  );
  writePackage(path.join(root, 'acme'), 'acme');
  writePackage(
    path.join(root, 'packages', 'plugins', 'plugin-demo'),
    '@fixture/plugin-demo',
  );
  writePackage(path.join(root, 'packages', 'templates', 'app'), '@fixture/app');
  writePackage(
    path.join(
      root,
      'packages',
      'plugins',
      'plugin-demo',
      'node_modules',
      'dep',
    ),
    'dep',
  );
  return root;
}

describe('listWorkspacePackages', () => {
  it('includes the root application and its internal packages without discovering neighbouring projects', () => {
    const parent = createDirectory();
    const root = path.join(parent, 'app');
    mkdirSync(root, { recursive: true });
    writeFileSync(
      path.join(root, 'package.json'),
      JSON.stringify({
        name: '@fixture/root-app',
        workspaces: { packages: ['packages/*', '!packages/excluded'] },
      }),
    );
    const shared = writePackage(
      path.join(root, 'packages', 'shared'),
      '@fixture/shared',
    );
    writePackage(path.join(root, 'packages', 'excluded'), '@fixture/excluded');
    writePackage(path.join(parent, 'other'), '@fixture/other');
    expect(listWorkspacePackages(root)).toEqual(
      new Map([
        ['@fixture/root-app', root],
        ['@fixture/shared', shared],
      ]),
    );
  });

  it('reads the workspace declaration, so an application at the repository root finds the packages under packages/', () => {
    const root = createMonorepo(['packages/*/*', 'acme']);

    expect(listWorkspacePackages(path.join(root, 'acme'))).toEqual(
      new Map([
        ['acme', path.join(root, 'acme')],
        [
          '@fixture/plugin-demo',
          path.join(root, 'packages', 'plugins', 'plugin-demo'),
        ],
        ['@fixture/app', path.join(root, 'packages', 'templates', 'app')],
      ]),
    );
  });

  it('gives an application under packages/ the same neighbours', () => {
    const root = createMonorepo(['packages/*/*', 'acme']);

    expect(
      [
        ...listWorkspacePackages(
          path.join(root, 'packages', 'templates', 'app'),
        ).keys(),
      ].sort(),
    ).toEqual(['@fixture/app', '@fixture/plugin-demo', 'acme']);
  });

  it("applies the declaration's exclusions", () => {
    const root = createMonorepo([
      'packages/*/*',
      'acme',
      '!packages/templates/*',
    ]);

    expect(
      [...listWorkspacePackages(path.join(root, 'acme')).keys()].sort(),
    ).toEqual(['@fixture/plugin-demo', 'acme']);
  });

  it('keeps scanning beside a generated application whose package.json declares no workspaces', () => {
    const parent = createDirectory();
    const app = path.join(parent, 'crm');
    mkdirSync(app, { recursive: true });
    writeFileSync(
      path.join(app, 'package.json'),
      JSON.stringify({ name: 'crm', trustedDependencies: ['esbuild'] }),
    );
    writePackage(path.join(parent, 'plugin-local'), '@fixture/plugin-local');

    expect(findWorkspaceRoot(app)).toBeUndefined();
    expect([...listWorkspacePackages(app).keys()].sort()).toEqual([
      '@fixture/plugin-local',
      'crm',
    ]);
  });
});
