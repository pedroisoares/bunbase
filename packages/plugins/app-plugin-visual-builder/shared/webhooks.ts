/**
 * Webhooks: a builder table's record changes sent to another system's address as they happen, such as an automation
 * tool or a chat channel. Each delivery is a JSON `POST` signed with the webhook's own key, so the other system can tell
 * it came from this application and was not replayed.
 *
 * An address is a way into whatever network the server stands in, so it is checked twice: when it is saved, and again
 * on every delivery, against the addresses its name resolves to then. Only `https` is accepted, unless the application
 * allows `http`; an address on the server itself, a link-local or cloud metadata address, or a private network is
 * refused, unless the application allows private networks, and even then the server itself and the metadata addresses
 * stay refused. A delivery connects to the very address that was checked, follows no redirect and gives up after a
 * few seconds.
 */
import { NAME_PATTERN } from './tables.js';

/** The collections the webhooks and their deliveries are kept in. */
export const WEBHOOKS_COLLECTION = 'visualBuilderWebhooks';
export const WEBHOOK_DELIVERIES_COLLECTION = 'visualBuilderWebhookDeliveries';

/** The changes a webhook may send. */
export const WEBHOOK_EVENTS = ['created', 'updated', 'deleted'] as const;

export type WebhookEvent = (typeof WEBHOOK_EVENTS)[number];

/** The longest webhook name and address. */
export const MAX_WEBHOOK_NAME_LENGTH = 40;
export const MAX_WEBHOOK_URL_LENGTH = 2000;

/** The most webhooks one table has. */
export const MAX_TABLE_WEBHOOKS = 10;

/** How many deliveries of each webhook are kept. */
export const KEPT_DELIVERIES = 20;

/** How long a delivery waits for the other system, in milliseconds. */
export const DELIVERY_TIMEOUT = 10_000;

/** The headers a delivery carries: what it is, and its signature `t={seconds},v1={hex}`. */
export const WEBHOOK_EVENT_HEADER = 'x-webhook-event';
export const WEBHOOK_ID_HEADER = 'x-webhook-id';
export const WEBHOOK_SIGNATURE_HEADER = 'x-webhook-signature';

export interface WebhookInput {
  /** The webhook's name, in camel case, which does not change. */
  readonly name: string;
  readonly title: string;
  /** The builder table whose changes it sends. */
  readonly table: string;
  readonly events: readonly WebhookEvent[];
  /** Where it sends them: an `https` address. */
  readonly url: string;
  readonly enabled: boolean;
}

export type WebhookPatch = Partial<Omit<WebhookInput, 'name' | 'table'>>;

export interface WebhookView extends WebhookInput {
  /** The key the deliveries are signed with, which the other system checks. */
  readonly secret: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

/** One delivery: what the other system answered, or why it could not be reached. */
export interface WebhookDelivery {
  readonly id: number;
  readonly event: WebhookEvent | 'ping';
  readonly recordId?: number;
  /** The HTTP status it answered; absent when it was not reached. */
  readonly status?: number;
  readonly error?: string;
  /** How long it took, in milliseconds. */
  readonly duration: number;
  readonly at: string;
}

/** Whether `name` can name a webhook: camel case, like a table. */
export function isWebhookName(name: string): boolean {
  return NAME_PATTERN.test(name) && name.length <= MAX_WEBHOOK_NAME_LENGTH;
}

/** Whether a delivery that answered `status` was taken: any 2xx. */
export function delivered(status: number | undefined): boolean {
  return status !== undefined && status >= 200 && status < 300;
}
