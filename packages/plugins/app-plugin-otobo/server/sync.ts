/**
 * The copy: reads the tickets waiting in OTOBO's triage queues and keeps the builder table in step with them. A new
 * ticket is added as pending; a ticket already copied takes the subject, sender, queue and messages OTOBO now holds;
 * a pending ticket no longer in those queues (moved or closed in OTOBO) is marked as having left triage, and comes back
 * as pending if it returns. A ticket marked as opened, because someone opened a ticket of the application from it,
 * stays so: the copy never undoes what people did.
 */
import type {
  BuilderRecord,
  RecordCondition,
  RecordValues,
} from '@nocobase/app-plugin-visual-builder/shared/data';
import type { TableView } from '@nocobase/app-plugin-visual-builder/shared/tables';

import type { ResolvedOtoboConfig } from './config.js';
import { messagesText } from './messages.js';
import type { OtoboArticle, OtoboSource } from './source.js';
import {
  FIELDS,
  STATUS,
  statusChoicesOf,
  tableDefinition,
  titlesFor,
} from './table.js';

/** The most tickets one copy reads; with more waiting, none is marked as having left. */
export const MAX_TICKETS = 1000;

/** What the copy needs of the builder's tables. */
export interface OtoboTables {
  get(name: string): Promise<TableView>;
  apply(change: ReturnType<typeof tableDefinition>): Promise<unknown>;
}

/** What the copy needs of the builder's records. */
export interface OtoboRecords {
  list(
    name: string,
    query: {
      readonly conditions: readonly RecordCondition[];
      readonly page: number;
      readonly pageSize: number;
    },
  ): Promise<{
    readonly records: readonly BuilderRecord[];
    readonly total: number;
  }>;
  create(
    name: string,
    values: RecordValues,
    options: { readonly automate: false },
  ): Promise<BuilderRecord>;
  update(
    name: string,
    id: number,
    values: RecordValues,
    options: { readonly automate: false },
  ): Promise<BuilderRecord>;
}

export interface OtoboSyncResult {
  /** The tickets waiting in the triage queues now. */
  readonly waiting: number;
  readonly added: number;
  readonly changed: number;
  readonly left: number;
  /** Whether more tickets were waiting than one copy reads, so none was marked as having left. */
  readonly truncated: boolean;
}

function isTableNotFound(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    (error as { reason?: unknown }).reason === 'TABLE_NOT_FOUND'
  );
}

/** `text` within a text field's 255 characters. */
function short(text: string): string {
  const trimmed = text.trim();
  return trimmed.length <= 255 ? trimmed : `${trimmed.slice(0, 253)} …`;
}

export class OtoboSync {
  private running: Promise<OtoboSyncResult> | undefined;

  public constructor(
    private readonly config: ResolvedOtoboConfig,
    private readonly source: OtoboSource,
    private readonly tables: OtoboTables,
    private readonly records: OtoboRecords,
    private readonly locale?: string,
  ) {}

  /** Runs the copy; a copy asked for while one runs waits for it and answers what it did. */
  public run(): Promise<OtoboSyncResult> {
    this.running ??= this.copy().finally(() => {
      this.running = undefined;
    });
    return this.running;
  }

  /** The table, made the first time. */
  private async table(): Promise<TableView> {
    const { table } = this.config;
    try {
      return await this.tables.get(table);
    } catch (error) {
      if (!isTableNotFound(error)) throw error;
      await this.tables.apply(tableDefinition(table, this.locale));
      return this.tables.get(table);
    }
  }

  private async copy(): Promise<OtoboSyncResult> {
    const table = await this.table();
    const status = statusChoicesOf(table);
    if (typeof status === 'string') throw new Error(status);
    const { queues, states } = this.config;
    const tickets = await this.source.triaged(
      queues.map((queue) => queue.id),
      states,
      MAX_TICKETS,
    );
    const articles = new Map<number, OtoboArticle[]>();
    for (const article of await this.source.articles(
      tickets.map((ticket) => ticket.id),
    )) {
      const list = articles.get(article.ticketId) ?? [];
      list.push(article);
      articles.set(article.ticketId, list);
    }
    const files =
      titlesFor(this.locale) === titlesFor('pt') ? 'Anexos' : 'Files';
    let added = 0;
    let changed = 0;
    for (const ticket of tickets) {
      const messages = articles.get(ticket.id) ?? [];
      const values: Record<string, string | number> = {
        [FIELDS.otoboId]: ticket.id,
        [FIELDS.number]: short(ticket.number),
        [FIELDS.subject]: short(ticket.title),
        [FIELDS.sender]: short(messages[0]?.from ?? ''),
        [FIELDS.queue]: short(
          queues.find((queue) => queue.id === ticket.queueId)?.title ??
            String(ticket.queueId),
        ),
        [FIELDS.openedAt]: ticket.createdAt.toISOString(),
        [FIELDS.messages]: messagesText(messages, this.config.timeZone, {
          files,
        }),
        [FIELDS.link]: this.config.ticketUrl
          ? short(this.config.ticketUrl.replaceAll('{id}', String(ticket.id)))
          : '',
      };
      const found = await this.find(ticket.id);
      if (!found) {
        await this.records.create(
          this.config.table,
          { ...values, [FIELDS.status]: status[STATUS.pending] },
          { automate: false },
        );
        added += 1;
        continue;
      }
      const patch: Record<string, string | number> = {};
      for (const [field, value] of Object.entries(values))
        if ((found[field] ?? '') !== value) patch[field] = value;
      if (found[FIELDS.status] === status[STATUS.left])
        patch[FIELDS.status] = status[STATUS.pending];
      if (!Object.keys(patch).length) continue;
      await this.records.update(this.config.table, found.id, patch, {
        automate: false,
      });
      changed += 1;
    }
    const truncated = tickets.length >= MAX_TICKETS;
    let left = 0;
    if (!truncated) {
      const waiting = new Set(tickets.map((ticket) => ticket.id));
      for (const record of await this.pending(status[STATUS.pending])) {
        if (waiting.has(Number(record[FIELDS.otoboId]))) continue;
        await this.records.update(
          this.config.table,
          record.id,
          { [FIELDS.status]: status[STATUS.left] },
          { automate: false },
        );
        left += 1;
      }
    }
    return { waiting: tickets.length, added, changed, left, truncated };
  }

  private async find(otoboId: number): Promise<BuilderRecord | undefined> {
    const { records } = await this.records.list(this.config.table, {
      conditions: [{ field: FIELDS.otoboId, op: 'eq', value: otoboId }],
      page: 1,
      pageSize: 1,
    });
    return records[0];
  }

  /** Every record still marked pending. */
  private async pending(choice: string): Promise<BuilderRecord[]> {
    const found: BuilderRecord[] = [];
    for (let page = 1; ; page += 1) {
      const { records, total } = await this.records.list(this.config.table, {
        conditions: [{ field: FIELDS.status, op: 'eq', value: choice }],
        page,
        pageSize: 100,
      });
      found.push(...records);
      if (!records.length || found.length >= total) return found;
    }
  }
}
