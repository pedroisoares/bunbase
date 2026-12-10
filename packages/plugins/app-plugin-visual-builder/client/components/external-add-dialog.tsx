import { useTranslation } from '@nocobase/i18n/client';
import { Database, TriangleAlert } from 'lucide-react';
import { useMemo, useState, type ReactElement } from 'react';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import {
  MAX_REGISTER_TABLES,
  type ExternalFieldChoice,
  type ExternalTableChoice,
  type ExternalTableDraft,
  type ExternalTableView,
  type PhysicalTableOption,
} from '../../shared/external.js';
import {
  useExternalConnections,
  useInspections,
  usePhysicalTables,
  useRegisterExternalTables,
} from '../external-api.js';
import { externalErrorKey } from '../lib/external.js';
import { ExternalFieldRules } from './external-field-rules.js';
import { Badge } from './ui/badge.js';
import { Button } from './ui/button.js';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './ui/dialog.js';
import { Input } from './ui/input.js';

type Step = 'connection' | 'tables' | 'review';

const tableKey = (table: { schema: string; tableName: string }) =>
  `${table.schema}.${table.tableName}`;

/** What the reviewer chose for one table: its title, and per column a title, restriction, visibility and accepted suggestions. */
interface TableDraftChoice {
  title?: string;
  fields: Record<string, ExternalFieldChoice>;
}

