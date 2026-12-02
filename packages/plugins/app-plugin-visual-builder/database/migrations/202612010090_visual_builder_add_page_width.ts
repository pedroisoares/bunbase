import { defineMigration, type MigrationDefinition } from '@nocobase/db';

// A page may take the whole width of the screen rather than keep its blocks to a readable width. Pages saved before
// keep the readable width, which a missing value means.
const migration: MigrationDefinition = defineMigration({
  name: '202612010090_visual_builder_add_page_width',
  async up({ builder }) {
    await builder.alterCollection('visualBuilderPages', (collection) => {
      collection.boolean('wide').nullable();
    });
  },
  async down({ builder }) {
    await builder.alterCollection('visualBuilderPages', (collection) => {
      collection.dropField('wide');
    });
  },
});

export default migration;
