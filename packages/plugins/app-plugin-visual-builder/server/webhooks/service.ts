/**
 * The builder's webhooks, stored in `visualBuilderWebhooks`, and their last deliveries, in
 * `visualBuilderWebhookDeliveries`. A webhook sends the changes of one table it names to one address; the address is
 * checked when it is saved and again on every delivery (see `address.ts`), and a delivery that fails is recorded, not
 * retried.
 */
import { createHmac, randomBytes, randomUUID } from 'node:crypto';

import { ApiError } from '@nocobase/app-server/router';
import type { DatabaseConnection, FilterBuilder } from '@nocobase/db';

import { VISUAL_BUILDER_NAMESPACE } from '../../shared/access.js';
import type { BuilderRecord } from '../../shared/data.js';
import {
  DELIVERY_TIMEOUT,
  KEPT_DELIVERIES,
  MAX_TABLE_WEBHOOKS,
  WEBHOOKS_COLLECTION,
  WEBHOOK_DELIVERIES_COLLECTION,
  WEBHOOK_EVENT_HEADER,
  WEBHOOK_ID_HEADER,
  WEBHOOK_SIGNATURE_HEADER,
  type WebhookDelivery,
  type WebhookEvent,
  type WebhookInput,
  type WebhookPatch,
  type WebhookView,
} from '../../shared/webhooks.js';
import type { Violation } from '../tables/records.js';
import type { VisualBuilderTables } from '../tables/service.js';
import {
  allowedAddress,
  hostOf,
  urlProblem,
  type WebhookPolicy,
} from './address.js';
import { nodeNetwork, type WebhookNetwork } from './network.js';

const domain = VISUAL_BUILDER_NAMESPACE;

function webhookNotFound(name: string): ApiError {
  return new ApiError({
    status: 'NOT_FOUND',
    reason: 'WEBHOOK_NOT_FOUND',
    domain,
    message: `The builder has no webhook "${name}".`,
  });
}

function invalidWebhook(violations: readonly Violation[]): ApiError {
  return new ApiError({
    status: 'INVALID_ARGUMENT',
    reason: 'INVALID_INPUT',
    domain,
    message: violations[0]?.description ?? 'The webhook is not valid.',
    fieldViolations: violations.map(({ field, description }) => ({
      field,
      description,
    })),
  });
}

function instant(value: unknown): string {
  return value instanceof Date
    ? value.toISOString()
    : new Date(String(value)).toISOString();
}

function jsonList(value: unknown): string[] {
  return (
    typeof value === 'string' ? JSON.parse(value) : (value ?? [])
  ) as string[];
}

/** A record change a webhook may send. */
export interface WebhookChange {
  readonly table: string;
  readonly event: WebhookEvent;
  readonly before?: BuilderRecord;
  readonly after?: BuilderRecord;
}

/** The signature of a delivery's body sent at `seconds`: `t={seconds},v1={hex}`. */
export function signDelivery(
  secret: string,
  seconds: number,
  body: string,
): string {
  const mac = createHmac('sha256', secret)
    .update(`${String(seconds)}.${body}`)
    .digest('hex');
  return `t=${String(seconds)},v1=${mac}`;
}

export class VisualBuilderWebhooks {
  public constructor(
    private readonly tables: VisualBuilderTables,
    private readonly connection: () => DatabaseConnection,
    private readonly policy: () => WebhookPolicy = () => ({}),
    private readonly network: WebhookNetwork = nodeNetwork,
    private readonly now: () => Date = () => new Date(),
  ) {}

  /** Every webhook, or those of `table`, by title. */
  public async list(table?: string): Promise<WebhookView[]> {
    const rows = await this.hooks().findMany(
      table === undefined ? {} : { filter: { builderTable: table } as never },
    );
    return rows
      .map((row) => this.view(row))
      .sort((a, b) => a.title.localeCompare(b.title));
  }

  public async get(name: string): Promise<WebhookView> {
    const row = await this.row(name);
    if (!row) throw webhookNotFound(name);
    return this.view(row);
  }

