---
'@nocobase/db-oracle': patch
---

Fix creating a record on Oracle when a returned column holds more than 200 bytes, such as a JSON value: the insert no longer fails with NJS-016.
