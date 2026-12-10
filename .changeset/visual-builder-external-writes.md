---
'@nocobase/app-plugin-visual-builder': minor
'@nocobase/app-template-default': patch
'@nocobase/app-template-examples': patch
---

Create, edit and delete records of external tables in the visual builder, opt-in three times over: the connection is listed in `visualBuilder.externalWrites`, a manager allows writing on the table, and a role is granted `create`, `update` or `delete` on it. Every write shows a critical action alert listing the values before and after and needs the person to confirm the risk, is checked against the rules inferred from the schema, changes exactly one record in a transaction, and is kept in the table's history.
