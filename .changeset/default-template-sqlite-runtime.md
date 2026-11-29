---
'@nocobase/app-template-default': patch
---

Declare the SQLite driver as a runtime dependency of the Default template, so `nocobase config init --dialect sqlite` no longer edits `package.json` and `bun.lock`, and updating a source checkout no longer conflicts with them.
