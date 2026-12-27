---
'@nocobase/dev-config': patch
---

Give tests and hooks 180 seconds instead of 30 when `NOCOBASE_TEST_DB_DIALECT` names a database server, where starting an application takes far longer than on SQLite.
