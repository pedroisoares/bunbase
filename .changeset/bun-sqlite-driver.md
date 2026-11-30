---
'@nocobase/db-sqlite': minor
'@nocobase/backup': minor
'@nocobase/drive': patch
'@nocobase/app-server': patch
---

On Bun, SQLite connections open their file with Bun's built-in `bun:sqlite` instead of the `better-sqlite3` addon, so a Bun deployment no longer needs a prebuilt native SQLite binary for its platform; `APP_SQLITE_DRIVER=better-sqlite3` keeps the addon, and Node.js always uses it. SQLite backups and restores and the storage lock open their files with the same library as the application's connection, since two SQLite libraries in one process do not see each other's locks.