  public async create(input: WebhookInput): Promise<WebhookView> {
    if (await this.row(input.name))
      throw new ApiError({
        status: 'ALREADY_EXISTS',
        reason: 'WEBHOOK_EXISTS',
        domain,
        message: `The builder already has a webhook "${input.name}".`,
      });
    await this.tables.get(input.table).catch((error: unknown) => {
      if (error instanceof ApiError && error.reason === 'TABLE_NOT_FOUND')
        throw invalidWebhook([
          {
            field: 'table',
            description: `The builder has no table "${input.table}".`,
          },
        ]);
      throw error;
    });
    const count = await this.hooks().count({
      filter: { builderTable: input.table } as never,
    });
    if (count >= MAX_TABLE_WEBHOOKS)
      throw invalidWebhook([
        {
          field: 'table',
          description: `A table has at most ${MAX_TABLE_WEBHOOKS} webhooks.`,
        },
      ]);
    await this.checkUrl(input.url);
    const now = this.now();
    await this.hooks().createOne({
      values: {
        name: input.name,
        title: input.title,
        builderTable: input.table,
        events: [...input.events],
        url: input.url,
        enabled: input.enabled,
        secret: randomBytes(32).toString('hex'),
        createdAt: now,
        updatedAt: now,
      } as never,
    });
    return this.get(input.name);
  }

  public async update(name: string, patch: WebhookPatch): Promise<WebhookView> {
    await this.get(name);
    if (patch.url !== undefined) await this.checkUrl(patch.url);
    const values: Record<string, unknown> = { updatedAt: this.now() };
    if (patch.title !== undefined) values.title = patch.title;
    if (patch.events !== undefined) values.events = [...patch.events];
    if (patch.url !== undefined) values.url = patch.url;
    if (patch.enabled !== undefined) values.enabled = patch.enabled;
    await this.hooks().updateOne({
      filter: { name } as never,
      values: values as never,
    });
    return this.get(name);
  }

  /** Gives the webhook a new signing key; the other system must take it before the next delivery verifies. */
  public async rotateSecret(name: string): Promise<WebhookView> {
    await this.get(name);
    await this.hooks().updateOne({
      filter: { name } as never,
      values: {
        secret: randomBytes(32).toString('hex'),
        updatedAt: this.now(),
      } as never,
    });
    return this.get(name);
  }

  public async delete(name: string): Promise<void> {
    await this.get(name);
    await this.hooks().deleteOne({ filter: { name } as never });
    await this.deliveriesOf().deleteMany({
      filter: { webhook: name } as never,
    });
  }

  /** Deletes the webhooks of a table that was dropped. */
  public async deleteTable(table: string): Promise<void> {
    for (const hook of await this.list(table)) await this.delete(hook.name);
  }

  /** The last deliveries of a webhook, the latest first. */
  public async deliveries(name: string): Promise<WebhookDelivery[]> {
    await this.get(name);
    const rows = await this.deliveriesOf().findMany({
      filter: { webhook: name } as never,
      sort: (builder) => [builder.field('id').desc()],
      limit: KEPT_DELIVERIES,
    });
    return rows.map((row) => ({
      id: Number(row.id),
      event: row.event as WebhookDelivery['event'],
      ...(row.recordId === null || row.recordId === undefined
        ? {}
        : { recordId: Number(row.recordId) }),
      ...(row.status === null || row.status === undefined
        ? {}
        : { status: Number(row.status) }),
      ...(typeof row.error === 'string' && row.error
        ? { error: row.error }
        : {}),
      duration: Number(row.duration),
      at: instant(row.at),
    }));
  }

  /**
   * The deliveries a change sets off, one for each webhook of its table that is switched on and sends its event, each
   * a promise that settles once its delivery is recorded. Reading the webhooks is awaited; the deliveries are not, so
   * a slow system never holds up the change that set it off.
   */
  public async deliver(change: WebhookChange): Promise<Promise<void>[]> {
    const hooks = (await this.list(change.table)).filter(
      (hook) => hook.enabled && hook.events.includes(change.event),
    );
    const record = change.after ?? change.before;
    return hooks.map(async (hook) => {
      await this.send(hook, change.event, {
        record,
        ...(change.event === 'updated' && change.before
          ? { previous: change.before }
          : {}),
      });
    });
  }

  /** Sends a `ping` to the webhook now, switched on or not, and answers how it went. */
  public async ping(name: string): Promise<WebhookDelivery> {
    const hook = await this.get(name);
    return this.send(hook, 'ping', {});
  }

