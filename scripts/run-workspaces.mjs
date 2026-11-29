#!/usr/bin/env node
// Runs a package.json script in the workspace packages, each after the workspace packages it depends on, at most
// four at a time.
//
//   bun scripts/run-workspaces.mjs <script> [--filter <filter>]… [--concurrency <n>] [--no-bail] [--no-sort] [--bun] [-- <arguments>]
//
// This is the counterpart of `pnpm -r --if-present <script>`, which the root scripts used before Bun became the
// package manager. `bun run --filter '*' <script>` also follows the dependency order, but it starts every package that
// is ready at once: for `build` and `typecheck` that is every package's `tsc` together, which exhausts the memory of
// a 16 GB machine. Packages without the script are skipped. Filters take pnpm's syntax (see `selectWorkspacePackages`
// in scripts/lib/workspace.mjs): a name or name glob, a `./` path, `<filter>...` for its dependencies too,
// `...<filter>` for its dependents too, and `!<filter>` to leave packages out.
//
// The first failure stops new packages from starting; the ones already running finish, and the run exits non-zero.
// `--no-bail` runs every package and reports all failures at the end. WORKSPACE_CONCURRENCY sets the default limit.
// `--bun` runs each script with `bun --bun run`, so that the tools it starts through a `node` shebang, such as Vitest,
// run on the Bun runtime instead of Node.js.
import { spawn } from 'node:child_process';
import process from 'node:process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  REPO_ROOT,
  listWorkspacePackages,
  selectWorkspacePackages,
  topologicalOrder,
  workspaceDependencyGraph,
} from './lib/workspace.mjs';

export const DEFAULT_CONCURRENCY = 4;

export class RunWorkspacesUsageError extends Error {}

export function parseRunWorkspacesArguments(argv, env = process.env) {
  const filters = [];
  const scriptArguments = [];
  let script;
  let concurrency = Number(env.WORKSPACE_CONCURRENCY) || DEFAULT_CONCURRENCY;
  let bail = true;
  let sort = true;
  let bun = false;
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === '--') {
      scriptArguments.push(...argv.slice(index + 1));
      break;
    }
    if (argument === '--filter' || argument === '-F') {
      const value = argv[index + 1];
      if (!value)
        throw new RunWorkspacesUsageError(`${argument} needs a value.`);
      filters.push(value);
      index += 1;
    } else if (argument.startsWith('--filter=')) {
      filters.push(argument.slice('--filter='.length));
    } else if (argument === '--concurrency' || argument === '-c') {
      concurrency = Number(argv[index + 1]);
      index += 1;
    } else if (argument.startsWith('--concurrency=')) {
      concurrency = Number(argument.slice('--concurrency='.length));
    } else if (argument === '--no-bail') {
      bail = false;
    } else if (argument === '--no-sort') {
      sort = false;
    } else if (argument === '--bun') {
      bun = true;
    } else if (argument === '--if-present') {
      // Always on: a package without the script is skipped.
    } else if (!script && !argument.startsWith('-')) {
      script = argument;
    } else {
      throw new RunWorkspacesUsageError(
        `Unexpected argument "${argument}". Pass script arguments after a standalone --.`,
      );
    }
  }
  if (!script) {
    throw new RunWorkspacesUsageError(
      'Usage: bun scripts/run-workspaces.mjs <script> [--filter <filter>]… [--concurrency <n>] [--no-bail] [--no-sort] [--bun] [-- <arguments>]',
    );
  }
  if (!Number.isInteger(concurrency) || concurrency < 1) {
    throw new RunWorkspacesUsageError(
      '--concurrency needs a positive whole number.',
    );
  }
  return { script, filters, concurrency, bail, sort, bun, scriptArguments };
}

