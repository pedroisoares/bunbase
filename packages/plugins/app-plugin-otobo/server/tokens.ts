import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';

import type { OtoboSyncResult } from './sync.js';

export type { OtoboSyncResult } from './sync.js';

/** The OTOBO copy of one application. */
export interface OtoboService {
  /** Whether the `otobo` configuration names a database to copy from. */
  readonly configured: boolean;
  /** Copies the triaged tickets now; fails when the copy is not configured or OTOBO cannot be read. */
  sync(): Promise<OtoboSyncResult>;
}

export const otoboServiceToken: ServiceToken<OtoboService> =
  createServiceToken<OtoboService>('@nocobase/app-plugin-otobo/service');
