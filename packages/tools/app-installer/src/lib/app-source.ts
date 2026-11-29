import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { extract } from 'tar';
import { EXIT_INVALID, InstallerError, isInstallerError } from './errors.ts';
import type { Layout } from './layout.ts';
import type { Reporter } from './output.ts';
import { unpackRelease, type PreparedRelease } from './release.ts';
import { CommandFailedError, tail, type RunCommand } from './run-command.ts';

export interface AppSpec {
  package: string;
  selector: string;
}

/** The oldest Bun that builds an application: the one the repository builds and tests with. */
export const MINIMUM_BUN_VERSION = '1.4.4';

/** Whether `bun --version` printed a release at least {@link MINIMUM_BUN_VERSION}. */
export function bunVersionSupported(version: string): boolean {
  const parse = (value: string) =>
    /^(\d+)\.(\d+)\.(\d+)/u.exec(value)?.slice(1).map(Number);
  const actual = parse(version);
  const minimum = parse(MINIMUM_BUN_VERSION)!;
  if (!actual) return false;
  for (let index = 0; index < 3; index++)
    if (actual[index] !== minimum[index]) return actual[index] > minimum[index];
  return true;
}

/** Bare names are official applications; other publishers use their full scoped package name. */
export function parseAppSpec(value: string): AppSpec {
  const match =
    /^(?:(@[a-z0-9][a-z0-9._-]*\/[a-z0-9][a-z0-9._-]*)|([a-z0-9][a-z0-9._-]*))(?:@([a-zA-Z0-9][a-zA-Z0-9.+_-]*))?$/u.exec(
      value,
    );
  if (!match) {
    throw new InstallerError(
      'INVALID_USAGE',
      '--app expects an application name, optionally followed by @<version or tag>, e.g. @acme/crm or @acme/crm@beta.',
      { exitCode: EXIT_INVALID },
    );
  }
  return {
    package: match[1] ?? `@nocobase/${match[2]}`,
    selector: match[3] ?? 'latest',
  };
}

/** Explicit application scope prevents a user's scoped registry from overriding --registry. */
function registryArgs(packageName: string, registry: string): string[] {
  return [
    `--registry=${registry}`,
    `--${packageName.split('/')[0]}:registry=${registry}`,
  ];
}

/** npm handles the user's registry authentication; resolve once, then pack that exact version. */
export async function resolveApp(
  spec: AppSpec,
  registry: string,
  run: RunCommand,
): Promise<AppSpec> {
  // Validate selectors read from state or --to as well as those supplied to install.
  parseAppSpec(`${spec.package}@${spec.selector}`);
  try {
    const result = await run(
      'npm',
      [
        'view',
        `${spec.package}@${spec.selector}`,
        'name',
        'version',
        '--json',
        ...registryArgs(spec.package, registry),
      ],
      { timeoutMs: 120_000 },
    );
    const metadata = JSON.parse(result.stdout) as {
      name?: string;
      version?: string;
    };
    if (
      metadata.name !== spec.package ||
      !metadata.version ||
      !/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/u.test(
        metadata.version,
      )
    ) {
      throw new InstallerError(
        'APP_INVALID',
        `The registry did not resolve ${spec.package}@${spec.selector} to one application version.`,
      );
    }
    return { package: spec.package, selector: metadata.version };
  } catch (error) {
    if (isInstallerError(error)) throw error;
    throw new InstallerError(
      'APP_RESOLVE_FAILED',
      `Could not resolve ${spec.package}@${spec.selector} from ${registry}.`,
      {
        cause: error,
        ...(error instanceof CommandFailedError
          ? { details: { output: tail(`${error.stdout}\n${error.stderr}`) } }
          : {}),
      },
    );
  }
}

