import { defineMigration, type MigrationDefinition } from '@nocobase/db';

// The webhooks of the visual builder, which send a builder table's record changes to another system's address, and the
// last deliveries of each, kept so the builder can see whether the other system took them.
const migration: MigrationDefinition = defineMigration({
  name: '202612010170_visual_builder_create_webhooks',
  async up({ builder }) {
    await builder.createCollection('visualBuilderWebhooks', (collection) => {
      collection.string('name', { length: 40 }).notNull();
      collection.string('title', { length: 100 }).notNull();
      // The builder table whose changes it sends, without the `bb` prefix.
      collection.string('builderTable', { length: 40 }).notNull();
      // The changes it sends: `created`, `updated` and `deleted`.
      collection.json('events').notNull();
      collection.string('url', { length: 2000 }).notNull();
      collection.boolean('enabled').notNull();
      // The key the deliveries are signed with, which the other system checks.
      collection.string('secret', { length: 64 }).notNull();
      collection.datetimeTz('createdAt').notNull();
      collection.datetimeTz('updatedAt').notNull();
      collection.primary('name', { name: 'pk_visual_builder_webhooks' });
      collection.index(['builderTable'], {
        name: 'visual_builder_webhooks_table_idx',
      });
    });
    await builder.createCollection(
      'visualBuilderWebhookDeliveries',
      (collection) => {
        collection.increments('id');
        collection.string('webhook', { length: 40 }).notNull();
        collection.string('event', { length: 20 }).notNull();
        collection.integer('recordId').nullable();
        // The HTTP status the other system answered, or none when it could not be reached.
        collection.integer('status').nullable();
        collection.string('error', { length: 500 }).nullable();
        collection.integer('duration').notNull();
        collection.datetimeTz('at').notNull();
        collection.index(['webhook', 'at'], {
          name: 'visual_builder_webhook_deliveries_idx',
        });
      },
    );
  },
  async down({ builder }) {
    await builder.dropCollection('visualBuilderWebhookDeliveries');
    await builder.dropCollection('visualBuilderWebhooks');
  },
});

export default migration;
