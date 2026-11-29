import fs from 'node:fs';
import path from 'node:path';

/**
 * How long a restart waits for the server to exit after SIGTERM before it is killed, as `tsx watch` does. The server
 * runs with DEV_SHUTDOWN_TIMEOUT_MS (shutdown-budget.mjs), which stays below it.
 */
export const DEV_FORCE_KILL_MS = 5000;

/** How long source changes have to settle before the server restarts, so a save of several files restarts once. */
export const SOURCE_SETTLE_MS = 150;

/** The application's own server sources: what `tsconfig.server.json` compiles, and the code it shares with the client. */
const APPLICATION_SOURCE_DIRECTORIES = ['server', 'database', 'cli', 'shared'];
const APPLICATION_SOURCE_FILES = ['tsconfig.server.json', 'tsconfig.json'];

/**
 * What the Bun development server restarts on. `tsx watch` follows the files the server imports; Bun's own `--watch`
 * does too, but restarts the process as soon as the SIGTERM handlers have been called, without waiting for the
 * shutdown they start, which skips releasing the migration lock. So on Bun the dev script watches the directories the
 * server's sources live in: the application's own, and the `--include` patterns it passes tsx, which name the
 * workspace plugins and packages the application depends on. `<dir>/**\/*` watches the directory; anything else is a
 * single file.
 */
export function resolveServerWatchTargets(rootDir, includes = []) {
  const directories = new Set();
  const files = new Set();
  for (const name of APPLICATION_SOURCE_DIRECTORIES)
    directories.add(path.join(rootDir, name));
  for (const name of APPLICATION_SOURCE_FILES)
    files.add(path.join(rootDir, name));
  for (const include of includes) {
    const directory = /^(.*)\/\*\*\/\*$/u.exec(include)?.[1];
    if (directory !== undefined)
      directories.add(path.resolve(rootDir, directory));
    else files.add(path.resolve(rootDir, include));
  }
  return {
    directories: [...directories].filter((directory) =>
      fs.existsSync(directory),
    ),
    files: [...files].filter((file) => fs.existsSync(file)),
  };
}

const IGNORED_SEGMENTS = new Set(['node_modules', '.git']);

/** Whether a changed path, relative to a watched directory, is one the server could be reading. */
export function isWatchedSourceChange(filename) {
  if (!filename) return true;
  return !String(filename)
    .split(/[\\/]/u)
    .some((segment) => IGNORED_SEGMENTS.has(segment));
}

/** Calls `onChange` with the changed path; returns a handle whose `close` stops every watcher. */
export function watchServerSources(targets, onChange) {
  const watchers = [];
  for (const directory of targets.directories) {
    watchers.push(
      fs.watch(directory, { recursive: true }, (_eventType, filename) => {
        if (isWatchedSourceChange(filename))
          onChange(path.join(directory, String(filename ?? '')));
      }),
    );
  }
  for (const file of targets.files) {
    const listener = (current, previous) => {
      if (current.mtimeMs !== previous.mtimeMs || current.ino !== previous.ino)
        onChange(file);
    };
    fs.watchFile(file, { interval: 300 }, listener);
    watchers.push({ close: () => fs.unwatchFile(file, listener) });
  }
  return {
    close() {
      for (const watcher of watchers.splice(0)) watcher.close();
    },
  };
}

/**
 * A server process that can be replaced, as `tsx watch` replaces it: `restart` sends SIGTERM, waits for the process to
 * exit for up to `forceKillMs`, kills it if it has not, and starts a new one. Restarts requested while one is under way
 * run once after it. A process that exits on its own is reported through `onExit` and is not started again until the
 * next restart, so a startup error waits for the fix instead of looping.
 */
export function createRestartableProcess({
  start,
  onExit = () => {},
  forceKillMs = DEV_FORCE_KILL_MS,
}) {
  let child;
  let restarting;
  let pending = false;
  let stopped = false;

  const launch = () => {
    const current = start();
    child = current;
    current.once('exit', (code, signal) => {
      if (child === current) child = undefined;
      if (!current.replacing && !stopped) onExit(code, signal);
    });
    return current;
  };

  const terminate = async (current) => {
    if (!current || current.exitCode !== null || current.signalCode !== null)
      return;
    current.replacing = true;
    const exited = new Promise((resolve) => current.once('exit', resolve));
    current.kill('SIGTERM');
    let timer;
    const timedOut = new Promise((resolve) => {
      timer = setTimeout(() => resolve('timeout'), forceKillMs);
    });
    if ((await Promise.race([exited, timedOut])) === 'timeout') {
      current.kill('SIGKILL');
      await exited;
    }
    clearTimeout(timer);
  };

  const restart = async () => {
    if (stopped) return;
    if (restarting) {
      pending = true;
      return restarting;
    }
    restarting = (async () => {
      do {
        pending = false;
        await terminate(child);
      } while (pending && !stopped);
      if (!stopped) launch();
    })();
    try {
      await restarting;
    } finally {
      restarting = undefined;
    }
  };

  return {
    start: launch,
    restart,
    get child() {
      return child;
    },
    async stop() {
      stopped = true;
      await terminate(child);
    },
  };
}

/**
 * How `nocobase dev` starts the application server. On Node.js it runs under `tsx watch`, which loads the TypeScript
 * and restarts on changes and on a line written to its stdin. On Bun the runtime loads the TypeScript itself, so the
 * server starts with the same Bun, the tsconfig tsx was given, and no loader; `watch` asks the dev script to restart it
 * itself (createRestartableProcess, watchServerSources), which a strict startup does not.
 */
export function resolveDevServerLaunch({
  bun = Boolean(process.versions.bun),
  execPath = process.execPath,
  strictStartup,
  rootDir,
  pluginWatchIncludes = [],
}) {
  if (bun) {
    return {
      command: execPath,
      args: [
        '--tsconfig-override=tsconfig.server.json',
        'server/standalone.ts',
      ],
      watch: !strictStartup,
    };
  }
  return {
    command: 'tsx',
    args: [
      ...(strictStartup ? [] : ['watch']),
      '--tsconfig',
      'tsconfig.server.json',
      ...(strictStartup
        ? []
        : [
            '--clear-screen=false',
            // tsx's cwd-relative default misses workspace dependencies installed above the app.
            '--exclude',
            `${path.parse(rootDir).root.replaceAll('\\', '/')}**/node_modules/**`,
            ...pluginWatchIncludes.flatMap((include) => ['--include', include]),
          ]),
      'server/standalone.ts',
    ],
    watch: false,
  };
}
