import path from 'node:path';

import { createDatabaseTest } from '@nocobase/app-testing/server';
import { expect } from 'vitest';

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

test('a table made before the builder kept owners gets the owner column, its records none', async ({
  connection,
}) => {
  // A table as the builder made it before it kept who created each record.
  await connection.builder.apply(
    [
      {
        type: 'createCollection',
        name: 'bbAssets',
        definition: {
          title: 'Assets',
          fields: [
            { name: 'id', type: 'increments', primaryKey: true, title: 'ID' },
            { name: 'tag', type: 'string', length: 255, title: 'Tag' },
            { name: 'createdAt', type: 'datetimeTz', nullable: true },
            { name: 'updatedAt', type: 'datetimeTz', nullable: true },
          ],
        },
      },
    ],
    { strict: true },
  );
  await connection
    .repository('bbAssets')
    .createOne({ values: { tag: 'PAT-1' } as never });

  const tables = new VisualBuilderTables(() => connection);
  const records = new VisualBuilderRecords(tables, () => connection);
  const mine = await records.create(
    'assets',
    { tag: 'PAT-2' },
    { actor: 'u-ana' },
  );
  expect(mine).toMatchObject({ tag: 'PAT-2', createdById: 'u-ana' });
  expect((await tables.get('assets')).fields.map(({ name }) => name)).toEqual([
    'id',
    'tag',
    'createdAt',
    'updatedAt',
  ]);
  const own = await records.list(
    'assets',
    { page: 1, pageSize: 10 },
    { owner: 'u-ana' },
  );
  expect(own.records.map(({ tag }) => tag)).toEqual(['PAT-2']);
  const all = await records.list('assets', { page: 1, pageSize: 10 });
  expect(all.records.map((record) => record.createdById)).toEqual([
    'u-ana',
    null,
  ]);
});
