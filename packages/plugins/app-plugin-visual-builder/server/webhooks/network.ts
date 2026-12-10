/**
 * How a delivery reaches the other system: the name resolved once, every address judged, and the request sent to the
 * judged address itself, with the name only in the `Host` header and the TLS server name. No redirect is followed, no
 * connection is reused, and the answer is read only for its status.
 */
import { lookup } from 'node:dns/promises';
import { request as httpRequest } from 'node:http';
import { request as httpsRequest } from 'node:https';
import { isIP } from 'node:net';

import { hostOf } from './address.js';

/** One request to a webhook's address. */
export interface WebhookRequest {
  readonly url: URL;
  /** The IP address the name was resolved to and judged. */
  readonly address: string;
  readonly headers: Readonly<Record<string, string>>;
  readonly body: string;
  readonly timeout: number;
}

/** What a delivery needs from the network; a test gives its own. */
export interface WebhookNetwork {
  /** Every address `host` resolves to. */
  resolve(host: string): Promise<readonly string[]>;
  /** Sends the request and answers the HTTP status. */
  send(request: WebhookRequest): Promise<number>;
}

export const nodeNetwork: WebhookNetwork = {
  async resolve(host) {
    if (isIP(host)) return [host];
    const found = await lookup(host, { all: true, verbatim: true });
    return found.map(({ address }) => address);
  },
  send({ url, address, headers, body, timeout }) {
    const secure = url.protocol === 'https:';
    const request = secure ? httpsRequest : httpRequest;
    return new Promise<number>((resolve, reject) => {
      const outgoing = request(
        {
          host: address,
          port: url.port || (secure ? 443 : 80),
          path: `${url.pathname}${url.search}`,
          method: 'POST',
          agent: false,
          // The certificate is checked against the name, not the address connected to.
          ...(secure && !isIP(hostOf(url)) ? { servername: hostOf(url) } : {}),
          headers: {
            ...headers,
            host: url.host,
            'content-length': String(Buffer.byteLength(body)),
          },
          timeout,
        },
        (response) => {
          response.resume();
          resolve(response.statusCode ?? 0);
        },
      );
      const timer = setTimeout(() => {
        outgoing.destroy(new Error(`No answer within ${timeout / 1000} s.`));
      }, timeout);
      outgoing.on('timeout', () =>
        outgoing.destroy(new Error(`No answer within ${timeout / 1000} s.`)),
      );
      outgoing.on('error', reject);
      outgoing.on('close', () => clearTimeout(timer));
      outgoing.end(body);
    });
  },
};
