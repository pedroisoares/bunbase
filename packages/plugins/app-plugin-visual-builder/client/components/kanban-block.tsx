import { useTranslation } from '@nocobase/i18n/client';
import { Search } from 'lucide-react';
import {
  useState,
  type DragEvent,
  type ReactElement,
  type ReactNode,
} from 'react';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import {
  mayChange,
  type BuilderRecord,
  type DataTableView,
  type RecordLabels,
} from '../../shared/data.js';
import type { PageBlock } from '../../shared/pages.js';
import type { FieldView } from '../../shared/tables.js';
import { useRecordAction, useRecords } from '../api.js';
import {
  columnQuery,
  kanbanColumns,
  moveTargets,
  type KanbanColumn,
} from '../lib/kanban.js';
import { errorKey } from '../lib/names.js';
import { badgeClasses, valueColor } from '../lib/page-grid.js';
import {
  shownFields,
  useBlockFormat,
  useFieldTitle,
} from '../lib/block-format.js';
import { BlockCard } from './page-blocks.js';
import { CONTROL_CLASS } from './record-dialog.js';
import { Input } from './ui/input.js';

/** The card being dragged: its record and the column it left. */
interface Dragged {
  readonly record: BuilderRecord;
  readonly from: KanbanColumn;
}

/**
 * The page table's records as cards in a column per choice of the block's choice field (`groupBy`), and a column of
 * the records without one when there are any. A person who may change a record moves its card by dragging it onto
 * another column, or with the card's own «Move to» list, to the choices the field's states allow; the change goes
 * through the records API, so the server checks the states and grants again and the table's rules run.
 */
