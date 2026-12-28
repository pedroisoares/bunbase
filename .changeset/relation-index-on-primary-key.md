---
'@nocobase/db': patch
---

Create a Collection on PostgreSQL whose `belongsTo` foreign key is also its primary key or a unique field. The index the relation adds had the same name as the key's own, so the migration failed; the relation now relies on the key's index. This is what kept `@nocobase/app-plugin-verification` from being installed on PostgreSQL.
