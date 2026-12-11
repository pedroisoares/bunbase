import type { PermissionGrant } from '@nocobase/app-plugin-authorization/client';
import type { AuthorizationRoleTabProps } from '@nocobase/app-plugin-authorization/client/settings';
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import {
  EXTERNAL_FIELD_RESOURCE_TYPE,
  EXTERNAL_OWN_ACTIONS,
  EXTERNAL_TABLE_ACTIONS,
  EXTERNAL_TABLE_RESOURCE_TYPE,
  type ExternalTableAction,
} from '../../shared/external.js';
import { useExternalTables } from '../external-api.js';
import { externalErrorKey } from '../lib/external.js';

/** The grant id that covers every external table, those added later included. */
const EVERY = '*';

type Level = 'none' | 'own' | 'all';
type LevelAction = keyof typeof EXTERNAL_OWN_ACTIONS;
const LEVELS: readonly Level[] = ['none', 'own', 'all'];
const RANK: Readonly<Record<Level, number>> = { none: 0, own: 1, all: 2 };

function levelOf(
  actions: ReadonlySet<ExternalTableAction> | undefined,
  action: LevelAction,
): Level {
  if (actions?.has(action)) return 'all';
  return actions?.has(EXTERNAL_OWN_ACTIONS[action]) ? 'own' : 'none';
}

/** `actions` with `action` at `level`; writing needs reading, so a write raises reading to its level. */
function withLevel(
  actions: ReadonlySet<ExternalTableAction>,
  action: LevelAction,
  level: Level,
): Set<ExternalTableAction> {
  if (action === 'read' && level === 'none') return new Set();
  const next = new Set(actions);
  next.delete(action);
  next.delete(EXTERNAL_OWN_ACTIONS[action]);
  if (level === 'all') next.add(action);
  if (level === 'own') next.add(EXTERNAL_OWN_ACTIONS[action]);
  if (action !== 'read' && level !== 'none')
    if (RANK[levelOf(next, 'read')] < RANK[level])
      return withLevel(next, 'read', level);
  return next;
}

/** The ids of `type` the role may read. */
function readable(
  grants: readonly PermissionGrant[],
  type: string,
): Set<string> {
  return new Set(
    grants
      .filter(
        (grant) =>
          grant.resource.type === type &&
          grant.actions.some(({ action }) => action === 'read'),
      )
      .map((grant) => grant.resource.id),
  );
}

/** The actions the role holds on each external table, by its id. */
type TableGrants = ReadonlyMap<string, ReadonlySet<ExternalTableAction>>;

function tableGrantsOf(grants: readonly PermissionGrant[]): TableGrants {
  const known = new Set<string>(EXTERNAL_TABLE_ACTIONS);
  const result = new Map<string, Set<ExternalTableAction>>();
  for (const grant of grants) {
    if (grant.resource.type !== EXTERNAL_TABLE_RESOURCE_TYPE) continue;
    const actions = result.get(grant.resource.id) ?? new Set();
    for (const { action } of grant.actions)
      if (known.has(action)) actions.add(action as ExternalTableAction);
    if (actions.size) result.set(grant.resource.id, actions);
  }
  return result;
}

const byId = (left: string, right: string) =>
  left === EVERY ? -1 : right === EVERY ? 1 : left.localeCompare(right);

const grantsOf = (type: string, ids: ReadonlySet<string>): PermissionGrant[] =>
  [...ids]
    .sort(byId)
    .map((id) => ({ resource: { type, id }, actions: [{ action: 'read' }] }));

const tableGrantsList = (grants: TableGrants): PermissionGrant[] =>
  [...grants.keys()].sort(byId).map((id) => ({
    resource: { type: EXTERNAL_TABLE_RESOURCE_TYPE, id },
    actions: EXTERNAL_TABLE_ACTIONS.filter((action) =>
      grants.get(id)?.has(action),
    ).map((action) => ({ action })),
  }));

