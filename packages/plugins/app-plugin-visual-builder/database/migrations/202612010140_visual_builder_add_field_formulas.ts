import { defineMigration, type MigrationDefinition } from '@nocobase/db';

// A field may be calculated from the record's other fields (`{quantity} * {unitPrice}`): its expression is kept with
// the field's other behaviours, and its value in the record's own column, worked out whenever the record is saved.
const migration: MigrationDefinition = defineMigration({
  name: '202612010140_visual_builder_add_field_formulas',
  async up({ builder }) {
    await builder.alterCollection(
      'visualBuilderFieldBehaviours',
      (collection) => {
        // `{ expression }`, or null for a field people fill in.
        collection.json('formula').nullable();
      },
    );
  },
  async down({ builder }) {
    await builder.alterCollection(
      'visualBuilderFieldBehaviours',
      (collection) => {
        collection.dropField('formula');
      },
    );
  },
});

export default migration;
