// The plugin's public client surface. The default export is the registration factory an application lists in
// its client/plugins.ts.
export { default } from './plugin.js';
export { VISUAL_BUILDER_PATH, visualBuilderRoute } from './routes.js';
export { useVisualBuilderMe } from './api.js';
export {
  BUILDER_MANAGE,
  BUILDER_USE,
  type VisualBuilderMe,
} from '../shared/access.js';
