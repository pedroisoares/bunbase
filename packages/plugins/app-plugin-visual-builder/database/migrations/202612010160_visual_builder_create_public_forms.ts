import { defineMigration, type MigrationDefinition } from '@nocobase/db';

// The public forms of the visual builder, which anyone may fill in without signing in to add a record to a builder
// table, and their submissions, kept for a day to count them and to accept each proof of work once.
const migration: MigrationDefinition = defineMigration({
  name: '202612010160_visual_builder_create_public_forms',
  async up({ builder }) {
    await builder.createCollection('visualBuilderPublicForms', (collection) => {
      collection.string('name', { length: 40 }).notNull();
      collection.string('title', { length: 100 }).notNull();
      collection.text('description').nullable();
      // The builder table it adds records to, without the `bb` prefix.
      collection.string('builderTable', { length: 40 }).notNull();
      // The field names it offers, in order.
      collection.json('fields').notNull();
      collection.text('message').nullable();
      collection.boolean('enabled').notNull();
      collection.integer('hourlyLimit').notNull();
      collection.integer('dailyLimit').notNull();
      // The key the form signs its challenges with; it never leaves the server.
      collection.string('secret', { length: 64 }).notNull();
      collection.datetimeTz('createdAt').notNull();
      collection.datetimeTz('updatedAt').notNull();
      collection.primary('name', { name: 'pk_visual_builder_public_forms' });
      collection.index(['builderTable'], {
        name: 'visual_builder_public_forms_table_idx',
      });
    });
    await builder.createCollection(
      'visualBuilderFormSubmissions',
      (collection) => {
        collection.increments('id');
        collection.string('form', { length: 40 }).notNull();
        // A keyed hash of the sender's address, never the address itself.
        collection.string('client', { length: 64 }).notNull();
        // The salt of the challenge it answered, which is accepted once.
        collection.string('challenge', { length: 64 }).notNull();
        collection.datetimeTz('at').notNull();
        collection.unique(['form', 'challenge'], {
          name: 'visual_builder_form_submissions_challenge_uq',
        });
        collection.index(['form', 'at'], {
          name: 'visual_builder_form_submissions_form_at_idx',
        });
        collection.index(['form', 'client', 'at'], {
          name: 'visual_builder_form_submissions_client_idx',
        });
      },
    );
  },
  async down({ builder }) {
    await builder.dropCollection('visualBuilderFormSubmissions');
    await builder.dropCollection('visualBuilderPublicForms');
  },
});

export default migration;
