import path from 'node:path';

import { describeMigration } from '@nocobase/app-testing/server';
import type { DatabaseConnection } from '@nocobase/db';
import { expect } from 'vitest';

interface Grant {
  readonly resource: { readonly type: string; readonly id: string };
  readonly actions: readonly { readonly action: string }[];
}

const settings = (id: string, ...actions: string[]): Grant => ({
  resource: { type: 'settings', id },
  actions: actions.map((action) => ({ action })),
});

const SETS: Record<string, readonly Grant[]> = {
  member: [
    { resource: { type: 'user', id: '*' }, actions: [{ action: 'read' }] },
  ],
  'agent-reader': [settings('agents.agents', 'read')],
  'service-manager': [settings('agents.services', 'read', 'manage')],
  'runner-reader': [settings('agents.runners', 'read')],
  'already-granted': [
    settings('agents.agents', 'manage'),
    settings('agents.chat', 'use'),
  ],
};

async function grantsOf(
  connection: DatabaseConnection,
): Promise<Record<string, { grants: Grant[]; revision: string }>> {
  const rows = await connection.query
    .selectFrom('authorizationPermissionSets')
    .select(['key', 'grants', 'revision'])
    .execute();
  return Object.fromEntries(
    rows.map((row) => [
      row.key as string,
      {
        grants: (typeof row.grants === 'string'
          ? JSON.parse(row.grants)
          : row.grants) as Grant[],
        revision: row.revision as string,
      },
    ]),
  );
}

const chatActions = (grants: readonly Grant[]) =>
  grants
    .filter(
      (grant) =>
        grant.resource.type === 'settings' &&
        grant.resource.id === 'agents.chat',
    )
    .flatMap((grant) => grant.actions.map((entry) => entry.action));

describeMigration('202611300001_ag_chat_use_grants', {
  sources: [
    {
      packageName: '@nocobase/app-plugin-authorization',
      directory: path.resolve(
        import.meta.dirname,
        '../../app-plugin-authorization/database/migrations',
      ),
    },
    {
      packageName: '@nocobase/app-plugin-agents',
      directory: path.resolve(import.meta.dirname, '../database/migrations'),
    },
  ],
  before: async ({ connection }) => {
    for (const [key, grants] of Object.entries(SETS))
      await connection.query
        .insertInto('authorizationPermissionSets')
        .values({
          id: key,
          key,
          title: null,
          grants: JSON.stringify(grants),
          revision: 'before',
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        .execute();
  },
  up: async ({ connection }) => {
    const sets = await grantsOf(connection);
    // Who looks after agents or model services keeps using the assistant.
    expect(chatActions(sets['agent-reader'].grants)).toEqual(['use']);
    expect(chatActions(sets['service-manager'].grants)).toEqual(['use']);
    expect(sets['agent-reader'].revision).not.toBe('before');
    // Everyone else, the default member set included, is left alone.
    expect(sets.member).toEqual({ grants: SETS.member, revision: 'before' });
    expect(sets['runner-reader']).toEqual({
      grants: SETS['runner-reader'],
      revision: 'before',
    });
    // Never granted twice.
    expect(chatActions(sets['already-granted'].grants)).toEqual(['use']);
  },
  down: async ({ connection }) => {
    const sets = await grantsOf(connection);
    for (const key of Object.keys(SETS))
      expect(chatActions(sets[key].grants)).toEqual([]);
    expect(sets['agent-reader'].grants).toEqual(SETS['agent-reader']);
    expect(sets.member.grants).toEqual(SETS.member);
  },
});
