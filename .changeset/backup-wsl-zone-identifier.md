---
'@nocobase/backup': patch
---

Leave Windows `:Zone.Identifier` sidecar files out of file disk backups instead of failing with `BACKUP_UNSAFE_PATH`, and name the file disk entry or database file reference whose path cannot be archived.
