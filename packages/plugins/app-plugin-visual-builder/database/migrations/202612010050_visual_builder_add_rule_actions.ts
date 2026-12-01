import { defineMigration, type MigrationDefinition } from '@nocobase/db';

// A rule may also act on records: fill fields of the record that set it off, or add a record to another table. The
// actions are kept as a list beside the notification, which a rule that only acts leaves without recipients.
const migration: MigrationDefinition = defineMigration({
  name: '202612010050_visual_builder_add_rule_actions',
  async up({ builder }) {
    await builder.alterCollection('visualBuilderRules', (collection) => {
      // `[{ type: 'set', field, to } | { type: 'create', table, values }]`, or null for none.
      collection.json('actions').nullable();
    });
  },
  async down({ builder }) {
    await builder.alterCollection('visualBuilderRules', (collection) => {
      collection.dropField('actions');
    });
  },
});

export default migration;
