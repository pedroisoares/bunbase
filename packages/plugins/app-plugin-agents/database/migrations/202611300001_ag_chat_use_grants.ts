import { randomUUID } from 'node:crypto';

import {
  defineMigration,
  type MigrationContext,
  type MigrationDefinition,
} from '@nocobase/db';

/**
 * Using the AI assistant now needs a settings item of its own, `agents.chat` `use` (the ✦ button, the panel, the
 * conversation pages, the chat API and adding a personal runner), because model calls cost money and an application
 * gives them to the people who build and run it, not to every member. So that the people who look after the agents
 * keep using it, a permission set holding any action of `agents.agents` or `agents.services` gets `agents.chat` `use`;
 * every other set, the default member set included, does not, and an administrator grants it where it is wanted. An
 * unrestricted set (root) holds it without a grant.
 *
 * Sets are rewritten one by one (there are few), each with a new revision so an editor open on an old one reloads.
 * Without the authorization plugin's table there is nothing to change. `down` removes every `agents.chat` grant, an
 * item that did not exist before this migration.
 */
const TABLE = 'authorizationPermissionSets';
const ITEM = 'agents.chat';
const ACTION = 'use';
const KEEPERS = ['agents.agents', 'agents.services'];

interface GrantRecord {
  readonly resource: { readonly type: string; readonly id: string };
  readonly actions: readonly {
    readonly action: string;
    readonly policy?: unknown;
  }[];
}

function parseGrants(value: unknown): GrantRecord[] | null {
  let parsed: unknown = value;
  if (typeof value === 'string') {
    try {
      parsed = JSON.parse(value);
    } catch {
      return null;
    }
  }
  if (!Array.isArray(parsed)) return null;
  return parsed.filter(
    (grant): grant is GrantRecord =>
      typeof grant === 'object' &&
      grant !== null &&
      typeof (grant as GrantRecord).resource?.type === 'string' &&
      typeof (grant as GrantRecord).resource?.id === 'string' &&
      Array.isArray((grant as GrantRecord).actions),
  ).length === parsed.length
    ? (parsed as GrantRecord[])
    : null;
}

const isSettings = (grant: GrantRecord, id: string): boolean =>
  grant.resource.type === 'settings' && grant.resource.id === id;

/** `grants` with `agents.chat` `use`, or null when the set needs none or already holds it. */
function upgradeGrants(grants: readonly GrantRecord[]): GrantRecord[] | null {
  const keeps = grants.some(
    (grant) =>
      KEEPERS.some((id) => isSettings(grant, id)) && grant.actions.length > 0,
  );
  if (!keeps) return null;
  const index = grants.findIndex((grant) => isSettings(grant, ITEM));
  if (index === -1)
    return [
      ...grants,
      {
        resource: { type: 'settings', id: ITEM },
        actions: [{ action: ACTION }],
      },
    ];
  if (grants[index].actions.some((entry) => entry.action === ACTION))
    return null;
  return grants.map((grant, current) =>
    current === index
      ? { ...grant, actions: [...grant.actions, { action: ACTION }] }
      : grant,
  );
}

async function rewrite(
  { builder, query }: MigrationContext,
  change: (grants: readonly GrantRecord[]) => GrantRecord[] | null,
): Promise<void> {
  if (!(await builder.hasCollection(TABLE))) return;
  const rows = await query
    .selectFrom(TABLE)
    .select(['key', 'grants'])
    .orderBy('key')
    .execute();
  for (const row of rows) {
    const grants = parseGrants(row.grants);
    if (!grants) continue;
    const next = change(grants);
    if (!next) continue;
    await query
      .updateTable(TABLE)
      .set({
        grants: JSON.stringify(next),
        revision: randomUUID(),
        updatedAt: new Date(),
      })
      .where('key', '=', row.key)
      .execute();
  }
}

const migration: MigrationDefinition = defineMigration({
  name: '202611300001_ag_chat_use_grants',
  async up(context: MigrationContext): Promise<void> {
    await rewrite(context, upgradeGrants);
  },
  async down(context: MigrationContext): Promise<void> {
    await rewrite(context, (grants) =>
      grants.some((grant) => isSettings(grant, ITEM))
        ? grants.filter((grant) => !isSettings(grant, ITEM))
        : null,
    );
  },
});

export default migration;
