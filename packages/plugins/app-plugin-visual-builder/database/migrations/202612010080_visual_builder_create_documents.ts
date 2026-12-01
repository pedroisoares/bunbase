import { defineMigration, type MigrationDefinition } from '@nocobase/db';

// The documents the visual builder prints from a record, such as a work order or a receipt: text with `{{field}}`
// placeholders, written for one builder table, named by the builder's table name only.
const migration: MigrationDefinition = defineMigration({
  name: '202612010080_visual_builder_create_documents',
  async up({ builder }) {
    await builder.createCollection('visualBuilderDocuments', (collection) => {
      collection.string('name', { length: 40 }).notNull();
      collection.string('title', { length: 100 }).notNull();
      // The builder table it is printed from, without the `bb` prefix.
      collection.string('builderTable', { length: 40 }).notNull();
      collection.text('body').notNull();
      collection.datetimeTz('createdAt').notNull();
      collection.datetimeTz('updatedAt').notNull();
      collection.primary('name', { name: 'pk_visual_builder_documents' });
      collection.index(['builderTable'], {
        name: 'visual_builder_documents_table_idx',
      });
    });
  },
  async down({ builder }) {
    await builder.dropCollection('visualBuilderDocuments');
  },
});

export default migration;
