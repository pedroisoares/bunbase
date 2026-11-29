---
'@nocobase/app-cli': minor
'@nocobase/app-installer': minor
'@nocobase/app-template-default': minor
'@nocobase/app-template-examples': minor
'@nocobase/create-app': minor
'@nocobase/create-plugin': minor
---

Use Bun as the package manager: new applications and plugins are created with `bun.lock`, `workspaces.catalog`, `overrides` and `trustedDependencies` in `package.json` and `bunfig.toml` instead of pnpm files, `nocobase` commands and their suggestions run `bun install`, `bun run --filter` and `bun x`, and the production `dist/` is installed with `bun install --production`. Bun 1.4.4 or later is required.
