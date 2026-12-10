---
'@nocobase/app-plugin-visual-builder': minor
---

Visual builder fields can keep their values within limits: the fewest and most characters of a text, the smallest and largest number, or the earliest and latest day of a date, which may be today so that a date cannot lie in the future. Forms, the records API and the CSV import check them when the field is written, and forms say which limit a value breaks. The limits are kept in the new `limits` column of `visualBuilderFieldBehaviours` (migration `202612010180_visual_builder_add_field_limits`).
