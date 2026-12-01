import { defineMigration, type MigrationDefinition } from '@nocobase/db';

// A rule may run on a schedule instead of when a record changes: every hour, day, week or month, in a time zone, on
// the records that meet its conditions. The rule keeps when it last ran, so that each time it is due it runs once.
const migration: MigrationDefinition = defineMigration({
  name: '202612010060_visual_builder_add_rule_schedules',
  async up({ builder }) {
    await builder.alterCollection('visualBuilderRules', (collection) => {
      // `{ every, at, weekday?, day?, timezone, date? }`, or null for a rule a change sets off.
      collection.json('schedule').nullable();
      collection.datetimeTz('lastRunAt').nullable();
    });
  },
  async down({ builder }) {
    await builder.alterCollection('visualBuilderRules', (collection) => {
      collection.dropField('lastRunAt');
      collection.dropField('schedule');
    });
  },
});

export default migration;
