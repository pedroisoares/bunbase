import type { PermissionGrant } from '@nocobase/app-plugin-authorization/client';
import type { AuthorizationRoleTabProps } from '@nocobase/app-plugin-authorization/client/settings';
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import {
  EXTERNAL_FIELD_RESOURCE_TYPE,
  EXTERNAL_TABLE_ACTIONS,
  EXTERNAL_TABLE_RESOURCE_TYPE,
  type ExternalTableAction,
} from '../../shared/external.js';
import { useExternalTables } from '../external-api.js';
import { externalErrorKey } from '../lib/external.js';

/** The grant id that covers every external table, those added later included. */
const EVERY = '*';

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
  /** Writing needs reading: granting a write grants reading, and taking reading away takes the writes too. */
  const toggleAction = (
    id: string,
    action: ExternalTableAction,
    on: boolean,
  ): TableGrants => {
    const next = new Map(tableGrants);
    const actions = new Set(next.get(id) ?? []);
    if (on) {
      actions.add(action);
      actions.add('read');
    } else if (action === 'read') actions.clear();
    else actions.delete(action);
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
            {EXTERNAL_TABLE_ACTIONS.map((action) => (
              <th key={action} className='px-2 py-2 text-center font-medium'>
                {t(`access.externalTableActions.${action}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((id) => {
            const holds = (action: ExternalTableAction) =>
              tableGrants.get(id)?.has(action) ?? false;
            const inherited = (action: ExternalTableAction) =>
              id !== EVERY && (tableGrants.get(EVERY)?.has(action) ?? false);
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
                {EXTERNAL_TABLE_ACTIONS.map((action) => (
                  <td key={action} className='px-2 py-2 text-center'>
                    <input
                      type='checkbox'
                      className='size-4'
                      aria-label={`${label(id)}: ${t(`access.externalTableActions.${action}`)}`}
                      checked={holds(action) || inherited(action)}
                      disabled={
                        !props.editable ||
                        inherited(action) ||
                        // A view or a table without a primary key can never be written.
                        (action !== 'read' && readOnly.get(id) === true)
                      }
                      onChange={(event) =>
                        change(
                          toggleAction(id, action, event.target.checked),
                          fieldIds,
                        )
                      }
                    />
                  </td>
                ))}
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