/** The packages to run, in dependency order, with the workspace dependencies each one waits for. */
export function planWorkspaceRun(
  { script, filters, sort = true },
  root = REPO_ROOT,
) {
  const all = listWorkspacePackages(root);
  const selected = selectWorkspacePackages(all, filters).filter(
    ({ manifest }) => typeof manifest.scripts?.[script] === 'string',
  );
  const ordered = topologicalOrder(selected);
  const names = new Set(ordered.map(({ name }) => name));
  const graph = workspaceDependencyGraph(all);
  // Wait only on the selected packages, but through unselected ones too: a package two hops away still has to
  // finish first.
  const waitsFor = new Map();
  for (const { name } of ordered) {
    const reached = new Set();
    const stack = [...(graph.get(name) ?? [])];
    while (stack.length > 0) {
      const dependency = stack.pop();
      if (reached.has(dependency)) continue;
      reached.add(dependency);
      if (!names.has(dependency)) stack.push(...(graph.get(dependency) ?? []));
    }
    waitsFor.set(
      name,
      [...reached].filter((dependency) => names.has(dependency)),
    );
  }
  // `--no-sort` starts each package as soon as a slot is free, as `pnpm -r --no-sort` did: right for tests, which read
  // sources rather than what their dependencies build.
  if (!sort) {
    for (const name of waitsFor.keys()) waitsFor.set(name, []);
  }
  // Cycles: a package that waits on one ordered after it would never start.
  const position = new Map(ordered.map(({ name }, index) => [name, index]));
  for (const [name, dependencies] of waitsFor) {
    waitsFor.set(
      name,
      dependencies.filter(
        (dependency) => position.get(dependency) < position.get(name),
      ),
    );
  }
  return { packages: ordered, waitsFor };
}

function bunCommand() {
  return process.versions.bun ? process.execPath : 'bun';
}

function prefixLines(stream, prefix, target) {
  let pending = '';
  stream.setEncoding('utf8');
  stream.on('data', (chunk) => {
    pending += chunk;
    const lines = pending.split('\n');
    pending = lines.pop();
    for (const line of lines) target.write(`${prefix}${line}\n`);
  });
  stream.on('end', () => {
    if (pending) target.write(`${prefix}${pending}\n`);
  });
}

function runOne(
  workspacePackage,
  script,
  scriptArguments,
  { bun = false } = {},
) {
  const prefix = `${workspacePackage.relativeDir} ${script}: `;
  return new Promise((resolve) => {
    const child = spawn(
      bunCommand(),
      [...(bun ? ['--bun'] : []), 'run', script, ...scriptArguments],
      {
        cwd: workspacePackage.dir,
        env: process.env,
        stdio: ['ignore', 'pipe', 'pipe'],
      },
    );
    prefixLines(child.stdout, prefix, process.stdout);
    prefixLines(child.stderr, prefix, process.stderr);
    child.on('error', (error) => {
      process.stderr.write(`${prefix}${error.message}\n`);
      resolve(1);
    });
    child.on('close', (code, signal) => resolve(signal ? 1 : (code ?? 1)));
  });
}

export async function runWorkspaces(options, root = REPO_ROOT) {
  const { packages, waitsFor } = planWorkspaceRun(options, root);
  if (packages.length === 0) {
    console.log(`No workspace package has a "${options.script}" script.`);
    return 0;
  }
  const done = new Set();
  const failed = [];
  const failedNames = new Set();
  const skipped = [];
  const running = new Map();
  const queue = [...packages];
  let stopped = false;

  await new Promise((resolve) => {
    const schedule = () => {
      // Whatever waits on a failed package cannot run.
      for (let index = queue.length - 1; index >= 0; index -= 1) {
        if (
          waitsFor
            .get(queue[index].name)
            .some((dependency) => failedNames.has(dependency))
        ) {
          const [blocked] = queue.splice(index, 1);
          failedNames.add(blocked.name);
          skipped.push(blocked);
        }
      }
      while (!stopped && running.size < options.concurrency) {
        const index = queue.findIndex(({ name }) =>
          waitsFor.get(name).every((dependency) => done.has(dependency)),
        );
        if (index === -1) break;
        const [next] = queue.splice(index, 1);
        running.set(
          next.name,
          runOne(next, options.script, options.scriptArguments, {
            bun: options.bun,
          }).then((code) => {
            running.delete(next.name);
            if (code === 0) {
              done.add(next.name);
            } else {
              failed.push(next);
              failedNames.add(next.name);
              if (options.bail) stopped = true;
            }
            schedule();
          }),
        );
      }
      if (running.size === 0) resolve();
    };
    schedule();
  });

  if (failed.length > 0) {
    for (const workspacePackage of failed) {
      console.error(
        `${workspacePackage.relativeDir}: "${options.script}" failed.`,
      );
    }
    for (const workspacePackage of skipped) {
      console.error(
        `${workspacePackage.relativeDir}: skipped, a workspace dependency failed.`,
      );
    }
    return 1;
  }
  return 0;
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  try {
    const options = parseRunWorkspacesArguments(process.argv.slice(2));
    process.exitCode = await runWorkspaces(options);
  } catch (error) {
    if (error instanceof RunWorkspacesUsageError) {
      console.error(error.message);
      process.exitCode = 2;
    } else {
      throw error;
    }
  }
}
