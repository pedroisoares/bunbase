import { spawnSync } from 'node:child_process';
import { ProjectError } from './project.ts';

export type WorkspaceSynchronizer = (
  repoRoot: string,
  targetDirectory: string,
) => void;

export const synchronizeWorkspace: WorkspaceSynchronizer = (
  repoRoot,
  targetDirectory,
) => {
  const bun = process.platform === 'win32' ? 'bun.exe' : 'bun';
  const result = spawnSync(bun, ['install'], {
    cwd: repoRoot,
    // Keep package-manager output off stdout, including when the caller uses --json.
    stdio: ['inherit', 2, 2],
  });

  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    throw new ProjectError(
      'INSTALL_FAILED',
      `bun install failed. Generated files and project changes were kept at ${targetDirectory}. Run bun install from ${repoRoot}, then register the plugin.`,
    );
  }
};
