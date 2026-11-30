// A standalone executable (`nocobase cli build --compile`) embeds this package: its entry names the embedded root and
// manifest, and an installed version records that it carries its own runtime.
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';

import { isStandaloneVersion } from '../src/install.ts';
import {
  clientPackage,
  isStandaloneExecutable,
  useEmbeddedClientPackage,
} from '../src/package-info.ts';
import { removeDir, tempDir } from './helpers.ts';

const dirs: string[] = [];
afterAll(() => {
  for (const dir of dirs) removeDir(dir);
});

function version(manifest: unknown): string {
  const dir = tempDir('standalone-');
  dirs.push(dir);
  mkdirSync(dir, { recursive: true });
  if (manifest !== undefined)
    writeFileSync(path.join(dir, 'package.json'), JSON.stringify(manifest));
  return dir;
}

describe('a standalone version', () => {
  it('is one whose package.json records nocobase.standalone', () => {
    expect(
      isStandaloneVersion(version({ nocobase: { standalone: 'bun-1.4.4' } })),
    ).toBe(true);
    expect(isStandaloneVersion(version({ nocobase: { cli: {} } }))).toBe(false);
    expect(isStandaloneVersion(version(undefined))).toBe(false);
  });
});

describe('the client package', () => {
  it('reads its own manifest from disk, then the one an executable embeds', () => {
    const own = clientPackage();
    expect(isStandaloneExecutable()).toBe(false);
    expect(own.fromSource).toBe(true);
    expect(own.manifest.version).toMatch(/^\d+\.\d+\.\d+/u);
    useEmbeddedClientPackage({
      root: '/$bunfs/root/node_modules/@nocobase/app-cli-client',
      manifest: { version: '9.9.9' },
    });
    expect(isStandaloneExecutable()).toBe(true);
    expect(clientPackage()).toEqual({
      root: '/$bunfs/root/node_modules/@nocobase/app-cli-client',
      fromSource: false,
      manifest: { version: '9.9.9' },
    });
  });
});
