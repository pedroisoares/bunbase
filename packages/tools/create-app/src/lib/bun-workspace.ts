import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

export const BUNFIG_FILE = 'bunfig.toml';

/**
 * Dependencies whose install scripts a generated application runs.
 *
 * Bun runs the install script of a dependency only when the project's `package.json` lists it under
 * `trustedDependencies`, and skips every other one without failing the install. `esbuild` and `oracledb` need theirs:
 * esbuild's places its platform binary, and oracledb's prepares its native client. Database drivers are listed
 * whichever database was chosen: listing them costs nothing and means switching an app's database later just works.
 *
 * Everything else is skipped by leaving it out. `better-sqlite3` ships prebuilt binaries for every platform NocoBase
 * supports and loads them before looking for a compiled one, so its implicit `node-gyp rebuild` compiles nothing, yet
 * it would still need `make` and fail the install on a machine without a C++ toolchain, such as a slim container.
 * `tesseract.js`'s script only prints a donation notice, and just-bash's optional archive codecs
 * (`@mongodb-js/zstd`, `node-liblzma`) are outside the configured virtual command set. The list mirrors the
 * repository's own `trustedDependencies`, so an application and the monorepo decide the same packages the same way.
 */
export const TRUSTED_DEPENDENCIES: readonly string[] = ['esbuild', 'oracledb'];

/** Where a generated application keeps its reusable internal packages; the application stays at the root. */
export const WORKSPACE_PACKAGES: readonly string[] = ['packages/*'];

/**
 * The `bunfig.toml` a generated application starts with.
 *
 * The isolated linker gives each package a `node_modules` holding only what it declares, as pnpm did, so an internal
 * package under `packages/` cannot import a dependency it forgot to declare and break once it is published.
 */
export function buildBunfig(): string {
  return [
    "# Bun's install settings for this application. See https://bun.sh/docs/runtime/bunfig#install.",
    '',
    '[install]',
    '# Each package resolves only the dependencies it declares, so an internal package under packages/ cannot',
    '# import something it forgot to declare.',
    'linker = "isolated"',
    '',
  ].join('\n');
}

/**
 * Writes the workspace settings into the generated project, merging into whatever the template already shipped.
 *
 * A template may declare its own `workspaces`, `trustedDependencies` or `bunfig.toml`; replacing them would drop
 * settings it deliberately set, so an existing `workspaces` field and `bunfig.toml` are kept as they are, and the
 * trusted dependencies are added to the template's own list.
 */
export async function ensureBunWorkspace(
  directory: string,
  trusted: readonly string[] = TRUSTED_DEPENDENCIES,
): Promise<void> {
  const manifestPath = path.join(directory, 'package.json');
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8')) as Record<
    string,
    unknown
  >;
  manifest.workspaces ??= [...WORKSPACE_PACKAGES];
  const existing = Array.isArray(manifest.trustedDependencies)
    ? (manifest.trustedDependencies as string[])
    : [];
  manifest.trustedDependencies = [...new Set([...existing, ...trusted])];
  await writeFile(
    manifestPath,
    `${JSON.stringify(manifest, null, 2)}\n`,
    'utf8',
  );

  const bunfig = path.join(directory, BUNFIG_FILE);
  try {
    await writeFile(bunfig, buildBunfig(), { encoding: 'utf8', flag: 'wx' });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
  }
}
