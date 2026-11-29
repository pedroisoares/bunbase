import { afterEach, describe, expect, it, vi } from 'vitest';
import { installDependencies } from '../src/lib/install.ts';
import { CommandFailedError, runCommand } from '../src/lib/run-command.ts';

vi.mock('../src/lib/run-command.ts', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../src/lib/run-command.ts')>()),
  runCommand: vi.fn(),
}));

afterEach(() => vi.resetAllMocks());

describe('dependency installation registry and diagnostics', () => {
  it('uses project registry settings and user credentials without CLI overrides', async () => {
    vi.mocked(runCommand).mockResolvedValue({ stdout: '', stderr: '' });
    await installDependencies({
      directory: '/project',
      onOutput: vi.fn(),
    });
    expect(runCommand).toHaveBeenCalledWith(
      'bun',
      ['install'],
      expect.objectContaining({ cwd: '/project' }),
    );
  });

  it('does not override registry selection when none is provided', async () => {
    vi.mocked(runCommand).mockResolvedValue({ stdout: '', stderr: '' });
    await installDependencies({ directory: '/project' });
    expect(runCommand).toHaveBeenCalledWith(
      'bun',
      ['install'],
      expect.any(Object),
    );
  });

  it.each(['401', '403'])(
    'explains access denial (HTTP %s) without including credential settings',
    async (status) => {
      vi.mocked(runCommand).mockRejectedValue(
        new CommandFailedError(
          'bun',
          1,
          `error: GET https://registry.example/@nocobase%2fapp-cli - ${status}\n//registry.example/:_authToken=never-include-this`,
          '',
        ),
      );
      const error = await installDependencies({ directory: '/project' }).catch(
        (failure: unknown) => failure,
      );
      expect(error).toBeInstanceOf(Error);
      expect((error as Error).message).toContain(`HTTP ${status}`);
      expect((error as Error).message).toContain('commercial license');
      expect((error as Error).message).toContain(
        'retry bun install in the existing project',
      );
      expect((error as Error).message).not.toContain('never-include-this');
      expect((error as Error).message).not.toContain('registry.example');
    },
  );

  it('retains other Bun errors as Bun printed them', async () => {
    vi.mocked(runCommand).mockRejectedValue(
      new CommandFailedError(
        'bun',
        1,
        'error: No version matching "^9.9.9" found for specifier "@nocobase/app-cli"',
      ),
    );
    await expect(
      installDependencies({ directory: '/project' }),
    ).rejects.toThrow('No version matching');
  });

  it('reports stdout when Bun wrote nothing to stderr', async () => {
    vi.mocked(runCommand).mockRejectedValue(
      new CommandFailedError('bun', 1, '', 'Connection refused'),
    );
    await expect(
      installDependencies({ directory: '/project' }),
    ).rejects.toThrow('Connection refused');
  });
});