export function KanbanBlock(props: {
  readonly table: DataTableView;
  readonly block: PageBlock;
  readonly selectable: boolean;
  readonly selected?: number;
  readonly onSelect: (id: number) => void;
  /** Opens a record when its card is clicked, in place of selecting it. */
  readonly onOpen?: (id: number) => void;
  /** While the page is edited: cards are not moved. */
  readonly preview?: boolean;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const [search, setSearch] = useState('');
  const [dragged, setDragged] = useState<Dragged>();
  const [over, setOver] = useState<KanbanColumn>();
  const action = useRecordAction(props.table.name);
  const group = props.table.fields.find(
    (field) => field.name === props.block.groupBy && field.kind === 'choice',
  );
  if (!group)
    return (
      <BlockCard title={props.block.title}>
        <p className='text-sm text-muted-foreground'>{t('kanban.noField')}</p>
      </BlockCard>
    );
  const movable = (record: BuilderRecord) =>
    !props.preview &&
    !group.readOnly &&
    mayChange(props.table.permissions, 'update', record);
  const move = (record: BuilderRecord, to: string) => {
    if (
      !movable(record) ||
      !moveTargets(group, record[group.name]).includes(to)
    )
      return;
    action.mutate({
      type: 'update',
      id: record.id,
      values: { [group.name]: to },
    });
  };
  return (
    <BlockCard
      title={props.block.title}
      action={
        <div className='relative w-56'>
          <Search
            aria-hidden
            className='pointer-events-none absolute top-1/2 left-2 size-4 -translate-y-1/2 text-muted-foreground'
          />
          <Input
            type='search'
            className='pl-8'
            aria-label={t('records.search')}
            placeholder={t('records.searchPlaceholder')}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
      }
    >
      {action.isError ? (
        <p role='alert' className='mb-2 text-sm text-destructive'>
          {t(errorKey(action.error))}
        </p>
      ) : null}
      <div className='flex gap-3 overflow-x-auto pb-2'>
        {kanbanColumns(group).map((column) => (
          <Column
            key={column ?? ''}
            {...props}
            group={group}
            column={column}
            search={search}
            dragged={dragged}
            over={over === column}
            movable={movable}
            onDrag={setDragged}
            onOver={setOver}
            onMove={move}
          />
        ))}
      </div>
    </BlockCard>
  );
}

function Column(props: {
  readonly table: DataTableView;
  readonly block: PageBlock;
  readonly group: FieldView;
  readonly column: KanbanColumn;
  readonly search: string;
  readonly selectable: boolean;
  readonly selected?: number;
  readonly onSelect: (id: number) => void;
  readonly onOpen?: (id: number) => void;
  readonly dragged: Dragged | undefined;
  readonly over: boolean;
  readonly movable: (record: BuilderRecord) => boolean;
  readonly onDrag: (dragged: Dragged | undefined) => void;
  readonly onOver: (column: KanbanColumn | undefined) => void;
  readonly onMove: (record: BuilderRecord, to: string) => void;
}): ReactElement | null {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const { group, column, dragged } = props;
  const records = useRecords(
    props.table.name,
    1,
    true,
    columnQuery(group.name, column, props.block.filter ?? [], props.search),
  );
  const total = records.data?.total ?? 0;
  // The column of records without a choice shows only while it holds some.
  if (column === null && total === 0) return null;
  const accepts =
    dragged !== undefined &&
    column !== null &&
    dragged.from !== column &&
    moveTargets(group, dragged.record[group.name]).includes(column);
  const color =
    column === null ? undefined : valueColor(props.block, group.name, column);
  const shown = records.data?.records ?? [];
  return (
    <section
      aria-label={column ?? t('kanban.noValue')}
      className={`flex w-64 shrink-0 flex-col gap-2 rounded-lg bg-muted/40 p-2 ${
        props.over && accepts ? 'outline-2 outline-primary outline-dashed' : ''
      }${dragged !== undefined && !accepts && dragged.from !== column ? ' opacity-60' : ''}`}
      onDragOver={(event: DragEvent<HTMLElement>) => {
        if (!accepts) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
        props.onOver(column);
      }}
      onDragLeave={() => props.onOver(undefined)}
      onDrop={(event: DragEvent<HTMLElement>) => {
        event.preventDefault();
        props.onOver(undefined);
        if (accepts && column !== null) props.onMove(dragged.record, column);
        props.onDrag(undefined);
      }}
    >
      <header className='flex items-center justify-between gap-2 px-1'>
        <span className='flex min-w-0 items-center gap-1.5 text-sm font-medium'>
          {color ? (
            <span
              aria-hidden
              className={`size-2 shrink-0 rounded-full ${badgeClasses(color).dot}`}
            />
          ) : null}
          <span className='truncate'>{column ?? t('kanban.noValue')}</span>
        </span>
        <span className='text-xs text-muted-foreground'>
          {records.isSuccess ? total : ''}
        </span>
      </header>
      {records.isError ? (
        <p role='alert' className='px-1 text-xs text-destructive'>
          {t('records.loadFailed')}
        </p>
      ) : records.isPending ? (
        <p role='status' className='px-1 text-xs text-muted-foreground'>
          {t('page.loading')}
        </p>
      ) : (
        <ol className='grid gap-2'>
          {shown.map((record) => (
            <Card
              key={record.id}
              {...props}
              record={record}
              labels={records.data.labels}
            />
          ))}
        </ol>
      )}
      {total > shown.length ? (
        <p className='px-1 text-xs text-muted-foreground'>
          {t('kanban.more', { count: total - shown.length })}
        </p>
      ) : null}
    </section>
  );
}

function Card(props: {
  readonly table: DataTableView;
  readonly block: PageBlock;
  readonly group: FieldView;
  readonly column: KanbanColumn;
  readonly record: BuilderRecord;
  readonly labels?: RecordLabels;
  readonly selectable: boolean;
  readonly selected?: number;
  readonly onSelect: (id: number) => void;
  readonly onOpen?: (id: number) => void;
  readonly movable: (record: BuilderRecord) => boolean;
  readonly onDrag: (dragged: Dragged | undefined) => void;
  readonly onOver: (column: KanbanColumn | undefined) => void;
  readonly onMove: (record: BuilderRecord, to: string) => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const format = useBlockFormat(props.block);
  const title = useFieldTitle();
  const { record, group } = props;
  const fields = shownFields(props.table, props.block).filter(
    (field) => field.name !== group.name,
  );
  const [first, ...rest] = fields;
  const activate =
    props.onOpen ?? (props.selectable ? props.onSelect : undefined);
  const selected = props.onOpen === undefined && props.selected === record.id;
  const movable = props.movable(record);
  const targets = movable ? moveTargets(group, record[group.name]) : [];
  const value = (field: FieldView): ReactNode =>
    format(field, record[field.name], props.labels);
  return (
    <li
      draggable={targets.length > 0}
      aria-selected={props.selectable && !props.onOpen ? selected : undefined}
      tabIndex={activate ? 0 : undefined}
      className={`grid gap-1 rounded-md border bg-card p-2 text-sm shadow-xs ${
        selected ? 'border-primary ring-2 ring-primary/30' : ''
      }${activate ? ' cursor-pointer hover:bg-muted/50' : ''}${
        targets.length ? ' active:cursor-grabbing' : ''
      }`}
      onClick={activate ? () => activate(record.id) : undefined}
      onKeyDown={
        activate
          ? (event) => {
              if (event.target !== event.currentTarget) return;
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
        props.onDrag({ record, from: props.column });
      }}
      onDragEnd={() => {
        props.onDrag(undefined);
        props.onOver(undefined);
      }}
    >
      <span className='font-medium break-words'>
        {first ? value(first) : `#${String(record.id)}`}
      </span>
      {rest.map((field) => (
        <span key={field.name} className='text-xs text-muted-foreground'>
          {title(field)}: {value(field)}
        </span>
      ))}
      {targets.length ? (
        <select
          aria-label={t('kanban.moveTo', { id: record.id })}
          className={`mt-1 h-7 text-xs ${CONTROL_CLASS}`}
          value=''
          onClick={(event) => event.stopPropagation()}
          onKeyDown={(event) => event.stopPropagation()}
          onChange={(event) => props.onMove(record, event.target.value)}
        >
          <option value='' disabled>
            {t('kanban.moveToPlaceholder')}
          </option>
          {targets.map((target) => (
            <option key={target} value={target}>
              {target}
            </option>
          ))}
        </select>
      ) : null}
    </li>
  );
}
