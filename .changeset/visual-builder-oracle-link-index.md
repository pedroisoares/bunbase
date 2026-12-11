---
'@nocobase/app-plugin-visual-builder': patch
---

Adding a link field to an existing builder table no longer fails on Oracle with ORA-01408 ("such column list already indexed"). The link's column now gets only the builder's own index instead of a second, identical index from the relation; other databases accepted the duplicate silently. This also lets the exported migrations run on Oracle for tables whose links were added after the table was created.
