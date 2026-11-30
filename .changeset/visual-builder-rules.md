---
'@nocobase/app-plugin-visual-builder': minor
---

Add rules to the visual builder: a holder of "Visual builder › Use" sets up a rule that notifies roles and people when a record of a builder table is created, changed or deleted, optionally only when a field holds a value. Notifications reach only those who may read the table, never the person who made the change, and are sent through the notification plugin as the `visualBuilder.rule` kind. A new migration creates the `visualBuilderRules` collection, and the plugin now declares `@nocobase/app-plugin-notification` and `@nocobase/app-plugin-users` as peer dependencies.
