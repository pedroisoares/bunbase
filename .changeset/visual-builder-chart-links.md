---
'@nocobase/app-plugin-visual-builder': minor
---

A chart block can group its records across tables: by a link field, a group per linked record, by a user field, a group per person, or by a choice, yes or no, or date field of the linked table (`groupBy: 'place.city'`). The linked table is read as the viewer may read it: a table or restricted field they may not read is refused, and linked records they may not read count together, unnamed. The records totals API names these groups in `labels`.
