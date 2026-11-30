# @nocobase/app-plugin-visual-builder

The visual builder: building systems through the interface, without code and without AI, for teams that have no access to AI models, paid or self-hosted. The AI assistant stays the default way to build a NocoBase 3 application; the visual builder is the fallback, and like the assistant it is reserved for the people an administrator trusts to design systems.

This first version provides the permission, the entry page and the API boundary that later versions build on: a table manager on the database builder, a data API with a permission per table, pages assembled from blocks, and simple rules.

## Register the plugin

```ts
// server/plugins.ts
visualBuilder;

// client/plugins.ts
visualBuilder();
```

Register Authentication and Authorization before it on both runtimes; the routes resolve both. Both application templates register it.

## Access

The plugin registers one settings item, `visualBuilder.studio`, listed under a Visual builder subsection of administration in the permission workspace:

| Action   | Title in the permission workspace | What it allows                                                                            |
| -------- | --------------------------------- | ----------------------------------------------------------------------------------------- |
| `use`    | Use                               | System settings › Data › Visual builder and every `/api/visualBuilder` route              |
| `manage` | Manage tables                     | Creating, altering and dropping the tables the builder owns, checked in addition to `use` |

No permission set holds either action by default, the default member set included; an unrestricted set (root) always holds both. Grant them to the IT systems team and to technical users who design systems, never to every member. Hiding the page is not the protection: every route requires `use` before it reads anything and answers 403 without it.

The client entry exports `BUILDER_USE` and `BUILDER_MANAGE`, so an application page built on the builder declares its route with the same grant.

## Endpoints

| Method and path             | Returns                                                                               |
| --------------------------- | ------------------------------------------------------------------------------------- |
| `GET /api/visualBuilder/me` | `{ data: { manageTables } }`: whether the caller also holds `manage`. Requires `use`. |

Failures use the standard `/api` error body: 401 without a sign-in, 403 (`AUTHORIZATION_DENIED`) without `use`.

## Verification

```bash
bun run --filter @nocobase/app-plugin-visual-builder lint
bun run --filter @nocobase/app-plugin-visual-builder typecheck
bun run --filter @nocobase/app-plugin-visual-builder test
bun run --filter @nocobase/app-plugin-visual-builder build
```
