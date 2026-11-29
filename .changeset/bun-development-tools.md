---
'@nocobase/app-cli': minor
'@nocobase/app-host': minor
'@nocobase/app-plugin-releases': minor
---

Run the development tools on Bun without tsx: `bun --bun nocobase dev` starts the server with Bun itself and restarts it on source changes only after its shutdown finishes, the CLI imports an application's TypeScript without registering tsx, and the app-host supervisor gains a `bun` driver, which `driver: 'auto'` selects on Bun and `releases.host.driver` accepts.
