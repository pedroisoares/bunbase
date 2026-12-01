/**
 * The documents the visual builder prints from a record: a work order, a receipt, a statement. A document belongs to
 * one builder table and is written as text with a few marks, filled with the values of the record it is printed from:
 *
 * | Write                 | To get                                                                  |
 * | --------------------- | ----------------------------------------------------------------------- |
 * | `{{field}}`           | The record's value of `field`, as the pages show it                     |
 * | `{{link.field}}`      | The value of `field` of the record the link field `link` links to       |
 * | `{{today}}`           | The date it is printed on                                               |
 * | `# Title`, `## Part`  | A heading, or a smaller one                                             |
 * | `**words**`           | Bold                                                                    |
 * | `---`                 | A horizontal line                                                       |
 * | A blank line          | A new paragraph; lines that follow one another keep their line breaks   |
 *
 * A document grants nothing: it is printed by whoever reads the record, and shows only the fields they may read; a
 * placeholder of a field they may not read prints nothing.
 */
import { placeholderPath, placeholdersOf } from './rules.js';
import { NAME_PATTERN } from './tables.js';

export { placeholderPath, placeholdersOf };

/** The collection the documents are stored in. */
export const DOCUMENTS_COLLECTION = 'visualBuilderDocuments';

/** The longest document name, and the longest text of a document. */
export const MAX_DOCUMENT_NAME_LENGTH = 40;
export const MAX_DOCUMENT_LENGTH = 20_000;

/** The most documents one table has. */
export const MAX_TABLE_DOCUMENTS = 20;

/** The placeholder that prints the date the document is printed on. */
export const TODAY = 'today';

export interface DocumentInput {
  readonly name: string;
  readonly title: string;
  /** The builder table it is printed from. */
  readonly table: string;
  readonly body: string;
}

export interface DocumentPatch {
  readonly title?: string;
  readonly body?: string;
}

export interface DocumentView extends DocumentInput {
  readonly createdAt: string;
  readonly updatedAt: string;
}

/** Whether `name` can name a document: camel case, like a table. */
export function isDocumentName(name: string): boolean {
  return NAME_PATTERN.test(name) && name.length <= MAX_DOCUMENT_NAME_LENGTH;
}

/** A run of text in a printed line, bold or not. */
export interface DocumentSpan {
  readonly text: string;
  readonly bold?: boolean;
}

/** One part of a printed document. A paragraph's lines are printed one under another. */
export type DocumentPart =
  | { readonly kind: 'title'; readonly spans: readonly DocumentSpan[] }
  | { readonly kind: 'heading'; readonly spans: readonly DocumentSpan[] }
  | {
      readonly kind: 'paragraph';
      readonly lines: readonly (readonly DocumentSpan[])[];
    }
  | { readonly kind: 'rule' };

/** The runs of `line`, with `**bold**` marks taken out; an unclosed mark stays as written. */
function spansOf(line: string): DocumentSpan[] {
  const spans: DocumentSpan[] = [];
  const pattern = /\*\*(.+?)\*\*/g;
  let at = 0;
  for (const match of line.matchAll(pattern)) {
    if (match.index > at) spans.push({ text: line.slice(at, match.index) });
    spans.push({ text: match[1] ?? '', bold: true });
    at = match.index + match[0].length;
  }
  if (at < line.length) spans.push({ text: line.slice(at) });
  return spans;
}

/**
 * The parts of `body` once its placeholders are filled by `valueOf`. Marks are read before the values are put in, so
 * a value that holds `#` or `**` prints as written.
 */
export function renderDocument(
  body: string,
  valueOf: (placeholder: string) => string,
): DocumentPart[] {
  const parts: DocumentPart[] = [];
  let paragraph: DocumentSpan[][] = [];
  const fill = (spans: readonly DocumentSpan[]): DocumentSpan[] =>
    spans.flatMap((span) => {
      const text = span.text.replace(
        /\{\{\s*([a-zA-Z][a-zA-Z0-9]*(?:\.[a-zA-Z][a-zA-Z0-9]*)?)\s*\}\}/g,
        (_, name: string) => valueOf(name),
      );
      return text ? [{ text, ...(span.bold ? { bold: true } : {}) }] : [];
    });
  const close = () => {
    if (paragraph.length) parts.push({ kind: 'paragraph', lines: paragraph });
    paragraph = [];
  };
  for (const raw of body.replace(/\r\n?/g, '\n').split('\n')) {
    const line = raw.trimEnd();
    if (line.trim() === '') {
      close();
      continue;
    }
    if (/^-{3,}$/.test(line.trim())) {
      close();
      parts.push({ kind: 'rule' });
      continue;
    }
    const heading = /^(#{1,2})\s+(.*)$/.exec(line);
    if (heading) {
      close();
      parts.push({
        kind: heading[1] === '#' ? 'title' : 'heading',
        spans: fill(spansOf(heading[2] ?? '')),
      });
      continue;
    }
    paragraph.push(fill(spansOf(line)));
  }
  close();
  return parts;
}
