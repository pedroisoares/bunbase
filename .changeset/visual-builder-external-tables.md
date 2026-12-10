---
'@nocobase/app-plugin-visual-builder': minor
'@nocobase/app-template-default': patch
'@nocobase/app-template-examples': patch
---

Read tables of external databases in the visual builder, read-only: choose a connection the configuration lists in `visualBuilder.externalConnections` and its tables, review the rules inferred from each schema (required, unique, limits, choices, links, formats and sensitive columns), and browse their records a page at a time, with reading granted per table and restricted columns per role. Nothing is written to the external database; MySQL is supported first.
