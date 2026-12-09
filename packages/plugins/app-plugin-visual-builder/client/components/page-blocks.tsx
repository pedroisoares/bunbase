import { useLocale, useTranslation } from '@nocobase/i18n/client';
import { Ban, Check, ChevronRight, Pencil, Plus, Trash2 } from 'lucide-react';
import { useId, useState, type ReactElement, type ReactNode } from 'react';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import {
  mayChange,
  type BuilderRecord,
  type DataTableView,
  type RecordCondition,
  type RecordLabels,
  type RecordQuery,
} from '../../shared/data.js';
import {
  localDay,
  rowColorOf,
  totalKey,
  type RecordTotals,
  type TotalKind,
} from '../../shared/list-format.js';
import type { PageBlock } from '../../shared/pages.js';
import { writtenByBuilder, type FieldView } from '../../shared/tables.js';
import {
  RECORDS_PAGE_SIZE,
  useRecord,
  useRecordCounts,
  useRecordAction,
  useRecordFiles,
  useRecordLabels,
  useRecords,
  useRecordTotals,
} from '../api.js';
import { errorKey, violatedFields } from '../lib/names.js';
import {
  buttonClass,
  columnsClass,
  rowClass,
  spanClass,
  valueColor,
} from '../lib/page-grid.js';
import { useRecordFormat } from '../lib/record-format.js';
import { ValueBadge } from './value-badge.js';
import { effectiveQuery } from '../lib/conditions.js';
import {
  shownFields,
  useBlockFormat,
  useFieldTitle,
} from '../lib/block-format.js';
import {
  chosenFields,
  inputsOf,
  fieldsNow,
  recordValuesOf,
} from '../lib/record-values.js';
import { FieldControl, RecordDialog } from './record-dialog.js';
import { PrintButton } from './document-print.js';
import { RecordComments } from './record-comments.js';
import { RecordHistory } from './record-history.js';
import { FileField, FileList } from './record-files.js';
import { useUploadQueued, type QueuedFiles } from '../lib/use-upload-queued.js';
import { useRecordQuery } from '../lib/use-record-query.js';
import { ExportCsvButton } from './export-csv-button.js';
import { QueryBar, SortHeader } from './record-query.js';
import { DeleteRecordDialog } from './records-panel.js';
import { Button } from './ui/button.js';

/** A block's card, with its heading when it has a title. */
export function BlockCard(props: {
  readonly title?: string;
  readonly action?: ReactNode;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <section className='h-full rounded-lg border bg-card p-4 text-card-foreground sm:p-6'>
      {props.title || props.action ? (
        <div className='mb-3 flex flex-wrap items-center justify-between gap-2'>
          {props.title ? (
            <h2 className='text-base font-semibold'>{props.title}</h2>
          ) : (
            <span />
          )}
          {props.action}
        </div>
      ) : null}
      {props.children}
    </section>
  );
}

/**
 * The records with the block's fields as columns, a search, the person's own conditions, the block's saved views and
 * an order chosen by clicking a column; a row is selected for a details block. `fixed` conditions always hold, such
 * as the link a related block lists by. With `groupBy`, the records are listed in a group per choice, each with how
 * many it holds; with `totals`, the totals of every record the list holds sit under the columns; with `rowColors`, a
 * row whose record meets conditions is coloured.
 */
