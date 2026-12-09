import { useTranslation } from '@nocobase/i18n/client';
import { Ban, Check, Pencil, Plus, Trash2 } from 'lucide-react';
import { useId, useState, type ReactElement, type ReactNode } from 'react';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import {
  mayChange,
  type BuilderRecord,
  type DataTableView,
  type RecordCondition,
  type RecordLabels,
} from '../../shared/data.js';
import type { BadgeColor, PageBlock } from '../../shared/pages.js';
import { writtenByBuilder, type FieldView } from '../../shared/tables.js';
import {
  RECORDS_PAGE_SIZE,
  useRecord,
  useRecordCounts,
  useRecordAction,
  useRecordFiles,
  useRecordLabels,
  useRecords,
} from '../api.js';
import { errorKey, violatedFields } from '../lib/names.js';
import {
  badgeClasses,
  buttonClass,
  columnsClass,
  spanClass,
  valueColor,
} from '../lib/page-grid.js';
import { effectiveQuery } from '../lib/conditions.js';
import { useRecordFormat } from '../lib/record-format.js';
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
import { QueryBar, SortHeader } from './record-query.js';
import { DeleteRecordDialog } from './records-panel.js';
import { Button } from './ui/button.js';

/** The fields of `block` the table still has, in the block's order. */
function shownFields(
  table: DataTableView,
  block: PageBlock,
): readonly FieldView[] {
  const byName = new Map(table.fields.map((field) => [field.name, field]));
  return block.fields.flatMap((name) => byName.get(name) ?? []);
}

function useFormat() {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  return useRecordFormat({
    yes: t('records.yes'),
    someone: t('records.someone'),
    no: t('records.no'),
    files: (count) => t('files.count', { count }),
  });
}

function useFieldTitle(): (field: FieldView) => string {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  return (field) =>
    field.kind === 'system'
      ? t(`table.systemTitles.${field.name}`)
      : field.title;
}

/** A value shown as a coloured badge, as a block's `colors` set it. */
function ValueBadge(props: {
  readonly color: BadgeColor;
  readonly children: ReactNode;
}): ReactElement {
  const classes = badgeClasses(props.color);
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ${classes.badge}`}
    >
      <span aria-hidden className={`size-2 rounded-full ${classes.dot}`} />
      {props.children}
    </span>
  );
}

/** `format` with the values `block` colours shown as badges. */
function useBlockFormat(block: PageBlock) {
  const format = useFormat();
  return (
    field: FieldView,
    value: Parameters<typeof format>[1],
    labels?: Parameters<typeof format>[2],
  ): ReactNode => {
    const color = valueColor(block, field.name, value);
    const shown = format(field, value, labels);
    return color ? <ValueBadge color={color}>{shown}</ValueBadge> : shown;
  };
}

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
 * as the link a related block lists by.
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
  const activate =
    props.onOpen ?? (props.selectable ? props.onSelect : undefined);
  // The block's own conditions always hold, with those of the block's place, such as a related block's link.
  const fixed = [...(props.block.filter ?? []), ...(props.fixed ?? [])];
  const state = useRecordQuery(props.table, props.block.views, fixed);
  const { page, setPage } = state;
  const records = useRecords(props.table.name, page, true, state.query);
  const views = props.block.views ?? [];
  const counts = useRecordCounts(
    props.table.name,
    [undefined, ...views].map((view) => effectiveQuery(view, {}, fixed)),
    props.block.counts === true && views.length > 0,
  );
  const format = useBlockFormat(props.block);
  const title = useFieldTitle();
  const columns = shownFields(props.table, props.block);
  const total = records.data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / RECORDS_PAGE_SIZE));

  return (
    <BlockCard
      title={props.block.title}
      action={
        records.isSuccess || props.action ? (
          <div className='flex items-center gap-2'>
            {records.isSuccess ? (
              <span className='text-sm text-muted-foreground'>
                {t('records.count', { count: total })}
              </span>
            ) : null}
            {props.action}
          </div>
        ) : undefined
      }
    >
      {props.note}
      <QueryBar {...state.bar} {...(props.block.counts ? { counts } : {})} />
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
                      sort={state.sort}
                      onSort={state.setSort}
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
                return (
                  <tr
                    key={record.id}
                    aria-selected={
                      props.selectable && !props.onOpen ? selected : undefined
                    }
                    tabIndex={activate ? 0 : undefined}
                    className={
                      activate
                        ? selected
                          ? 'cursor-pointer border-b bg-primary/10 last:border-0'
                          : 'cursor-pointer border-b last:border-0 hover:bg-muted/50'
                        : 'border-b last:border-0'
                    }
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
          </table>
        </div>
      )}
      {pages > 1 ? (
        <div className='mt-3 flex items-center justify-end gap-2 text-sm'>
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
    </BlockCard>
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
