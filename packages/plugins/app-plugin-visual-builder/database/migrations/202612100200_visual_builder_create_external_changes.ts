import { defineMigration, type MigrationDefinition } from '@nocobase/db';

// The history of the writes to the visual builder's external tables: who created, changed or deleted which record of
// which table, when, and its values before and after. It is kept on the application's own connection, so the external
// database holds nothing of the builder's.
const migration: MigrationDefinition = defineMigration({
  name: '202612100200_visual_builder_create_external_changes',
  async up({ builder }) {
    await builder.createCollection(
      'visualBuilderExternalChanges',
      (collection) => {
        collection.increments('id');
        // The external table's name in the builder.
        collection.string('externalTable', { length: 64 }).notNull();
        // `create`, `update` or `delete`.
        collection.string('action', { length: 10 }).notNull();
        // The record's primary key values as a JSON array.
        collection.string('recordKey', { length: 2000 }).notNull();
        collection.json('valuesBefore').nullable();
        collection.json('valuesAfter').nullable();
        // The user who wrote it.
        collection.string('actor', { length: 64 }).nullable();
        collection.datetimeTz('at').notNull();
        collection.index(['externalTable', 'id'], {
          name: 'visual_builder_external_changes_table_idx',
        });
      },
    );
  },
  async down({ builder }) {
    await builder.dropCollection('visualBuilderExternalChanges');
  },
});

export default migration;
