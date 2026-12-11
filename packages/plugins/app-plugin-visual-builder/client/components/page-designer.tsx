import { useTranslation } from '@nocobase/i18n/client';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ClipboardPaste,
  GripVertical,
  PanelRightOpen,
  PencilRuler,
  Plus,
  Redo2,
  Settings2,
  Undo2,
  X,
} from 'lucide-react';
import { useEffect, useState, type ReactElement } from 'react';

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
import {
  canRedo,
  canUndo,
  changed,
  redone,
  startHistory,
  undone,
  type UndoHistory,
} from '../lib/undo-history.js';
import { blockSections } from '../lib/inspector.js';
import { BlockSettings } from './block-settings.js';
import { ObjectInspector, type InspectorSection } from './object-inspector.js';
import { ComponentPalette } from './component-palette.js';
import { ComponentEvents } from './component-events.js';
import type { PaletteItem } from '../lib/palette.js';
import {
  pastedBlocks,
  readClipboard,
  writeClipboard,
} from '../lib/clipboard.js';
import { MultiBlockSettings } from './multi-block-settings.js';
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

/** What the editing mode changes and can undo: the page's title, description, width and blocks. */
interface Draft {
  readonly title: string;
  readonly description: string;
  readonly wide: boolean;
  readonly items: readonly Item[];
}

