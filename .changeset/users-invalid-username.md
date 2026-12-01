---
'@nocobase/app-plugin-authentication': patch
'@nocobase/app-plugin-users': patch
---

Creating or editing a user with a username the sign-in rules refuse, such as one with a space, now answers 400 `USERNAME_INVALID` instead of an internal error, and the user form explains the name and username fields and shows the rule under the username.
