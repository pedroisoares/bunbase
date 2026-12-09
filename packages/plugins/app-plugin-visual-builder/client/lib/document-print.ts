import { useLocale, useTranslation } from '@nocobase/i18n/client';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import type { BuilderRecord, RecordLabels } from '../../shared/data.js';
import {
  TODAY,
  placeholderPath,
  placeholdersOf,
  renderDocument,
  type DocumentPart,
  type DocumentSpan,
  type DocumentView,
} from '../../shared/documents.js';
import type { TableView } from '../../shared/tables.js';
import type { LinkedRecord } from '../api.js';
import { useRecordFormat } from './record-format.js';

/** The page a printed document is laid out on: A4, in a serif face, black on white whatever the theme. */
const PRINT_CSS = `@page { size: A4; margin: 20mm; }
* { box-sizing: border-box; }
body { margin: 0; color: #000; background: #fff; font: 11pt/1.5 Georgia, 'Times New Roman', serif; }
h1 { font-size: 18pt; margin: 0 0 12pt; }
h2 { font-size: 13pt; margin: 14pt 0 6pt; }
p { margin: 0 0 8pt; }
hr { border: 0; border-top: 1px solid #000; margin: 12pt 0; }`;

function escape(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function spansHtml(spans: readonly DocumentSpan[]): string {
  return spans
    .map((span) =>
      span.bold ? `<strong>${escape(span.text)}</strong>` : escape(span.text),
    )
    .join('');
}

/** The printed document as a page of its own, every value escaped. */
export function documentHtml(
  title: string,
  parts: readonly DocumentPart[],
): string {
  const body = parts
    .map((part) => {
      switch (part.kind) {
        case 'title':
          return `<h1>${spansHtml(part.spans)}</h1>`;
        case 'heading':
          return `<h2>${spansHtml(part.spans)}</h2>`;
        case 'rule':
          return '<hr>';
        case 'paragraph':
          return `<p>${part.lines.map(spansHtml).join('<br>')}</p>`;
      }
    })
    .join('\n');
  return `<!doctype html><html><head><meta charset="utf-8"><title>${escape(title)}</title><style>${PRINT_CSS}</style></head><body>${body}</body></html>`;
}

/** Prints `html` through a frame of its own, so that nothing of the application is printed with it. */
export function printHtml(html: string): void {
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  frame.style.position = 'fixed';
  frame.style.width = '0';
  frame.style.height = '0';
  frame.style.border = '0';
  document.body.appendChild(frame);
  const view = frame.contentWindow;
  if (!view) {
    frame.remove();
    return;
  }
  view.document.open();
  view.document.write(html);
  view.document.close();
  view.focus();
  view.print();
  // The print dialog blocks until it closes; the frame is no longer needed after it.
  setTimeout(() => frame.remove(), 1000);
}

/** The link fields whose linked records `body` prints a field of, once each. */
export function linksOf(body: string): string[] {
  return [
    ...new Set(
      placeholdersOf(body)
        .map(placeholderPath)
        .filter(({ linked }) => linked !== undefined)
        .map(({ field }) => field),
    ),
  ];
}

/**
 * Fills a document with a record's values as the pages show them, and with those of the records it links to from
 * `linked`; a field the caller may not read, or of a record they may not read, prints nothing.
 */
export function useDocumentFill(
  table: TableView,
): (
  document: Pick<DocumentView, 'body'>,
  record: BuilderRecord,
  labels?: RecordLabels,
  linked?: ReadonlyMap<string, LinkedRecord>,
) => DocumentPart[] {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const { locale } = useLocale();
  const format = useRecordFormat({
    yes: t('records.yes'),
    someone: t('records.someone'),
    no: t('records.no'),
  });
  const fields = new Map(table.fields.map((field) => [field.name, field]));
  return (document, record, labels, linked) => {
    const today = new Intl.DateTimeFormat(locale, { dateStyle: 'long' }).format(
      new Date(),
    );
    return renderDocument(document.body, (name) => {
      if (name === TODAY) return today;
      const path = placeholderPath(name);
      if (path.linked !== undefined) {
        const target = linked?.get(path.field);
        const field = target?.table.fields.find(
          (item) => item.name === path.linked,
        );
        return target && field && field.kind !== 'attachment'
          ? format(field, target.record[field.name], target.labels)
          : '';
      }
      const field = fields.get(name);
      return field && field.kind !== 'attachment'
        ? format(field, record[name], labels)
        : '';
    });
  };
}
