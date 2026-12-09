---
'@nocobase/app-plugin-visual-builder': minor
---

Visual builder fields can be calculated: a text, number, yes or no or date field may hold a formula such as `{quantity} * {unitPrice}`, `IF({paid}, "Paid", "Open")` or `DAYS({closedOn}, {openedOn})`, written and checked in the field's edit dialog. The expression is parsed, never run as code; the value is stored, worked out again each time a record is created or changed through a form, the API, a rule or the CSV import, and for every existing record when the formula is saved. Nobody writes a calculated field, a field a formula reads cannot be dropped, renaming a field rewrites the formulas that read it, and the export to code keeps the values with a `formulasLeftOut` warning. The `202612010140_visual_builder_add_field_formulas` migration adds the `formula` column to `visualBuilderFieldBehaviours`.
