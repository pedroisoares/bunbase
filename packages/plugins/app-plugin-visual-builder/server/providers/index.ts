import type { AppPluginProviderConstructor } from '@nocobase/app-server/plugins';

import { VisualBuilderAuthorizationProvider } from './authorization.js';
import { VisualBuilderFilesProvider } from './files.js';
import { VisualBuilderRulesProvider } from './rules.js';

export const serviceProviders: readonly AppPluginProviderConstructor[] = [
  VisualBuilderAuthorizationProvider,
  VisualBuilderRulesProvider,
  VisualBuilderFilesProvider,
];

export default serviceProviders;
