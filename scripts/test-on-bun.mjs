#!/usr/bin/env bun
// Runs every workspace package's `test` script with Vitest on the Bun runtime, except the packages listed in
// scripts/bun-test-exclusions.json, each with the reason its suite does not pass on Bun yet.
//
//   bun scripts/test-on-bun.mjs [--filter <filter>]… [--concurrency <n>]
//
// The Node.js run (`bun run test`) stays the reference. This one keeps the packages that already pass on Bun from
// regressing there. Vitest 4 only runs on Bun with the patch in patches/, see .agents/rules/bun-runtime.md.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

import {
  RunWorkspacesUsageError,
  parseRunWorkspacesArguments,
  runWorkspaces,
} from './run-workspaces.mjs';
import { REPO_ROOT } from './lib/workspace.mjs';

export const EXCLUSIONS_FILE = path.join(
  REPO_ROOT,
  'scripts',
  'bun-test-exclusions.json',
);

/** The excluded packages, as `{ [name]: reason }`. */
export function readBunTestExclusions(file = EXCLUSIONS_FILE) {
  const exclusions = JSON.parse(readFileSync(file, 'utf8'));
  for (const [name, reason] of Object.entries(exclusions)) {
    if (typeof reason !== 'string' || reason.trim() === '')
      throw new Error(`${file}: ${name} needs the reason it is excluded.`);
  }
  return exclusions;
}

/** The run-workspaces options for the Bun run: `test` everywhere, on Bun, without the excluded packages. */
export function bunTestOptions(argv, exclusions) {
  const options = parseRunWorkspacesArguments(['test', ...argv]);
  return {
    ...options,
    filters: [
      ...options.filters,
      ...Object.keys(exclusions).map((name) => `!${name}`),
    ],
    bail: false,
    sort: false,
    bun: true,
  };
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  try {
    const exclusions = readBunTestExclusions();
    process.exitCode = await runWorkspaces(
      bunTestOptions(process.argv.slice(2), exclusions),
    );
  } catch (error) {
    if (error instanceof RunWorkspacesUsageError) {
      console.error(error.message);
      process.exitCode = 2;
    } else {
      throw error;
    }
  }
}