export function TableBlock(props: {
  readonly table: DataTableView;
  readonly block: PageBlock;
  readonly selectable: boolean;
  readonly selected?: number;
  readonly onSelect: (id: number) => void;
  readonly fixed?: readonly RecordCondition[];
  readonly action?: ReactNode;
  /** Opens a record when its row is clicked, in place of selecting it, as a block that opens a page does. */
  readonly onOpen?: (id: number) => void;
  /** While the page is edited: with no records, the block still shows its columns. */
  readonly preview?: boolean;
  /** Shown above the records, such as the editor's note on a sample record. */
  readonly note?: ReactNode;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  // The block's own conditions always hold, with those of the block's place, such as a related block's link.
  const fixed = [...(props.block.filter ?? []), ...(props.fixed ?? [])];
  const state = useRecordQuery(props.table, props.block.views, fixed);
  const group = props.table.fields.find(
    (field) => field.name === props.block.groupBy && field.kind === 'choice',
  );
  const totals = Object.fromEntries(
    Object.entries(props.block.totals ?? {}).filter(([name]) =>
      props.table.fields.some((field) => field.name === name),
    ),
  );
  const summed = Object.keys(totals).length > 0;
  const summary = useRecordTotals(
    props.table.name,
    state.query,
    totals,
    group?.name,
    (summed || group !== undefined) && !props.preview,
  );
  const views = props.block.views ?? [];
  const counts = useRecordCounts(
    props.table.name,
    [undefined, ...views].map((view) => effectiveQuery(view, {}, fixed)),
    props.block.counts === true && views.length > 0,
  );
  const columns = shownFields(props.table, props.block);
  const list = {
    table: props.table,
    block: props.block,
    columns,
    selectable: props.selectable,
    onSelect: props.onSelect,
    ...(props.selected === undefined ? {} : { selected: props.selected }),
    ...(props.onOpen ? { onOpen: props.onOpen } : {}),
    ...(props.preview ? { preview: true } : {}),
  };
  // The groups, in the order of the field's choices, records without a choice last; only those that hold records.
  const groups = group
    ? [...(group.choices ?? []), null].flatMap((value) => {
        const found = summary.data?.groups?.find(
          (item) => item.value === value,
        );
        return found && found.count > 0 ? [found] : [];
      })
    : [];
  const total = summary.data?.count;

  return (
    <BlockCard
      title={props.block.title}
      action={
        <div className='flex items-center gap-2'>
          {group && total !== undefined ? (
            <span className='text-sm text-muted-foreground'>
              {t('records.count', { count: total })}
            </span>
          ) : null}
          {props.preview ? null : (
            <ExportCsvButton
              table={props.table.name}
              query={state.query}
              fields={columns.map((field) => field.name)}
            />
          )}
          {props.action}
        </div>
      }
    >
      {props.note}
      <QueryBar {...state.bar} {...(props.block.counts ? { counts } : {})} />
      {group ? (
        summary.isError ? (
          <p role='alert' className='text-sm text-destructive'>
            {t('records.loadFailed')}
          </p>
        ) : !summary.data && !props.preview ? (
          <p role='status' className='text-sm text-muted-foreground'>
            {t('page.loading')}
          </p>
        ) : groups.length === 0 ? (
          <RecordsTable {...list} query={state.query} sort={state} />
        ) : (
          <div className='grid gap-4'>
            {groups.map((item) => (
              <GroupSection
                key={item.value ?? ''}
                list={list}
                group={group}
                value={item.value}
                count={item.count}
                totals={summed ? item.totals : undefined}
                query={state.query}
                sort={state}
              />
            ))}
            {summed && summary.data ? (
              <TotalsLine
                table={props.table}
                block={props.block}
                totals={summary.data.totals}
                label={t('totals.all')}
              />
            ) : null}
          </div>
        )
      ) : (
        <RecordsTable
          {...list}
          query={state.query}
          sort={state}
          page={state.page}
          setPage={state.setPage}
          {...(summed && summary.data ? { totals: summary.data.totals } : {})}
          showCount
        />
      )}
    </BlockCard>
  );
}

/** What a list of records needs from its block. */
interface ListProps {
  readonly table: DataTableView;
  readonly block: PageBlock;
  readonly columns: readonly FieldView[];
  readonly selectable: boolean;
  readonly selected?: number;
  readonly onSelect: (id: number) => void;
  readonly onOpen?: (id: number) => void;
  readonly preview?: boolean;
}

/** The order of a list, and how a column header changes it. */
type SortState = Pick<ReturnType<typeof useRecordQuery>, 'sort' | 'setSort'>;

/** One group of a grouped table block: its choice, how many records it holds, its totals, and its records. */
function GroupSection(props: {
  readonly list: ListProps;
  readonly group: FieldView;
  readonly value: string | null;
  readonly count: number;
  readonly totals: RecordTotals['totals'] | undefined;
  readonly query: RecordQuery;
  readonly sort: SortState;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const [open, setOpen] = useState(true);
  const [page, setPage] = useState(1);
  const color =
    props.value === null
      ? undefined
      : valueColor(props.list.block, props.group.name, props.value);
  const name = props.value ?? t('kanban.noValue');
  const query: RecordQuery = {
    ...props.query,
    conditions: [
      ...(props.query.conditions ?? []),
      props.value === null
        ? { field: props.group.name, op: 'empty' }
        : { field: props.group.name, op: 'eq', value: props.value },
    ],
  };
  return (
    <section aria-label={name} className='grid gap-2'>
      <button
        type='button'
        aria-expanded={open}
        className='flex items-center gap-2 text-left text-sm font-medium'
        onClick={() => setOpen(!open)}
      >
        <ChevronRight
          aria-hidden
          className={`size-4 transition-transform ${open ? 'rotate-90' : ''}`}
        />
        {color ? <ValueBadge color={color}>{name}</ValueBadge> : name}
        <span className='font-normal text-muted-foreground'>
          {t('records.count', { count: props.count })}
        </span>
      </button>
      {open ? (
        <RecordsTable
          {...props.list}
          query={query}
          sort={props.sort}
          page={page}
          setPage={setPage}
          {...(props.totals ? { totals: props.totals } : {})}
        />
      ) : null}
    </section>
  );
}

/** The totals of a grouped block over all its groups, under them. */
function TotalsLine(props: {
  readonly table: DataTableView;
  readonly block: PageBlock;
  readonly totals: RecordTotals['totals'];
  readonly label: string;
}): ReactElement {
  const show = useTotalFormat();
  const fields = shownFields(props.table, props.block).filter(
    (field) => props.block.totals?.[field.name],
  );
  return (
    <p className='flex flex-wrap gap-x-4 gap-y-1 border-t pt-2 text-sm'>
      <span className='font-medium'>{props.label}</span>
      {fields.map((field) => {
        const kind = props.block.totals![field.name];
        return (
          <span key={field.name}>
            {field.title}: {show(field, kind, props.totals)}
          </span>
        );
      })}
    </p>
  );
}

/** How a total reads: the kind it is, then its value as the field shows values. */
function useTotalFormat(): (
  field: FieldView,
  kind: TotalKind,
  totals: RecordTotals['totals'],
) => string {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const { locale } = useLocale();
  const format = useRecordFormat({
    yes: t('records.yes'),
    no: t('records.no'),
  });
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  return (field, kind, totals) => {
    const value = totals[totalKey(field.name, kind)];
    const shown =
      value === null || value === undefined
        ? '—'
        : kind === 'count' || kind === 'sum' || kind === 'avg'
          ? number.format(Number(value))
          : format(field, value);
    return `${t(`totals.kinds.${kind}`)} ${shown}`;
  };
}

/** A page of records as a table, with its own paging, the totals under its columns, and its rows coloured. */
function RecordsTable(
  props: ListProps & {
    readonly query: RecordQuery;
    readonly sort: SortState;
    readonly page?: number;
    readonly setPage?: (page: number) => void;
    readonly totals?: RecordTotals['totals'];
    /** Whether the list says how many records it holds above it. */
    readonly showCount?: boolean;
  },
): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const [ownPage, setOwnPage] = useState(1);
  const page = props.page ?? ownPage;
  const setPage = props.setPage ?? setOwnPage;
  const records = useRecords(props.table.name, page, true, props.query);
  const format = useBlockFormat(props.block);
  const title = useFieldTitle();
  const showTotal = useTotalFormat();
  const activate =
    props.onOpen ?? (props.selectable ? props.onSelect : undefined);
  const { columns } = props;
  const total = records.data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / RECORDS_PAGE_SIZE));
  // The day the list is looked at, which row colours compare dates with.
  const [today] = useState(() => localDay(new Date()));
  const context = {
    today,
    ...(props.table.permissions.user
      ? { user: props.table.permissions.user }
      : {}),
  };
  const totals = props.totals;

  return (
    <div className='grid gap-2'>
      {props.showCount && records.isSuccess ? (
        <p className='text-sm text-muted-foreground'>
          {t('records.count', { count: total })}
        </p>
      ) : null}
      {records.isError ? (
        <p role='alert' className='text-sm text-destructive'>
          {t('records.loadFailed')}
        </p>
      ) : records.isPending ? (
        <p role='status' className='text-sm text-muted-foreground'>
          {t('page.loading')}
        </p>
      ) : records.data.records.length === 0 ? (
        props.preview ? (
          <EmptyColumns columns={columns.map(title)} />
        ) : (
          <p className='py-6 text-center text-sm text-muted-foreground'>
            {t('records.empty')}
          </p>
        )
      ) : (
        <div className='overflow-x-auto'>
          <table className='w-full text-sm'>
            <thead>
              <tr className='border-b text-left text-muted-foreground'>
                {columns.map((field) => (
                  <th key={field.name} className='py-2 pr-3 font-medium'>
                    <SortHeader
                      field={field}
                      sort={props.sort.sort}
                      onSort={props.sort.setSort}
                    >
                      {title(field)}
                    </SortHeader>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {records.data.records.map((record) => {
                const selected =
                  props.onOpen === undefined && props.selected === record.id;
                const tint = rowClass(
                  rowColorOf(
                    props.table.fields,
                    props.block.rowColors,
                    record,
                    context,
                  ),
                );
                return (
                  <tr
                    key={record.id}
                    aria-selected={
                      props.selectable && !props.onOpen ? selected : undefined
                    }
                    tabIndex={activate ? 0 : undefined}
                    className={`${
                      activate
                        ? selected
                          ? 'cursor-pointer border-b bg-primary/10 last:border-0'
                          : 'cursor-pointer border-b last:border-0 hover:bg-muted/50'
                        : 'border-b last:border-0'
                    } ${selected ? '' : tint}`}
                    onClick={activate ? () => activate(record.id) : undefined}
                    onKeyDown={
                      activate
                        ? (event) => {
                            if (event.key === 'Enter' || event.key === ' ') {
                              event.preventDefault();
                              activate(record.id);
                            }
                          }
                        : undefined
                    }
                  >
                    {columns.map((field) => (
                      <td key={field.name} className='py-2 pr-3 align-top'>
                        {format(field, record[field.name], records.data.labels)}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
            {totals ? (
              <tfoot>
                <tr className='border-t-2 font-medium'>
                  {columns.map((field) => {
                    const kind = props.block.totals?.[field.name];
                    return (
                      <td key={field.name} className='py-2 pr-3 align-top'>
                        {kind ? showTotal(field, kind, totals) : null}
                      </td>
                    );
                  })}
                </tr>
              </tfoot>
            ) : null}
          </table>
        </div>
      )}
      {pages > 1 ? (
        <div className='flex items-center justify-end gap-2 text-sm'>
          <Button
            variant='outline'
            size='sm'
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
          >
            {t('records.previous')}
          </Button>
          <span>{t('records.page', { page, pages })}</span>
          <Button
            variant='outline'
            size='sm'
            disabled={page >= pages}
            onClick={() => setPage(page + 1)}
          >
            {t('records.next')}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

/**
 * A form with the block's fields that adds a record, for people who may create records in the table. In `preview`,
 * while its page is being edited, it can be filled but adds nothing.
 */
export function FormBlock(props: {
  readonly table: DataTableView;
  readonly block: PageBlock;
  readonly preview?: boolean;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const action = useRecordAction(props.table.name);
  const uploadQueued = useUploadQueued(props.table.name);
  // Files are uploaded with `update` on the table.
  // A numbered or calculated field is given when the record is saved.
  const allFields = chosenFields(props.table, props.block.fields).filter(
    (field) =>
      !writtenByBuilder(field) &&
      (field.kind !== 'attachment' || props.table.permissions.update),
  );
  const [inputs, setInputs] = useState(() => inputsOf(allFields));
  const fields = fieldsNow(allFields, inputs);
  const [queued, setQueued] = useState<QueuedFiles>({});
  const [touched, setTouched] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [created, setCreated] = useState<{
    readonly id: number;
    readonly stored: boolean;
  }>();
  const { values, invalid } = recordValuesOf(fields, inputs);
  const refused = violatedFields(action.error);
  const shown = new Set([...(touched ? invalid : []), ...refused]);

  if (!props.table.permissions.create)
    return (
      <BlockCard title={props.block.title}>
        <p className='text-sm text-muted-foreground'>
          {t('openPages.formNoAccess')}
        </p>
      </BlockCard>
    );

  const submit = () => {
    if (props.preview) return;
    setTouched(true);
    setCreated(undefined);
    if (invalid.length) return;
    action.mutate(
      { type: 'create', values },
      {
        onSuccess: (record) => void afterCreate(record),
      },
    );
  };

  const afterCreate = async (record: BuilderRecord | undefined) => {
    if (!record) return;
    setUploading(true);
    const stored = await uploadQueued(record.id, queued);
    setUploading(false);
    setInputs(inputsOf(fields));
    setQueued({});
    setTouched(false);
    setCreated({ id: record.id, stored });
  };

  return (
    <BlockCard title={props.block.title ?? t('openPages.formTitle')}>
      <form
        className='grid gap-3'
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <div className={`grid gap-3 ${columnsClass(props.block)}`}>
          {fields.map((field) => (
            <div
              key={field.name}
              className={spanClass(props.block, field.name)}
            >
              {field.kind === 'attachment' ? (
                <FileField
                  table={props.table.name}
                  field={field}
                  queued={queued[field.name] ?? []}
                  onQueue={(chosen) => {
                    setQueued({ ...queued, [field.name]: chosen });
                    setCreated(undefined);
                  }}
                />
              ) : (
                <FieldControl
                  table={props.table.name}
                  field={field}
                  value={inputs[field.name] ?? ''}
                  invalid={shown.has(field.name)}
                  onChange={(value) => {
                    setInputs({ ...inputs, [field.name]: value });
                    setCreated(undefined);
                  }}
                />
              )}
            </div>
          ))}
        </div>
        {shown.size ? (
          <p role='alert' className='text-sm text-destructive'>
            {t('records.invalid', {
              fields: fields
                .filter((field) => shown.has(field.name))
                .map((field) => field.title)
                .join(', '),
            })}
          </p>
        ) : action.isError ? (
          <p role='alert' className='text-sm text-destructive'>
            {t(errorKey(action.error))}
          </p>
        ) : created?.stored === false ? (
          <p role='alert' className='text-sm text-destructive'>
            {t('files.notAllStored', { id: created.id })}
          </p>
        ) : created !== undefined ? (
          <p role='status' className='text-sm text-primary'>
            {t('openPages.created', { id: created.id })}
          </p>
        ) : null}
        <div className='flex items-center justify-end gap-3'>
          {props.preview ? (
            <span className='text-xs text-muted-foreground'>
              {t('designer.formPreview')}
            </span>
          ) : null}
          <Button
            type='submit'
            disabled={props.preview || action.isPending || uploading}
          >
            {uploading ? t('files.uploading') : t('openPages.submit')}
          </Button>
        </div>
      </form>
    </BlockCard>
  );
}

/** A value shown where it cannot be changed, in the box of a field, as a form on the block shows it. */
function ReadOnlyValue(props: {
  readonly label: string;
  readonly children: ReactNode;
}): ReactElement {
  const id = useId();
  return (
    <div className='grid content-start gap-1 text-sm'>
      <span id={id}>{props.label}</span>
      <div
        role='textbox'
        aria-readonly
        aria-labelledby={id}
        className='min-h-8 rounded-lg border border-input bg-muted px-2.5 py-1 break-words whitespace-pre-wrap text-muted-foreground'
      >
        {props.children}
      </div>
    </div>
  );
}

/**
 * Changes `record` on the block itself: the fields it may change as controls, laid out as the block lays out its
 * fields, and the rest (filled automatically, read only for the person, or kept by the block) as boxes that cannot be
 * changed.
 */
function InPlaceForm(props: {
  readonly table: DataTableView;
  readonly block: PageBlock;
  readonly record: BuilderRecord;
  readonly labels?: RecordLabels;
  readonly files: ReactNode;
  readonly fileFields: readonly string[];
  readonly onDone: () => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const action = useRecordAction(props.table.name);
  const format = useBlockFormat(props.block);
  const title = useFieldTitle();
  const kept = new Set(props.block.readOnly ?? []);
  const changeable = chosenFields(props.table, props.block.fields).filter(
    (field) =>
      field.kind !== 'attachment' &&
      !field.readOnly &&
      !writtenByBuilder(field) &&
      !kept.has(field.name),
  );
  const [inputs, setInputs] = useState(() =>
    inputsOf(changeable, props.record),
  );
  const fields = fieldsNow(changeable, inputs, props.record);
  const byName = new Map(fields.map((field) => [field.name, field]));
  const [touched, setTouched] = useState(false);
  const { values, invalid } = recordValuesOf(fields, inputs);
  const refused = violatedFields(action.error);
  const shown = new Set([...(touched ? invalid : []), ...refused]);
  const save = () => {
    setTouched(true);
    if (invalid.length) return;
    action.mutate(
      { type: 'update', id: props.record.id, values },
      { onSuccess: props.onDone },
    );
  };
  return (
    <form
      aria-label={t('openPages.editInPlace', { id: props.record.id })}
      className='grid gap-3'
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      <div className='flex justify-end gap-2'>
        <Button
          type='submit'
          size='sm'
          disabled={action.isPending}
          className={buttonClass('green')}
        >
          <Check data-icon='inline-start' />
          {t('actions.save')}
        </Button>
        <Button
          type='button'
          size='sm'
          variant='destructive'
          onClick={props.onDone}
        >
          <Ban data-icon='inline-start' />
          {t('actions.cancel')}
        </Button>
      </div>
      <div className={`grid gap-3 ${columnsClass(props.block)}`}>
        {shownFields(props.table, props.block).map((field) => {
          const control = byName.get(field.name);
          return (
            <div
              key={field.name}
              className={`min-w-0 ${spanClass(props.block, field.name)}`}
            >
              {props.fileFields.includes(field.name) ? (
                <div className='grid gap-1 text-sm'>
                  <span>{title(field)}</span>
                  {props.files}
                </div>
              ) : control ? (
                <FieldControl
                  table={props.table.name}
                  field={control}
                  value={inputs[field.name] ?? ''}
                  invalid={shown.has(field.name)}
                  {...(props.labels ? { labels: props.labels } : {})}
                  onChange={(value) =>
                    setInputs({ ...inputs, [field.name]: value })
                  }
                />
              ) : (
                <ReadOnlyValue label={title(field)}>
                  {format(field, props.record[field.name], props.labels)}
                </ReadOnlyValue>
              )}
            </div>
          );
        })}
      </div>
      {shown.size ? (
        <p role='alert' className='text-sm text-destructive'>
          {t('records.invalid', {
            fields: fields
              .filter((field) => shown.has(field.name))
              .map((field) => field.title)
              .join(', '),
          })}
        </p>
      ) : action.isError ? (
        <p role='alert' className='text-sm text-destructive'>
          {t(errorKey(action.error))}
        </p>
      ) : null}
    </form>
  );
}

/** The buttons of a details block, each setting fields of `record`, for people who may change it. */
function BlockButtons(props: {
  readonly table: DataTableView;
  readonly block: PageBlock;
  readonly record: BuilderRecord;
  readonly preview?: boolean;
}): ReactElement | null {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const action = useRecordAction(props.table.name);
  const buttons = props.block.buttons ?? [];
  if (
    !buttons.length ||
    !mayChange(props.table.permissions, 'update', props.record)
  )
    return null;
  return (
    <div className='mb-3 grid gap-2'>
      <div className='flex flex-wrap justify-end gap-2'>
        {buttons.map((button) => (
          <Button
            key={JSON.stringify(button)}
            size='sm'
            disabled={props.preview === true || action.isPending}
            className={buttonClass(button.color)}
            onClick={() =>
              action.mutate({
                type: 'update',
                id: props.record.id,
                values: { ...button.set },
              })
            }
          >
            {button.title}
          </Button>
        ))}
      </div>
      {action.isError ? (
        <p role='alert' className='text-sm text-destructive'>
          {t(errorKey(action.error))}
        </p>
      ) : null}
    </div>
  );
}

/**
 * The block's fields of the record selected in a table block, or of the record its page is opened on, with edit and
 * delete as the person's grants allow. Edit opens a dialog, or turns the block into a form when the block changes the
 * record in place; the fields the block keeps (`readOnly`) are shown but not changed. The block's buttons each set
 * fields of the record. In `preview`, while the page is being edited, nothing changes the record: its actions are shown
 * but disabled, and with no record the block lists its fields with empty values. A `sample` record is one the editor
 * chose to show the block's fields, which the block says.
 */
export function DetailsBlock(props: {
  readonly table: DataTableView;
  readonly block: PageBlock;
  readonly selected?: number;
  readonly preview?: boolean;
  readonly sample?: boolean;
  readonly onDeleted: () => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const record = useRecord(props.table.name, props.selected);
  const fields = shownFields(props.table, props.block);
  const links = useRecordLabels(
    props.table.name,
    props.selected,
    fields.some((field) => field.kind === 'link'),
  );
  const files = useRecordFiles(
    props.table.name,
    props.selected,
    fields.some((field) => field.kind === 'attachment'),
  );
  const format = useBlockFormat(props.block);
  const title = useFieldTitle();
  const [open, setOpen] = useState<'edit' | 'delete'>();
  const { permissions } = props.table;
  const editable = props.block.fields.filter((name) =>
    props.table.fields.some(
      (field) => field.name === name && field.kind !== 'system',
    ),
  );
  const fileList = (field: FieldView) =>
    props.selected === undefined ? null : (
      <FileList
        table={props.table.name}
        record={props.selected}
        files={(files.data ?? []).filter((file) => file.field === field.name)}
      />
    );

  const current: BuilderRecord | undefined = record.data;
  const inPlace =
    open === 'edit' && props.block.editInPlace === true && current;

  const list = (value: (field: FieldView) => ReactNode) => (
    <dl className={`grid gap-x-6 gap-y-3 ${columnsClass(props.block)}`}>
      {fields.map((field) => (
        <div
          key={field.name}
          className={`min-w-0 ${spanClass(props.block, field.name)}`}
        >
          <dt className='text-xs text-muted-foreground'>{title(field)}</dt>
          <dd className='text-sm break-words whitespace-pre-wrap'>
            {value(field)}
          </dd>
        </div>
      ))}
    </dl>
  );
  const preview = props.preview === true;

  let body: ReactNode;
  if (props.selected === undefined && preview)
    body = (
      <>
        <p className='mb-3 text-xs text-muted-foreground'>
          {t('designer.detailsNoRecord')}
        </p>
        {list(() => (
          <span className='text-muted-foreground'>—</span>
        ))}
      </>
    );
  else if (props.selected === undefined)
    body = (
      <p className='text-sm text-muted-foreground'>
        {t('openPages.selectRecord')}
      </p>
    );
  else if (record.isError)
    body = (
      <p role='alert' className='text-sm text-destructive'>
        {t(errorKey(record.error))}
      </p>
    );
  else if (record.isPending)
    body = (
      <p role='status' className='text-sm text-muted-foreground'>
        {t('page.loading')}
      </p>
    );
  else if (inPlace) {
    const attachments = fields.filter((field) => field.kind === 'attachment');
    body = (
      <InPlaceForm
        key={record.data.id}
        table={props.table}
        block={props.block}
        record={record.data}
        {...(links.data ? { labels: links.data } : {})}
        fileFields={attachments.map((field) => field.name)}
        files={attachments.map((field) => (
          <div key={field.name}>{fileList(field)}</div>
        ))}
        onDone={() => setOpen(undefined)}
      />
    );
  } else {
    const data = record.data;
    body = (
      <>
        {props.sample ? (
          <p className='mb-3 text-xs text-muted-foreground'>
            {t('designer.detailsSample', { id: data.id })}
          </p>
        ) : null}
        {list((field) =>
          field.kind === 'attachment'
            ? fileList(field)
            : format(field, data[field.name], links.data),
        )}
      </>
    );
  }

  return (
    <BlockCard
      title={props.block.title ?? t('openPages.detailsTitle')}
      action={
        current && !inPlace ? (
          <div className='flex gap-1'>
            <PrintButton
              table={props.table}
              record={current}
              {...(links.data ? { labels: links.data } : {})}
            />
            {mayChange(permissions, 'update', current) && editable.length ? (
              <Button
                size='sm'
                variant='outline'
                disabled={preview}
                onClick={() => setOpen('edit')}
              >
                <Pencil data-icon='inline-start' />
                {t('openPages.edit')}
              </Button>
            ) : null}
            {mayChange(permissions, 'delete', current) ? (
              <Button
                size='sm'
                variant='outline'
                disabled={preview}
                onClick={() => setOpen('delete')}
              >
                <Trash2 data-icon='inline-start' />
                {t('records.delete')}
              </Button>
            ) : null}
          </div>
        ) : undefined
      }
    >
      {current && !inPlace ? (
        <BlockButtons
          table={props.table}
          block={props.block}
          record={current}
          {...(preview ? { preview: true } : {})}
        />
      ) : null}
      {body}
      {current ? (
        <div className='mt-3'>
          <RecordHistory table={props.table} record={current.id} />
        </div>
      ) : null}
      {current ? (
        <div className='mt-3'>
          <RecordComments table={props.table} record={current.id} />
        </div>
      ) : null}
      {open === 'edit' && current && !props.block.editInPlace ? (
        <RecordDialog
          table={props.table}
          record={current}
          fields={editable}
          {...(props.block.readOnly ? { readOnly: props.block.readOnly } : {})}
          onClose={() => setOpen(undefined)}
        />
      ) : null}
      {open === 'delete' && current ? (
        <DeleteRecordDialog
          table={props.table.name}
          record={current}
          onClose={() => setOpen(undefined)}
          onDeleted={props.onDeleted}
        />
      ) : null}
    </BlockCard>
  );
}

/** The headings of a table block's columns over an empty row, so the editor shows the columns a block has chosen. */
function EmptyColumns(props: { readonly columns: readonly string[] }) {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  return (
    <div className='overflow-x-auto'>
      <table className='w-full text-sm'>
        <thead>
          <tr className='border-b text-left text-muted-foreground'>
            {props.columns.map((column) => (
              <th key={column} className='py-2 pr-3 font-medium'>
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            <td
              colSpan={Math.max(1, props.columns.length)}
              className='py-6 text-center text-muted-foreground'
            >
              {t('records.empty')}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

/**
 * The records of another table whose link field `via` links to the record selected in a table block, with the
 * block's fields as columns, and a button that adds one already linked for people who may create its records. In
 * `preview`, while the page is edited, the block shows its columns even with no records and adds nothing; a `sample`
 * record is one the editor chose to show the block, which the block says.
 */
export function RelatedBlock(props: {
  readonly table: DataTableView;
  readonly block: PageBlock;
  readonly via: string;
  readonly selected?: number;
  readonly preview?: boolean;
  readonly sample?: boolean;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const title = useFieldTitle();
  const [adding, setAdding] = useState(false);
  const heading = props.block.title ?? props.table.title;
  if (props.selected === undefined)
    return (
      <BlockCard title={heading}>
        {props.preview ? (
          <>
            <p className='mb-3 text-xs text-muted-foreground'>
              {t('designer.detailsNoRecord')}
            </p>
            <EmptyColumns
              columns={shownFields(props.table, props.block).map(title)}
            />
          </>
        ) : (
          <p className='text-sm text-muted-foreground'>
            {t('openPages.selectRecord')}
          </p>
        )}
      </BlockCard>
    );
  const selected = props.selected;
  return (
    <>
      <TableBlock
        key={selected}
        table={props.table}
        block={{ ...props.block, title: heading }}
        selectable={false}
        onSelect={() => undefined}
        fixed={[{ field: props.via, op: 'eq', value: selected }]}
        {...(props.preview ? { preview: true } : {})}
        {...(props.sample
          ? {
              note: (
                <p className='mb-3 text-xs text-muted-foreground'>
                  {t('designer.detailsSample', { id: selected })}
                </p>
              ),
            }
          : {})}
        action={
          props.table.permissions.create ? (
            <Button
              size='sm'
              variant='outline'
              disabled={props.preview === true}
              onClick={() => setAdding(true)}
            >
              <Plus data-icon='inline-start' />
              {t('openPages.addRelated')}
            </Button>
          ) : undefined
        }
      />
      {adding ? (
        <RecordDialog
          table={props.table}
          preset={{ [props.via]: selected }}
          onClose={() => setAdding(false)}
        />
      ) : null}
    </>
  );
}
