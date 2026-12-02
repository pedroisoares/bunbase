import type { AppPluginProviderConstructor } from '@nocobase/app-server/plugins';

import { OtoboProvider } from './otobo.js';

export const serviceProviders: readonly AppPluginProviderConstructor[] = [
  OtoboProvider,
];

export default serviceProviders;
