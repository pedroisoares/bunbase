---
'@nocobase/app-plugin-visual-builder': minor
'@nocobase/app-template-default': minor
'@nocobase/app-template-examples': minor
---

Add the visual builder plugin, `@nocobase/app-plugin-visual-builder`: the start of building systems through the interface, without code or AI, for teams that have no access to AI. It registers its own permission, the `visualBuilder.studio` settings item with the `use` and `manage` actions ("Visual builder › Use" and "Manage tables" in the permission workspace), which no permission set holds by default, the default member set included; an unrestricted set (root) always does. Holders of `use` get System settings › Data › Visual builder and `GET /api/visualBuilder/me`; everyone else gets neither, and the API answers 403. Both templates register the plugin. The AI assistant stays the default way to build.
