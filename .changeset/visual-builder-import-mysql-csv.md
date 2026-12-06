---
'@nocobase/app-plugin-visual-builder': patch
---

Read CSV files exported from MySQL, which escape with a backslash (`\"` for a quote, `\n` for a line break, `\N` for NULL), instead of letting a quoted long text swallow the following cells and rows. A file that reads correctly the usual way is unchanged.
