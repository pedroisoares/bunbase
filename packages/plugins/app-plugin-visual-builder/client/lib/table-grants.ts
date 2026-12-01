import type { PermissionGrant } from '@nocobase/app-plugin-authorization/client';

import {
  FIELD_ACTIONS,
  FIELD_RESOURCE_TYPE,
  OWN_ACTIONS,
  TABLE_ACTIONS,
  TABLE_RESOURCE_TYPE,
  type FieldDataAction,
  type TableDataAction,
} from '../../shared/data.js';

/** How far an action on a table's records reaches for a role: no record, only the person's own, or every record. */
export type GrantLevel = 'none' | 'own' | 'all';

/** The actions whose reach a role chooses; creating has no own level. */
export const LEVEL_ACTIONS = ['read', 'update', 'delete'] as const;

export type LevelAction = (typeof LEVEL_ACTIONS)[number];

const RANK: Readonly<Record<GrantLevel, number>> = { none: 0, own: 1, all: 2 };

/** The higher of two levels. */
export function higher(left: GrantLevel, right: GrantLevel): GrantLevel {
  return RANK[left] >= RANK[right] ? left : right;
}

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

/** How far `action` reaches with `actions`: the level that reaches every record wins over the own level. */
export function levelOf(
  actions: ReadonlySet<TableDataAction>,
  action: LevelAction,
): GrantLevel {
  return actions.has(action)
    ? 'all'
    : actions.has(OWN_ACTIONS[action])
      ? 'own'
      : 'none';
}

/**
 * The role's actions on `table` after setting how far `action` reaches. Changing records needs reading them, so a
 * level for another action raises «read» to at least that level, and taking «read» away takes the rest.
 */
export function withLevel(
  actions: ReadonlySet<TableDataAction>,
  action: LevelAction,
  level: GrantLevel,
): Set<TableDataAction> {
  const next = new Set(actions);
  next.delete(action);
  next.delete(OWN_ACTIONS[action]);
  if (level === 'all') next.add(action);
  if (level === 'own') next.add(OWN_ACTIONS[action]);
  if (action === 'read') {
    if (level === 'none') next.clear();
    return next;
  }
  if (level !== 'none' && RANK[levelOf(next, 'read')] < RANK[level])
    return withLevel(next, 'read', level);
  return next;
}

/**
 * The role's actions on `table` after ticking or clearing «create». Creating records needs reading them, so ticking it
 * on a table the role cannot read lets it read every record.
 */
export function toggledCreate(
  actions: ReadonlySet<TableDataAction>,
  on: boolean,
): Set<TableDataAction> {
  const next = new Set(actions);
  if (!on) next.delete('create');
  else {
    next.add('create');
    if (levelOf(next, 'read') === 'none') next.add('read');
  }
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

/** The actions a role holds on each restricted field, by `{table}.{field}`. */
export function heldFieldActions(
  grants: readonly PermissionGrant[],
): Map<string, Set<FieldDataAction>> {
  const held = new Map<string, Set<FieldDataAction>>();
  for (const grant of grants) {
    if (grant.resource.type !== FIELD_RESOURCE_TYPE) continue;
    const actions = held.get(grant.resource.id) ?? new Set<FieldDataAction>();
    for (const { action } of grant.actions)
      if ((FIELD_ACTIONS as readonly string[]).includes(action))
        actions.add(action as FieldDataAction);
    held.set(grant.resource.id, actions);
  }
  return held;
}

/** The role's actions on a restricted field after ticking or clearing one: changing it needs reading it. */
export function toggledField(
  actions: ReadonlySet<FieldDataAction>,
  action: FieldDataAction,
  on: boolean,
): Set<FieldDataAction> {
  if (on)
    return new Set(
      action === 'update' ? ['read', 'update'] : ['read', ...actions],
    );
  return action === 'read' ? new Set() : new Set(['read']);
}

/** Grants back from the actions on each restricted field, in a stable order. */
export function fieldGrantsOf(
  held: ReadonlyMap<string, ReadonlySet<FieldDataAction>>,
): PermissionGrant[] {
  return [...held.entries()]
    .filter(([, actions]) => actions.size)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([id, actions]) => ({
      resource: { type: FIELD_RESOURCE_TYPE, id },
      actions: FIELD_ACTIONS.filter((action) => actions.has(action)).map(
        (action) => ({ action }),
      ),
    }));
}
