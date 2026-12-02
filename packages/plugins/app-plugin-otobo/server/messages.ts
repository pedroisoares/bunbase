/**
 * The messages of a ticket as one text, for the table's long text field: each message with its date, sender, subject,
 * body and the names of its files, oldest first, so the people triaging read the conversation without opening OTOBO.
 */
import type { OtoboArticle } from './source.js';

/** The most a copied ticket's messages hold, within the builder's long text limit. */
export const MAX_MESSAGES_LENGTH = 90_000;

const ENTITIES: Readonly<Record<string, string>> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
};

/** The text of a body OTOBO kept as HTML; a plain body stays as it is. */
export function plainText(body: string): string {
  if (!/<\/?[a-z][^>]*>/iu.test(body)) return body.trim();
  return body
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/giu, '')
    .replace(/<br\s*\/?>/giu, '\n')
    .replace(/<\/(p|div|li|tr|h\d)>/giu, '\n')
    .replace(/<[^>]+>/gu, '')
    .replace(/&(#\d+|[a-z]+);/giu, (entity, name: string) =>
      name.startsWith('#')
        ? String.fromCodePoint(Number(name.slice(1)))
        : (ENTITIES[name.toLowerCase()] ?? entity),
    )
    .replace(/[ \t]+\n/gu, '\n')
    .replace(/\n{3,}/gu, '\n\n')
    .trim();
}

function dateOf(date: Date, timeZone: string): string {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(date)
      .map((part) => [part.type, part.value]),
  );
  return `${parts.day}/${parts.month}/${parts.year} ${parts.hour}:${parts.minute}`;
}

/** The messages of one ticket, oldest first, as one text of at most `MAX_MESSAGES_LENGTH` characters. */
export function messagesText(
  articles: readonly OtoboArticle[],
  timeZone: string,
  labels: { readonly files: string } = { files: 'Files' },
): string {
  const parts = articles.map((article) => {
    const lines = [
      `— ${dateOf(article.createdAt, timeZone)} · ${article.from}`,
      article.subject,
      '',
      plainText(article.body),
    ];
    if (article.attachments.length)
      lines.push('', `${labels.files}: ${article.attachments.join(', ')}`);
    return lines.join('\n').trim();
  });
  const text = parts.join('\n\n');
  return text.length <= MAX_MESSAGES_LENGTH
    ? text
    : `${text.slice(0, MAX_MESSAGES_LENGTH - 2)} …`;
}
