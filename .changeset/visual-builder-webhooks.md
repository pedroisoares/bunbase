---
'@nocobase/app-plugin-visual-builder': minor
---

Add webhooks: send a builder table's record changes to another system as signed JSON, with addresses guarded against server-side request forgery (https only, no address on the server itself, metadata or private networks, checked again on every delivery and pinned to the checked address).
