/**
 * Lists where the builder keeps sealed values, the passwords of the external connections registered on screen, so
 * `nocobase secrets status` counts them and `secrets rotate` seals them again with a new key.
 */
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  createSecretsTableStore,
  secretsServiceToken,
} from '@nocobase/app-server/secrets';
import { databaseManagerToken } from '@nocobase/db';
import { ServiceProvider } from '@nocobase/service-provider';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import { EXTERNAL_SOURCES_COLLECTION } from '../../shared/external.js';
import { EXTERNAL_SOURCE_SECRET_PURPOSE } from '../external/sources.js';

export class VisualBuilderSecretsProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = `${VISUAL_BUILDER_PACKAGE}/secrets`;

  public override boot(): Promise<void> {
    const { container } = this.app;
    if (container.has(secretsServiceToken))
      container.resolve(secretsServiceToken).registerStore(
        createSecretsTableStore({
          name: `${VISUAL_BUILDER_PACKAGE}/external-sources`,
          table: EXTERNAL_SOURCES_COLLECTION,
          key: 'name',
          columns: [
            {
              column: 'passwordSealed',
              purpose: EXTERNAL_SOURCE_SECRET_PURPOSE,
              aad: (row) => [String(row.name)],
            },
          ],
          connection: () =>
            container.resolve(databaseManagerToken).connection(),
        }),
      );
    return Promise.resolve();
  }
}
