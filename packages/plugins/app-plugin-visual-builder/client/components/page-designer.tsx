import { useTranslation } from '@nocobase/i18n/client';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  GripVertical,
  PencilRuler,
  Plus,
  Settings2,
  X,
} from 'lucide-react';
import { useState, type ReactElement } from 'react';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import {
  BLOCK_KINDS,
  MAX_BLOCKS,
  MAX_TAB_LENGTH,
  MAX_TABS,
  OPEN_PAGES_PATH,
  pageTabs,
  recordPagePath,
  type BlockKind,
  type ChartType,
  type OpenPageView,
  type PageBlock,
} from '../../shared/pages.js';
import type { TableView } from '../../shared/tables.js';
import {
  usePageAction,
  usePages,
  useTable,
  useTableViews,
  useTables,
} from '../api.js';
import { errorKey } from '../lib/names.js';
import { DevicePreviewButton } from './device-preview.js';
import { movedTo } from '../lib/page-grid.js';
import {
  blockProblems,
  blockTable,
  dateFields,
  groupFields,
  incomingLinks,
  moved,
  movedTab,
  newBlock,
  newChart,
  newRelatedBlock,
  type IncomingLink,
} from '../lib/page-draft.js';
import { BlockSettings } from './block-settings.js';
import { ChartTypePicker } from './chart-type-picker.js';
import { useExternalTables } from '../external-api.js';
import { newExternalBlock } from '../lib/external.js';
import { PageBlocks } from './page-layout.js';
import { Badge } from './ui/badge.js';
import { Button } from './ui/button.js';
import { Input } from './ui/input.js';

interface Item {
  readonly id: number;
  readonly block: PageBlock;
}

