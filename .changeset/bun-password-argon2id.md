---
'@nocobase/app-plugin-authentication': minor
'@nocobase/app-server': patch
---

On Bun, new password hashes use argon2id through `Bun.password` instead of scrypt; existing scrypt hashes keep verifying, argon2id hashes verify on Node.js 24.7 or newer too, and `APP_PASSWORD_HASH=scrypt` keeps the previous algorithm.
