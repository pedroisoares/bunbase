import { useTranslation } from '@nocobase/i18n/client';
import {
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useMemo, useState, type FormEvent, type ReactElement } from 'react';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import {
  EXTERNAL_OPERATORS,
  filterable,
  sortable,
  type ExternalCondition,
  type ExternalFieldView,
  type ExternalOperator,
  type ExternalRecord,
} from '../../shared/external.js';
import {
  useExternalDataTable,
  useExternalRecords,
  type ExternalDataTable,
} from '../external-api.js';
import { externalCell, externalErrorKey } from '../lib/external.js';
import {
  ExternalRecordDelete,
  ExternalRecordForm,
} from './external-record-write.js';
import { Button } from './ui/button.js';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './ui/dialog.js';
import { Input } from './ui/input.js';

/** How many columns the list shows; the rest show when a record opens. */
const LIST_COLUMNS = 8;

type Sort = { readonly field: string; readonly direction: 'asc' | 'desc' };

const valueless = (operator: ExternalOperator) =>
  operator === 'empty' || operator === 'notEmpty';

/** The conditions a field takes: a prefix only for text, an order only for what has one. */
function operatorsOf(
  field: ExternalFieldView | undefined,
): readonly ExternalOperator[] {
  if (!field) return [];
  if (field.kind === 'text' || field.kind === 'choice')
    return EXTERNAL_OPERATORS;
  const ordered = EXTERNAL_OPERATORS.filter(
    (operator) => operator !== 'startsWith',
  );
  return field.kind === 'boolean'
    ? ordered.filter((operator) =>
        ['eq', 'ne', 'empty', 'notEmpty'].includes(operator),
      )
    : ordered;
}

/** The value a condition compares with, typed as the field's kind expects. */
function conditionValue(
  field: ExternalFieldView,
  text: string,
): string | number | boolean {
  if (field.kind === 'boolean') return text === 'true';
  if (field.kind === 'integer' || field.kind === 'decimal') {
    const number = Number(text);
    return Number.isFinite(number) && text.trim() !== '' ? number : text;
  }
  return text;
}

