import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { Readable } from 'node:stream';

import { ApiError } from '@nocobase/app-server/router';
import { createDatabaseTest } from '@nocobase/app-testing/server';
import type { DatabaseConnection } from '@nocobase/db';
import { expect } from 'vitest';

import { FILES_COLLECTION } from '../../shared/tables.js';
import {
  VisualBuilderFiles,
  contentHeaders,
  type FileDisks,
  type FileUploader,
} from '../../server/tables/files.js';
import { VisualBuilderRecords } from '../../server/tables/records.js';
import { VisualBuilderTables } from '../../server/tables/service.js';

const test = createDatabaseTest({
  migrations: [
    {
      packageName: '@nocobase/app-plugin-visual-builder',
      directory: path.resolve(import.meta.dirname, '../../database/migrations'),
    },
  ],
});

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

/** The file plugin and Drive as far as the builder uses them: rows in the files collection, bytes in memory. */
function storage(connection: DatabaseConnection) {
  const bytes = new Map<string, Uint8Array>();
  const uploader: FileUploader = {
    repository: (collection, options) => ({
      async uploadOne({ file }) {
        const id = randomUUID();
        const key = `objects/${id}`;
        bytes.set(key, new Uint8Array(await file.arrayBuffer()));
        const now = new Date();
        await connection.repository(collection).createOne({
          values: {
            id,
            disk: options.disk,
            key,
            filename: file.name,
            ext: path.extname(file.name).slice(1),
            mimeType: file.type || 'application/octet-stream',
            size: file.size,
            createdAt: now,
            updatedAt: now,
            ...options.policy.create.defaults,
          } as never,
        });
        return { record: { id } };
      },
    }),
  };
  const disks: FileDisks = {
    // eslint-disable-next-line @eslint-react/no-unnecessary-use-prefix -- Drive names it `use`.
    use: () => ({
      getStream: (key) =>
        Promise.resolve(Readable.from([Buffer.from(bytes.get(key) ?? [])])),
      delete: (key) => {
        bytes.delete(key);
        return Promise.resolve();
      },
    }),
  };
  return { bytes, uploader, disks };
}

async function desk(connection: DatabaseConnection, withFiles = true) {
  const tables = new VisualBuilderTables(() => connection);
  const records = new VisualBuilderRecords(tables, () => connection);
  const store = storage(connection);
  const files = new VisualBuilderFiles({
    connection: () => connection,
    uploader: () => (withFiles ? store.uploader : null),
    disks: () => store.disks,
    disk: () => 'local',
  });
  await tables.apply({
    type: 'createTable',
    name: 'tickets',
    title: 'Chamados',
    fields: [
      { name: 'summary', kind: 'text', title: 'Resumo', required: true },
      { name: 'evidence', kind: 'attachment', title: 'Evidências' },
    ],
  });
  return { tables, records, files, store };
}

const text = (content: string, name: string, type = 'text/plain') =>
  new File([content], name, { type });

