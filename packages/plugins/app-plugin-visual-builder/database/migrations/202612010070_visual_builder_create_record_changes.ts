import { defineMigration, type MigrationDefinition } from '@nocobase/db';

// The history of the records of the builder's tables: one row for each record created, changed or deleted, with who
// did it (a user, or a rule) and what each field held before and after. A row names its table by the builder's table
// name and its record by id, and outlives the record, so that a deleted record's history can still be read. A field
// may also be restricted, so that only the roles granted it read or change it.
const migration: MigrationDefinition = defineMigration({
  name: '202612010070_visual_builder_create_record_changes',
  async up({ builder }) {
    await builder.createCollection(
      'visualBuilderRecordChanges',
      (collection) => {
        collection.increments('id');
        collection.string('builderTable', { length: 40 }).notNull();
        collection.integer('recordId').notNull();
        // `created`, `updated` or `deleted`.
        collection.string('event', { length: 16 }).notNull();
        // The user who made the change, or null when a rule or the system did.
        collection.string('actorId', { length: 64 }).nullable();
        // The rule whose action made the change.
        collection.string('rule', { length: 40 }).nullable();
        // `[{ field, from?, to? }]`
        collection.json('changes').notNull();
        collection.datetimeTz('at').notNull();
        collection.index(['builderTable', 'recordId'], {
          name: 'visual_builder_record_changes_record_idx',
        });
      },
    );
    await builder.alterCollection(
      'visualBuilderFieldBehaviours',
      (collection) => {
        collection.boolean('restricted').nullable();
      },
    );
  },
  async down({ builder }) {
    await builder.alterCollection(
      'visualBuilderFieldBehaviours',
      (collection) => {
        collection.dropField('restricted');
      },
    );
    await builder.dropCollection('visualBuilderRecordChanges');
  },
});

export default migration;
