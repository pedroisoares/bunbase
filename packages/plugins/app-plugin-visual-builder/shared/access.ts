/**
 * What this plugin offers to be granted: one settings item, `visualBuilder.studio`, the visual builder, with two
 * actions. The server registers it with the authorization plugin and checks it on every route; the client route checks
 * the same grant, so a role either sees the builder and its data or neither.
 *
 * - `use` opens the visual builder: its pages under System settings and its API. Building systems without code or AI
 *   is meant for the people who design the application (an IT systems team, or a technical user the administrator
 *   trusts), so no permission set holds it by default, the default set for new members included. An unrestricted
 *   identity (root) always holds it.
 * - `manage` changes the structure the builder owns: creating, altering and dropping its tables. It is checked in
 *   addition to `use`, never instead of it.
 */

/** The plugin's package name, which is also the namespace of its translations. */
export const VISUAL_BUILDER_PACKAGE = '@nocobase/app-plugin-visual-builder';

/** The first path segment of every route this plugin serves under `/api`, and the `domain` of its errors. */
export const VISUAL_BUILDER_NAMESPACE = 'visualBuilder';

/** A title as the authorization plugin stores it: an i18n key in this plugin's namespace. */
export function accessText(key: string): {
  readonly key: string;
  readonly ns: string;
} {
  return { key: `access.${key}`, ns: VISUAL_BUILDER_PACKAGE };
}

/** The settings item of the visual builder. */
export const STUDIO_SETTINGS_ID = 'visualBuilder.studio';

/** The settings item's actions, in the order the permission workspace lists them. */
export const STUDIO_ACTIONS = ['use', 'manage'] as const;

export type StudioAction = (typeof STUDIO_ACTIONS)[number];

export interface StudioAccess<A extends StudioAction = StudioAction> {
  readonly resource: {
    readonly type: 'settings';
    readonly id: typeof STUDIO_SETTINGS_ID;
  };
  readonly action: A;
}

/** «Visual builder · Use»: opens the builder's pages and its API. */
export const BUILDER_USE: StudioAccess<'use'> = {
  resource: { type: 'settings', id: STUDIO_SETTINGS_ID },
  action: 'use',
};

/** «Visual builder · Manage tables»: changes the tables the builder owns, together with `use`. */
export const BUILDER_MANAGE: StudioAccess<'manage'> = {
  resource: { type: 'settings', id: STUDIO_SETTINGS_ID },
  action: 'manage',
};

/** The permission workspace subsection (under administration) the settings item is listed in. */
export const ACCESS_SECTION = 'visualBuilder';

/** What `GET /api/visualBuilder/me` answers: what the caller may do in the builder, beyond opening it. */
export interface VisualBuilderMe {
  /** Whether the caller holds `manage`, and so may create, alter and drop the builder's tables. */
  readonly manageTables: boolean;
  /**
   * Whether the caller may rename a field of a builder table: only an unrestricted identity (root), and only where the
   * application switches it on with `visualBuilder.allowFieldRename` outside production.
   */
  readonly renameFields: boolean;
}
