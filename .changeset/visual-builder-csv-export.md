---
'@nocobase/app-plugin-visual-builder': minor
---

Visual builder lists can export their records as CSV: **Export CSV** on the Records tab and on each table block downloads the records the list shows, with its search, conditions, saved view and order, through the new `GET /api/visualBuilder/data/{table}/records/export`. The server writes only what the caller may list (own-level reach, no restricted field they may not read, no attachment), in the format the CSV import reads back, and escapes text a spreadsheet would run as a formula. An export holds at most 50,000 records and refuses more with `EXPORT_TOO_LARGE`.