/**
 * Roles and permissions › a role › External tables: which external tables the role may read, or every one, those
 * added later included, and which it may also write; and which restricted columns it may see. Writing takes effect
 * only on a table a manager made writable, of a connection the configuration lets the builder write, and always asks
 * the person to confirm it. The grants join the role's draft and are saved with it.
 */
export default function ExternalRoleTab(
  props: AuthorizationRoleTabProps,
): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const tables = useExternalTables();
  const tableGrants = tableGrantsOf(props.value);
  const tableIds = new Set(tableGrants.keys());
  const fieldIds = readable(props.value, EXTERNAL_FIELD_RESOURCE_TYPE);
  const titles = new Map(
    (tables.data ?? []).map((table) => [table.name, table.title]),
  );
  const label = (id: string) =>
    id === EVERY
      ? t('external.roleTab.every')
      : (titles.get(id) ?? t('roleTab.droppedTable', { name: id }));
  const fieldTitles = new Map<string, string>(
    (tables.data ?? []).flatMap((table) =>
      table.fields
        .filter((field) => field.restricted && !field.hidden)
        .map(
          (field) =>
            [
              `${table.name}.${field.name}`,
              `${table.title} · ${field.title}`,
            ] as const,
        ),
    ),
  );
  const fieldLabel = (id: string) =>
    fieldTitles.get(id) ?? t('roleTab.droppedField', { name: id });
  const rows = [
    EVERY,
    ...(tables.data ?? []).map((table) => table.name),
    // Grants on a table that was removed stay visible, so they can be cleared.
    ...[...tableIds].filter(
      (id) => id !== EVERY && tables.isSuccess && !titles.has(id),
    ),
  ];
  const fieldRows = [
    ...fieldTitles.keys(),
    ...[...fieldIds].filter((id) => tables.isSuccess && !fieldTitles.has(id)),
  ];
  const readOnly = new Map(
    (tables.data ?? []).map((table) => [table.name, !!table.readOnlyReason]),
  );
  const change = (nextTables: TableGrants, nextFields: Set<string>) =>
    props.onChange(
      [
        ...tableGrantsList(nextTables),
        ...grantsOf(EXTERNAL_FIELD_RESOURCE_TYPE, nextFields),
      ],
      (resource) =>
        resource.type === EXTERNAL_FIELD_RESOURCE_TYPE
          ? fieldLabel(resource.id)
          : label(resource.id),
    );
  /** Sets `action` on table `id` at `level`, or creating on or off, which needs reading too. */
  const setLevel = (
    id: string,
    action: LevelAction | 'create',
    level: Level,
  ): TableGrants => {
    const next = new Map(tableGrants);
    const held = next.get(id) ?? new Set<ExternalTableAction>();
    let actions: Set<ExternalTableAction>;
    if (action === 'create') {
      actions = new Set(held);
      if (level === 'none') actions.delete('create');
      else {
        actions.add('create');
        if (levelOf(actions, 'read') === 'none') actions.add('read');
      }
    } else actions = withLevel(held, action, level);
    if (actions.size) next.set(id, actions);
    else next.delete(id);
    return next;
  };
  const toggle = (ids: ReadonlySet<string>, id: string, on: boolean) => {
    const next = new Set(ids);
    if (on) next.add(id);
    else next.delete(id);
    return next;
  };

  return (
    <div className='space-y-3'>
      <p className='text-sm text-muted-foreground'>
        {t('external.roleTab.description')}
      </p>
      {tables.isError ? (
        <p role='alert' className='text-sm text-destructive'>
          {t(externalErrorKey(tables.error))}
        </p>
      ) : null}
      <table className='w-full text-sm'>
        <thead>
          <tr className='border-b text-left text-muted-foreground'>
            <th className='py-2 pr-3 font-medium'>{t('roleTab.table')}</th>
            {(['read', 'create', 'update', 'delete'] as const).map((action) => (
              <th key={action} className='px-2 py-2 font-medium'>
                {t(`access.externalTableActions.${action}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((id) => {
            const held = tableGrants.get(id);
            const every = id === EVERY ? undefined : tableGrants.get(EVERY);
            // A view or a table without a primary key can never be written.
            const writeLocked = readOnly.get(id) === true;
            const levelSelect = (action: LevelAction) => {
              const inherited = levelOf(every, action);
              return (
                <td key={action} className='px-2 py-2'>
                  <select
                    className='h-8 rounded-md border bg-background px-2 text-sm'
                    aria-label={`${label(id)}: ${t(`access.externalTableActions.${action}`)}`}
                    value={
                      RANK[levelOf(held, action)] >= RANK[inherited]
                        ? levelOf(held, action)
                        : inherited
                    }
                    disabled={
                      !props.editable ||
                      inherited === 'all' ||
                      (action !== 'read' && writeLocked)
                    }
                    onChange={(event) =>
                      change(
                        setLevel(id, action, event.target.value as Level),
                        fieldIds,
                      )
                    }
                  >
                    {LEVELS.map((level) => (
                      <option
                        key={level}
                        value={level}
                        disabled={RANK[level] < RANK[inherited]}
                      >
                        {t(`roleTab.levels.${level}`)}
                      </option>
                    ))}
                  </select>
                </td>
              );
            };
            const inheritedCreate = every?.has('create') ?? false;
            return (
              <tr key={id} className='border-b last:border-0'>
                <td className='py-2 pr-3'>
                  <p className='font-medium'>{label(id)}</p>
                  {id === EVERY ? (
                    <p className='text-xs text-muted-foreground'>
                      {t('external.roleTab.everyHint')}
                    </p>
                  ) : null}
                </td>
                {levelSelect('read')}
                <td className='px-2 py-2 text-center'>
                  <input
                    type='checkbox'
                    className='size-4'
                    aria-label={`${label(id)}: ${t('access.externalTableActions.create')}`}
                    checked={(held?.has('create') ?? false) || inheritedCreate}
                    disabled={!props.editable || inheritedCreate || writeLocked}
                    onChange={(event) =>
                      change(
                        setLevel(
                          id,
                          'create',
                          event.target.checked ? 'all' : 'none',
                        ),
                        fieldIds,
                      )
                    }
                  />
                </td>
                {levelSelect('update')}
                {levelSelect('delete')}
              </tr>
            );
          })}
        </tbody>
      </table>
      {fieldRows.length ? (
        <section className='space-y-2 pt-2'>
          <h3 className='text-sm font-medium'>{t('roleTab.fieldsTitle')}</h3>
          <p className='text-sm text-muted-foreground'>
            {t('external.roleTab.fieldsDescription')}
          </p>
          <table className='w-full text-sm'>
            <thead>
              <tr className='border-b text-left text-muted-foreground'>
                <th className='py-2 pr-3 font-medium'>{t('roleTab.field')}</th>
                <th className='px-2 py-2 text-center font-medium'>
                  {t('access.externalFieldActions.read')}
                </th>
              </tr>
            </thead>
            <tbody>
              {fieldRows.map((id) => (
                <tr key={id} className='border-b last:border-0'>
                  <td className='py-2 pr-3 font-medium'>{fieldLabel(id)}</td>
                  <td className='px-2 py-2 text-center'>
                    <input
                      type='checkbox'
                      className='size-4'
                      aria-label={`${fieldLabel(id)}: ${t('access.externalFieldActions.read')}`}
                      checked={fieldIds.has(id)}
                      disabled={!props.editable}
                      onChange={(event) =>
                        change(
                          tableGrants,
                          toggle(fieldIds, id, event.target.checked),
                        )
                      }
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}
      {tables.isPending ? (
        <p role='status' className='text-sm text-muted-foreground'>
          {t('page.loading')}
        </p>
      ) : null}
    </div>
  );
}
