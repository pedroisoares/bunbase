---
'@nocobase/app-plugin-visual-builder': minor
---

Visual builder table blocks can group their records by a choice field, show totals under their columns (sum, average, lowest, highest or count, worked out by the database over every record the list holds, through the new `GET /api/visualBuilder/data/{table}/records/totals`), and colour the rows whose record meets conditions, comparing dates with `@today`, such as a ticket past its deadline in red. A field the reader may not read is refused in totals, and the export to code lists such blocks without them, with a `listFormatLeftOut` warning.
