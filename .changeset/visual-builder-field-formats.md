---
'@nocobase/app-plugin-visual-builder': minor
---

A text field of a builder table can now require a format, chosen in its edit dialog: an e-mail address, a telephone number, a web address (http or https), a Brazilian CPF or CNPJ (numeric or alphanumeric) with valid check digits, either of them, or a CEP. The records API refuses a value that does not fit, the CSV import reports the cell with the new problem code `format`, and forms offer the matching keyboard and say what is wrong once the person leaves the field. Records saved before keep their values until the field is written again. The `202612010100_visual_builder_add_field_formats` migration adds the `format` column to `visualBuilderFieldBehaviours`.
