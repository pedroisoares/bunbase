/**
 * Who a rule may notify, read from the application: the roles are the authorization plugin's permission sets, a
 * role's members the people it is assigned to directly, and the people the users plugin's accounts. Without the users
 * plugin a rule can still notify roles; people are neither offered nor looked up.
 */
import type { AppAuthorization } from '@nocobase/app-plugin-authorization';
import type { UserManagementService } from '@nocobase/app-plugin-users/server/tokens';

import { tableAccess } from '../../shared/data.js';
import type { RecipientOption } from '../../shared/rules.js';

/** How many people a search offers. */
export const RECIPIENT_SEARCH_LIMIT = 20;

export interface RecipientDirectory {
  /** Every role, by title. */
  roles(): Promise<RecipientOption[]>;
  /** The people whose name, user name or email matches `search`. */
  searchUsers(search: string): Promise<RecipientOption[]>;
  /** The people of `ids` who exist, in that order. */
  users(ids: readonly string[]): Promise<RecipientOption[]>;
  /** The user ids a role is assigned to. */
  membersOf(role: string): Promise<string[]>;
  /** Whether the person may read the records of `table`, as they would when signed in. */
  mayRead(userId: string, table: string): Promise<boolean>;
}

type Users = Pick<UserManagementService, 'get' | 'list'>;

function userOption(user: {
  readonly id: string;
  readonly name: string;
  readonly username?: string;
  readonly email: string;
}): RecipientOption {
  const detail = user.username || user.email;
  return {
    id: user.id,
    title: user.name || detail,
    ...(detail ? { detail } : {}),
  };
}

export function createRecipientDirectory(
  authz: AppAuthorization,
  users: Users | undefined,
): RecipientDirectory {
  return {
    async roles() {
      const sets = await authz.permissionSets.list();
      return sets
        .map((set) => ({
          id: set.key,
          title: set.title ?? set.key,
          detail: set.key,
        }))
        .sort((a, b) => a.id.localeCompare(b.id));
    },
    async searchUsers(search) {
      if (!users) return [];
      const page = await users.list({
        search,
        status: 'enabled',
        pageSize: RECIPIENT_SEARCH_LIMIT,
        sort: 'name',
      });
      return page.items.map(userOption);
    },
    async users(ids) {
      if (!users) return [];
      const found: RecipientOption[] = [];
      for (const id of ids) {
        const user = await users.get(id).catch(() => undefined);
        if (user) found.push(userOption(user));
      }
      return found;
    },
    async membersOf(role) {
      const assignments = await authz.permissionSets.listAssignments(role);
      return assignments
        .filter(({ subject }) => subject.type === 'user')
        .map(({ subject }) => subject.id);
    },
    async mayRead(userId, table) {
      const principal = { type: 'user', id: userId };
      return authz
        .for({
          principal,
          subjects: [
            { type: 'authenticated', id: '*' },
            ...(await authz.subjects.resolveFor(principal)),
          ],
        })
        .can(tableAccess(table, 'read'));
    },
  };
}
