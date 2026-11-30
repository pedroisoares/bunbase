import {
  defineClientPlugin,
  type AppClientPluginFactory,
} from '@nocobase/app-client/plugins';

import locales from './locales/index.js';
import routes from './routes.js';
import serviceProviders from './service-provider.js';

/**
 * The visual builder under System settings › Data, shown only to the people who hold «Visual builder · Use», and the
 * «Builder tables» tab of a role in Roles and permissions, where each table's data is granted. Takes no options; an application replaces the page with `routeComponentOverrides: { visualBuilder }`.
 */
const visualBuilder: AppClientPluginFactory = defineClientPlugin({
  packageName: '@nocobase/app-plugin-visual-builder',
  locales,
  routes: [routes],
  serviceProviders,
});

export default visualBuilder;
