import type { AuthorizationRoleTabProps } from '@nocobase/app-plugin-authorization/client/settings';
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import { EVERY_TABLE, TABLE_ACTIONS } from '../../shared/data.js';
import { useTables } from '../api.js';
import { grantsOf, heldActions, toggled } from '../lib/table-grants.js';

/**
 * Roles and permissions › a role › Builder tables: what the role may do with the records of each builder table, or of
 * every table, those created later included. The grants join the role's draft and are saved with it.
 */
export default function RoleTablesTab(
  props: AuthorizationRoleTabProps,
): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const tables = useTables();
  const held = heldActions(props.value);
  const titles = new Map(
    (tables.data ?? []).map((table) => [table.name, table.title]),
  );
  const label = (id: string) =>
    id === EVERY_TABLE
      ? t('roleTab.everyTable')
      : (titles.get(id) ?? t('roleTab.droppedTable', { name: id }));
  const rows = [
    EVERY_TABLE,
    ...(tables.data ?? []).map((table) => table.name),
    // Grants on a table that no longer exists stay visible, so they can be cleared.
    ...[...held.keys()].filter(
      (id) => id !== EVERY_TABLE && tables.isSuccess && !titles.has(id),
    ),
  ];
  const every = held.get(EVERY_TABLE) ?? new Set();

  return (
    <div className='space-y-3'>
      <p className='text-sm text-muted-foreground'>
        {t('roleTab.description')}
      </p>
      {tables.isError ? (
        <p role='alert' className='text-sm text-destructive'>
          {t('tables.loadFailed')}
        </p>
      ) : null}
      <div className='overflow-x-auto'>
        <table className='w-full text-sm'>
          <thead>
            <tr className='border-b text-left text-muted-foreground'>
              <th className='py-2 pr-3 font-medium'>{t('roleTab.table')}</th>
              {TABLE_ACTIONS.map((action) => (
                <th key={action} className='px-2 py-2 text-center font-medium'>
                  {t(`access.tableActions.${action}`)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((id) => {
              const actions = held.get(id) ?? new Set();
              return (
                <tr key={id} className='border-b last:border-0'>
                  <td className='py-2 pr-3'>
                    <p className='font-medium'>{label(id)}</p>
                    {id === EVERY_TABLE ? (
                      <p className='text-xs text-muted-foreground'>
                        {t('roleTab.everyTableHint')}
                      </p>
                    ) : null}
                  </td>
                  {TABLE_ACTIONS.map((action) => {
                    const inherited = id !== EVERY_TABLE && every.has(action);
                    return (
                      <td key={action} className='px-2 py-2 text-center'>
                        <input
                          type='checkbox'
                          className='size-4'
                          aria-label={`${label(id)}: ${t(`access.tableActions.${action}`)}`}
                          checked={actions.has(action) || inherited}
                          disabled={!props.editable || inherited}
                          onChange={(event) => {
                            const next = new Map(held);
                            next.set(
                              id,
                              toggled(actions, action, event.target.checked),
                            );
                            props.onChange(grantsOf(next), (resource) =>
                              label(resource.id),
                            );
                          }}
                        />
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {tables.isPending ? (
        <p role='status' className='text-sm text-muted-foreground'>
          {t('page.loading')}
        </p>
      ) : null}
    </div>
  );
}
