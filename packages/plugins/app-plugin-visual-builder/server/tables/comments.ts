/**
 * Comments on the records of the builder's tables, kept in `visualBuilderComments`, and the notifications their
 * mentions send. The routes check that the caller reads the record before calling any of these.
 */
import { ApiError } from '@nocobase/app-server/router';
import type { DatabaseConnection } from '@nocobase/db';

import { VISUAL_BUILDER_NAMESPACE } from '../../shared/access.js';
import {
  COMMENTS_COLLECTION,
  MAX_COMMENT_LENGTH,
  MENTION_KIND,
  commentText,
  mentionsOf,
} from '../../shared/comments.js';
import type { BuilderRecord } from '../../shared/data.js';
import type { TableView } from '../../shared/tables.js';
import type { VisualBuilderPages } from '../pages/service.js';
import { recordTarget, recordTitle } from '../rules/assignments.js';
import type { RecipientDirectory } from '../rules/directory.js';

const domain = VISUAL_BUILDER_NAMESPACE;

/** The longest piece of a comment a notification quotes. */
const EXCERPT_LENGTH = 200;

/** A comment as it is kept. */
export interface StoredComment {
  readonly id: number;
  readonly authorId: string;
  readonly body: string;
  readonly at: string;
}

/** What a person mentioned in a comment is told. */
export interface MentionNotification {
  readonly to: readonly string[];
  readonly data: {
    readonly table: string;
    readonly record: string;
    readonly by: string;
    readonly excerpt: string;
  };
  readonly target?: { readonly type: 'route'; readonly path: string };
  readonly source: { readonly type: string; readonly referenceId: string };
  readonly idempotencyKey: string;
}

export type MentionNotifier = (
  notification: MentionNotification,
) => Promise<void>;

/** Forgets the comments of one record of `table`, or of all its records. */
export async function forgetComments(
  connection: DatabaseConnection,
  table: string,
  recordId?: number,
): Promise<void> {
  await connection.repository(COMMENTS_COLLECTION).deleteMany({
    filter: (recordId === undefined
      ? { builderTable: table }
      : { builderTable: table, recordId }) as never,
  });
}

function commentNotFound(id: number): ApiError {
  return new ApiError({
    status: 'NOT_FOUND',
    reason: 'COMMENT_NOT_FOUND',
    domain,
    message: `The record has no comment ${id}.`,
    metadata: { comment: String(id) },
  });
}

export class VisualBuilderComments {
  public constructor(
    private readonly connection: () => DatabaseConnection,
    private readonly directory: () => RecipientDirectory,
    private readonly pages: VisualBuilderPages,
    /** Sends the mentions' notifications; without it, a mention notifies nobody. */
    private readonly notifier: () => MentionNotifier | undefined = () =>
      undefined,
  ) {}

  /** The comments of a record, newest first. */
  public async list(
    table: string,
    recordId: number,
    page: { readonly page: number; readonly pageSize: number },
  ): Promise<{ readonly comments: StoredComment[]; readonly total: number }> {
    const repository = this.connection().repository(COMMENTS_COLLECTION);
    const filter = { builderTable: table, recordId } as never;
    const [total, rows] = await Promise.all([
      repository.count({ filter }),
      repository.findMany({
        filter,
        sort: (builder) => [builder.field('id').desc()],
        limit: page.pageSize,
        offset: (page.page - 1) * page.pageSize,
      }),
    ]);
    return { total, comments: rows.map((row) => this.stored(row)) };
  }

  /**
   * Adds `author`'s comment to `record` and notifies the people it mentions who exist and may read the table, but the
   * author; a notification that fails is reported to `onError` and never undoes the comment.
   */
  public async add(
    table: TableView,
    record: BuilderRecord,
    author: string,
    body: string,
    onError: (error: unknown) => void = () => undefined,
  ): Promise<StoredComment> {
    const text = body.trim();
    if (!text || text.length > MAX_COMMENT_LENGTH)
      throw new ApiError({
        status: 'INVALID_ARGUMENT',
        reason: 'INVALID_COMMENT',
        domain,
        message: `A comment holds 1 to ${MAX_COMMENT_LENGTH} characters.`,
      });
    const { record: row } = await this.connection()
      .repository(COMMENTS_COLLECTION)
      .createOne({
        values: {
          builderTable: table.name,
          recordId: record.id,
          authorId: author,
          body: text,
          at: new Date(),
        } as never,
      });
    const comment = this.stored(row);
    try {
      await this.mention(table, record, comment);
    } catch (error: unknown) {
      onError(error);
    }
    return comment;
  }

  /** Deletes a comment of the record; only its author may. */
  public async remove(
    table: string,
    recordId: number,
    id: number,
    caller: string | undefined,
  ): Promise<void> {
    const repository = this.connection().repository(COMMENTS_COLLECTION);
    const row = await repository.findOne({
      filter: { id, builderTable: table, recordId } as never,
    });
    if (!row) throw commentNotFound(id);
    if (row.authorId !== caller)
      throw new ApiError({
        status: 'PERMISSION_DENIED',
        reason: 'COMMENT_NOT_YOURS',
        domain,
        message: 'Only the author of a comment deletes it.',
      });
    await repository.deleteOne({ filter: { id } as never });
  }

  private async mention(
    table: TableView,
    record: BuilderRecord,
    comment: StoredComment,
  ): Promise<void> {
    const notify = this.notifier();
    if (!notify) return;
    const directory = this.directory();
    const named = mentionsOf(comment.body).filter(
      (id) => id !== comment.authorId,
    );
    if (!named.length) return;
    const to: string[] = [];
    for (const person of await directory.users(named))
      if (await directory.mayRead(person.id, table.name)) to.push(person.id);
    if (!to.length) return;
    const [author] = await directory.users([comment.authorId]);
    const text = commentText(comment.body);
    const target = await recordTarget(this.pages, table.name, record.id);
    await notify({
      to,
      data: {
        table: table.title,
        record: recordTitle(table, record),
        by: typeof author?.title === 'string' ? author.title : '',
        excerpt:
          text.length > EXCERPT_LENGTH
            ? `${text.slice(0, EXCERPT_LENGTH - 1)}…`
            : text,
      },
      ...(target ? { target } : {}),
      source: {
        type: MENTION_KIND,
        referenceId: `${table.name}:${record.id}`,
      },
      idempotencyKey: `${MENTION_KIND}:${table.name}:${record.id}:${comment.id}`,
    });
  }

  private stored(row: Record<string, unknown>): StoredComment {
    return {
      id: Number(row.id),
      authorId: String(row.authorId),
      body: String(row.body),
      at: new Date(row.at as string | Date).toISOString(),
    };
  }
}
