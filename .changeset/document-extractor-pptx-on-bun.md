---
'@nocobase/document-extractor': patch
---

Extract text from PowerPoint files when the application runs on Bun: officeparser's named exports were missing there, so every PPTX extraction failed.
