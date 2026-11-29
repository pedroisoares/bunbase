import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  BUNFIG_FILE,
  buildBunfig,
  ensureBunWorkspace,
  TRUSTED_DEPENDENCIES,
} from '../src/lib/bun-workspace.ts';

const created: string[] = [];

afterEach(async () => {
  await Promise.all(
    created
      .splice(0)
      .map((directory) => rm(directory, { force: true, recursive: true })),
  );
});

async function project(manifest: Record<string, unknown>): Promise<string> {
  const directory = await mkdtemp(
    path.join(os.tmpdir(), 'create-app-workspace-'),
  );
  created.push(directory);
  await writeFile(
    path.join(directory, 'package.json'),
    JSON.stringify(manifest),
    'utf8',
  );
  return directory;
}

async function manifestOf(directory: string): Promise<Record<string, unknown>> {
  return JSON.parse(
    await readFile(path.join(directory, 'package.json'), 'utf8'),
  );
}

describe('TRUSTED_DEPENDENCIES', () => {
  it('runs the install scripts of esbuild and the Oracle driver', () => {
    expect(TRUSTED_DEPENDENCIES).toEqual(['esbuild', 'oracledb']);
  });

  /**
   * `better-sqlite3` loads the prebuilt binary it ships before looking for a compiled one, so its implicit
   * `node-gyp rebuild` compiles nothing on a supported platform, yet still needs `make`. Leaving it untrusted keeps
   * the install working on a machine without a C++ toolchain.
   */
  it('leaves the better-sqlite3 build untrusted', () => {
    expect(TRUSTED_DEPENDENCIES).not.toContain('better-sqlite3');
  });

  it("matches the repository's own trusted dependencies", async () => {
    const root = JSON.parse(
      await readFile(
        path.resolve(import.meta.dirname, '../../../../package.json'),
        'utf8',
      ),
    ) as { trustedDependencies: string[] };
    for (const name of TRUSTED_DEPENDENCIES)
      expect(root.trustedDependencies).toContain(name);
  });
});

describe('ensureBunWorkspace', () => {
  it('declares the internal packages workspace, the trusted dependencies and the isolated linker', async () => {
    const directory = await project({ name: 'crm' });

    await ensureBunWorkspace(directory);

    expect(await manifestOf(directory)).toEqual({
      name: 'crm',
      workspaces: ['packages/*'],
      trustedDependencies: ['esbuild', 'oracledb'],
    });
    expect(await readFile(path.join(directory, BUNFIG_FILE), 'utf8')).toBe(
      buildBunfig(),
    );
    expect(buildBunfig()).toMatch(/^\[install\]$/mu);
    expect(buildBunfig()).toMatch(/^linker = "isolated"$/mu);
  });

  it("keeps the template's own workspaces and adds to its trusted dependencies", async () => {
    const directory = await project({
      name: 'crm',
      workspaces: { packages: ['packages/*', 'tools/*'] },
      trustedDependencies: ['sharp', 'esbuild'],
    });

    await ensureBunWorkspace(directory);

    expect(await manifestOf(directory)).toMatchObject({
      workspaces: { packages: ['packages/*', 'tools/*'] },
      trustedDependencies: ['sharp', 'esbuild', 'oracledb'],
    });
  });

  it("keeps a template's own bunfig.toml", async () => {
    const directory = await project({ name: 'crm' });
    await writeFile(
      path.join(directory, BUNFIG_FILE),
      '[install]\nlinker = "hoisted"\n',
    );

    await ensureBunWorkspace(directory);

    expect(await readFile(path.join(directory, BUNFIG_FILE), 'utf8')).toBe(
      '[install]\nlinker = "hoisted"\n',
    );
  });
});
