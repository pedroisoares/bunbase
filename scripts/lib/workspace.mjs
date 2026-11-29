// The Bun workspace as the repository scripts see it: the root package.json's `workspaces.packages` globs, the
// packages they match, and the dependency graph between them.
//
// The root package.json is the only description of the workspace: `workspaces.packages`, `workspaces.catalog`,
// `overrides` and `trustedDependencies` are what `bun install` reads, and bun.lock pins what it resolves. Every
// script that needs the package list, the catalog or the order to build in reads it through this module rather than
// parsing package.json itself.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const REPO_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  '..',
);

const DEPENDENCY_FIELDS = [
  'dependencies',
  'devDependencies',
  'peerDependencies',
  'optionalDependencies',
];

export function readRootManifest(root = REPO_ROOT) {
  return JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));
}

/** The `workspaces.packages` globs, from either the object or the array form of `workspaces`. */
export function workspacePatterns(manifest) {
  const { workspaces } = manifest;
  if (Array.isArray(workspaces)) return [...workspaces];
  return [...(workspaces?.packages ?? [])];
}

/** The default catalog, which `catalog:` references resolve against. */
export function workspaceCatalog(manifest) {
  const { workspaces } = manifest;
  return {
    ...(manifest.catalog ?? {}),
    ...(Array.isArray(workspaces) ? {} : (workspaces?.catalog ?? {})),
  };
}

function globToRegExp(pattern) {
  let source = '';
  for (let index = 0; index < pattern.length; index += 1) {
    const char = pattern[index];
    if (char === '*') {
      if (pattern[index + 1] === '*') {
        source += '.*';
        index += 1;
      } else {
        source += '[^/]*';
      }
    } else if ('\\^$+?.()|{}[]'.includes(char)) {
      source += `\\${char}`;
    } else {
      source += char;
    }
  }
  return new RegExp(`^${source}$`, 'u');
}

/**
 * The directories, relative to `root`, that a workspace glob matches and that hold a package.json. Only `*` and `**`
 * are supported, which is all the workspace uses; `node_modules` is never entered.
 */
