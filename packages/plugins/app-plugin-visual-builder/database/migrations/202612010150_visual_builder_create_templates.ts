import { defineMigration, type MigrationDefinition } from '@nocobase/db';

// The record templates of the visual builder: named sets of values a new record of one builder table starts with,
// such as a recurring ticket or a standard order, named by the builder's table name only.
const migration: MigrationDefinition = defineMigration({
  name: '202612010150_visual_builder_create_templates',
  async up({ builder }) {
    await builder.createCollection('visualBuilderTemplates', (collection) => {
      collection.string('name', { length: 40 }).notNull();
      collection.string('title', { length: 100 }).notNull();
      // The builder table whose records it starts, without the `bb` prefix.
      collection.string('builderTable', { length: 40 }).notNull();
      // The values by field name.
      collection.json('values').notNull();
      collection.datetimeTz('createdAt').notNull();
      collection.datetimeTz('updatedAt').notNull();
      collection.primary('name', { name: 'pk_visual_builder_templates' });
      collection.index(['builderTable'], {
        name: 'visual_builder_templates_table_idx',
      });
    });
  },
  async down({ builder }) {
    await builder.dropCollection('visualBuilderTemplates');
  },
});

export default migration;
