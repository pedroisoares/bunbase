import { defineMigration, type MigrationDefinition } from '@nocobase/db';

// The simple rules of the visual builder: when a record of a builder table is created, changed or deleted, notify
// people. A rule names its table by the builder's table name and its page by the page name.
const migration: MigrationDefinition = defineMigration({
  name: '202612010020_visual_builder_create_rules',
  async up({ builder }) {
    await builder.createCollection('visualBuilderRules', (collection) => {
      collection.string('name', { length: 40 }).notNull();
      collection.string('title', { length: 100 }).notNull();
      // The builder table the rule watches, without the `bb` prefix.
      collection.string('builderTable', { length: 40 }).notNull();
      // `created`, `updated` or `deleted`.
      collection.string('event', { length: 16 }).notNull();
      // `{ field, equals }`, or null for every record.
      collection.json('condition').nullable();
      // `{ roles, users }`: permission set keys and user ids.
      collection.json('recipients').notNull();
      // `{ title, body? }`, with `{{field}}` placeholders.
      collection.json('message').notNull();
      collection.string('page', { length: 40 }).nullable();
      collection.boolean('enabled').notNull().defaultTo(true);
      collection.datetimeTz('createdAt').notNull();
      collection.datetimeTz('updatedAt').notNull();
      collection.primary('name', { name: 'pk_visual_builder_rules' });
    });
  },
  async down({ builder }) {
    await builder.dropCollection('visualBuilderRules');
  },
});

export default migration;
