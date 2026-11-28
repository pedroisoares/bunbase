---
'@nocobase/agent-runner': patch
'@nocobase/app-cli': patch
'@nocobase/db-testkit': patch
---

Run on the Bun runtime: the source-mode CLI and runner entries install their `.js`-to-`.ts` resolve hook only where `module.registerHooks` exists, and the Collection cache contract locates `@nocobase/db` without `module.findPackageJSON`.