/** Where a block can be added: a button that opens the four kinds, between two blocks or at either end. */
function InsertPoint(props: {
  readonly open: boolean;
  readonly full: boolean;
  readonly links: readonly IncomingLink[];
  /** Whether the builder reads an external table an external block may list. */
  readonly external: boolean;
  /** Whether the table has a choice field a kanban block may group by. */
  readonly groupable: boolean;
  /** Whether the table has a date field a calendar block may place its records by. */
  readonly datable: boolean;
  readonly table: TableView;
  readonly onOpen: (open: boolean) => void;
  /** Adds a block of `kind`; a chart block comes with the kind of chart the person picked. */
  readonly onAdd: (kind: BlockKind, chart?: ChartType) => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const [charting, setCharting] = useState(false);
  if (!props.open)
    return (
      <div className='flex justify-center'>
        <Button
          size='xs'
          variant='ghost'
          className='text-muted-foreground'
          disabled={props.full}
          title={props.full ? t('designer.full') : undefined}
          onClick={() => {
            setCharting(false);
            props.onOpen(true);
          }}
        >
          <Plus data-icon='inline-start' />
          {t('designer.addHere')}
        </Button>
      </div>
    );
  if (charting)
    return (
      <div className='flex flex-wrap items-center justify-center gap-2 rounded-lg border border-dashed p-2'>
        <ChartTypePicker
          table={props.table}
          onPick={(type) => props.onAdd('chart', type)}
          onBack={() => setCharting(false)}
        />
        <Button
          size='icon-sm'
          variant='ghost'
          aria-label={t('actions.cancel')}
          onClick={() => props.onOpen(false)}
        >
          <X />
        </Button>
      </div>
    );
  return (
    <div
      role='group'
      aria-label={t('designer.chooseKind')}
      className='flex flex-wrap items-center justify-center gap-2 rounded-lg border border-dashed p-2'
    >
      {BLOCK_KINDS.map((kind) => (
        <Button
          key={kind}
          size='sm'
          variant='outline'
          disabled={
            (kind === 'external' && !props.external) ||
            (kind === 'related' && props.links.length === 0) ||
            (kind === 'kanban' && !props.groupable) ||
            (kind === 'calendar' && !props.datable)
          }
          title={
            kind === 'external' && !props.external
              ? t('external.block.noTables')
              : kind === 'related' && props.links.length === 0
                ? t('blocks.noLinks')
                : kind === 'kanban' && !props.groupable
                  ? t('blocks.noChoiceField')
                  : kind === 'calendar' && !props.datable
                    ? t('blocks.noDateField')
                    : t(`blocks.hints.${kind}`)
          }
          onClick={() =>
            kind === 'chart' ? setCharting(true) : props.onAdd(kind)
          }
        >
          <Plus data-icon='inline-start' />
          {t(`blocks.kinds.${kind}`)}
        </Button>
      ))}
      <Button
        size='icon-sm'
        variant='ghost'
        aria-label={t('actions.cancel')}
        onClick={() => props.onOpen(false)}
      >
        <X />
      </Button>
    </div>
  );
}

/**
 * The frame around a block while its page is edited: it selects the block for the settings panel, shows its kind,
 * and has buttons that open its settings, move it and remove it, and a handle that drags it onto another block's place.
 */
function BlockFrame(props: {
  readonly index: number;
  readonly count: number;
  readonly block: PageBlock;
  readonly selected: boolean;
  readonly invalid: boolean;
  readonly onSelect: () => void;
  readonly onMove: (by: -1 | 1) => void;
  readonly onRemove: () => void;
  /** Whether another block is being dragged over the page, so this one is a place it can land. */
  readonly dropTarget: boolean;
  readonly onDragStart: () => void;
  readonly onDragEnd: () => void;
  readonly onDrop: () => void;
  readonly children: ReactElement;
}): ReactElement {
  const [over, setOver] = useState(false);
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const kind = t(`blocks.kinds.${props.block.kind}`);
  const outline = props.invalid
    ? 'outline-destructive'
    : props.selected
      ? 'outline-primary'
      : 'outline-border hover:outline-primary/50';
  return (
    <div
      role='group'
      aria-label={t('blocks.label', { index: props.index + 1, kind })}
      aria-current={props.selected ? 'true' : undefined}
      className={`flex h-full flex-col rounded-lg outline-2 outline-offset-4 outline-dashed ${over ? 'bg-primary/5 outline-primary' : outline}`}
      onClick={props.onSelect}
      onDragOver={(event) => {
        if (!props.dropTarget) return;
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setOver(false);
        props.onDrop();
      }}
    >
      <div className='mb-2 flex flex-wrap items-center justify-between gap-2'>
        <div className='flex items-center gap-2'>
          <span
            role='button'
            tabIndex={-1}
            draggable
            aria-label={t('designer.drag', { kind })}
            title={t('designer.drag', { kind })}
            className='cursor-grab rounded p-0.5 text-muted-foreground hover:bg-hover active:cursor-grabbing'
            onDragStart={(event) => {
              event.dataTransfer.effectAllowed = 'move';
              event.dataTransfer.setData('text/plain', String(props.index));
              props.onDragStart();
            }}
            onDragEnd={props.onDragEnd}
          >
            <GripVertical aria-hidden className='size-4' />
          </span>
          <Badge variant={props.selected ? 'default' : 'secondary'}>
            {kind}
          </Badge>
          {props.invalid ? (
            <span className='text-xs text-destructive'>
              {t('designer.blockInvalid')}
            </span>
          ) : null}
        </div>
        <div className='flex gap-1'>
          <Button
            size='xs'
            variant={props.selected ? 'secondary' : 'ghost'}
            aria-label={t('designer.configure', { kind })}
            onClick={(event) => {
              event.stopPropagation();
              props.onSelect();
            }}
          >
            <Settings2 data-icon='inline-start' />
            {t('designer.configureShort')}
          </Button>
          <Button
            size='icon-xs'
            variant='ghost'
            disabled={props.index === 0}
            aria-label={t('blocks.moveUp', { kind })}
            onClick={(event) => {
              event.stopPropagation();
              props.onMove(-1);
            }}
          >
            <ArrowUp />
          </Button>
          <Button
            size='icon-xs'
            variant='ghost'
            disabled={props.index === props.count - 1}
            aria-label={t('blocks.moveDown', { kind })}
            onClick={(event) => {
              event.stopPropagation();
              props.onMove(1);
            }}
          >
            <ArrowDown />
          </Button>
          <Button
            size='icon-xs'
            variant='ghost'
            disabled={props.count === 1}
            aria-label={t('blocks.remove', { kind })}
            onClick={(event) => {
              event.stopPropagation();
              props.onRemove();
            }}
          >
            <X />
          </Button>
        </div>
      </div>
      <div className='min-h-0 flex-1'>{props.children}</div>
    </div>
  );
}

function Designer(props: {
  readonly view: OpenPageView;
  readonly table: TableView;
  readonly record?: number;
  readonly onClose: () => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const { view, table } = props;
  const { page } = view;
  const action = usePageAction();
  const summaries = useTables();
  const others = useTableViews(
    (summaries.data ?? []).map((summary) => summary.name),
  );
  const links = incomingLinks(table.name, others);
  const externalTables = useExternalTables();
  const [firstExternal] = externalTables.data ?? [];
  const [title, setTitle] = useState(page.title);
  const [description, setDescription] = useState(page.description ?? '');
  const [wide, setWide] = useState(page.wide === true);
  const pages = usePages();
  const sameTable = (pages.data ?? [])
    .filter((other) => other.table === table.name)
    .map((other) => ({ name: other.name, title: other.title }));
  const [items, setItems] = useState<Item[]>(() =>
    page.blocks.map((block, id) => ({ id, block })),
  );
  const [nextId, setNextId] = useState(page.blocks.length);
  const [selectedId, setSelectedId] = useState<number>();
  const [insertAt, setInsertAt] = useState<string>();
  const [dragging, setDragging] = useState<number>();
  const blocks = items.map((item) => item.block);
  const problems = blockProblems(table, blocks);
  const ready =
    title.trim() !== '' &&
    problems.length === 0 &&
    blocks.every((block) => block.tab === undefined || block.tab.trim() !== '');
  const selected = items.find((item) => item.id === selectedId);

  const tabs = pageTabs(blocks);
  const [tab, setTab] = useState<string | undefined>(tabs[0]);

  /** Adds a block of `kind` at `at`, on `onTab` when it is added under a tab. */
  const add = (
    at: number,
    kind: BlockKind,
    onTab?: string,
    chart?: ChartType,
  ) => {
    const [link] = links;
    const made =
      kind === 'external' && firstExternal
        ? newExternalBlock(firstExternal)
        : kind === 'related' && link
          ? newRelatedBlock(link)
          : kind === 'chart' && chart
            ? newChart(table, chart)
            : newBlock(kind, table);
    const block = onTab === undefined ? made : { ...made, tab: onTab };
    setItems([
      ...items.slice(0, at),
      { id: nextId, block },
      ...items.slice(at),
    ]);
    setSelectedId(nextId);
    setNextId(nextId + 1);
    setInsertAt(undefined);
  };

  const insertPoint = (at: number, onTab?: string) => {
    const key = `${String(at)}:${onTab ?? ''}`;
    return (
      <InsertPoint
        open={insertAt === key}
        full={items.length >= MAX_BLOCKS}
        links={links}
        external={firstExternal !== undefined}
        groupable={groupFields(table).length > 0}
        datable={dateFields(table).length > 0}
        table={table}
        onOpen={(open) => setInsertAt(open ? key : undefined)}
        onAdd={(kind, chart) => add(at, kind, onTab, chart)}
      />
    );
  };

  /** Renames the tab shown, and moves its blocks with it. */
  const renameTab = (title: string) => {
    if (tab === undefined) return;
    setItems(
      items.map((item) =>
        item.block.tab === tab
          ? { id: item.id, block: { ...item.block, tab: title } }
          : item,
      ),
    );
    setTab(title);
  };

  /** Moves tab `from` to where tab `to` is, with its blocks. */
  const moveTab = (from: string, to: string) =>
    setItems(movedTab(items, (item) => item.block.tab, from, to));
  const tabAt = tab === undefined ? -1 : tabs.indexOf(tab);

  const newTab = () => {
    let number = tabs.length + 1;
    while (tabs.includes(t('tabs.newName', { number }))) number += 1;
    setTab(t('tabs.newName', { number }));
  };

  return (
    <section className='w-full space-y-4 p-4 sm:p-6 md:p-8'>
      <div className='sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card px-3 py-2 text-card-foreground shadow-sm'>
        <div className='flex min-w-0 items-center gap-2'>
          <PencilRuler aria-hidden className='size-4 text-primary' />
          <span className='text-sm font-medium'>{t('designer.editing')}</span>
          <span className='hidden text-xs text-muted-foreground sm:inline'>
            {t('designer.hint')}
          </span>
        </div>
        <div className='flex flex-wrap items-center gap-2'>
          <label className='flex items-center gap-2 text-sm'>
            <input
              type='checkbox'
              className='size-4'
              checked={wide}
              onChange={(event) => setWide(event.target.checked)}
            />
            {t('designer.wide')}
          </label>
          {action.isError ? (
            <p role='alert' className='text-sm text-destructive'>
              {t(errorKey(action.error))}
            </p>
          ) : null}
          <DevicePreviewButton
            path={
              props.record !== undefined
                ? recordPagePath(page.name, props.record)
                : `${OPEN_PAGES_PATH}/${encodeURIComponent(page.name)}`
            }
            unsaved={
              title !== page.title ||
              description !== (page.description ?? '') ||
              wide !== (page.wide === true) ||
              JSON.stringify(blocks) !== JSON.stringify(page.blocks)
            }
          />
          <Button variant='outline' size='sm' onClick={props.onClose}>
            {t('actions.cancel')}
          </Button>
          <Button
            size='sm'
            disabled={!ready || action.isPending}
            onClick={() =>
              action.mutate(
                {
                  type: 'update',
                  name: page.name,
                  patch: {
                    title: title.trim(),
                    description: description.trim() || null,
                    blocks,
                    ...(wide === (page.wide === true) ? {} : { wide }),
                  },
                },
                { onSuccess: props.onClose },
              )
            }
          >
            {t('actions.save')}
          </Button>
        </div>
      </div>

      <div className='grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start'>
        <div className={`min-w-0 space-y-4 ${wide ? '' : 'max-w-5xl'}`}>
          <header>
            <Input
              aria-label={t('pages.pageTitle')}
              value={title}
              maxLength={100}
              className='h-auto py-1 font-heading text-2xl font-semibold tracking-[-0.035em] md:text-2xl'
              onChange={(event) => setTitle(event.target.value)}
            />
            <Input
              aria-label={t('tables.description')}
              placeholder={t('designer.descriptionPlaceholder')}
              value={description}
              maxLength={500}
              className='mt-2 text-sm text-muted-foreground'
              onChange={(event) => setDescription(event.target.value)}
            />
          </header>
          {insertPoint(0)}
          <PageBlocks
            view={view}
            blocks={blocks}
            keys={items.map((item) => item.id)}
            preview
            {...(props.record !== undefined ? { record: props.record } : {})}
            {...(tab !== undefined ? { tab } : {})}
            onTab={setTab}
            onMoveTab={moveTab}
            tabsEnd={
              <div className='ml-auto flex items-center gap-1 pb-1'>
                {tab !== undefined && tabAt >= 0 && tabs.length > 1 ? (
                  <>
                    <Button
                      size='icon-xs'
                      variant='ghost'
                      aria-label={t('tabs.moveLeft')}
                      title={t('tabs.moveLeft')}
                      disabled={tabAt === 0}
                      onClick={() => moveTab(tab, tabs[tabAt - 1] ?? tab)}
                    >
                      <ArrowLeft />
                    </Button>
                    <Button
                      size='icon-xs'
                      variant='ghost'
                      aria-label={t('tabs.moveRight')}
                      title={t('tabs.moveRight')}
                      disabled={tabAt === tabs.length - 1}
                      onClick={() => moveTab(tab, tabs[tabAt + 1] ?? tab)}
                    >
                      <ArrowRight />
                    </Button>
                  </>
                ) : null}
                {tab !== undefined ? (
                  <Input
                    aria-label={t('tabs.rename')}
                    title={t('tabs.rename')}
                    value={tab}
                    maxLength={MAX_TAB_LENGTH}
                    className='h-7 w-40 text-xs'
                    onChange={(event) => renameTab(event.target.value)}
                  />
                ) : null}
                <Button
                  size='xs'
                  variant='ghost'
                  disabled={tabs.length >= MAX_TABS}
                  onClick={newTab}
                >
                  <Plus data-icon='inline-start' />
                  {t('tabs.add')}
                </Button>
              </div>
            }
            emptyTab={
              <div className='rounded-lg border border-dashed p-4'>
                <p className='mb-2 text-center text-sm text-muted-foreground'>
                  {t('tabs.empty')}
                </p>
                {insertPoint(items.length, tab)}
              </div>
            }
            wrap={(index, element) => {
              const item = items[index];
              if (!item) return element;
              return (
                <div className='flex h-full flex-col gap-4'>
                  <BlockFrame
                    index={index}
                    count={items.length}
                    block={item.block}
                    selected={item.id === selectedId}
                    invalid={problems.includes(index)}
                    onSelect={() => setSelectedId(item.id)}
                    onMove={(by) => setItems(moved(items, index, by))}
                    onRemove={() => {
                      setItems(items.filter((other) => other.id !== item.id));
                      if (selectedId === item.id) setSelectedId(undefined);
                    }}
                    dropTarget={dragging !== undefined && dragging !== item.id}
                    onDragStart={() => setDragging(item.id)}
                    onDragEnd={() => setDragging(undefined)}
                    onDrop={() => {
                      const from = items.findIndex(
                        (other) => other.id === dragging,
                      );
                      setDragging(undefined);
                      if (from >= 0) setItems(movedTo(items, from, index));
                    }}
                  >
                    {element}
                  </BlockFrame>
                  {insertPoint(index + 1, item.block.tab)}
                </div>
              );
            }}
          />
        </div>

        <aside
          aria-label={t('designer.settings')}
          className='rounded-lg border bg-card p-4 text-card-foreground lg:sticky lg:top-16'
        >
          {selected ? (
            <>
              <h2 className='mb-3 text-base font-semibold'>
                {t('designer.settingsOf', {
                  kind: t(`blocks.kinds.${selected.block.kind}`),
                })}
              </h2>
              <BlockSettings
                key={selected.id}
                {...(() => {
                  const shown = blockTable(selected.block, table, others);
                  return shown ? { table: shown } : {};
                })()}
                links={links}
                tabs={tabs}
                pages={sameTable}
                block={selected.block}
                invalid={problems.includes(items.indexOf(selected))}
                onChange={(block) =>
                  setItems(
                    items.map((other) =>
                      other.id === selected.id
                        ? { id: other.id, block }
                        : other,
                    ),
                  )
                }
              />
            </>
          ) : (
            <p className='text-sm text-muted-foreground'>
              {t('designer.pickBlock')}
            </p>
          )}
        </aside>
      </div>
    </section>
  );
}

/**
 * A builder page in its editing mode, for the people who hold «Visual builder · Use»: the page as its people see it,
 * with its own records, where the title, the description and each block are changed in place and the result is what
 * they will see once it is saved.
 */
export function PageDesigner(props: {
  readonly view: OpenPageView;
  /** The record the page is opened on, which the editing mode keeps showing. */
  readonly record?: number;
  readonly onClose: () => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const table = useTable(props.view.page.table);
  if (table.isError)
    return (
      <p role='alert' className='p-4 text-sm text-destructive sm:p-6 md:p-8'>
        {t('pages.tableMissing')}
      </p>
    );
  if (table.isPending)
    return (
      <p
        role='status'
        className='p-4 text-sm text-muted-foreground sm:p-6 md:p-8'
      >
        {t('page.loading')}
      </p>
    );
  return (
    <Designer
      view={props.view}
      table={table.data}
      {...(props.record !== undefined ? { record: props.record } : {})}
      onClose={props.onClose}
    />
  );
}
