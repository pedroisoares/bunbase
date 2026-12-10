import { useLocale, useTranslation } from '@nocobase/i18n/client';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useState, type DragEvent, type ReactElement } from 'react';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import {
  mayChange,
  type BuilderRecord,
  type DataTableView,
  type RecordLabels,
} from '../../shared/data.js';
import { localDay } from '../../shared/list-format.js';
import {
  CALENDAR_FIELD_KINDS,
  CALENDAR_MONTH_SIZE,
  type PageBlock,
} from '../../shared/pages.js';
import type { FieldView } from '../../shared/tables.js';
import { useRecordAction, useRecords } from '../api.js';
import {
  calendarQuery,
  dayOf,
  monthDays,
  monthOf,
  shiftMonth,
  timeOf,
  valueOnDay,
  type Month,
} from '../lib/calendar.js';
import { errorKey } from '../lib/names.js';
import { shownFields, useBlockFormat } from '../lib/block-format.js';
import { BlockCard } from './page-blocks.js';
import { RecordDialog } from './record-dialog.js';
import { Button } from './ui/button.js';

/**
 * The page table's records on a month calendar, each on the day of the block's date field (`dateField`), in the
 * viewer's time zone. A person who may change a record moves it by dragging it onto another day, which keeps the time
 * of a date and time; a person who may add records adds one on a day with its «+». Every change goes through the
 * records API, so the server checks the grants again and the table's rules run.
 */
