// The repository's entry to the package packer in @nocobase/app-cli, which `nocobase cli pack` shares.
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { packWorkspacePackage } from '../../packages/app/app-cli/src/tools/scripts/utils/pack-package.mjs';

export {
  applyPublishConfig,
  bunExecutable,
  packWorkspacePackage,
  PUBLISH_CONFIG_FIELDS,
} from '../../packages/app/app-cli/src/tools/scripts/utils/pack-package.mjs';

// `bun <repo>/scripts/lib/pack.mjs --out <archive> [--ignore-scripts]` packs the package in the current directory,
// for package scripts that used `pnpm pack --out`.
if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const argv = process.argv.slice(2);
  const outIndex = argv.indexOf('--out');
  const archivePath = outIndex === -1 ? undefined : argv[outIndex + 1];
  if (!archivePath) {
    console.error(
      'Usage: bun scripts/lib/pack.mjs --out <archive> [--ignore-scripts]',
    );
    process.exitCode = 2;
  } else {
    await packWorkspacePackage({
      directory: process.cwd(),
      archivePath,
      ignoreScripts: argv.includes('--ignore-scripts'),
    });
  }
}
