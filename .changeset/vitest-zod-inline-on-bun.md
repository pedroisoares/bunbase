---
'@nocobase/dev-config': patch
---

Inline zod in the shared Vitest configurations, so `import { z } from 'zod'` resolves when Vitest runs on Bun, which reports `__esModule` on every ES module namespace object (oven-sh/bun#49751).