export function CalendarBlock(props: {
  readonly table: DataTableView;
  readonly block: PageBlock;
  readonly selectable: boolean;
  readonly selected?: number;
  readonly onSelect: (id: number) => void;
  /** Opens a record when it is clicked, in place of selecting it. */
  readonly onOpen?: (id: number) => void;
  /** While the page is edited: records are not moved or added. */
  readonly preview?: boolean;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const { locale } = useLocale();
  const [month, setMonth] = useState<Month>(() => monthOf(new Date()));
  const [today] = useState(() => localDay(new Date()));
  const [dragged, setDragged] = useState<BuilderRecord>();
  const [over, setOver] = useState<string>();
  const [adding, setAdding] = useState<string>();
  const action = useRecordAction(props.table.name);
  const field = props.table.fields.find(
    (item) =>
      item.name === props.block.dateField &&
      (CALENDAR_FIELD_KINDS as readonly string[]).includes(item.kind),
  );
  const days = monthDays(month);
  const records = useRecords(
    props.table.name,
    1,
    field !== undefined,
    field ? calendarQuery(field, days, props.block.filter ?? []) : {},
    CALENDAR_MONTH_SIZE,
  );
  if (!field)
    return (
      <BlockCard title={props.block.title}>
        <p className='text-sm text-muted-foreground'>{t('calendar.noField')}</p>
      </BlockCard>
    );
  const movable = (record: BuilderRecord) =>
    !props.preview &&
    !field.readOnly &&
    mayChange(props.table.permissions, 'update', record);
  const mayAdd = !props.preview && props.table.permissions.create;
  const move = (record: BuilderRecord, day: string) => {
    if (!movable(record) || dayOf(field, record[field.name]) === day) return;
    action.mutate({
      type: 'update',
      id: record.id,
      values: { [field.name]: valueOnDay(field, day, record[field.name]) },
    });
  };
  const byDay = new Map<string, BuilderRecord[]>();
  for (const record of records.data?.records ?? []) {
    const day = dayOf(field, record[field.name]);
    if (day) byDay.set(day, [...(byDay.get(day) ?? []), record]);
  }
  const shown = records.data?.records.length ?? 0;
  const total = records.data?.total ?? 0;
  const first = new Date(month.year, month.month, 1);
  const weekdays = days
    .slice(0, 7)
    .map((day) =>
      new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(
        new Date(`${day}T12:00:00`),
      ),
    );
  const inMonth = (day: string) => Number(day.slice(5, 7)) - 1 === month.month;

  return (
    <BlockCard
      title={props.block.title}
      action={
        <div className='flex items-center gap-1'>
          <Button
            size='icon-sm'
            variant='ghost'
            aria-label={t('calendar.previous')}
            onClick={() => setMonth(shiftMonth(month, -1))}
          >
            <ChevronLeft />
          </Button>
          <span
            role='status'
            className='min-w-36 text-center text-sm font-medium capitalize'
          >
            {new Intl.DateTimeFormat(locale, {
              month: 'long',
              year: 'numeric',
            }).format(first)}
          </span>
          <Button
            size='icon-sm'
            variant='ghost'
            aria-label={t('calendar.next')}
            onClick={() => setMonth(shiftMonth(month, 1))}
          >
            <ChevronRight />
          </Button>
          <Button
            size='sm'
            variant='outline'
            onClick={() => setMonth(monthOf(new Date()))}
          >
            {t('calendar.today')}
          </Button>
        </div>
      }
    >
      {action.isError ? (
        <p role='alert' className='mb-2 text-sm text-destructive'>
          {t(errorKey(action.error))}
        </p>
      ) : records.isError ? (
        <p role='alert' className='mb-2 text-sm text-destructive'>
          {t('records.loadFailed')}
        </p>
      ) : null}
      <div className='overflow-x-auto'>
        <div role='grid' className='grid min-w-[42rem] grid-cols-7 gap-px'>
          <div role='row' className='contents'>
            {weekdays.map((weekday) => (
              <div
                key={weekday}
                role='columnheader'
                className='px-1 pb-1 text-xs font-medium text-muted-foreground'
              >
                {weekday}
              </div>
            ))}
          </div>
          {Array.from({ length: days.length / 7 }, (_, week) => (
            <div key={week} role='row' className='contents'>
              {days.slice(week * 7, week * 7 + 7).map((day) => (
                <Day
                  key={day}
                  {...props}
                  field={field}
                  day={day}
                  today={day === today}
                  outside={!inMonth(day)}
                  records={byDay.get(day) ?? []}
                  labels={records.data?.labels}
                  dragged={dragged}
                  over={over === day}
                  movable={movable}
                  mayAdd={mayAdd}
                  onAdd={setAdding}
                  onDrag={setDragged}
                  onOver={setOver}
                  onMove={move}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
      {total > shown ? (
        <p className='mt-2 text-xs text-muted-foreground'>
          {t('calendar.more', { count: total - shown })}
        </p>
      ) : null}
      {adding ? (
        <RecordDialog
          table={props.table}
          initial={{ [field.name]: valueOnDay(field, adding) }}
          onClose={() => setAdding(undefined)}
        />
      ) : null}
    </BlockCard>
  );
}

function Day(props: {
  readonly block: PageBlock;
  readonly table: DataTableView;
  readonly field: FieldView;
  readonly day: string;
  readonly today: boolean;
  readonly outside: boolean;
  readonly records: readonly BuilderRecord[];
  readonly labels?: RecordLabels;
  readonly selectable: boolean;
  readonly selected?: number;
  readonly onSelect: (id: number) => void;
  readonly onOpen?: (id: number) => void;
  readonly dragged: BuilderRecord | undefined;
  readonly over: boolean;
  readonly movable: (record: BuilderRecord) => boolean;
  readonly mayAdd: boolean;
  readonly onAdd: (day: string) => void;
  readonly onDrag: (record: BuilderRecord | undefined) => void;
  readonly onOver: (day: string | undefined) => void;
  readonly onMove: (record: BuilderRecord, day: string) => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const { day, dragged, field } = props;
  const accepts =
    dragged !== undefined && dayOf(field, dragged[field.name]) !== day;
  return (
    <div
      role='gridcell'
      aria-label={day}
      className={`group flex min-h-24 flex-col gap-1 rounded-md border p-1 ${
        props.outside ? 'bg-muted/40 text-muted-foreground' : 'bg-card'
      }${props.over && accepts ? ' outline-2 outline-primary outline-dashed' : ''}`}
      onDragOver={(event: DragEvent<HTMLElement>) => {
        if (!accepts) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
        props.onOver(day);
      }}
      onDragLeave={() => props.onOver(undefined)}
      onDrop={(event: DragEvent<HTMLElement>) => {
        event.preventDefault();
        props.onOver(undefined);
        if (accepts) props.onMove(dragged, day);
        props.onDrag(undefined);
      }}
    >
      <div className='flex items-center justify-between'>
        <span
          className={`flex size-6 items-center justify-center rounded-full text-xs ${
            props.today
              ? 'bg-primary font-semibold text-primary-foreground'
              : ''
          }`}
        >
          {Number(day.slice(8, 10))}
        </span>
        {props.mayAdd ? (
          <Button
            size='icon-xs'
            variant='ghost'
            className='opacity-0 group-hover:opacity-100 focus-visible:opacity-100'
            aria-label={t('calendar.add', { day })}
            onClick={() => props.onAdd(day)}
          >
            <Plus />
          </Button>
        ) : null}
      </div>
      <ol className='grid gap-0.5'>
        {props.records.map((record) => (
          <Entry key={record.id} {...props} record={record} />
        ))}
      </ol>
    </div>
  );
}

function Entry(props: {
  readonly block: PageBlock;
  readonly table: DataTableView;
  readonly field: FieldView;
  readonly record: BuilderRecord;
  readonly labels?: RecordLabels;
  readonly selectable: boolean;
  readonly selected?: number;
  readonly onSelect: (id: number) => void;
  readonly onOpen?: (id: number) => void;
  readonly movable: (record: BuilderRecord) => boolean;
  readonly onDrag: (record: BuilderRecord | undefined) => void;
  readonly onOver: (day: string | undefined) => void;
}): ReactElement {
  const format = useBlockFormat(props.block);
  const { record, field } = props;
  const [first] = shownFields(props.table, props.block).filter(
    (item) => item.name !== field.name,
  );
  const activate =
    props.onOpen ?? (props.selectable ? props.onSelect : undefined);
  const selected = props.onOpen === undefined && props.selected === record.id;
  const movable = props.movable(record);
  const time =
    field.kind === 'datetime' ? timeOf(record[field.name]) : undefined;
  return (
    <li
      draggable={movable}
      aria-selected={props.selectable && !props.onOpen ? selected : undefined}
      tabIndex={activate ? 0 : undefined}
      className={`truncate rounded-sm bg-primary/10 px-1 py-0.5 text-xs text-foreground ${
        selected ? 'ring-2 ring-primary' : ''
      }${activate ? ' cursor-pointer hover:bg-primary/20' : ''}${
        movable ? ' active:cursor-grabbing' : ''
      }`}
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
      onDragStart={(event: DragEvent<HTMLLIElement>) => {
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', String(record.id));
        props.onDrag(record);
      }}
      onDragEnd={() => {
        props.onDrag(undefined);
        props.onOver(undefined);
      }}
    >
      {time ? <span className='mr-1 text-muted-foreground'>{time}</span> : null}
      {first
        ? format(first, record[first.name], props.labels)
        : `#${record.id}`}
    </li>
  );
}