function RecordDialog(props: {
  readonly fields: readonly ExternalFieldView[];
  readonly record: ExternalRecord;
  readonly labels: Readonly<Record<string, Readonly<Record<string, string>>>>;
  readonly title: string;
  readonly canUpdate: boolean;
  readonly canDelete: boolean;
  readonly onEdit: () => void;
  readonly onDelete: () => void;
  readonly onClose: () => void;
}): ReactElement {
  const { t, i18n } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const words = { yes: t('external.yes'), no: t('external.no') };
  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : props.onClose())}>
      <DialogContent className='max-h-[85vh] overflow-y-auto'>
        <DialogHeader>
          <DialogTitle>{props.title}</DialogTitle>
        </DialogHeader>
        <dl className='grid gap-3 text-sm sm:grid-cols-[minmax(8rem,auto)_1fr]'>
          {props.fields.map((field) => (
            <div key={field.name} className='contents'>
              <dt className='font-medium text-muted-foreground'>
                {field.title}
              </dt>
              <dd className='break-words whitespace-pre-wrap'>
                {externalCell(
                  field,
                  props.record.values[field.name],
                  props.labels[field.name],
                  words,
                  i18n.language,
                ) || '—'}
              </dd>
            </div>
          ))}
        </dl>
        {props.canUpdate || props.canDelete ? (
          <DialogFooter>
            {props.canDelete ? (
              <Button variant='destructive' onClick={props.onDelete}>
                <Trash2 data-icon='inline-start' />
                {t('external.write.delete')}
              </Button>
            ) : null}
            {props.canUpdate ? (
              <Button onClick={props.onEdit}>
                <Pencil data-icon='inline-start' />
                {t('external.write.edit')}
              </Button>
            ) : null}
          </DialogFooter>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

/**
 * The records of an external table: a page at a time, ordered and filtered only by fields the database can
 * look up quickly, because the table may hold millions of records. A record opens with all its fields. Where the
 * reader may write, records are created, edited and deleted through the critical action alert, which always asks
 * them to confirm before the external database changes.
 */
export function ExternalRecords(props: {
  readonly table: ExternalDataTable;
  /** The columns shown, in order; without them, the first ones the table has. Those the reader may not see are left out. */
  readonly fields?: readonly string[];
  /** Conditions every record listed meets, whatever the person filters by, such as those of the record a page shows. */
  readonly fixed?: readonly ExternalCondition[];
}): ReactElement {
  const { t, i18n } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const { table } = props;
  const visible = useMemo(() => {
    const readable = table.fields.filter((field) => !field.hidden);
    if (!props.fields) return readable;
    const byName = new Map(readable.map((field) => [field.name, field]));
    return props.fields.flatMap((name) => byName.get(name) ?? []);
  }, [table.fields, props.fields]);
  const columns = props.fields ? visible : visible.slice(0, LIST_COLUMNS);
  const sortFields = visible.filter(sortable);
  const filterFields = visible.filter(filterable);

  const [sort, setSort] = useState<Sort>();
  const [cursors, setCursors] = useState<readonly string[]>([]);
  const [conditions, setConditions] = useState<readonly ExternalCondition[]>(
    [],
  );
  const [draft, setDraft] = useState<{
    field: string;
    operator: ExternalOperator;
    value: string;
  }>({ field: filterFields[0]?.name ?? '', operator: 'eq', value: '' });
  const [open, setOpen] = useState<ExternalRecord>();
  const [writing, setWriting] = useState<
    | { readonly kind: 'create' }
    | { readonly kind: 'update' | 'delete'; readonly record: ExternalRecord }
  >();
  const actions = new Set(table.actions);
  const [done, setDone] = useState<string>();

  const cursor = cursors.at(-1);
  const records = useExternalRecords(table.name, {
    ...(cursor ? { cursor } : {}),
    ...(sort ? { sort } : {}),
    conditions: [...(props.fixed ?? []), ...conditions],
  });
  const words = { yes: t('external.yes'), no: t('external.no') };
  const restart = () => setCursors([]);

  const applyFilter = (event: FormEvent) => {
    event.preventDefault();
    const field = filterFields.find((item) => item.name === draft.field);
    if (!field) return;
    setConditions([
      valueless(draft.operator)
        ? { field: field.name, operator: draft.operator }
        : {
            field: field.name,
            operator: draft.operator,
            value: conditionValue(field, draft.value),
          },
    ]);
    restart();
  };

  const titleOf = (record: ExternalRecord) =>
    table.primaryKey
      .map((name) => String(record.values[name] ?? ''))
      .join(' · ') || table.title;

  return (
    <div className='space-y-3'>
      {done ? (
        <p role='status' className='text-sm text-muted-foreground'>
          {t(done)}
        </p>
      ) : null}
      <div className='flex flex-wrap items-end gap-2'>
        {actions.has('create') ? (
          <Button
            size='sm'
            onClick={() => {
              setDone(undefined);
              setWriting({ kind: 'create' });
            }}
          >
            <Plus data-icon='inline-start' />
            {t('external.write.new')}
          </Button>
        ) : null}
        {sortFields.length ? (
          <label className='grid gap-1 text-sm'>
            {t('external.records.sort')}
            <select
              className='h-8 rounded-md border bg-background px-2 text-sm'
              value={
                sort
                  ? `${sort.direction === 'desc' ? '-' : ''}${sort.field}`
                  : ''
              }
              onChange={(event) => {
                const value = event.target.value;
                setSort(
                  value
                    ? value.startsWith('-')
                      ? { field: value.slice(1), direction: 'desc' }
                      : { field: value, direction: 'asc' }
                    : undefined,
                );
                restart();
              }}
            >
              <option value=''>{t('external.records.sortDefault')}</option>
              {sortFields.flatMap((field) => [
                <option key={field.name} value={field.name}>
                  {t('external.records.ascending', { field: field.title })}
                </option>,
                <option key={`-${field.name}`} value={`-${field.name}`}>
                  {t('external.records.descending', { field: field.title })}
                </option>,
              ])}
            </select>
          </label>
        ) : null}
        {filterFields.length ? (
          <form
            className='flex flex-wrap items-end gap-2'
            onSubmit={applyFilter}
          >
            <label className='grid gap-1 text-sm'>
              {t('external.records.filterField')}
              <select
                className='h-8 rounded-md border bg-background px-2 text-sm'
                value={draft.field}
                onChange={(event) => {
                  const next = filterFields.find(
                    (item) => item.name === event.target.value,
                  );
                  setDraft({
                    field: event.target.value,
                    operator: operatorsOf(next).includes(draft.operator)
                      ? draft.operator
                      : 'eq',
                    value: '',
                  });
                }}
              >
                {filterFields.map((field) => (
                  <option key={field.name} value={field.name}>
                    {field.title}
                  </option>
                ))}
              </select>
            </label>
            <label className='grid gap-1 text-sm'>
              <span className='sr-only'>{t('external.records.operator')}</span>
              <select
                aria-label={t('external.records.operator')}
                className='h-8 rounded-md border bg-background px-2 text-sm'
                value={draft.operator}
                onChange={(event) =>
                  setDraft({
                    ...draft,
                    operator: event.target.value as ExternalOperator,
                  })
                }
              >
                {operatorsOf(
                  filterFields.find((item) => item.name === draft.field),
                ).map((operator) => (
                  <option key={operator} value={operator}>
                    {t(`external.operators.${operator}`)}
                  </option>
                ))}
              </select>
            </label>
            {valueless(draft.operator) ? null : filterFields.find(
                (item) => item.name === draft.field,
              )?.kind === 'boolean' ? (
              <select
                aria-label={t('external.records.value')}
                className='h-8 rounded-md border bg-background px-2 text-sm'
                value={draft.value}
                onChange={(event) =>
                  setDraft({ ...draft, value: event.target.value })
                }
              >
                <option value='' disabled>
                  {t('external.records.value')}
                </option>
                <option value='true'>{t('external.yes')}</option>
                <option value='false'>{t('external.no')}</option>
              </select>
            ) : (
              <Input
                aria-label={t('external.records.value')}
                className='h-8 w-40'
                value={draft.value}
                onChange={(event) =>
                  setDraft({ ...draft, value: event.target.value })
                }
              />
            )}
            <Button type='submit' size='sm' variant='outline'>
              <Search data-icon='inline-start' />
              {t('external.records.filter')}
            </Button>
            {conditions.length ? (
              <Button
                type='button'
                size='sm'
                variant='ghost'
                onClick={() => {
                  setConditions([]);
                  restart();
                }}
              >
                <X data-icon='inline-start' />
                {t('external.records.clear')}
              </Button>
            ) : null}
          </form>
        ) : null}
      </div>

      {records.isError ? (
        <p role='alert' className='text-sm text-destructive'>
          {t(externalErrorKey(records.error))}
        </p>
      ) : records.isPending ? (
        <p role='status' className='text-sm text-muted-foreground'>
          {t('page.loading')}
        </p>
      ) : records.data.records.length === 0 ? (
        <p className='py-6 text-center text-sm text-muted-foreground'>
          {t(
            conditions.length
              ? 'external.records.noMatches'
              : 'external.records.empty',
          )}
        </p>
      ) : (
        <div className='overflow-x-auto'>
          <table className='w-full text-sm'>
            <thead>
              <tr className='border-b text-left text-muted-foreground'>
                {columns.map((field) => (
                  <th key={field.name} className='py-2 pr-3 font-medium'>
                    {field.title}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {records.data.records.map((record) => (
                <tr
                  key={record.key}
                  tabIndex={0}
                  className='cursor-pointer border-b last:border-0 hover:bg-muted/50'
                  onClick={() => setOpen(record)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') setOpen(record);
                  }}
                >
                  {columns.map((field) => (
                    <td
                      key={field.name}
                      className='max-w-64 truncate py-2 pr-3 align-top'
                    >
                      {externalCell(
                        field,
                        record.values[field.name],
                        records.data.labels[field.name],
                        words,
                        i18n.language,
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className='flex items-center justify-end gap-2'>
        <Button
          size='sm'
          variant='outline'
          disabled={cursors.length === 0}
          onClick={() => setCursors(cursors.slice(0, -1))}
        >
          <ChevronLeft data-icon='inline-start' />
          {t('external.records.previous')}
        </Button>
        <Button
          size='sm'
          variant='outline'
          disabled={!records.data?.nextCursor || records.isFetching}
          onClick={() => {
            const next = records.data?.nextCursor;
            if (next) setCursors([...cursors, next]);
          }}
        >
          {t('external.records.next')}
          <ChevronRight data-icon='inline-end' />
        </Button>
      </div>

      {open && records.data ? (
        <RecordDialog
          fields={visible}
          record={open}
          labels={records.data.labels}
          title={titleOf(open)}
          canUpdate={actions.has('update')}
          canDelete={actions.has('delete')}
          onEdit={() => {
            setDone(undefined);
            setWriting({ kind: 'update', record: open });
            setOpen(undefined);
          }}
          onDelete={() => {
            setDone(undefined);
            setWriting({ kind: 'delete', record: open });
            setOpen(undefined);
          }}
          onClose={() => setOpen(undefined)}
        />
      ) : null}

      {writing?.kind === 'create' ? (
        <ExternalRecordForm
          table={table}
          onDone={() => {
            setWriting(undefined);
            setDone('external.write.created');
            restart();
          }}
          onClose={() => setWriting(undefined)}
        />
      ) : writing?.kind === 'update' ? (
        <ExternalRecordForm
          table={table}
          record={writing.record}
          recordTitle={titleOf(writing.record)}
          onDone={() => {
            setWriting(undefined);
            setDone('external.write.updated');
          }}
          onClose={() => setWriting(undefined)}
        />
      ) : writing?.kind === 'delete' ? (
        <ExternalRecordDelete
          table={table}
          record={writing.record}
          recordTitle={titleOf(writing.record)}
          onDone={() => {
            setWriting(undefined);
            setDone('external.write.deleted');
          }}
          onClose={() => setWriting(undefined)}
        />
      ) : null}
    </div>
  );
}

/** The records of the external table `name`, with the fields the signed-in person may read. */
export function ExternalDataRecords(props: {
  readonly name: string;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const table = useExternalDataTable(props.name);
  if (table.isError)
    return (
      <p role='alert' className='text-sm text-destructive'>
        {t(externalErrorKey(table.error))}
      </p>
    );
  if (table.isPending)
    return (
      <p role='status' className='text-sm text-muted-foreground'>
        {t('page.loading')}
      </p>
    );
  return <ExternalRecords table={table.data} />;
}