test('an attachment field reads back without a column, and a record answers how many files it holds', async ({
  connection,
}) => {
  const { tables, records, files } = await desk(connection);
  const tickets = await tables.get('tickets');
  expect(tickets.fields.map((field) => [field.name, field.kind])).toEqual([
    ['id', 'system'],
    ['summary', 'text'],
    ['evidence', 'attachment'],
    ['createdAt', 'system'],
    ['updatedAt', 'system'],
  ]);
  expect(
    tickets.fields.find((field) => field.name === 'evidence'),
  ).toMatchObject({ required: false });
  expect(
    (
      await tables.updateField('tickets', 'evidence', {
        title: 'Fotos',
        description: 'Prints do problema.',
      })
    ).fields.find((field) => field.name === 'evidence'),
  ).toMatchObject({
    kind: 'attachment',
    title: 'Fotos',
    description: 'Prints do problema.',
  });

  const ticket = await records.create('tickets', { summary: 'Sem rede' });
  expect(ticket.evidence).toBe(0);
  expect(
    await failure(records.update('tickets', ticket.id, { evidence: 1 })),
  ).toEqual(['INVALID_INPUT', 'values.evidence']);

  const photo = await files.upload(
    tickets,
    ticket.id,
    'evidence',
    text('png bytes', 'foto.png', 'image/png'),
    'user:1',
  );
  await files.upload(
    tickets,
    ticket.id,
    'evidence',
    text('log', 'rede.log'),
    'user:1',
  );
  expect(photo).toMatchObject({
    field: 'evidence',
    filename: 'foto.png',
    size: 9,
    previewable: true,
  });
  expect((await records.get('tickets', ticket.id)).evidence).toBe(2);
  const page = await records.list('tickets', { page: 1, pageSize: 20 });
  expect(page.records[0]?.evidence).toBe(2);
  expect(
    (await files.list(tickets, ticket.id)).map((file) => file.filename),
  ).toEqual(['foto.png', 'rede.log']);
  expect(
    await failure(
      records.list('tickets', {
        page: 1,
        pageSize: 20,
        sort: { field: 'evidence', direction: 'asc' },
      }),
    ),
  ).toEqual(['INVALID_INPUT', 'sort']);
});

test('files are read back with safe headers, deleted one by one, and go with their record, field or table', async ({
  connection,
}) => {
  const { tables, records, files, store } = await desk(connection);
  const tickets = await tables.get('tickets');
  const ticket = await records.create('tickets', { summary: 'Sem rede' });
  const other = await records.create('tickets', { summary: 'Impressora' });
  const page = await files.upload(
    tickets,
    ticket.id,
    'evidence',
    text('<svg/>', 'desenho.svg', 'image/svg+xml'),
    undefined,
  );
  const { file, body } = await files.content(tickets, ticket.id, page.id);
  expect(await new Response(body).text()).toBe('<svg/>');
  expect(contentHeaders(file, false)).toMatchObject({
    'Content-Type': 'image/svg+xml',
    'Content-Disposition': `attachment; filename="desenho.svg"; filename*=UTF-8''desenho.svg`,
    'X-Content-Type-Options': 'nosniff',
  });
  // A file is reached only through its own record.
  expect(await failure(files.content(tickets, other.id, page.id))).toEqual([
    'FILE_NOT_FOUND',
  ]);
  expect(
    await failure(
      files.upload(
        tickets,
        ticket.id,
        'summary',
        text('x', 'x.txt'),
        undefined,
      ),
    ),
  ).toEqual(['FIELD_NOT_FOUND']);

  await files.remove(tickets, ticket.id, page.id);
  expect(await files.list(tickets, ticket.id)).toEqual([]);
  expect(store.bytes.size).toBe(0);

  await files.upload(
    tickets,
    ticket.id,
    'evidence',
    text('a', 'a.txt'),
    undefined,
  );
  await files.upload(
    tickets,
    other.id,
    'evidence',
    text('b', 'b.txt'),
    undefined,
  );
  await records.delete('tickets', ticket.id);
  await files.removeRecord('tickets', ticket.id);
  expect(store.bytes.size).toBe(1);

  await tables.apply(
    { type: 'dropField', table: 'tickets', field: 'evidence' },
    'evidence',
  );
  await files.removeAll('tickets', 'evidence');
  expect(store.bytes.size).toBe(0);
  expect(await connection.repository(FILES_COLLECTION).count()).toBe(0);
});

test('without file storage an upload is refused, and records still work', async ({
  connection,
}) => {
  const { tables, records, files } = await desk(connection, false);
  const ticket = await records.create('tickets', { summary: 'Sem rede' });
  expect(
    await failure(
      files.upload(
        await tables.get('tickets'),
        ticket.id,
        'evidence',
        text('a', 'a.txt'),
        undefined,
      ),
    ),
  ).toEqual(['FILES_UNAVAILABLE']);
  expect((await records.get('tickets', ticket.id)).evidence).toBe(0);
});