/** Build the published application itself, without scaffolding or rewriting its identity. */
export async function buildApp(options: {
  app: AppSpec;
  registry: string;
  layout: Layout;
  run: RunCommand;
  reporter: Reporter;
}): Promise<PreparedRelease> {
  const { app, registry, layout, run, reporter } = options;
  const temporary = await mkdtemp(
    path.join(os.tmpdir(), 'nocobase-app-build-'),
  );
  const env = {
    ...process.env,
    npm_config_registry: registry,
    NPM_CONFIG_REGISTRY: registry,
    CI: 'true',
  };
  try {
    const bun = await run('bun', ['--version'], { cwd: temporary, env });
    if (!bunVersionSupported(bun.stdout.trim())) {
      throw new InstallerError(
        'BUN_REQUIRED',
        `Installing an npm application requires Bun ${MINIMUM_BUN_VERSION} or later.`,
        { exitCode: EXIT_INVALID },
      );
    }
    reporter.progress(`Downloading ${app.package}@${app.selector}`);
    const packed = await run(
      'npm',
      [
        'pack',
        `${app.package}@${app.selector}`,
        '--ignore-scripts',
        '--json',
        ...registryArgs(app.package, registry),
      ],
      { cwd: temporary, env, timeoutMs: 120_000 },
    );
    const entries = JSON.parse(packed.stdout) as { filename: string }[];
    const filename = entries[0]?.filename;
    if (!filename || filename !== path.basename(filename))
      throw new InstallerError(
        'APP_INVALID',
        'npm pack returned no application tarball.',
      );
    extract({
      file: path.join(temporary, filename),
      cwd: temporary,
      strip: 1,
      strict: true,
      sync: true,
    });
    const manifest = JSON.parse(
      await readFile(path.join(temporary, 'package.json'), 'utf8'),
    ) as {
      name?: string;
      version?: string;
      nocobase?: { templateKind?: string };
      scripts?: { build?: string };
    };
    if (
      manifest.name !== app.package ||
      manifest.version !== app.selector ||
      manifest.nocobase?.templateKind !== 'app' ||
      !manifest.scripts?.build
    ) {
      throw new InstallerError(
        'APP_INVALID',
        `${app.package}@${app.selector} is not a buildable NocoBase application package.`,
        { exitCode: EXIT_INVALID },
      );
    }
    // Bun runs only the install scripts of trusted dependencies: the ones a NocoBase build needs are added to the
    // application's own list. better-sqlite3 loads its bundled prebuilt binaries and stays untrusted.
    const manifestFile = path.join(temporary, 'package.json');
    const buildManifest = JSON.parse(
      await readFile(manifestFile, 'utf8'),
    ) as Record<string, unknown>;
    buildManifest.trustedDependencies = [
      ...new Set([
        ...(Array.isArray(buildManifest.trustedDependencies)
          ? (buildManifest.trustedDependencies as string[])
          : []),
        'esbuild',
        'oracledb',
      ]),
    ];
    await writeFile(
      manifestFile,
      `${JSON.stringify(buildManifest, null, 2)}\n`,
    );
    const npmrc = path.join(temporary, '.npmrc');
    await writeFile(
      npmrc,
      `\nregistry=${registry}\n@nocobase:registry=${registry}\n${app.package.split('/')[0]}:registry=${registry}\n`,
      { flag: 'a' },
    );
    reporter.progress(
      `Installing build dependencies for ${app.package}@${app.selector}`,
    );
    await run('bun', ['install', `--registry=${registry}`], {
      cwd: temporary,
      env,
      timeoutMs: 20 * 60_000,
    });
    reporter.progress(
      `Building ${app.package}@${app.selector} for this server`,
    );
    await run('bun', ['run', 'build', '--tar'], {
      cwd: temporary,
      env,
      timeoutMs: 30 * 60_000,
    });
    const prepared = await unpackRelease({
      layout,
      archive: path.join(temporary, 'storage/exports/dist.tar.gz'),
    });
    if (prepared.appName !== app.package || prepared.version !== app.selector) {
      if (!prepared.reused)
        await rm(path.dirname(prepared.dir), { recursive: true, force: true });
      throw new InstallerError(
        'APP_INVALID',
        'The build changed the published application name or version.',
      );
    }
    return prepared;
  } catch (error) {
    if (isInstallerError(error)) throw error;
    throw new InstallerError(
      'APP_BUILD_FAILED',
      `Building ${app.package}@${app.selector} failed: ${error instanceof Error ? error.message : String(error)}`,
      {
        cause: error,
        ...(error instanceof CommandFailedError
          ? { details: { output: tail(`${error.stdout}\n${error.stderr}`) } }
          : {}),
      },
    );
  } finally {
    await rm(temporary, { recursive: true, force: true });
  }
}
