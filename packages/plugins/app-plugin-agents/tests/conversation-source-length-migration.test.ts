import path from 'node:path';
import { describeMigration } from '@nocobase/app-testing/server';
import { expect } from 'vitest';

const values = (id: string, source: string) => ({
  id,
  userId: 'alice',
  agentId: 'online',
  mode: 'online',
  titleSource: 'auto',
  category: 'chat',
  source,
  lastMessageAt: new Date(),
  createdAt: new Date(),
  updatedAt: new Date(),
});

describeMigration('202612270001_ag_conversation_source_length', {
  sources: [
    {
      packageName: '@nocobase/app-plugin-agents',
      directory: path.resolve(import.meta.dirname, '../database/migrations'),
    },
  ],
  before: async ({ connection }) => {
    await connection
      .repository('agConversations')
      .createOne({ values: values('existing', 'chat') });
  },
  up: async ({ connection, expectCollection }) => {
    await expectCollection('agConversations').toHaveField('source', {
      type: 'string',
      length: 32,
      nullable: false,
    });
    const conversations = connection.repository('agConversations');
    expect(
      await conversations.findOne({ filter: { id: 'existing' } }),
    ).toMatchObject({ source: 'chat' });
    const source = 's'.repeat(32);
    await conversations.createOne({ values: values('long', source) });
    expect(
      await conversations.findOne({ filter: { id: 'long' } }),
    ).toMatchObject({ source });
    await conversations.deleteMany({ filter: { id: 'long' } });
  },
  down: async ({ expectCollection }) => {
    await expectCollection('agConversations').toHaveField('source', {
      type: 'string',
      length: 16,
      nullable: false,
    });
  },
});
