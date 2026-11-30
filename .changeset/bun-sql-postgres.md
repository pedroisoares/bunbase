---
'@nocobase/db-postgres': minor
'@nocobase/app-server': patch
---

Add an experimental PostgreSQL driver on Bun: `APP_POSTGRES_DRIVER=bun` connects through Bun's built-in `Bun.SQL` instead of `pg`, which stays the default on both runtimes.
