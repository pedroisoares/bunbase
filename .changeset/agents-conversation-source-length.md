---
'@nocobase/app-plugin-agents': patch
---

Start a conversation from an application source whose key is longer than 16 characters on PostgreSQL and MySQL, where it answered 500. The `202612270001_ag_conversation_source_length` migration widens the column to the 32 characters a source key may have.