export function expandWorkspacePattern(root, pattern) {
  const normalized = pattern.replace(/\/+$/u, '');
  const segments = normalized.split('/');
  const literal = [];
  for (const segment of segments) {
    if (segment.includes('*')) break;
    literal.push(segment);
  }
  if (literal.length === segments.length) {
    return existsSync(path.join(root, normalized, 'package.json'))
      ? [normalized]
      : [];
  }
  const matcher = globToRegExp(normalized);
  const maxDepth = normalized.includes('**')
    ? Number.POSITIVE_INFINITY
    : segments.length;
  const matches = [];
  const walk = (relative, depth) => {
    if (depth > maxDepth) return;
    let entries;
    try {
      entries = readdirSync(path.join(root, relative), { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (!entry.isDirectory() || entry.name === 'node_modules') continue;
      if (entry.name.startsWith('.')) continue;
      const child = relative ? `${relative}/${entry.name}` : entry.name;
      if (
        matcher.test(child) &&
        existsSync(path.join(root, child, 'package.json'))
      ) {
        matches.push(child);
      }
      walk(child, depth + 1);
    }
  };
  walk(literal.join('/'), literal.length);
  return matches.sort();
}

/**
 * Every workspace package: `{ name, dir, relativeDir, manifest }`, sorted by directory. The root package is not
 * included, as `pnpm -r` and `bun run --filter '*'` leave it out.
 */
export function listWorkspacePackages(root = REPO_ROOT) {
  const manifest = readRootManifest(root);
  const directories = new Set();
  for (const pattern of workspacePatterns(manifest)) {
    if (pattern.startsWith('!')) continue;
    for (const match of expandWorkspacePattern(root, pattern))
      directories.add(match);
  }
  for (const pattern of workspacePatterns(manifest)) {
    if (!pattern.startsWith('!')) continue;
    const matcher = globToRegExp(pattern.slice(1).replace(/\/+$/u, ''));
    for (const directory of [...directories])
      if (matcher.test(directory)) directories.delete(directory);
  }
  return [...directories]
    .filter((relativeDir) => {
      try {
        return statSync(path.join(root, relativeDir)).isDirectory();
      } catch {
        return false;
      }
    })
    .map((relativeDir) => {
      const dir = path.join(root, relativeDir);
      const packageManifest = JSON.parse(
        readFileSync(path.join(dir, 'package.json'), 'utf8'),
      );
      return {
        name: packageManifest.name,
        dir,
        relativeDir,
        manifest: packageManifest,
      };
    })
    .filter((workspacePackage) => workspacePackage.name)
    .sort((left, right) => left.relativeDir.localeCompare(right.relativeDir));
}

/** The workspace packages each package depends on, by name, through any dependency field. */
export function workspaceDependencyGraph(packages) {
  const names = new Set(
    packages.map((workspacePackage) => workspacePackage.name),
  );
  const graph = new Map();
  for (const workspacePackage of packages) {
    const dependencies = new Set();
    for (const field of DEPENDENCY_FIELDS) {
      for (const [name, spec] of Object.entries(
        workspacePackage.manifest[field] ?? {},
      )) {
        if (name === workspacePackage.name || !names.has(name)) continue;
        // A published range on a workspace name still links the workspace copy when it satisfies it; only an
        // explicit `npm:` alias points elsewhere.
        if (typeof spec === 'string' && spec.startsWith('npm:')) continue;
        dependencies.add(name);
      }
    }
    graph.set(workspacePackage.name, dependencies);
  }
  return graph;
}

function closure(start, edges) {
  const seen = new Set();
  const stack = [...start];
  while (stack.length > 0) {
    const name = stack.pop();
    if (seen.has(name)) continue;
    seen.add(name);
    for (const next of edges.get(name) ?? []) stack.push(next);
  }
  return seen;
}

function matchesName(pattern, workspacePackage) {
  if (pattern.startsWith('./') || pattern.startsWith('../')) {
    const relative = path.posix.normalize(pattern).replace(/\/+$/u, '');
    const directory = workspacePackage.relativeDir.split(path.sep).join('/');
    if (!relative.includes('*')) {
      return directory === relative || directory.startsWith(`${relative}/`);
    }
    return globToRegExp(relative).test(directory);
  }
  return globToRegExp(pattern).test(workspacePackage.name);
}

/**
 * The packages a list of pnpm-style filters selects. A filter is a package name, a name glob (`@nocobase/app-*`), or
 * a `./` path; `<filter>...` adds what it depends on, `...<filter>` what depends on it, and `!<filter>` removes what
 * it matches. No filters selects every package.
 */
export function selectWorkspacePackages(packages, filters = []) {
  if (filters.length === 0) return [...packages];
  const graph = workspaceDependencyGraph(packages);
  const dependents = new Map(packages.map(({ name }) => [name, new Set()]));
  for (const [name, dependencies] of graph)
    for (const dependency of dependencies) dependents.get(dependency).add(name);

  const included = new Set();
  const excluded = new Set();
  const positives = filters.filter((filter) => !filter.startsWith('!'));
  for (const raw of filters) {
    const negative = raw.startsWith('!');
    let filter = negative ? raw.slice(1) : raw;
    let withDependencies = false;
    let withDependents = false;
    if (filter.endsWith('...')) {
      withDependencies = true;
      filter = filter.slice(0, -3);
    }
    if (filter.startsWith('...')) {
      withDependents = true;
      filter = filter.slice(3);
    }
    // `pkg^...` and `...^pkg` select the relatives without the package itself.
    let withoutSelf = false;
    if (filter.endsWith('^')) {
      withoutSelf = true;
      filter = filter.slice(0, -1);
    }
    if (filter.startsWith('^')) {
      withoutSelf = true;
      filter = filter.slice(1);
    }
    const matched = packages
      .filter((workspacePackage) => matchesName(filter, workspacePackage))
      .map(({ name }) => name);
    let selected = new Set(withoutSelf ? [] : matched);
    if (withDependencies) {
      const reached = closure(matched, graph);
      for (const name of reached)
        if (!withoutSelf || !matched.includes(name)) selected.add(name);
    }
    if (withDependents) {
      const reached = closure(matched, dependents);
      for (const name of reached)
        if (!withoutSelf || !matched.includes(name)) selected.add(name);
    }
    const target = negative ? excluded : included;
    for (const name of selected) target.add(name);
  }
  if (positives.length === 0)
    for (const { name } of packages) included.add(name);
  return packages.filter(
    ({ name }) => included.has(name) && !excluded.has(name),
  );
}

/**
 * The packages in an order where each comes after the workspace packages it depends on, with the remaining cycles
 * broken by directory order, as pnpm does.
 */
export function topologicalOrder(packages) {
  const graph = workspaceDependencyGraph(packages);
  const selected = new Set(packages.map(({ name }) => name));
  const byName = new Map(
    packages.map((workspacePackage) => [
      workspacePackage.name,
      workspacePackage,
    ]),
  );
  const ordered = [];
  const state = new Map();
  const visit = (name) => {
    if (state.get(name) === 'done' || state.get(name) === 'visiting') return;
    state.set(name, 'visiting');
    for (const dependency of graph.get(name) ?? [])
      if (selected.has(dependency)) visit(dependency);
    state.set(name, 'done');
    ordered.push(byName.get(name));
  };
  for (const { name } of packages) visit(name);
  return ordered;
}
