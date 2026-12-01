import { defineMigration, type MigrationDefinition } from '@nocobase/db';

// What the builder keeps about a field of one of its tables beside the field's definition: the changes a choice
// field allows between its choices, and the condition under which a field must have a value. A row names its table
// by the builder's table name and its field by name; a field without either has no row.
const migration: MigrationDefinition = defineMigration({
  name: '202612010040_visual_builder_create_field_behaviours',
  async up({ builder }) {
    await builder.createCollection(
      'visualBuilderFieldBehaviours',
      (collection) => {
        collection.string('builderTable', { length: 40 }).notNull();
        collection.string('field', { length: 40 }).notNull();
        // `{ [choice]: choices it may change to }`, or null when any change is allowed.
        collection.json('transitions').nullable();
        // `{ field, equals }`, or null when the field is required always or never.
        collection.json('requiredWhen').nullable();
        collection.datetimeTz('updatedAt').notNull();
        collection.primary(['builderTable', 'field'], {
          name: 'pk_visual_builder_field_behaviours',
        });
      },
    );
  },
  async down({ builder }) {
    await builder.dropCollection('visualBuilderFieldBehaviours');
  },
});

export default migration;
