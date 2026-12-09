---
'@nocobase/app-plugin-visual-builder': minor
---

A unique text field of a builder table can now number its records automatically, such as a ticket's protocol `CH-2026-000123`: a prefix, the digits and, optionally, the year with the numbering starting again each year. Each record created through a form, the API, a rule or the CSV import gets the next number; nobody types or changes it, numbers already held (such as ones imported from an earlier system) are skipped, a number is never given twice, and records created at once never share one. Emptying the table starts the numbering again. A form block no longer has to offer a required field that has a default value or a numbering. The `202612010120_visual_builder_add_field_sequences` migration adds the `sequence` column to `visualBuilderFieldBehaviours` and the `visualBuilderSequences` collection.
