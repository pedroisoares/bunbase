---
'@nocobase/app-plugin-visual-builder': minor
---

A builder page lays its blocks out in a row of twelve columns. Each block takes a width (the whole row, three quarters, two thirds, half, a third or a quarter), so blocks that fit sit side by side, such as a table beside the details of its selected row; on a narrow screen every block takes the whole row. A form or details block lays its fields out in one to four columns. While a page is edited in place, both are set in the block's settings and the page follows at once, and a block is dragged by its handle onto another block's place. The page API accepts the optional `width` (12, 9, 8, 6, 4 or 3) and `columns` (1 to 4, form and details blocks only) of a block; pages without them look as before.
