---
'@nocobase/app-plugin-visual-builder': minor
---

Empty a builder table from its Records tab, or empty it as part of a CSV import, so that the records start again at id 1 on SQLite and PostgreSQL. Emptying asks for the table's name, is offered only to those who manage the builder's tables, and is refused while records of other tables link to the table's records.
