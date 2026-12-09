import { defineMigration, type MigrationDefinition } from '@nocobase/db';

// A field may give a new record a value when it is created without one: a fixed value, the day, or the instant. The
// default is kept with the field's other behaviours; a field without one, as every field before, starts empty.
const migration: MigrationDefinition = defineMigration({
  name: '202612010110_visual_builder_add_field_defaults',
  async up({ builder }) {
    await builder.alterCollection(
      'visualBuilderFieldBehaviours',
      (collection) => {
        // `{ kind: 'value', value }`, `{ kind: 'today', timeZone }` or `{ kind: 'now' }`.
        collection.json('defaultValue').nullable();
      },
    );
  },
  async down({ builder }) {
    await builder.alterCollection(
      'visualBuilderFieldBehaviours',
      (collection) => {
        collection.dropField('defaultValue');
      },
    );
  },
});

export default migration;