function ReviewTable(props: {
  readonly draft: ExternalTableDraft;
  readonly choice: TableDraftChoice;
  readonly onChange: (choice: TableDraftChoice) => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const { draft, choice } = props;
  const setField = (name: string, next: ExternalFieldChoice) =>
    props.onChange({
      ...choice,
      fields: { ...choice.fields, [name]: { ...choice.fields[name], ...next } },
    });
  return (
    <section className='space-y-3 rounded-lg border p-3'>
      <div className='flex flex-wrap items-end gap-3'>
        <label className='grid min-w-48 flex-1 gap-1 text-sm'>
          {t('external.review.tableTitle')}
          <Input
            value={choice.title ?? draft.title}
            maxLength={200}
            onChange={(event) =>
              props.onChange({ ...choice, title: event.target.value })
            }
          />
        </label>
        <p className='pb-1.5 text-xs text-muted-foreground'>
          <code>{draft.tableName}</code>
        </p>
      </div>
      {draft.readOnlyReason ? (
        <p className='text-sm text-muted-foreground'>
          {t(`external.readOnly.${draft.readOnlyReason}`)}
        </p>
      ) : null}
      {draft.gaps.length ? (
        <p className='flex items-start gap-2 text-sm text-muted-foreground'>
          <TriangleAlert aria-hidden className='mt-0.5 size-4 shrink-0' />
          {t('external.review.gaps', {
            aspects: draft.gaps
              .map((gap) => t(`external.gaps.${gap}`))
              .join(', '),
          })}
        </p>
      ) : null}
      <div className='overflow-x-auto'>
        <table className='w-full text-sm'>
          <thead>
            <tr className='border-b text-left text-muted-foreground'>
              <th className='py-2 pr-3 font-medium'>
                {t('external.review.column')}
              </th>
              <th className='px-2 py-2 font-medium'>
                {t('external.review.title')}
              </th>
              <th className='px-2 py-2 font-medium'>
                {t('external.review.rules')}
              </th>
              <th className='px-2 py-2 text-center font-medium'>
                {t('external.review.restricted')}
              </th>
              <th className='px-2 py-2 text-center font-medium'>
                {t('external.review.hidden')}
              </th>
            </tr>
          </thead>
          <tbody>
            {draft.fields.map((field) => {
              const fieldChoice = choice.fields[field.name] ?? {};
              const accept = new Set(fieldChoice.accept ?? []);
              const format = field.suggestions.find(
                (suggestion) => suggestion.kind === 'format',
              );
              const toBoolean = field.suggestions.some(
                (suggestion) => suggestion.kind === 'boolean',
              );
              const toggle = (kind: 'format' | 'boolean', on: boolean) => {
                const next = new Set(accept);
                if (on) next.add(kind);
                else next.delete(kind);
                setField(field.name, { accept: [...next] });
              };
              return (
                <tr
                  key={field.name}
                  className='border-b align-top last:border-0'
                >
                  <td className='py-2 pr-3'>
                    <code className='text-xs'>{field.name}</code>
                    <p className='text-xs text-muted-foreground'>
                      {field.nativeType}
                    </p>
                  </td>
                  <td className='px-2 py-2'>
                    <Input
                      aria-label={t('external.review.titleOf', {
                        column: field.name,
                      })}
                      value={fieldChoice.title ?? field.title}
                      maxLength={200}
                      onChange={(event) =>
                        setField(field.name, { title: event.target.value })
                      }
                    />
                  </td>
                  <td className='space-y-1 px-2 py-2'>
                    <ExternalFieldRules field={field} />
                    {format && format.kind === 'format' ? (
                      <label className='flex items-center gap-2 text-xs'>
                        <input
                          type='checkbox'
                          className='size-4'
                          checked={accept.has('format')}
                          onChange={(event) =>
                            toggle('format', event.target.checked)
                          }
                        />
                        {t('external.review.acceptFormat', {
                          format: t(`behaviour.formats.${format.format}`),
                        })}
                      </label>
                    ) : null}
                    {toBoolean ? (
                      <label className='flex items-center gap-2 text-xs'>
                        <input
                          type='checkbox'
                          className='size-4'
                          checked={accept.has('boolean')}
                          onChange={(event) =>
                            toggle('boolean', event.target.checked)
                          }
                        />
                        {t('external.review.acceptBoolean')}
                      </label>
                    ) : null}
                  </td>
                  <td className='px-2 py-2 text-center'>
                    <input
                      type='checkbox'
                      className='size-4'
                      aria-label={t('external.review.restrictedOf', {
                        column: field.name,
                      })}
                      checked={fieldChoice.restricted ?? field.restricted}
                      disabled={field.primaryKey}
                      onChange={(event) =>
                        setField(field.name, {
                          restricted: event.target.checked,
                        })
                      }
                    />
                  </td>
                  <td className='px-2 py-2 text-center'>
                    <input
                      type='checkbox'
                      className='size-4'
                      aria-label={t('external.review.hiddenOf', {
                        column: field.name,
                      })}
                      checked={fieldChoice.hidden ?? field.hidden}
                      disabled={field.primaryKey || field.kind === 'other'}
                      onChange={(event) =>
                        setField(field.name, { hidden: event.target.checked })
                      }
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/**
 * Adds tables of an external database in three steps: the connection, the tables, and a review of what the builder
 * inferred from each table's schema, where the person renames, restricts or hides columns and accepts suggestions.
 * Nothing is written to the external database.
 */
export function ExternalAddDialog(props: {
  readonly onClose: () => void;
  readonly onAdded: (tables: readonly ExternalTableView[]) => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const [step, setStep] = useState<Step>('connection');
  const [connection, setConnection] = useState<string>();
  const [search, setSearch] = useState('');
  const [chosen, setChosen] = useState<readonly PhysicalTableOption[]>([]);
  const [choices, setChoices] = useState<Record<string, TableDraftChoice>>({});
  const connections = useExternalConnections();
  const physical = usePhysicalTables(
    step === 'connection' ? undefined : connection,
  );
  const inspections = useInspections(
    step === 'review' ? (connection ?? '') : '',
    step === 'review' ? chosen : [],
  );
  const register = useRegisterExternalTables();
  const visible = useMemo(() => {
    const text = search.trim().toLowerCase();
    return (physical.data?.tables ?? []).filter(
      (table) => !text || table.tableName.toLowerCase().includes(text),
    );
  }, [physical.data, search]);
  const chosenKeys = new Set(chosen.map(tableKey));
  const ready =
    inspections.length > 0 &&
    inspections.every((inspection) => inspection.isSuccess);

  const submit = () => {
    if (!connection) return;
    const tables: ExternalTableChoice[] = chosen.map((table) => {
      const choice = choices[tableKey(table)];
      return {
        schema: table.schema,
        tableName: table.tableName,
        ...(choice?.title?.trim() ? { title: choice.title.trim() } : {}),
        ...(choice && Object.keys(choice.fields).length
          ? { fields: choice.fields }
          : {}),
      };
    });
    register.mutate(
      { connection, tables },
      { onSuccess: (added) => props.onAdded(added) },
    );
  };

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : props.onClose())}>
      <DialogContent className='max-h-[90vh] overflow-y-auto sm:max-w-5xl'>
        <DialogHeader>
          <DialogTitle>{t('external.add.title')}</DialogTitle>
          <DialogDescription>
            {t(`external.add.step.${step}`)}
          </DialogDescription>
        </DialogHeader>

        {step === 'connection' ? (
          connections.isPending ? (
            <p role='status' className='text-sm text-muted-foreground'>
              {t('page.loading')}
            </p>
          ) : connections.isError ? (
            <p role='alert' className='text-sm text-destructive'>
              {t(externalErrorKey(connections.error))}
            </p>
          ) : connections.data.length === 0 ? (
            <div className='flex flex-col items-center gap-2 py-6 text-center'>
              <Database aria-hidden className='size-6 text-muted-foreground' />
              <p className='text-sm font-medium'>
                {t('external.add.noConnections')}
              </p>
              <p className='max-w-md text-sm text-muted-foreground'>
                {t('external.add.noConnectionsHint')}
              </p>
            </div>
          ) : (
            <ul className='grid gap-2' role='radiogroup'>
              {connections.data.map((item) => (
                <li key={item.name}>
                  <label className='flex cursor-pointer items-center gap-3 rounded-lg border p-3 hover:bg-muted/50'>
                    <input
                      type='radio'
                      name='connection'
                      className='size-4'
                      checked={connection === item.name}
                      onChange={() => {
                        setConnection(item.name);
                        setChosen([]);
                        setChoices({});
                      }}
                    />
                    <span className='min-w-0 flex-1'>
                      <span className='block text-sm font-medium'>
                        {item.name}
                      </span>
                      <span className='block text-xs text-muted-foreground'>
                        {item.dialect}
                        {item.databaseName ? ` · ${item.databaseName}` : ''}
                      </span>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          )
        ) : null}

        {step === 'tables' ? (
          <div className='space-y-3'>
            <Input
              aria-label={t('external.add.search')}
              placeholder={t('external.add.search')}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            {physical.isPending ? (
              <p role='status' className='text-sm text-muted-foreground'>
                {t('page.loading')}
              </p>
            ) : physical.isError ? (
              <p role='alert' className='text-sm text-destructive'>
                {t(externalErrorKey(physical.error))}
              </p>
            ) : (
              <>
                {physical.data.truncated ? (
                  <p className='text-sm text-muted-foreground'>
                    {t('external.add.truncated', {
                      count: physical.data.tables.length,
                    })}
                  </p>
                ) : null}
                <ul className='max-h-96 divide-y overflow-y-auto rounded-lg border'>
                  {visible.map((table) => {
                    const id = tableKey(table);
                    const checked = chosenKeys.has(id);
                    return (
                      <li key={id}>
                        <label className='flex items-center gap-3 px-3 py-2 text-sm'>
                          <input
                            type='checkbox'
                            className='size-4'
                            checked={checked || table.registered !== undefined}
                            disabled={
                              table.registered !== undefined ||
                              (!checked && chosen.length >= MAX_REGISTER_TABLES)
                            }
                            onChange={(event) =>
                              setChosen(
                                event.target.checked
                                  ? [...chosen, table]
                                  : chosen.filter(
                                      (candidate) => tableKey(candidate) !== id,
                                    ),
                              )
                            }
                          />
                          <span className='min-w-0 flex-1'>
                            <code className='text-xs'>{table.tableName}</code>
                            {table.comment ? (
                              <span className='ml-2 text-xs text-muted-foreground'>
                                {table.comment}
                              </span>
                            ) : null}
                          </span>
                          <span className='text-xs text-muted-foreground'>
                            {table.schema}
                          </span>
                          {table.kind === 'view' ? (
                            <Badge variant='outline'>
                              {t('external.add.view')}
                            </Badge>
                          ) : null}
                          {table.registered ? (
                            <Badge variant='secondary'>
                              {t('external.add.alreadyAdded')}
                            </Badge>
                          ) : null}
                        </label>
                      </li>
                    );
                  })}
                </ul>
                <p className='text-xs text-muted-foreground'>
                  {t('external.add.chosen', {
                    count: chosen.length,
                    max: MAX_REGISTER_TABLES,
                  })}
                </p>
              </>
            )}
          </div>
        ) : null}

        {step === 'review' ? (
          <div className='space-y-4'>
            <p className='text-sm text-muted-foreground'>
              {t('external.review.readOnly')}
            </p>
            {inspections.map((inspection, index) => {
              const table = chosen[index];
              if (!table) return null;
              const id = tableKey(table);
              if (inspection.isPending)
                return (
                  <p
                    key={id}
                    role='status'
                    className='text-sm text-muted-foreground'
                  >
                    {t('external.review.inspecting', {
                      table: table.tableName,
                    })}
                  </p>
                );
              if (inspection.isError)
                return (
                  <p key={id} role='alert' className='text-sm text-destructive'>
                    {table.tableName}: {t(externalErrorKey(inspection.error))}
                  </p>
                );
              return (
                <ReviewTable
                  key={id}
                  draft={inspection.data}
                  choice={choices[id] ?? { fields: {} }}
                  onChange={(choice) =>
                    setChoices((current) => ({ ...current, [id]: choice }))
                  }
                />
              );
            })}
          </div>
        ) : null}

        {register.isError ? (
          <p role='alert' className='text-sm text-destructive'>
            {t(externalErrorKey(register.error))}
          </p>
        ) : null}

        <DialogFooter>
          {step === 'connection' ? (
            <Button variant='outline' onClick={props.onClose}>
              {t('actions.cancel')}
            </Button>
          ) : (
            <Button
              variant='outline'
              onClick={() =>
                setStep(step === 'review' ? 'tables' : 'connection')
              }
            >
              {t('external.add.back')}
            </Button>
          )}
          {step === 'review' ? (
            <Button disabled={!ready || register.isPending} onClick={submit}>
              {t('external.add.confirm', { count: chosen.length })}
            </Button>
          ) : (
            <Button
              disabled={
                step === 'connection' ? !connection : chosen.length === 0
              }
              onClick={() =>
                setStep(step === 'connection' ? 'tables' : 'review')
              }
            >
              {t('external.add.next')}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
