export interface DatabaseIntegrationTestArguments {
  readonly testFiles: string[];
  readonly vitestArguments: string[];
  readonly pauseOnFailure: boolean;
}

/**
 * Splits arguments owned by the database integration wrapper from arguments
 * that should be passed through to Vitest unchanged.
 */
export function parseDatabaseIntegrationArguments(
  arguments_: readonly string[],
): DatabaseIntegrationTestArguments {
  const testFiles: string[] = [];
  const vitestArguments: string[] = [];
  let pauseOnFailure = false;

  for (let index = 0; index < arguments_.length; index += 1) {
    const argument = arguments_[index];
    if (argument === '--pause-on-failure') {
      pauseOnFailure = true;
      continue;
    }
    if (argument === '--test-file') {
      const file = arguments_[index + 1];
      if (!file || file.startsWith('-'))
        throw new Error('--test-file requires a file path.');
      testFiles.push(file);
      index += 1;
      continue;
    }
    if (argument.startsWith('--test-file=')) {
      const file = argument.slice('--test-file='.length);
      if (!file) throw new Error('--test-file requires a file path.');
      testFiles.push(file);
      continue;
    }
    vitestArguments.push(argument);
  }

  return { testFiles, vitestArguments, pauseOnFailure };
}

/** Selects the runtime the integration suite's Vitest runs on: `node` (the default) or `bun`. */
export const TEST_RUNTIME_ENVIRONMENT_VARIABLE = 'NOCOBASE_TEST_RUNTIME';

/**
 * The command that runs Vitest for an integration suite. `NOCOBASE_TEST_RUNTIME=bun` runs it with `bun --bun`, so
 * the dialect driver, the ORM and the tests themselves run on Bun, as a Bun deployment would run them; anything else
 * runs it with `bun x`, which starts Vitest's own Node.js entry, on Node.js.
 */
export function vitestCommand(
  vitestArguments: readonly string[],
  environment: Readonly<Record<string, string | undefined>> = process.env,
): { readonly command: string; readonly args: readonly string[] } {
  const runtime =
    environment[TEST_RUNTIME_ENVIRONMENT_VARIABLE]?.trim().toLowerCase() ||
    'node';
  if (runtime === 'bun')
    return { command: 'bun', args: ['--bun', 'vitest', ...vitestArguments] };
  if (runtime !== 'node')
    throw new Error(
      `${TEST_RUNTIME_ENVIRONMENT_VARIABLE} must be node or bun, not ${JSON.stringify(runtime)}.`,
    );
  return { command: 'bun', args: ['x', 'vitest', ...vitestArguments] };
}
