/**
 * Reading OTOBO. The service desk's level 0 triages each e-mail in OTOBO and moves the ticket to a queue; these are
 * the tickets the copy reads, from four of OTOBO's tables (`ticket`, `article`, `article_data_mime` and
 * `article_data_mime_attachment`), the same ones the former system read. It never writes to OTOBO.
 */
import type { Knex } from 'knex';

/** A ticket waiting in one of the triage queues. */
export interface OtoboTicket {
  readonly id: number;
  /** The ticket number people quote, OTOBO's `tn`. */
  readonly number: string;
  readonly title: string;
  readonly queueId: number;
  /** When OTOBO opened it, in UTC. */
  readonly createdAt: Date;
}

/** A message of a ticket: an e-mail, a phone note or an agent's note. */
export interface OtoboArticle {
  readonly id: number;
  readonly ticketId: number;
  readonly from: string;
  readonly subject: string;
  readonly body: string;
  readonly createdAt: Date;
  /** The names of the files it carries. */
  readonly attachments: readonly string[];
}

export interface OtoboSource {
  /** The tickets in `queues` whose state is one of `states`, oldest first, at most `limit`. */
  triaged(
    queues: readonly number[],
    states: readonly number[],
    limit: number,
  ): Promise<OtoboTicket[]>;
  /** The messages of `tickets`, oldest first, each with its attachments. */
  articles(tickets: readonly number[]): Promise<OtoboArticle[]>;
}

/** OTOBO keeps its times as `YYYY-MM-DD HH:mm:ss` in UTC. */
export function utcOf(value: unknown): Date {
  if (value instanceof Date) return value;
  const text = (typeof value === 'string' ? value : '').trim();
  const iso = /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(:\d{2})?$/u.test(text)
    ? `${text.replace(' ', 'T')}Z`
    : text;
  return new Date(iso);
}

/** A text column, which a driver may hand over as bytes. */
function textOf(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (value instanceof Uint8Array) return new TextDecoder().decode(value);
  return typeof value === 'string' || typeof value === 'number'
    ? String(value)
    : '';
}

/** At most this many ids in one `IN` list, well within every database's limit. */
const CHUNK = 200;

function chunks<T>(items: readonly T[]): T[][] {
  const result: T[][] = [];
  for (let start = 0; start < items.length; start += CHUNK)
    result.push(items.slice(start, start + CHUNK));
  return result;
}

/** Reads OTOBO through a Knex client: MySQL or MariaDB in production, any database with the same tables in tests. */
export class KnexOtoboSource implements OtoboSource {
  public constructor(private readonly knex: () => Promise<Knex> | Knex) {}

  public async triaged(
    queues: readonly number[],
    states: readonly number[],
    limit: number,
  ): Promise<OtoboTicket[]> {
    if (!queues.length || !states.length) return [];
    const knex = await this.knex();
    const rows = (await knex('ticket')
      .select('id', 'tn', 'title', 'queue_id', 'create_time')
      .whereIn('queue_id', [...queues])
      .whereIn('ticket_state_id', [...states])
      .orderBy([
        { column: 'create_time', order: 'asc' },
        { column: 'id', order: 'asc' },
      ])
      .limit(limit)) as Record<string, unknown>[];
    return rows.map((row) => ({
      id: Number(row.id),
      number: textOf(row.tn),
      title: textOf(row.title),
      queueId: Number(row.queue_id),
      createdAt: utcOf(row.create_time),
    }));
  }

  public async articles(tickets: readonly number[]): Promise<OtoboArticle[]> {
    if (!tickets.length) return [];
    const knex = await this.knex();
    const rows: Record<string, unknown>[] = [];
    for (const ids of chunks(tickets))
      rows.push(
        ...((await knex('article as a')
          .join('article_data_mime as adm', 'adm.article_id', 'a.id')
          .select(
            'a.id',
            'a.ticket_id',
            'a.create_time',
            'adm.a_from',
            'adm.a_subject',
            'adm.a_body',
          )
          .whereIn('a.ticket_id', ids)
          .orderBy([
            { column: 'a.ticket_id', order: 'asc' },
            { column: 'a.create_time', order: 'asc' },
            { column: 'a.id', order: 'asc' },
          ])) as Record<string, unknown>[]),
      );
    // The files people attached, and pictures pasted into the text; not the HTML version of the body OTOBO also
    // keeps as an attachment.
    const files = new Map<number, string[]>();
    for (const ids of chunks(rows.map((row) => Number(row.id))))
      for (const file of (await knex('article_data_mime_attachment')
        .select('article_id', 'filename')
        .whereIn('article_id', ids)
        .andWhere((where) => {
          void where
            .where('disposition', 'attachment')
            .orWhere('content_type', 'like', 'image%');
        })
        .orderBy('id', 'asc')) as Record<string, unknown>[]) {
        const article = Number(file.article_id);
        const names = files.get(article) ?? [];
        names.push(textOf(file.filename));
        files.set(article, names);
      }
    return rows.map((row) => ({
      id: Number(row.id),
      ticketId: Number(row.ticket_id),
      from: textOf(row.a_from).replace(/"/gu, ''),
      subject: textOf(row.a_subject),
      body: textOf(row.a_body),
      createdAt: utcOf(row.create_time),
      attachments: files.get(Number(row.id)) ?? [],
    }));
  }
}
