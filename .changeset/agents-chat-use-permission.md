---
'@nocobase/app-plugin-agents': minor
---

Using the AI assistant is now a permission of its own, `agents.chat` `use` ("AI assistant › Use" in the permission workspace). Without it a person sees no ✦ button, panel, conversation pages or personal Agent page, the chat API answers 403, and adding a personal runner is refused; the team's chat settings stay readable. No permission set holds it by default, the default member set included, and an unrestricted set (root) always does. The `202611300001_ag_chat_use_grants` migration gives it to every set that already holds an action of `agents.agents` or `agents.services`, so the people who look after agents keep using the assistant; every other set loses it until an administrator grants it.
