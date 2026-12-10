import { defineMigration, type MigrationDefinition } from '@nocobase/db';

// The external tables of the visual builder: tables of a database another system owns, read through a connection the
// application declares as external. Each row keeps where the table is, the fields and rules inferred from its schema
// with what the person who added it chose, and a digest of that schema, so a later change to it is noticed. Nothing
// here is created in the external database.
const migration: MigrationDefinition = defineMigration({
  name: '202612100100_visual_builder_create_external_tables',
  async up({ builder }) {
    await builder.createCollection(
      'visualBuilderExternalTables',
      (collection) => {
        collection.string('name', { length: 64 }).notNull();
        // The connection, schema and table in the external database, as its schema inspector names them.
        collection.string('connection', { length: 64 }).notNull();
        collection.string('physicalSchema', { length: 128 }).notNull();
        collection.string('physicalTable', { length: 128 }).notNull();
        collection.string('title', { length: 200 }).notNull();
        // The table and its fields as shown, inferred from the schema with the choices applied.
        collection.json('definition').notNull();
        // What the person who added it chose: titles, restricted and hidden columns, accepted suggestions.
        collection.json('choices').notNull();
        collection.string('fingerprint', { length: 64 }).notNull();
        collection.datetimeTz('createdAt').notNull();
        collection.datetimeTz('updatedAt').notNull();
        collection.primary('name', {
          name: 'pk_visual_builder_external_tables',
        });
        collection.unique(['connection', 'physicalSchema', 'physicalTable'], {
          name: 'visual_builder_external_tables_source_uq',
        });
      },
    );
  },
  async down({ builder }) {
    await builder.dropCollection('visualBuilderExternalTables');
  },
});

export default migration;
