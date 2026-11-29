import { spawn as spawnProcess } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

import { listWorkspacePackages } from './workspace-packages.mjs';

/** Build the application's packages, without following its dependencies' test fixtures. */
export function resolveBuildWorkspacePackages(rootDir) {
  const packages = listWorkspacePackages(rootDir);
  const visited = new Set([path.resolve(rootDir)]);
  const selected = [];
  const visit = (directory, application = false) => {
    const manifest = JSON.parse(
      fs.readFileSync(path.join(directory, 'package.json'), 'utf8'),
    );
    const dependencies = {
      ...(application ? manifest.devDependencies : {}),
      ...manifest.peerDependencies,
      ...manifest.dependencies,
      ...manifest.optionalDependencies,
    };
    for (const [name, version] of Object.entries(dependencies)) {
      if (!version.startsWith('workspace:')) continue;
      const dependency = packages.get(name);
      if (!dependency || visited.has(dependency)) continue;
      visited.add(dependency);
      selected.push(name);
      visit(dependency);
    }
  };
  visit(rootDir, true);
  return selected.sort();
}

/** Keep explicit heap settings and unrelated Node options when supplying the build default. */
export function buildNodeOptions(options = '') {
  return /--max[-_]old[-_]space[-_]size(?:=|\s)/.test(options)
    ? options
    : `${options} --max-old-space-size=6144`.trim();
}

/**
 * Builds the named workspace packages, each after the selected packages it depends on, `concurrency` at a time.
 *
 * `bun run --filter` follows the dependency order too, but starts every package that is ready at once, and a
 * plugin's dependency closure is a few dozen `tsc` runs. Resolves when every build passed; rejects with the first
 * failure after the builds already running have finished.
 */
export async function buildWorkspaceDependencies(
  rootDir,
  names,
  { concurrency = 2, env = process.env, spawn = spawnProcess } = {},
) {
  const packages = listWorkspacePackages(rootDir);
  const selected = new Set(names);
  const waitsFor = new Map();
  // A package without a build script has nothing to wait for and nothing to run, as `--if-present` skipped it.
  const buildable = new Set();
  for (const name of names) {
    const manifest = JSON.parse(
      fs.readFileSync(path.join(packages.get(name), 'package.json'), 'utf8'),
    );
    if (typeof manifest.scripts?.build === 'string') buildable.add(name);
    const dependencies = {
      ...manifest.peerDependencies,
      ...manifest.dependencies,
      ...manifest.optionalDependencies,
      ...manifest.devDependencies,
    };
    waitsFor.set(
      name,
      Object.entries(dependencies)
        .filter(
          ([dependency, version]) =>
            dependency !== name &&
            selected.has(dependency) &&
            String(version).startsWith('workspace:'),
        )
        .map(([dependency]) => dependency),
    );
  }
  // A cycle would never start: drop the edges that close one, in name order.
  const order = [];
  const state = new Map();
  const visit = (name) => {
    if (state.has(name)) return;
    state.set(name, 'visiting');
    for (const dependency of waitsFor.get(name))
      if (state.get(dependency) !== 'visiting') visit(dependency);
    state.set(name, 'done');
    order.push(name);
  };
  for (const name of [...names].sort()) visit(name);
  const position = new Map(order.map((name, index) => [name, index]));
  for (const [name, dependencies] of waitsFor)
    waitsFor.set(
      name,
      dependencies.filter(
        (dependency) => position.get(dependency) < position.get(name),
      ),
    );

  const bun = process.versions.bun ? process.execPath : 'bun';
  const done = new Set();
  const queue = [...order];
  const running = new Set();
  let failure;
  await new Promise((resolve) => {
    const schedule = () => {
      while (!failure && running.size < concurrency) {
        const index = queue.findIndex((name) =>
          waitsFor.get(name).every((dependency) => done.has(dependency)),
        );
        if (index === -1) break;
        const [name] = queue.splice(index, 1);
        if (!buildable.has(name)) {
          done.add(name);
          continue;
        }
        const child = spawn(bun, ['run', 'build'], {
          cwd: packages.get(name),
          env,
          stdio: 'inherit',
        });
        running.add(child);
        const finish = (code) => {
          if (!running.delete(child)) return;
          if (code === 0) done.add(name);
          else failure ??= new Error(`Building ${name} failed.`);
          schedule();
        };
        child.on('error', () => finish(1));
        child.on('close', (code) => finish(code ?? 1));
      }
      if (running.size === 0) resolve();
    };
    schedule();
  });
  if (failure) throw failure;
}
