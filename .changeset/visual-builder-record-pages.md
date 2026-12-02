---
'@nocobase/app-plugin-visual-builder': minor
---

Builder pages can be a record's own page, as a legacy ticket screen is. A page opens on one record at `/pages/{name}/{id}`, where its details and related blocks show that record under the record's label; a table block opens such a page when a row is clicked (`opens`), and a rule's notification opens its page on the record that set it off. A details block may change the record on the block itself instead of in a dialog (`editInPlace`), keep some of its fields from being changed there (`readOnly`), and offer buttons that each set choice or yes or no fields of the record (`buttons`, with a colour), so the table's rules run as for any change. A page may take the whole width of the screen (`wide`), which a new migration adds to `visualBuilderPages`. All of it is set while the page is edited in place.
