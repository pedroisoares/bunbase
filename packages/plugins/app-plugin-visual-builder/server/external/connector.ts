/**
 * Opens the connections registered on screen through the application's database drivers: the official driver of the
 * dialect, loaded as the configuration file's connections load theirs, or one the configuration registers under
 * `database.drivers`. Each connection gets a manager of its own, so registering one never changes the application's.
 */
import { resolveDatabaseConfig } from '@nocobase/app-server/database';
import {
  InMemoryCollectionMetadataStore,
  createDatabaseManager,
  defineDatabase,
  type DatabaseDriverRegistration,
} from '@nocobase/db';

import type { ExternalSourceConnector } from './sources.js';

export function createExternalSourceConnector(
  drivers: () => Record<string, DatabaseDriverRegistration> | undefined,
): ExternalSourceConnector {
  return async (name, config) => {
    const resolved = await resolveDatabaseConfig({
      default: name,
      drivers: drivers() ?? {},
      connections: { [name]: config },
    } as never);
    const manager = createDatabaseManager(
      defineDatabase({
        default: name,
        drivers: resolved.drivers,
        connections: {
          [name]: {
            ...config,
            schemaManagement: 'external',
            // The builder keeps nothing of the external database's collections; it reads its schema directly.
            metadataStore: new InMemoryCollectionMetadataStore(),
          },
        },
      }),
    );
    return manager.connection(name);
  };
}
