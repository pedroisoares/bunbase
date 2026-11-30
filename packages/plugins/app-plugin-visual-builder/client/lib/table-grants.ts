import type { PermissionGrant } from '@nocobase/app-plugin-authorization/client';

import {
  TABLE_ACTIONS,
  TABLE_RESOURCE_TYPE,
  type TableDataAction,
} from '../../shared/data.js';

/** The actions a role holds on each table id (`*` for every table), from its grants of the builder's table type. */
export function heldActions(
  grants: readonly PermissionGrant[],
): Map<string, Set<TableDataAction>> {
  const held = new Map<string, Set<TableDataAction>>();
  for (const grant of grants) {
    if (grant.resource.type !== TABLE_RESOURCE_TYPE) continue;
    const actions = held.get(grant.resource.id) ?? new Set<TableDataAction>();
    for (const { action } of grant.actions)
      if ((TABLE_ACTIONS as readonly string[]).includes(action))
        actions.add(action as TableDataAction);
    held.set(grant.resource.id, actions);
  }
  return held;
}

/**
 * The role's actions on `table` after ticking or clearing `action`. Changing records needs reading them, so ticking
 * another action ticks «read» too, and clearing «read» clears the rest.
 */
export function toggled(
  actions: ReadonlySet<TableDataAction>,
  action: TableDataAction,
  on: boolean,
): Set<TableDataAction> {
  const next = new Set(actions);
  if (on) {
    next.add(action);
    next.add('read');
  } else if (action === 'read') next.clear();
  else next.delete(action);
  return next;
}

/** Grants back from the actions on each table, in a stable order. */
export function grantsOf(
  held: ReadonlyMap<string, ReadonlySet<TableDataAction>>,
): PermissionGrant[] {
  return [...held.entries()]
    .filter(([, actions]) => actions.size)
    .sort(([left], [right]) =>
      left === '*' ? -1 : right === '*' ? 1 : left.localeCompare(right),
    )
    .map(([id, actions]) => ({
      resource: { type: TABLE_RESOURCE_TYPE, id },
      actions: TABLE_ACTIONS.filter((action) => actions.has(action)).map(
        (action) => ({ action }),
      ),
    }));
}
