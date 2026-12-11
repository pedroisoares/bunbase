---
'@nocobase/app-plugin-visual-builder': minor
'@nocobase/app-template-default': patch
'@nocobase/app-template-examples': patch
---

Register connections to external MySQL, PostgreSQL and SQL Server databases from the visual builder's page, test them before saving, and allow writing per connection after a critical action alert. Passwords are kept encrypted, and only the servers listed in `visualBuilder.externalHosts` can be reached.
