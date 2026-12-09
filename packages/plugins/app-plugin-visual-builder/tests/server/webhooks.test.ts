import { createHmac } from 'node:crypto';
import { createServer } from 'node:http';
import path from 'node:path';

import { ApiError } from '@nocobase/app-server/router';
import { createDatabaseTest } from '@nocobase/app-testing/server';
import { describe, expect, it } from 'vitest';

import { VisualBuilderRecords } from '../../server/tables/records.js';
import { VisualBuilderTables } from '../../server/tables/service.js';
import {
  allowedAddress,
  reachOf,
  urlProblem,
  type WebhookPolicy,
} from '../../server/webhooks/address.js';
import {
  nodeNetwork,
  type WebhookNetwork,
  type WebhookRequest,
} from '../../server/webhooks/network.js';
import {
  VisualBuilderWebhooks,
  signDelivery,
} from '../../server/webhooks/service.js';

const test = createDatabaseTest({
  migrations: [
    {
      packageName: '@nocobase/app-plugin-visual-builder',
      directory: path.resolve(import.meta.dirname, '../../database/migrations'),
    },
  ],
});

/** Every failure reason, then each field it names. */
async function failure(promise: Promise<unknown>): Promise<string[]> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof ApiError)
      return [
        error.reason,
        ...(error.fieldViolations ?? []).map(({ field }) => field),
      ];
    throw error;
  }
  return [];
}

describe('where a webhook may send', () => {
  it('tells public addresses from the server itself, metadata and private networks', () => {
    for (const address of ['8.8.8.8', '1.1.1.1', '2606:4700:4700::1111'])
      expect(reachOf(address)).toBe('public');
    for (const address of [
      '127.0.0.1',
      '127.8.8.8',
      '0.0.0.0',
      '169.254.169.254',
      '100.100.100.200',
      '224.0.0.1',
      '255.255.255.255',
      '::',
      '::1',
      'fe80::1',
      'fe80::1%eth0',
      'fd00:ec2::254',
      'ff02::1',
      '::ffff:127.0.0.1',
      '::ffff:7f00:1',
      '::127.0.0.1',
      '64:ff9b::169.254.169.254',
      '2002:a9fe:a9fe::1',
      'localhost',
      'not an address',
    ])
      expect({ address, reach: reachOf(address) }).toEqual({
        address,
        reach: 'forbidden',
      });
    for (const address of [
      '10.0.0.1',
      '172.16.5.4',
      '172.31.255.255',
      '192.168.1.10',
      '100.64.0.1',
      'fd12:3456::1',
      '::ffff:10.1.2.3',
    ])
      expect({ address, reach: reachOf(address) }).toEqual({
        address,
        reach: 'private',
      });
    expect(reachOf('172.32.0.1')).toBe('public');
  });

  it('lets the application allow private networks, never the server itself', () => {
    const policy: WebhookPolicy = { allowPrivateNetworks: true };
    expect(allowedAddress('10.0.0.1', {})).toBe(false);
    expect(allowedAddress('10.0.0.1', policy)).toBe(true);
    expect(allowedAddress('127.0.0.1', policy)).toBe(false);
    expect(allowedAddress('169.254.169.254', policy)).toBe(false);
  });

  it('takes https addresses, and http only where the application allows it', () => {
    expect(urlProblem('https://hooks.example.com/x?y=1', {})).toBeUndefined();
    expect(urlProblem('http://hooks.example.com/x', {})).toMatch(/https/u);
    expect(
      urlProblem('http://hooks.example.com/x', { allowHttp: true }),
    ).toBeUndefined();
    expect(urlProblem('ftp://hooks.example.com/x', { allowHttp: true })).toBe(
      'An address starts with https:// or http://.',
    );
    expect(urlProblem('https://user:secret@hooks.example.com', {})).toMatch(
      /password/u,
    );
    expect(urlProblem('file:///etc/passwd', {})).toMatch(/https/u);
    expect(urlProblem('nonsense', {})).toBe('This is not an address.');
  });
});

/** A network where names resolve as `names` says and every request is kept and answered with `status`. */
function fakeNetwork(names: Record<string, string[]>, status = 204) {
  const sent: WebhookRequest[] = [];
  const network: WebhookNetwork = {
    resolve: (host) => Promise.resolve(names[host] ?? [host]),
    send: (request) => {
      sent.push(request);
      return Promise.resolve(status);
    },
  };
  return { network, sent };
}

