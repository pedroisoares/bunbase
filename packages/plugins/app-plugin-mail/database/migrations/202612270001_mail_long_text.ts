import {
  defineMigration,
  type MigrationContext,
  type MigrationDefinition,
} from '@nocobase/db';

/** Alters the columns that hold a whole mail body, or every recipient of one, to `nativeType`, MySQL's default if absent. */
async function alterColumns(
  { builder }: MigrationContext,
  nativeType?: string,
): Promise<void> {
  const options = {
    type: 'text' as const,
    db: nativeType ? { nativeType } : {},
  };
  await builder.alterCollection('mailMessages', (collection) => {
    collection.alterField('recipientsSearch', options);
    collection.alterField('text', options);
    collection.alterField('html', options);
  });
  await builder.alterCollection('mailTemplates', (collection) => {
    collection.alterField('text', options);
    collection.alterField('html', options);
  });
  await builder.alterCollection('mailSignatures', (collection) => {
    collection.alterField('text', { ...options, nullable: false });
    collection.alterField('html', options);
  });
}

/**
 * MySQL's TEXT holds 64 KB, which many HTML mails exceed; MySQL refused such a message, and with it the
 * synchronization that brought it. The other databases' text columns have no such limit and stay as they are.
 */
const migration: MigrationDefinition = defineMigration({
  name: '202612270001_mail_long_text',
  async up(context: MigrationContext): Promise<void> {
    if (context.connection.dialect === 'mysql')
      await alterColumns(context, 'longtext');
  },
  // MySQL refuses this while a longer text is stored, rather than cut it.
  async down(context: MigrationContext): Promise<void> {
    if (context.connection.dialect === 'mysql') await alterColumns(context);
  },
});

export default migration;
