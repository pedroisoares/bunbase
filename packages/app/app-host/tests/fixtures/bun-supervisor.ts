// Runs on Bun, started by tests/bun-supervisor.test.ts: a managed Host supervisor that resolves its driver with `auto`
// from these sources, starts the Host child, deploys the demo application into it over the management IPC, and prints
// one JSON line with the driver, the child's runtime and the deployment's state before shutting down.
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { c as createTar } from 'tar';

import { AppHostSupervisor } from '../../src/supervisor.ts';

const rootDir = await mkdtemp(path.join(os.tmpdir(), 'app-host-bun-'));
const sourceDir = fileURLToPath(
  new URL('../../fixtures/app-dist/demo', import.meta.url),
);
const artifactDir = path.join(rootDir, 'app-artifacts');
const key = 'releases/demo/0.0.1.tar.gz';
const archivePath = path.join(artifactDir, key);
await mkdir(path.dirname(archivePath), { recursive: true });
await createTar({ cwd: sourceDir, file: archivePath, gzip: true }, ['.']);
const checksum = createHash('sha256')
  .update(await readFile(archivePath))
  .digest('hex');
const configPath = path.join(rootDir, 'host.json');
await writeFile(
  configPath,
  JSON.stringify({
    host: {
      mode: 'managed',
      server: { host: '127.0.0.1', port: 0 },
      artifact: { driver: 'fs', location: artifactDir, visibility: 'private' },
      appRevisionsDir: path.join(rootDir, 'app-deployments'),
      appVolumesDir: path.join(rootDir, 'app-volumes'),
      logging: { file: { directory: path.join(rootDir, 'host-logs') } },
    },
  }),
);

const supervisor = AppHostSupervisor.initialize({
  mode: 'managed',
  driver: 'auto',
  appRevisionsDir: path.join(rootDir, 'app-deployments'),
  appVolumesDir: path.join(rootDir, 'app-volumes'),
  configPath,
  startTimeoutMs: 20_000,
});
try {
  const driver = supervisor.getInfo().driver;
  await supervisor.ensureStarted();
  const result = await supervisor.applyDeploymentSet({
    revision: 1,
    deployments: [
      {
        id: 'demo',
        appId: 'demo',
        artifact: { key, appId: 'demo', version: '0.0.1', checksum },
        desiredState: 'running',
        backend: 'in-process',
        activation: 'eager',
      },
    ],
  });
  const status = await (await supervisor.getManagementClient()).getStatus();
  console.log(
    JSON.stringify({
      driver,
      observedState: result.status.deployments[0]?.observedState,
      runtime: status.runtime,
    }),
  );
} finally {
  await supervisor.shutdown();
  await rm(rootDir, { recursive: true, force: true });
}
