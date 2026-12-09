import { defineMigration, type MigrationDefinition } from '@nocobase/db';

// A unique text field may number its records (`CH-2026-000123`). The numbering is kept with the field's other
// behaviours, and the last number given in each period (a year, or '' for a numbering that never starts again) in a
// collection of its own, which a new number is taken from by changing it only from the value it was read with.
const migration: MigrationDefinition = defineMigration({
  name: '202612010120_visual_builder_add_field_sequences',
  async up({ builder }) {
    await builder.alterCollection(
      'visualBuilderFieldBehaviours',
      (collection) => {
        // `{ prefix, digits, yearly, timeZone }`, or null for a field people fill in.
        collection.json('sequence').nullable();
      },
    );
    await builder.createCollection('visualBuilderSequences', (collection) => {
      collection.string('builderTable', { length: 40 }).notNull();
      collection.string('field', { length: 40 }).notNull();
      collection.string('period', { length: 4 }).notNull();
      collection.bigInt('last').notNull();
      collection.datetimeTz('updatedAt').notNull();
      collection.primary(['builderTable', 'field', 'period'], {
        name: 'pk_visual_builder_sequences',
      });
    });
  },
  async down({ builder }) {
    await builder.dropCollection('visualBuilderSequences');
    await builder.alterCollection(
      'visualBuilderFieldBehaviours',
      (collection) => {
        collection.dropField('sequence');
      },
    );
  },
});

export default migration;
