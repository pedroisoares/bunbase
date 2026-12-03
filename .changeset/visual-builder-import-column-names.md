---
'@nocobase/app-plugin-visual-builder': patch
---

Stop a CSV import when a column's header is close to a field no other column fills, such as `Ativo` for a field titled `Ativa`, instead of ignoring the column and leaving that field empty in every record; yes/no cells also ignore invisible characters a spreadsheet may add.
