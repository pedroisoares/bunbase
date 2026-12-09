/**
 * Comments on the records of the builder's tables: a conversation beside each record, such as a ticket's, kept in
 * `visualBuilderComments`. Whoever may read a record reads and writes its comments; only the author deletes one.
 *
 * A comment mentions a person as `@[Name](userId)`: the name is what everyone reads, the id whom the mention notifies.
 * The server notifies each person mentioned who may read the table, never the author, as the kind
 * `visualBuilder.mention`.
 */

/** The collection comments are kept in. */
export const COMMENTS_COLLECTION = 'visualBuilderComments';

/** The notification kind a mention sends as. */
export const MENTION_KIND = 'visualBuilder.mention';

/** The longest comment, in characters. */
export const MAX_COMMENT_LENGTH = 2000;

/** The most people one comment notifies; further mentions stay as text. */
export const MAX_MENTIONS = 10;

/** The largest page of comments one request lists. */
export const MAX_COMMENTS_PAGE_SIZE = 50;

/** A mention: `@[Name](userId)`, the name without `]` and the id without `)`. */
const MENTION = /@\[([^\]\n]{1,100})\]\(([^)\s]{1,64})\)/gu;

/** One piece of a comment's text, starting at character `at`: plain text, or a mention of a person. */
export type CommentPart =
  | { readonly at: number; readonly text: string }
  | { readonly at: number; readonly mention: string; readonly name: string };

/** The comment's text in pieces, in order, so that mentions can be shown apart without reading HTML. */
export function commentParts(body: string): CommentPart[] {
  const parts: CommentPart[] = [];
  let at = 0;
  for (const match of body.matchAll(MENTION)) {
    if (match.index > at) parts.push({ at, text: body.slice(at, match.index) });
    parts.push({ at: match.index, mention: match[2], name: match[1] });
    at = match.index + match[0].length;
  }
  if (at < body.length) parts.push({ at, text: body.slice(at) });
  return parts;
}

/** The ids `body` mentions, each once, in order, at most `MAX_MENTIONS`. */
export function mentionsOf(body: string): string[] {
  const ids: string[] = [];
  for (const part of commentParts(body))
    if ('mention' in part && !ids.includes(part.mention))
      ids.push(part.mention);
  return ids.slice(0, MAX_MENTIONS);
}

/** The comment as plain text, mentions read as `@Name`, such as a notification shows it. */
export function commentText(body: string): string {
  return commentParts(body)
    .map((part) => ('mention' in part ? `@${part.name}` : part.text))
    .join('');
}

/** How a mention of `name` is written into a comment. */
export function mentionOf(id: string, name: string): string {
  const clean =
    name
      .replace(/[\]\n]/gu, ' ')
      .trim()
      .slice(0, 100) || id;
  return `@[${clean}](${id})`;
}

/** `GET /api/visualBuilder/data/{table}/records/{id}/comments`: one comment. */
export interface CommentView {
  readonly id: number;
  /** The author, by id and name; a user removed since keeps their id as name. */
  readonly author: { readonly id: string; readonly name: string };
  /** The text, mentions written as `@[Name](userId)`. */
  readonly body: string;
  readonly at: string;
  /** Whether the caller wrote it, and so may delete it. */
  readonly mine: boolean;
}

/** `POST /api/visualBuilder/data/{table}/records/{id}/comments`. */
export interface CommentInput {
  readonly body: string;
}
