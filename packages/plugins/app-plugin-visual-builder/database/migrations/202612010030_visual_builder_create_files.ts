import { defineMigration, type MigrationDefinition } from '@nocobase/db';

// The files attached to the records of the builder's tables, stored through the file plugin's repository: its fixed
// file columns, and where each file is attached, by the builder's table name, the attachment field and the record's
// id. An attachment field of a builder table is a relation to this collection by `recordId`, so the table's
// definition says which of its fields hold files.
const migration: MigrationDefinition = defineMigration({
  name: '202612010030_visual_builder_create_files',
  async up({ builder }) {
    await builder.createCollection('visualBuilderFiles', (collection) => {
      collection.uuid('id').primary().notNull();
      collection.string('disk', { length: 255 }).notNull();
      collection.text('key').notNull();
      collection.text('filename').notNull();
      collection.string('ext', { length: 32 }).notNull();
      collection.string('mimeType', { length: 255 }).notNull();
      collection.bigInt('size').notNull();
      // The builder table, without the `bb` prefix, and the attachment field.
      collection.string('builderTable', { length: 40 }).notNull();
      collection.string('field', { length: 40 }).notNull();
      collection.integer('recordId').notNull();
      collection.string('uploadedBy', { length: 64 }).nullable();
      collection.datetimeTz('createdAt').notNull();
      collection.datetimeTz('updatedAt').notNull();
      collection.index(['builderTable', 'recordId', 'field'], {
        name: 'visual_builder_files_record_idx',
      });
    });
  },
  async down({ builder }) {
    await builder.dropCollection('visualBuilderFiles');
  },
});

export default migration;
