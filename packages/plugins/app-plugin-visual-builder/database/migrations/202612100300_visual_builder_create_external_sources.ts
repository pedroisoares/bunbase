import { defineMigration, type MigrationDefinition } from '@nocobase/db';

// The external connections registered on screen in the visual builder, beside those the configuration file declares:
// where the database is, the account it is read with, its password encrypted with the application's secrets, and
// whether its tables' records may be written. Who registered and last changed each is kept with it.
const migration: MigrationDefinition = defineMigration({
  name: '202612100300_visual_builder_create_external_sources',
  async up({ builder }) {
    await builder.createCollection(
      'visualBuilderExternalSources',
      (collection) => {
        collection.string('name', { length: 64 }).notNull();
        collection.string('title', { length: 200 }).nullable();
        collection.string('dialect', { length: 20 }).notNull();
        collection.string('host', { length: 255 }).notNull();
        collection.integer('port').nullable();
        collection.string('databaseName', { length: 128 }).notNull();
        collection.string('username', { length: 128 }).notNull();
        // Sealed with the application's secrets, bound to the connection's name; never answered.
        collection.text('passwordSealed').notNull();
        // TLS and certificate settings of the dialect.
        collection.json('options').notNull();
        collection.boolean('writable').notNull();
        collection.string('createdBy', { length: 64 }).nullable();
        collection.string('updatedBy', { length: 64 }).nullable();
        collection.datetimeTz('createdAt').notNull();
        collection.datetimeTz('updatedAt').notNull();
        collection.primary('name', {
          name: 'pk_visual_builder_external_sources',
        });
      },
    );
  },
  async down({ builder }) {
    await builder.dropCollection('visualBuilderExternalSources');
  },
});

export default migration;
