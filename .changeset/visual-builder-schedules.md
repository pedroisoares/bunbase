---
'@nocobase/app-plugin-visual-builder': minor
---

Visual builder rules can run on a schedule (every hour, day, week or month, in a time zone) on the records that meet their conditions and a date condition, such as tickets open for more than two days, and any rule can send an e-mail to fixed addresses or to addresses a record holds. Scheduled rules run through the scheduler plugin, which the visual builder now takes as a peer dependency.
