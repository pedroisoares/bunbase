/**
 * Where a webhook may send: the check that keeps a webhook from reaching into the network the server stands in (SSRF).
 * An address is judged by what its name resolves to, every time, and a delivery connects to the very address that was
 * judged, so a name that resolves elsewhere a moment later (DNS rebinding) gains nothing.
 */
import { isIP } from 'node:net';

import { MAX_WEBHOOK_URL_LENGTH } from '../../shared/webhooks.js';

/** What the application allows beyond public `https` addresses, under `visualBuilder.webhooks`. */
export interface WebhookPolicy {
  /** Plain `http` addresses, which anyone on the way can read. */
  readonly allowHttp?: boolean;
  /**
   * Addresses of private networks (10/8, 172.16/12, 192.168/16, 100.64/10, fc00::/7, ...), for a system in the same
   * network. The server itself, link-local and cloud metadata addresses stay refused.
   */
  readonly allowPrivateNetworks?: boolean;
}

/** How far an IP address is from the public internet. */
export type AddressReach = 'public' | 'private' | 'forbidden';

type Range = readonly [base: bigint, bits: number, reach: AddressReach];

function v4(text: string): bigint {
  return text
    .split('.')
    .reduce((value, part) => (value << 8n) | BigInt(Number(part)), 0n);
}

/** The IPv4 ranges that are not the public internet, most specific first. */
const V4_RANGES: readonly Range[] = [
  [v4('0.0.0.0'), 8, 'forbidden'], // "this network"
  [v4('127.0.0.0'), 8, 'forbidden'], // loopback: the server itself
  [v4('169.254.0.0'), 16, 'forbidden'], // link-local, where cloud metadata answers
  [v4('224.0.0.0'), 4, 'forbidden'], // multicast
  [v4('240.0.0.0'), 4, 'forbidden'], // reserved, and the broadcast address
  [v4('100.100.100.200'), 32, 'forbidden'], // a cloud metadata address outside link-local
  [v4('10.0.0.0'), 8, 'private'],
  [v4('172.16.0.0'), 12, 'private'],
  [v4('192.168.0.0'), 16, 'private'],
  [v4('100.64.0.0'), 10, 'private'], // carrier-grade NAT
  [v4('192.0.0.0'), 24, 'private'], // protocol assignments
  [v4('192.0.2.0'), 24, 'private'], // documentation
  [v4('198.18.0.0'), 15, 'private'], // benchmarking
  [v4('198.51.100.0'), 24, 'private'], // documentation
  [v4('203.0.113.0'), 24, 'private'], // documentation
];

function inRange(value: bigint, width: number, [base, bits]: Range): boolean {
  const shift = BigInt(width - bits);
  return value >> shift === base >> shift;
}

function reachOfV4(value: bigint): AddressReach {
  return V4_RANGES.find((range) => inRange(value, 32, range))?.[2] ?? 'public';
}

/** The 128 bits of an IPv6 address, its last 32 possibly written as IPv4. */
function v6(text: string): bigint | undefined {
  let address = text.toLowerCase();
  const zone = address.indexOf('%');
  if (zone >= 0) address = address.slice(0, zone);
  const lastColon = address.lastIndexOf(':');
  const last = address.slice(lastColon + 1);
  if (last.includes('.')) {
    if (isIP(last) !== 4) return undefined;
    const value = v4(last);
    address = `${address.slice(0, lastColon + 1)}${(value >> 16n).toString(16)}:${(value & 0xffffn).toString(16)}`;
  }
  const halves = address.split('::');
  if (halves.length > 2) return undefined;
  const head = halves[0] ? halves[0].split(':') : [];
  const rest = halves.length === 2 && halves[1] ? halves[1].split(':') : [];
  const missing = 8 - head.length - rest.length;
  if (halves.length === 2 && missing < 1) return undefined;
  const groups =
    halves.length === 2
      ? [...head, ...Array<string>(missing).fill('0'), ...rest]
      : head;
  if (groups.length !== 8) return undefined;
  return groups.reduce(
    (value, group) =>
      (value << 16n) | BigInt(Number.parseInt(group || '0', 16)),
    0n,
  );
}

function v6Range(text: string, bits: number, reach: AddressReach): Range {
  return [v6(text) ?? 0n, bits, reach];
}

/** The IPv6 ranges that are not the public internet; those that embed an IPv4 address are judged by it. */
const V6_RANGES: readonly Range[] = [
  v6Range('::', 128, 'forbidden'), // unspecified
  v6Range('::1', 128, 'forbidden'), // loopback
  v6Range('fd00:ec2::254', 128, 'forbidden'), // AWS metadata over IPv6
  v6Range('fe80::', 10, 'forbidden'), // link-local
  v6Range('ff00::', 8, 'forbidden'), // multicast
  v6Range('100::', 64, 'forbidden'), // discard
  v6Range('fc00::', 7, 'private'), // unique local
  v6Range('2001:db8::', 32, 'private'), // documentation
];

/** How far `address`, an IPv4 or IPv6 address, is from the public internet; anything not an address is forbidden. */
export function reachOf(address: string): AddressReach {
  const family = isIP(address);
  if (family === 4) return reachOfV4(v4(address));
  if (family !== 6) return 'forbidden';
  const value = v6(address);
  if (value === undefined) return 'forbidden';
  const low32 = value & 0xffffffffn;
  // ::ffff:a.b.c.d (mapped), ::a.b.c.d (compatible) and 64:ff9b::a.b.c.d (NAT64) reach the IPv4 address they hold.
  if (
    value >> 32n === 0xffffn ||
    (value >> 32n === 0n && value > 1n) ||
    value >> 32n === (v6('64:ff9b::') ?? 0n) >> 32n
  )
    return reachOfV4(low32);
  // 2002:a.b.c.d::/48 (6to4) reaches a.b.c.d.
  if (value >> 112n === 0x2002n) return reachOfV4((value >> 80n) & 0xffffffffn);
  return V6_RANGES.find((range) => inRange(value, 128, range))?.[2] ?? 'public';
}

/** Whether the policy lets a webhook reach `address`. */
export function allowedAddress(
  address: string,
  policy: WebhookPolicy,
): boolean {
  const reach = reachOf(address);
  return (
    reach === 'public' ||
    (reach === 'private' && policy.allowPrivateNetworks === true)
  );
}

/** Why `url` cannot be a webhook's address, before its name is resolved; undefined when it can. */
export function urlProblem(
  url: string,
  policy: WebhookPolicy,
): string | undefined {
  if (url.length > MAX_WEBHOOK_URL_LENGTH)
    return `An address has at most ${MAX_WEBHOOK_URL_LENGTH} characters.`;
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return 'This is not an address.';
  }
  if (
    parsed.protocol !== 'https:' &&
    !(parsed.protocol === 'http:' && policy.allowHttp === true)
  )
    return policy.allowHttp
      ? 'An address starts with https:// or http://.'
      : 'An address starts with https://; the application does not allow http.';
  if (parsed.username || parsed.password)
    return 'An address cannot carry a user name or password; check the signature instead.';
  if (!parsed.hostname) return 'The address names no host.';
  return undefined;
}

/** The host of `url` as a resolver takes it: an IPv6 address without its brackets. */
export function hostOf(url: URL): string {
  return url.hostname.replace(/^\[(.*)\]$/u, '$1');
}