test('a webhook sends a table’s changes, signed, only to the address it checked', async ({
  connection,
}) => {
  const names: Record<string, string[]> = {
    'hooks.example.com': ['93.184.216.34'],
    'internal.example.com': ['10.0.0.5'],
    'rebind.example.com': ['93.184.216.35'],
  };
  const { network, sent } = fakeNetwork(names);
  const tables = new VisualBuilderTables(() => connection);
  const records = new VisualBuilderRecords(tables, () => connection);
  const hooks = new VisualBuilderWebhooks(
    tables,
    () => connection,
    () => ({}),
    network,
  );
  await tables.apply({
    type: 'createTable',
    name: 'tickets',
    title: 'Chamados',
    fields: [{ name: 'summary', kind: 'text', title: 'Resumo' }],
  });
  const input = {
    name: 'toChat',
    title: 'Para o chat',
    table: 'tickets',
    events: ['created', 'updated'] as const,
    url: 'https://hooks.example.com/in?channel=support',
    enabled: true,
  };
  expect(
    await failure(
      hooks.create({ ...input, url: 'https://internal.example.com/in' }),
    ),
  ).toEqual(['INVALID_INPUT', 'url']);
  expect(
    await failure(hooks.create({ ...input, url: 'https://169.254.169.254/' })),
  ).toEqual(['INVALID_INPUT', 'url']);
  expect(
    await failure(hooks.create({ ...input, url: 'http://hooks.example.com' })),
  ).toEqual(['INVALID_INPUT', 'url']);
  expect(await failure(hooks.create({ ...input, table: 'missing' }))).toEqual([
    'INVALID_INPUT',
    'table',
  ]);
  const created = await hooks.create(input);
  expect(created).toMatchObject(input);
  expect(created.secret).toMatch(/^[0-9a-f]{64}$/u);
  expect(await failure(hooks.create(input))).toEqual(['WEBHOOK_EXISTS']);

  const record = await records.create('tickets', { summary: 'Sem rede' });
  await Promise.all(
    await hooks.deliver({ table: 'tickets', event: 'created', after: record }),
  );
  // A deletion is not one of its events.
  expect(
    await hooks.deliver({ table: 'tickets', event: 'deleted', before: record }),
  ).toEqual([]);
  expect(sent).toHaveLength(1);
  const [request] = sent;
  expect(request?.address).toBe('93.184.216.34');
  expect(request?.url.toString()).toBe(input.url);
  const body = JSON.parse(request?.body ?? '{}') as Record<string, unknown>;
  expect(body).toMatchObject({
    event: 'created',
    webhook: 'toChat',
    table: 'tickets',
    record: { id: record.id, summary: 'Sem rede' },
  });
  const signature = request?.headers['x-webhook-signature'] ?? '';
  const seconds = Number(/^t=(\d+),/u.exec(signature)?.[1]);
  expect(signature).toBe(
    `t=${String(seconds)},v1=${createHmac('sha256', created.secret)
      .update(`${String(seconds)}.${request?.body ?? ''}`)
      .digest('hex')}`,
  );
  expect(signature).toBe(
    signDelivery(created.secret, seconds, request?.body ?? ''),
  );
  expect(request?.headers['x-webhook-event']).toBe('created');

  // The name now resolves to the server itself: the delivery is refused, and recorded as such.
  await hooks.update('toChat', { url: 'https://rebind.example.com/in' });
  names['rebind.example.com'] = ['93.184.216.35', '127.0.0.1'];
  await Promise.all(
    await hooks.deliver({
      table: 'tickets',
      event: 'updated',
      before: record,
      after: { ...record, summary: 'Rede voltou' },
    }),
  );
  expect(sent).toHaveLength(1);
  const [refused, first] = await hooks.deliveries('toChat');
  expect(refused).toMatchObject({ event: 'updated', recordId: record.id });
  expect(refused?.status).toBeUndefined();
  expect(refused?.error).toMatch(/127\.0\.0\.1/u);
  expect(first).toMatchObject({ event: 'created', status: 204 });

  // A webhook switched off sends nothing but a ping.
  names['rebind.example.com'] = ['93.184.216.35'];
  await hooks.update('toChat', { enabled: false });
  expect(
    await hooks.deliver({ table: 'tickets', event: 'created', after: record }),
  ).toEqual([]);
  expect(await hooks.ping('toChat')).toMatchObject({
    event: 'ping',
    status: 204,
  });

  const rotated = await hooks.rotateSecret('toChat');
  expect(rotated.secret).not.toBe(created.secret);
  await hooks.deleteTable('tickets');
  expect(await hooks.list()).toEqual([]);
});

test('keeps the last deliveries of a webhook', async ({ connection }) => {
  const { network } = fakeNetwork(
    { 'hooks.example.com': ['93.184.216.34'] },
    500,
  );
  const tables = new VisualBuilderTables(() => connection);
  const hooks = new VisualBuilderWebhooks(
    tables,
    () => connection,
    () => ({}),
    network,
  );
  await tables.apply({
    type: 'createTable',
    name: 'tickets',
    title: 'Chamados',
    fields: [{ name: 'summary', kind: 'text', title: 'Resumo' }],
  });
  await hooks.create({
    name: 'toChat',
    title: 'Para o chat',
    table: 'tickets',
    events: ['created'],
    url: 'https://hooks.example.com/in',
    enabled: true,
  });
  for (let index = 0; index < 25; index += 1) await hooks.ping('toChat');
  const kept = await hooks.deliveries('toChat');
  expect(kept).toHaveLength(20);
  expect(kept[0]).toMatchObject({ status: 500 });
});

it('connects to the address it was given, follows no redirect and gives up in time', async () => {
  const requests: { host?: string; path?: string }[] = [];
  const server = createServer((request, response) => {
    requests.push({ host: request.headers.host, path: request.url });
    if (request.url === '/slow') return;
    response.writeHead(302, { location: 'http://169.254.169.254/' });
    response.end();
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as { port: number };
  try {
    const status = await nodeNetwork.send({
      url: new URL(`http://hooks.example.com:${String(port)}/in?x=1`),
      address: '127.0.0.1',
      headers: { 'content-type': 'application/json' },
      body: '{}',
      timeout: 2000,
    });
    expect(status).toBe(302);
    expect(requests).toEqual([
      { host: `hooks.example.com:${String(port)}`, path: '/in?x=1' },
    ]);
    await expect(
      nodeNetwork.send({
        url: new URL(`http://hooks.example.com:${String(port)}/slow`),
        address: '127.0.0.1',
        headers: {},
        body: '{}',
        timeout: 200,
      }),
    ).rejects.toThrow(/No answer/u);
  } finally {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
});
