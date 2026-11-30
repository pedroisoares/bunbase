// Where this package's own files are: its package.json, and the modules oclif loads by path (the command table, the
// command_not_found hook and the help class). From `src/` or the compiled `dist/`, that is the directory above this
// module. A standalone executable (`bun build --compile`, which `nocobase cli build --compile` makes) embeds them
// under a virtual root and has no package.json beside them, so its entry says where they are and passes the manifest
// with `useEmbeddedClientPackage` before it runs the CLI.
import { readFileSync } from 'node:fs';
import path from 'node:path';

export interface ClientPackageManifest {
  readonly version: string;
  readonly description?: string;
}

export interface ClientPackageInfo {
  /** The directory oclif resolves `src/…` or `dist/…` against. */
  readonly root: string;
  /** Whether oclif loads the TypeScript sources (`src/*.ts`) rather than the compiled `dist/*.js`. */
  readonly fromSource: boolean;
  readonly manifest: ClientPackageManifest;
}

let embedded: ClientPackageInfo | undefined;
let resolved: ClientPackageInfo | undefined;

/** Called by a standalone executable's entry before the CLI runs: where the embedded modules are, and the manifest. */
export function useEmbeddedClientPackage(info: {
  readonly root: string;
  readonly manifest: ClientPackageManifest;
}): void {
  embedded = { root: info.root, fromSource: false, manifest: info.manifest };
}

/** Whether this process is a standalone executable, which starts itself with no runtime or entry file in front. */
export function isStandaloneExecutable(): boolean {
  return embedded !== undefined;
}

export function clientPackage(): ClientPackageInfo {
  if (embedded) return embedded;
  // src/package-info.ts and dist/package-info.js both sit one level below the package root.
  resolved ??= (() => {
    const root = path.resolve(import.meta.dirname, '..');
    const manifest = JSON.parse(
      readFileSync(path.join(root, 'package.json'), 'utf8'),
    ) as ClientPackageManifest;
    return {
      root,
      fromSource: import.meta.filename.endsWith('.ts'),
      manifest,
    };
  })();
  return resolved;
}
