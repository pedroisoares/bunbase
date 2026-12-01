---
'@nocobase/app-plugin-visual-builder': minor
---

Add exporting to code to the visual builder: a holder of "Visual builder › Manage" downloads chosen tables, and the pages that show them, as a ZIP of TypeScript for an application made from the default template. Each table becomes a migration that creates it and moves the builder table's records into it, a records API under `/api/<module>/<table>` guarded by business permissions, and each page a route with its blocks, along with locales, permission workspace entries and an `EXPORT-<module>.md` guide to wire them in. Rules are not exported. The new `POST /api/visualBuilder/exportCode` route returns the files.
