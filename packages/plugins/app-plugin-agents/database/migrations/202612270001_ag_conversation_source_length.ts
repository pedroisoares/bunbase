import {
  defineMigration,
  type MigrationDefinition,
  type MigrationContext,
} from '@nocobase/db';

/** An application names its own conversation sources, of up to 32 characters; 16 only held the built-in ones. */
const migration: MigrationDefinition = defineMigration({
  name: '202612270001_ag_conversation_source_length',
  async up({ builder }: MigrationContext): Promise<void> {
    await builder.alterCollection('agConversations', (collection) => {
      collection.alterField('source', {
        type: 'string',
        length: 32,
        nullable: false,
      });
    });
  },
  // PostgreSQL and MySQL refuse this while a longer source is stored.
  async down({ builder }: MigrationContext): Promise<void> {
    await builder.alterCollection('agConversations', (collection) => {
      collection.alterField('source', {
        type: 'string',
        length: 16,
        nullable: false,
      });
    });
  },
});

export default migration;
