import { defineMigration, type MigrationDefinition } from '@nocobase/db';

// The pages the visual builder makes: each shows one builder table through a list of blocks. A page names its table
// by the builder's table name only; the table's own structure lives in the collection metadata store.
const migration: MigrationDefinition = defineMigration({
  name: '202612010010_visual_builder_create_pages',
  async up({ builder }) {
    await builder.createCollection('visualBuilderPages', (collection) => {
      collection.string('name', { length: 40 }).notNull();
      collection.string('title', { length: 100 }).notNull();
      collection.string('description', { length: 500 }).nullable();
      // The builder table the page shows, without the `bb` prefix.
      collection.string('builderTable', { length: 40 }).notNull();
      // The blocks, in order: `{ kind, title?, fields }`.
      collection.json('blocks').notNull();
      collection.datetimeTz('createdAt').notNull();
      collection.datetimeTz('updatedAt').notNull();
      collection.primary('name', { name: 'pk_visual_builder_pages' });
    });
  },
  async down({ builder }) {
    await builder.dropCollection('visualBuilderPages');
  },
});

export default migration;