/** Whether a key pressed in `target` belongs to what is typed or chosen there, rather than to the editor. */
function typing(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) ||
    target.closest('[role="dialog"]') !== null
  );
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
  /** Whether a component of the palette is being dragged over the page, so this is a place it can land. */
  readonly carrying: boolean;
  /** Adds the component dragged from the palette here. */
  readonly onDrop: () => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const [charting, setCharting] = useState(false);
  const [over, setOver] = useState(false);
  if (props.carrying)
    return (
      <div
        className={`flex justify-center rounded-lg border-2 border-dashed px-2 py-1.5 text-xs transition-colors ${over ? 'border-primary bg-primary/10 text-primary' : 'border-primary/40 text-muted-foreground'}`}
        onDragOver={(event) => {
          event.preventDefault();
          event.dataTransfer.dropEffect = 'copy';
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(event) => {
          event.preventDefault();
          event.stopPropagation();
          setOver(false);
          props.onDrop();
        }}
      >
        <Plus aria-hidden className='mr-1 size-3.5' />
        {t('inspector.palette.dropHere')}
      </div>
    );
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
  /** Selects the block; `additive` adds it to the selection or takes it out, as Ctrl+click and Shift+click do. */
  readonly onSelect: (additive: boolean) => void;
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
      onClick={(event) =>
        props.onSelect(event.ctrlKey || event.metaKey || event.shiftKey)
      }
      onDragOver={(event) => {
        if (!props.dropTarget) return;
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setOver(false);
        if (props.dropTarget) props.onDrop();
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
              props.onSelect(false);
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
  const [history, setHistory] = useState<UndoHistory<Draft>>(() =>
    startHistory({
      title: page.title,
      description: page.description ?? '',
      wide: page.wide === true,
      items: page.blocks.map((block, id) => ({ id, block })),
    }),
  );
  const { title, description, wide, items } = history.present;
  /** Changes the draft; changes of the same `key` in a row are undone together. */
  const change = (patch: Partial<Draft>, key?: string) =>
    setHistory((current) =>
      changed(current, { ...current.present, ...patch }, key),
    );
  const setTitle = (value: string) => change({ title: value }, 'title');
  const setDescription = (value: string) =>
    change({ description: value }, 'description');
  const setWide = (value: boolean) => change({ wide: value });
  const setItems = (value: readonly Item[], key?: string) =>
    change({ items: value }, key);
  const [inspecting, setInspecting] = useState(true);
  const pages = usePages();
  const sameTable = (pages.data ?? [])
    .filter((other) => other.table === table.name)
    .map((other) => ({ name: other.name, title: other.title }));
  const [nextId, setNextId] = useState(page.blocks.length);
  const [selection, setSelection] = useState<readonly number[]>([]);
  const setSelectedId = (id?: number) =>
    setSelection(id === undefined ? [] : [id]);
  const [notice, setNotice] = useState<string>();
  const [insertAt, setInsertAt] = useState<string>();
  const [dragging, setDragging] = useState<number>();
  /** The component of the palette being dragged over the page. */
  const [carrying, setCarrying] = useState<PaletteItem>();
  const blocks = items.map((item) => item.block);
  const problems = blockProblems(table, blocks);
  const ready =
    title.trim() !== '' &&
    problems.length === 0 &&
    blocks.every((block) => block.tab === undefined || block.tab.trim() !== '');
  // The blocks selected that the draft still holds: an undo may take one away.
  const live = selection.filter((id) => items.some((item) => item.id === id));
  const selectedId = live.length === 1 ? live[0] : undefined;
  const selected = items.find((item) => item.id === selectedId);
  const chosen = items.filter((item) => live.includes(item.id));
  const storage =
    typeof window === 'undefined' ? undefined : window.localStorage;
  const clip = readClipboard(storage);

  const tabs = pageTabs(blocks);
  const [tab, setTab] = useState<string | undefined>(tabs[0]);

  /** Selects block `id`, or the page, showing the tab the block sits on and bringing it into view. */
  const select = (id: number | undefined, additive = false) => {
    if (additive && id !== undefined) {
      setSelection(
        live.includes(id)
          ? live.filter((other) => other !== id)
          : [...live, id],
      );
      return;
    }
    setSelectedId(id);
    const block = items.find((item) => item.id === id)?.block;
    if (block?.tab !== undefined && block.tab !== tab) setTab(block.tab);
    if (id !== undefined)
      requestAnimationFrame(() =>
        document
          .getElementById(`vb-block-${String(id)}`)
          ?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' }),
      );
  };

  const moveBlock = (id: number, by: -1 | 1) => {
    const at = items.findIndex((item) => item.id === id);
    if (at < 0 || at + by < 0 || at + by >= items.length) return;
    setItems(moved([...items], at, by));
  };

  /** Removes the blocks `ids`, unless that would leave the page without a block. */
  const removeBlocks = (ids: readonly number[]) => {
    const left = items.filter((other) => !ids.includes(other.id));
    if (left.length === 0 || left.length === items.length) return;
    setItems(left);
    setSelection(live.filter((id) => !ids.includes(id)));
  };
  const removeBlock = (id: number) => removeBlocks([id]);

  /** Puts a copy of each of the blocks `ids` right after it, as many as the page has room for, and selects the copies. */
  const duplicateBlocks = (ids: readonly number[]) => {
    let room = MAX_BLOCKS - items.length;
    let id = nextId;
    const copies: number[] = [];
    const next = items.flatMap((item) => {
      if (!ids.includes(item.id) || room <= 0) return [item];
      room -= 1;
      copies.push(id);
      id += 1;
      return [item, { id: id - 1, block: item.block }];
    });
    if (copies.length === 0) return;
    setItems(next);
    setSelection(copies);
    setNextId(id);
  };

  /** Copies the selected blocks, in the page's order, for a paste on this page or another. */
  const copy = () => {
    if (chosen.length === 0) return;
    if (
      writeClipboard(
        storage,
        table.name,
        chosen.map((item) => item.block),
      )
    )
      setNotice(t('inspector.multi.copied', { count: chosen.length }));
  };

  /**
   * Pastes the copied blocks after the last block selected, or at the end of the tab shown, on that tab; blocks copied
   * from a page of another table are fitted to this one, and what does not fit is left behind and counted.
   */
  const paste = () => {
    if (!clip) return;
    const last = Math.max(-1, ...chosen.map((item) => items.indexOf(item)));
    const at = last >= 0 ? last + 1 : items.length;
    const onTab = last >= 0 ? items[last]?.block.tab : tab;
    const result = pastedBlocks(clip, table, onTab, MAX_BLOCKS - items.length);
    const landed = result.blocks.map((block, index) => ({
      id: nextId + index,
      block,
    }));
    if (landed.length) {
      setItems([...items.slice(0, at), ...landed, ...items.slice(at)]);
      setSelection(landed.map((item) => item.id));
      setNextId(nextId + landed.length);
    }
    setNotice(
      [
        landed.length
          ? t('inspector.multi.pasted', { count: landed.length })
          : '',
        result.adapted ? t('inspector.multi.adapted') : '',
        result.skipped
          ? t('inspector.multi.skipped', { count: result.skipped })
          : '',
      ]
        .filter(Boolean)
        .join(' '),
    );
  };

  /** Changes every selected block as `change` says, as one step to undo. */
  const changeChosen = (change: (block: PageBlock) => PageBlock) =>
    setItems(
      items.map((item) =>
        live.includes(item.id)
          ? { id: item.id, block: change(item.block) }
          : item,
      ),
      `blocks:${live.join(',')}`,
    );

  // The editor's keys, as an IDE has them, while focus is not in a field, a list or a dialog: undo and redo, remove,
  // duplicate and move the selected block, select the page, and show or hide the object inspector.
  const onKey = (event: KeyboardEvent) => {
    const mod = event.ctrlKey || event.metaKey;
    const key = event.key.toLowerCase();
    if (event.key === 'F11') {
      event.preventDefault();
      setInspecting(!inspecting);
      return;
    }
    if (typing(event.target)) return;
    if (mod && key === 'z' && !event.shiftKey) {
      event.preventDefault();
      setHistory(undone);
    } else if (mod && (key === 'y' || (key === 'z' && event.shiftKey))) {
      event.preventDefault();
      setHistory(redone);
    } else if (event.key === 'Escape') {
      setSelectedId(undefined);
      setNotice(undefined);
    } else if (mod && key === 'a') {
      event.preventDefault();
      setSelection(items.map((item) => item.id));
    } else if (mod && key === 'v') {
      event.preventDefault();
      paste();
    } else if (live.length === 0) return;
    else if (mod && key === 'c') {
      event.preventDefault();
      copy();
    } else if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      removeBlocks(live);
    } else if (mod && key === 'd') {
      event.preventDefault();
      duplicateBlocks(live);
    } else if (selectedId === undefined) return;
    else if (
      event.altKey &&
      (event.key === 'ArrowUp' || event.key === 'ArrowDown')
    ) {
      event.preventDefault();
      moveBlock(selectedId, event.key === 'ArrowUp' ? -1 : 1);
    }
  };
  // Listens again after every render, so the keys always act on the draft as it is now.
  useEffect(() => {
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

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
        carrying={carrying !== undefined && items.length < MAX_BLOCKS}
        onDrop={() => {
          if (carrying) add(at, carrying.kind, onTab, carrying.chart);
          setCarrying(undefined);
        }}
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

  /** The groups of the selected block's properties, each the part of its settings that falls in it. */
  const blockSectionsOf = (item: Item): InspectorSection[] => {
    const shown = blockTable(item.block, table, others);
    return blockSections(item.block, sameTable.length > 0).map((section) => ({
      id: section,
      title: t(`inspector.sections.${section}`),
      content: (
        <BlockSettings
          {...(shown ? { table: shown } : {})}
          links={links}
          tabs={tabs}
          pages={sameTable}
          block={item.block}
          invalid={problems.includes(items.indexOf(item))}
          section={section}
          onChange={(block) =>
            setItems(
              items.map((other) =>
                other.id === item.id ? { id: other.id, block } : other,
              ),
              `block:${String(item.id)}`,
            )
          }
        />
      ),
    }));
  };

  /** The page's own properties, shown while no block is selected. */
  const pageSections: InspectorSection[] = [
    {
      id: 'general',
      title: t('inspector.sections.general'),
      content: (
        <>
          <label className='grid gap-1 text-sm'>
            {t('pages.pageTitle')}
            <Input
              value={title}
              maxLength={100}
              onChange={(event) => setTitle(event.target.value)}
            />
          </label>
          <label className='grid gap-1 text-sm'>
            {t('tables.description')}
            <Input
              value={description}
              maxLength={500}
              placeholder={t('designer.descriptionPlaceholder')}
              onChange={(event) => setDescription(event.target.value)}
            />
          </label>
        </>
      ),
    },
    {
      id: 'layout',
      title: t('inspector.sections.layout'),
      content: (
        <>
          <label className='grid gap-1 text-sm'>
            {t('blocks.width')}
            <select
              className='h-8 w-full rounded-lg border border-input bg-transparent px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30'
              value={wide ? 'wide' : 'readable'}
              onChange={(event) => setWide(event.target.value === 'wide')}
            >
              <option value='readable'>{t('inspector.readable')}</option>
              <option value='wide'>{t('designer.wide')}</option>
            </select>
          </label>
          <p className='grid grid-cols-[minmax(0,7rem)_minmax(0,1fr)] gap-x-2 text-sm'>
            <span>{t('inspector.blocks')}</span>
            <span className='text-muted-foreground'>
              {t('inspector.blocksValue', {
                count: items.length,
                max: MAX_BLOCKS,
              })}
            </span>
          </p>
        </>
      ),
    },
    {
      id: 'tabs',
      title: t('inspector.sections.tabs'),
      content: tabs.length ? (
        <ul className='grid gap-1'>
          {tabs.map((name) => (
            <li key={name}>
              <button
                type='button'
                aria-current={name === tab ? 'true' : undefined}
                className={`flex w-full items-center justify-between gap-2 rounded px-2 py-1 text-left text-sm ${name === tab ? 'bg-muted font-medium' : 'hover:bg-muted'}`}
                onClick={() => setTab(name)}
              >
                <span className='truncate'>{name}</span>
                <span className='text-xs text-muted-foreground'>
                  {t('inspector.tabBlocks', {
                    count: blocks.filter((block) => block.tab === name).length,
                  })}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className='text-xs text-muted-foreground'>{t('inspector.noTabs')}</p>
      ),
    },
  ];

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
          {notice ? (
            <p role='status' className='text-xs text-muted-foreground'>
              {notice}
            </p>
          ) : null}
          {clip ? (
            <Button
              size='sm'
              variant='ghost'
              title={`${t('inspector.multi.paste')} (Ctrl+V)`}
              disabled={items.length >= MAX_BLOCKS}
              onClick={paste}
            >
              <ClipboardPaste data-icon='inline-start' />
              {t('inspector.multi.pasteCount', { count: clip.blocks.length })}
            </Button>
          ) : null}
          <Button
            size='icon-sm'
            variant='ghost'
            aria-label={t('inspector.undo')}
            title={`${t('inspector.undo')} (Ctrl+Z)`}
            disabled={!canUndo(history)}
            onClick={() => setHistory(undone)}
          >
            <Undo2 />
          </Button>
          <Button
            size='icon-sm'
            variant='ghost'
            aria-label={t('inspector.redo')}
            title={`${t('inspector.redo')} (Ctrl+Y)`}
            disabled={!canRedo(history)}
            onClick={() => setHistory(redone)}
          >
            <Redo2 />
          </Button>
          {inspecting ? null : (
            <Button
              size='sm'
              variant='outline'
              title={`${t('inspector.show')} (F11)`}
              onClick={() => setInspecting(true)}
            >
              <PanelRightOpen data-icon='inline-start' />
              {t('inspector.title')}
            </Button>
          )}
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

      <div
        className={`grid gap-6 lg:items-start ${inspecting ? 'lg:grid-cols-[minmax(0,1fr)_22rem]' : ''}`}
      >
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
                <div
                  id={`vb-block-${String(item.id)}`}
                  className='flex h-full flex-col gap-4'
                >
                  <BlockFrame
                    index={index}
                    count={items.length}
                    block={item.block}
                    selected={live.includes(item.id)}
                    invalid={problems.includes(index)}
                    onSelect={(additive) => {
                      select(item.id, additive);
                      setInspecting(true);
                    }}
                    onMove={(by) => moveBlock(item.id, by)}
                    onRemove={() => removeBlock(item.id)}
                    dropTarget={
                      (dragging !== undefined && dragging !== item.id) ||
                      (carrying !== undefined && items.length < MAX_BLOCKS)
                    }
                    onDragStart={() => setDragging(item.id)}
                    onDragEnd={() => setDragging(undefined)}
                    onDrop={() => {
                      // A component of the palette dropped on a block lands right after it, on its tab.
                      if (carrying) {
                        add(
                          index + 1,
                          carrying.kind,
                          item.block.tab,
                          carrying.chart,
                        );
                        setCarrying(undefined);
                        return;
                      }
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

        {inspecting ? (
          <aside
            aria-label={t('inspector.title')}
            className='grid gap-4 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto'
          >
            <ComponentPalette
              table={table}
              context={{
                external: firstExternal !== undefined,
                linked: links.length > 0,
                groupable: groupFields(table).length > 0,
                datable: dateFields(table).length > 0,
              }}
              full={items.length >= MAX_BLOCKS}
              onAdd={(item) =>
                // Clicked, a component is added at the end of the tab shown.
                add(items.length, item.kind, tab, item.chart)
              }
              onDragStart={setCarrying}
              onDragEnd={() => setCarrying(undefined)}
            />
            <ObjectInspector
              pageTitle={title}
              items={items}
              selectedIds={live}
              onCopy={copy}
              multi={
                chosen.length > 1 ? (
                  <MultiBlockSettings
                    blocks={chosen.map((item) => item.block)}
                    tabs={tabs}
                    onChange={changeChosen}
                  />
                ) : undefined
              }
              problems={problems}
              onSelect={select}
              onDuplicate={duplicateBlocks}
              onMove={moveBlock}
              onRemove={removeBlocks}
              onHide={() => setInspecting(false)}
              sections={selected ? blockSectionsOf(selected) : pageSections}
              events={
                <ComponentEvents
                  key={selected?.id ?? 'page'}
                  {...(selected ? { block: selected.block } : {})}
                  table={table}
                  others={others}
                  pages={sameTable}
                  onChange={(block) => {
                    if (!selected) return;
                    setItems(
                      items.map((other) =>
                        other.id === selected.id
                          ? { id: other.id, block }
                          : other,
                      ),
                      `block:${String(selected.id)}`,
                    );
                  }}
                />
              }
            />
          </aside>
        ) : null}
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
