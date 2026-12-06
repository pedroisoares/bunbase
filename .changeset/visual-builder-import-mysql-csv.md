---
'@nocobase/app-plugin-visual-builder': patch
---

Long text fields now hold up to 16,777,215 characters, as much as MySQL's `MEDIUMTEXT`, instead of 100,000, so long texts such as e-mails kept as HTML can be imported and saved whole. CSV import also reads files exported from MySQL, which escape with a backslash (`\"` for a quote, `\n` for a line break, `\N` for NULL), instead of letting a quoted long text swallow the following cells and rows; a file that reads correctly the usual way is unchanged.
