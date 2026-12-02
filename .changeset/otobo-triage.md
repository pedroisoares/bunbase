---
'@nocobase/app-plugin-otobo': minor
'@nocobase/app-plugin-visual-builder': minor
'@nocobase/app-template-default': minor
---

The new OTOBO triage plugin copies, every two minutes, the tickets a service desk triaged into chosen OTOBO queues into a visual builder table, with their subject, sender, queue, opening time and messages, through a read-only account on OTOBO's database. Each copied ticket is pending until a ticket of the application is opened from it, and is marked as having left triage when it leaves those queues in OTOBO; the plugin never writes to OTOBO. The visual builder now exports its services from its server entry, and the Default template registers the plugin with an `otobo` configuration section that stays inactive until `OTOBO_DB_HOST` is set.
