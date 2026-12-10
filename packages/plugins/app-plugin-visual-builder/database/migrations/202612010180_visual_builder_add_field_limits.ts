import { defineMigration, type MigrationDefinition } from '@nocobase/db';

// A text, number or date field may keep its values within limits, such as at most 500 characters or a day no later
// than today. The limits are kept with the field's other behaviours; a field without them, as every field before,
// accepts any value of its kind.
const migration: MigrationDefinition = defineMigration({
  name: '202612010180_visual_builder_add_field_limits',
  async up({ builder }) {
    await builder.alterCollection(
      'visualBuilderFieldBehaviours',
      (collection) => {
        collection.json('limits').nullable();
      },
    );
  },
  async down({ builder }) {
    await builder.alterCollection(
      'visualBuilderFieldBehaviours',
      (collection) => {
        collection.dropField('limits');
      },
    );
  },
});

export default migration;
