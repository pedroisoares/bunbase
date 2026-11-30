---
'@nocobase/app-cli': minor
'@nocobase/app-cli-client': minor
---

Add `nocobase cli build --compile`, which packs each platform target of an application's CLI as a standalone executable compiled with Bun, so the tarball carries one file instead of a Node.js binary and `node_modules/`; the universal target still runs on the machine's Node.js.
