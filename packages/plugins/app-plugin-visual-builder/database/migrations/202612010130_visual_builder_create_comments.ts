import { defineMigration, type MigrationDefinition } from '@nocobase/db';

// Comments on the records of the builder's tables: one row per comment, naming its table by the builder's table name
// and its record by id, with its author and its text, in which a mention of a person is written `@[Name](userId)`.
const migration: MigrationDefinition = defineMigration({
  name: '202612010130_visual_builder_create_comments',
  async up({ builder }) {
    await builder.createCollection('visualBuilderComments', (collection) => {
      collection.increments('id');
      collection.string('builderTable', { length: 40 }).notNull();
      collection.integer('recordId').notNull();
      collection.string('authorId', { length: 64 }).notNull();
      collection.text('body').notNull();
      collection.datetimeTz('at').notNull();
      collection.index(['builderTable', 'recordId'], {
        name: 'visual_builder_comments_record_idx',
      });
    });
  },
  async down({ builder }) {
    await builder.dropCollection('visualBuilderComments');
  },
});

export default migration;
