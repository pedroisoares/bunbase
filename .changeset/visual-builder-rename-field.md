---
'@nocobase/app-plugin-visual-builder': minor
'@nocobase/app-template-default': patch
'@nocobase/app-template-examples': patch
---

Let root rename a field of a visual builder table while a system is being built, when the application sets `visualBuilder.allowFieldRename` and does not run in production. The field keeps its values, and the pages, rules, documents, field states, attached files and history that name it follow the new name.
