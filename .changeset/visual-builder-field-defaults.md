---
'@nocobase/app-plugin-visual-builder': minor
---

A field of a builder table can now give new records a default value, chosen in its edit dialog: a fixed value of the field's kind, the day the record is created for a date field, or the instant for a date and time field. Forms show it already filled in, and the records API, rules and the CSV import (an empty cell or a missing column, even of a required field) fill it in; saved records are never refilled. Link, attachment and unique fields take none. The `202612010110_visual_builder_add_field_defaults` migration adds the `defaultValue` column to `visualBuilderFieldBehaviours`.