  private async send(
    hook: WebhookView,
    event: WebhookDelivery['event'],
    content: { readonly record?: BuilderRecord; previous?: BuilderRecord },
  ): Promise<WebhookDelivery> {
    const started = this.now();
    const id = randomUUID();
    const body = JSON.stringify({
      id,
      event,
      webhook: hook.name,
      table: hook.table,
      at: started.toISOString(),
      ...content,
    });
    let status: number | undefined;
    let error: string | undefined;
    const clock = Date.now();
    try {
      const url = new URL(hook.url);
      const problem = urlProblem(hook.url, this.policy());
      if (problem) throw new Error(problem);
      const address = await this.address(url);
      status = await this.network.send({
        url,
        address,
        body,
        timeout: DELIVERY_TIMEOUT,
        headers: {
          'content-type': 'application/json',
          'user-agent': 'NocoBase-Visual-Builder-Webhook',
          [WEBHOOK_EVENT_HEADER]: event,
          [WEBHOOK_ID_HEADER]: id,
          [WEBHOOK_SIGNATURE_HEADER]: signDelivery(
            hook.secret,
            Math.floor(started.getTime() / 1000),
            body,
          ),
        },
      });
    } catch (caught: unknown) {
      error = (caught instanceof Error ? caught.message : String(caught)).slice(
        0,
        500,
      );
    }
    const recordId = content.record?.id;
    const values = {
      webhook: hook.name,
      event,
      recordId: typeof recordId === 'number' ? recordId : null,
      status: status ?? null,
      error: error ?? null,
      duration: Date.now() - clock,
      at: started,
    };
    const created = await this.deliveriesOf().createOne({
      values: values as never,
    });
    await this.prune(hook.name);
    return {
      id: Number((created as { id?: unknown } | undefined)?.id ?? 0),
      event,
      ...(values.recordId === null ? {} : { recordId: values.recordId }),
      ...(status === undefined ? {} : { status }),
      ...(error === undefined ? {} : { error }),
      duration: values.duration,
      at: started.toISOString(),
    };
  }

  /** The address `url` resolves to, once every address it resolves to is one the policy allows. */
  private async address(url: URL): Promise<string> {
    const host = hostOf(url);
    const found = await this.network.resolve(host);
    if (!found.length) throw new Error(`"${host}" resolves to no address.`);
    const refused = found.filter(
      (address) => !allowedAddress(address, this.policy()),
    );
    if (refused.length)
      throw new Error(
        `"${host}" resolves to ${refused.join(', ')}, an address on the server itself, a private or a reserved network, which a webhook may not reach.`,
      );
    return found[0] ?? '';
  }

  private async checkUrl(url: string): Promise<void> {
    const problem = urlProblem(url, this.policy());
    if (problem) throw invalidWebhook([{ field: 'url', description: problem }]);
    try {
      await this.address(new URL(url));
    } catch (error: unknown) {
      throw invalidWebhook([
        {
          field: 'url',
          description:
            error instanceof Error
              ? error.message
              : 'The address cannot be reached.',
        },
      ]);
    }
  }

  /** Keeps the last deliveries of a webhook and deletes the rest. */
  private async prune(name: string): Promise<void> {
    const kept = await this.deliveriesOf().findMany({
      filter: { webhook: name } as never,
      sort: (builder) => [builder.field('id').desc()],
      limit: KEPT_DELIVERIES,
    });
    const oldest = kept.at(-1);
    if (kept.length < KEPT_DELIVERIES || !oldest) return;
    await this.deliveriesOf().deleteMany({
      filter: (builder: FilterBuilder) =>
        builder.and([
          builder.string('webhook').eq(name),
          builder.number('id').lt(Number(oldest.id)),
        ]),
    });
  }

  private async row(
    name: string,
  ): Promise<Record<string, unknown> | undefined> {
    return (
      (await this.hooks().findOne({ filter: { name } as never })) ?? undefined
    );
  }

  private view(row: Record<string, unknown>): WebhookView {
    return {
      name: String(row.name),
      title: String(row.title),
      table: String(row.builderTable),
      events: jsonList(row.events) as WebhookEvent[],
      url: String(row.url),
      enabled: row.enabled === true || row.enabled === 1,
      secret: String(row.secret),
      createdAt: instant(row.createdAt),
      updatedAt: instant(row.updatedAt),
    };
  }

  private hooks() {
    return this.connection().repository(WEBHOOKS_COLLECTION);
  }

  private deliveriesOf() {
    return this.connection().repository(WEBHOOK_DELIVERIES_COLLECTION);
  }
}
