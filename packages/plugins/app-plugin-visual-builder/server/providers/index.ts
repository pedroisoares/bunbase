import type { AppPluginProviderConstructor } from '@nocobase/app-server/plugins';

import { VisualBuilderAuthorizationProvider } from './authorization.js';
import { VisualBuilderFilesProvider } from './files.js';
import { VisualBuilderRulesProvider } from './rules.js';
import { VisualBuilderSecretsProvider } from './secrets.js';

export const serviceProviders: readonly AppPluginProviderConstructor[] = [
  VisualBuilderAuthorizationProvider,
  VisualBuilderRulesProvider,
  VisualBuilderFilesProvider,
  VisualBuilderSecretsProvider,
];

export default serviceProviders;
