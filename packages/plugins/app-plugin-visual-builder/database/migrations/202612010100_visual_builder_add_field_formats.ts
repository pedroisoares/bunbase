import { defineMigration, type MigrationDefinition } from '@nocobase/db';

// A text field may require its values to be written in a format, such as an e-mail address or a CPF. The format is
// kept with the field's other behaviours; a field without one, as every field before, accepts any text.
const migration: MigrationDefinition = defineMigration({
  name: '202612010100_visual_builder_add_field_formats',
  async up({ builder }) {
    await builder.alterCollection(
      'visualBuilderFieldBehaviours',
      (collection) => {
        collection.string('format', { length: 20 }).nullable();
      },
    );
  },
  async down({ builder }) {
    await builder.alterCollection(
      'visualBuilderFieldBehaviours',
      (collection) => {
        collection.dropField('format');
      },
    );
  },
});

export default migration;
