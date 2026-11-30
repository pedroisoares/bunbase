import type { AppPluginProviderConstructor } from '@nocobase/app-server/plugins';

import { VisualBuilderAuthorizationProvider } from './authorization.js';

export const serviceProviders: readonly AppPluginProviderConstructor[] = [
  VisualBuilderAuthorizationProvider,
];

export default serviceProviders;
