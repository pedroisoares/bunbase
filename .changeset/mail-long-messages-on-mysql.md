---
'@nocobase/app-plugin-mail': patch
---

Synchronize mails whose text is longer than 64 KB on MySQL, where one of them stopped its account's synchronization and could keep the server busy for minutes, and report a template name already in use there as a conflict instead of a server error.
