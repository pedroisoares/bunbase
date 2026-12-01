import type { AuthorizationRoleTabProps } from '@nocobase/app-plugin-authorization/client/settings';
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import {
  EVERY_TABLE,
  FIELD_ACTIONS,
  FIELD_RESOURCE_TYPE,
  type FieldDataAction,
  type TableDataAction,
} from '../../shared/data.js';
import { useTables } from '../api.js';
import {
  LEVEL_ACTIONS,
  fieldGrantsOf,
  grantsOf,
  heldActions,
  heldFieldActions,
  higher,
  levelOf,
  toggledCreate,
  toggledField,
  withLevel,
  type GrantLevel,
} from '../lib/table-grants.js';

const LEVELS: readonly GrantLevel[] = ['none', 'own', 'all'];
const RANK: Readonly<Record<GrantLevel, number>> = { none: 0, own: 1, all: 2 };

/**
 * Roles and permissions › a role › Builder tables: what the role may do with the records of each builder table, or of
 * every table, those created later included, each action for every record or only those the person created; and who
 * reads and changes each restricted field. The grants join the role's draft and are saved with it.
 */
export default function RoleTablesTab(
  props: AuthorizationRoleTabProps,
): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const tables = useTables();
  const held = heldActions(props.value);
  const heldFields = heldFieldActions(props.value);
  const titles = new Map(
    (tables.data ?? []).map((table) => [table.name, table.title]),
  );
  const label = (id: string) =>
    id === EVERY_TABLE
      ? t('roleTab.everyTable')
      : (titles.get(id) ?? t('roleTab.droppedTable', { name: id }));
  const fieldTitles = new Map<string, string>(
    (tables.data ?? []).flatMap((table) =>
      (table.restricted ?? []).map(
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
    EVERY_TABLE,
    ...(tables.data ?? []).map((table) => table.name),
    // Grants on a table that no longer exists stay visible, so they can be cleared.
    ...[...held.keys()].filter(
      (id) => id !== EVERY_TABLE && tables.isSuccess && !titles.has(id),
    ),
  ];
  const fieldRows = [
    ...fieldTitles.keys(),
    ...[...heldFields.keys()].filter(
      (id) => tables.isSuccess && !fieldTitles.has(id),
    ),
  ];
  const every = held.get(EVERY_TABLE) ?? new Set<TableDataAction>();
  const change = (tableGrants: typeof held, fieldGrants: typeof heldFields) =>
    props.onChange(
      [...grantsOf(tableGrants), ...fieldGrantsOf(fieldGrants)],
      (resource) =>
        resource.type === FIELD_RESOURCE_TYPE
          ? fieldLabel(resource.id)
          : label(resource.id),
    );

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
              <th className='px-2 py-2 font-medium'>
                {t('access.tableActions.read')}
              </th>
              <th className='px-2 py-2 text-center font-medium'>
                {t('access.tableActions.create')}
              </th>
              <th className='px-2 py-2 font-medium'>
                {t('access.tableActions.update')}
              </th>
              <th className='px-2 py-2 font-medium'>
                {t('access.tableActions.delete')}
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((id) => {
              const actions = held.get(id) ?? new Set<TableDataAction>();
              const inheritedCreate = id !== EVERY_TABLE && every.has('create');
              const levelSelect = (action: (typeof LEVEL_ACTIONS)[number]) => {
                const inherited =
                  id === EVERY_TABLE ? 'none' : levelOf(every, action);
                return (
                  <td key={action} className='px-2 py-2'>
                    <select
                      className='h-8 rounded-md border bg-background px-2 text-sm'
                      aria-label={`${label(id)}: ${t(`access.tableActions.${action}`)}`}
                      value={higher(levelOf(actions, action), inherited)}
                      disabled={!props.editable || inherited === 'all'}
                      onChange={(event) => {
                        const next = new Map(held);
                        next.set(
                          id,
                          withLevel(
                            actions,
                            action,
                            event.target.value as GrantLevel,
                          ),
                        );
                        change(next, heldFields);
                      }}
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
                  {levelSelect('read')}
                  <td className='px-2 py-2 text-center'>
                    <input
                      type='checkbox'
                      className='size-4'
                      aria-label={`${label(id)}: ${t('access.tableActions.create')}`}
                      checked={actions.has('create') || inheritedCreate}
                      disabled={!props.editable || inheritedCreate}
                      onChange={(event) => {
                        const next = new Map(held);
                        next.set(
                          id,
                          toggledCreate(actions, event.target.checked),
                        );
                        change(next, heldFields);
                      }}
                    />
                  </td>
                  {levelSelect('update')}
                  {levelSelect('delete')}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className='text-xs text-muted-foreground'>{t('roleTab.levelsHint')}</p>
      {fieldRows.length ? (
        <section className='space-y-2 pt-2'>
          <h3 className='text-sm font-medium'>{t('roleTab.fieldsTitle')}</h3>
          <p className='text-sm text-muted-foreground'>
            {t('roleTab.fieldsDescription')}
          </p>
          <table className='w-full text-sm'>
            <thead>
              <tr className='border-b text-left text-muted-foreground'>
                <th className='py-2 pr-3 font-medium'>{t('roleTab.field')}</th>
                {FIELD_ACTIONS.map((action) => (
                  <th
                    key={action}
                    className='px-2 py-2 text-center font-medium'
                  >
                    {t(`access.fieldActions.${action}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {fieldRows.map((id) => {
                const actions =
                  heldFields.get(id) ?? new Set<FieldDataAction>();
                return (
                  <tr key={id} className='border-b last:border-0'>
                    <td className='py-2 pr-3 font-medium'>{fieldLabel(id)}</td>
                    {FIELD_ACTIONS.map((action) => (
                      <td key={action} className='px-2 py-2 text-center'>
                        <input
                          type='checkbox'
                          className='size-4'
                          aria-label={`${fieldLabel(id)}: ${t(`access.fieldActions.${action}`)}`}
                          checked={actions.has(action)}
                          disabled={!props.editable}
                          onChange={(event) => {
                            const next = new Map(heldFields);
                            next.set(
                              id,
                              toggledField(
                                actions,
                                action,
                                event.target.checked,
                              ),
                            );
                            change(held, next);
                          }}
                        />
                      </td>
                    ))}
                  </tr>
                );
              })}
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
