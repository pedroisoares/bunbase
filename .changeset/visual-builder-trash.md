---
'@nocobase/app-plugin-visual-builder': minor
---

Visual builder tables have a trash: a deleted record can be restored from the Records tab by whoever reads every record of the table and may create records, through the new `GET /api/visualBuilder/data/{table}/trash` and `POST /api/visualBuilder/data/{table}/trash/{id}/restore`. The record comes back from its history with the values it held, under its old id while it is free, checked against the table as it is now, and `restored` is added to its history. Its files and comments do not come back, and restoring fires no rules.
