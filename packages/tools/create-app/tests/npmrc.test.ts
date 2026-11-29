import { describe, expect, it } from 'vitest';
import { buildNpmrcFile } from '../src/lib/npmrc.ts';

describe('buildNpmrcFile', () => {
  it.each(['https://pkg-v3.nocobase.com/', 'https://registry.npmjs.org/'])(
    'persists the explicit scope override %s without changing the global registry',
    (nocobaseRegistry) => {
      const contents = buildNpmrcFile({ nocobaseRegistry });
      expect(contents).toBe(`@nocobase:registry=${nocobaseRegistry}\n`);
      expect(contents).not.toMatch(/^registry=/mu);
    },
  );
  it('writes nothing when no override is supplied, inheriting package-manager registry settings', () => {
    expect(buildNpmrcFile({})).toBe('');
  });
});
