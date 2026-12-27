---
'@nocobase/app-plugin-agents': patch
---

Stop a running agent even when its runner reports progress at the same moment. The stop was refused with "The run changed; try again.", most often on MySQL.
