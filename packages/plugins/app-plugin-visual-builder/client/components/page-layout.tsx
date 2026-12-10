import { useTranslation } from '@nocobase/i18n/client';
import {
  useState,
  type DragEvent,
  type ReactElement,
  type ReactNode,
} from 'react';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import {
  pageTabs,
  type OpenPageView,
  type PageBlock,
} from '../../shared/pages.js';
import { useDataTable, useRecords } from '../api.js';
import type { DataTableView } from '../../shared/data.js';
import { widthClass } from '../lib/page-grid.js';
import {
  BlockCard,
  DetailsBlock,
  FormBlock,
  RelatedBlock,
  TableBlock,
} from './page-blocks.js';
import { ChartBlock } from './chart-block.js';
import { ExternalBlock } from './external-block.js';
import { CalendarBlock } from './calendar-block.js';
import { KanbanBlock } from './kanban-block.js';

interface RelatedProps {
  readonly block: PageBlock;
  /** The page's table, which the block's `via` must link to. */
  readonly table: string;
  readonly selected?: number;
  readonly sample?: boolean;
}

/**
 * A related block on the table `other`, or nothing when the person may not read it or it no longer links to the
 * page's table; while the page is edited, a note in place of the block says why it shows nothing.
 */
function LinkedBlock(
  props: RelatedProps & {
    readonly other: DataTableView | undefined;
    readonly preview?: boolean | undefined;
  },
): ReactElement | null {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const { block, other } = props;
  const via = other?.fields.find((field) => field.name === block.via);
  if (!other || via?.kind !== 'link' || via.target !== props.table)
    return props.preview ? (
      <BlockCard title={block.title ?? t('blocks.kinds.related')}>
        <p className='text-sm text-muted-foreground'>
          {t('designer.relatedAfterSave')}
        </p>
      </BlockCard>
    ) : null;
  return (
    <RelatedBlock
      table={other}
      block={block}
      via={via.name}
      {...(props.selected !== undefined ? { selected: props.selected } : {})}
      {...(props.preview ? { preview: true } : {})}
      {...(props.sample ? { sample: true } : {})}
    />
  );
}

/** A related block added while the page is edited, whose table the page does not list until it is saved. */
function UnsavedRelatedBlock(props: RelatedProps): ReactElement | null {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const other = useDataTable(props.block.table ?? '');
  if (other.isPending)
    return (
      <BlockCard title={props.block.title ?? t('blocks.kinds.related')}>
        <p role='status' className='text-sm text-muted-foreground'>
          {t('page.loading')}
        </p>
      </BlockCard>
    );
  return <LinkedBlock {...props} other={other.data} preview />;
}

/**
 * The blocks of a page, top to bottom, as the person sees them. A details or related block follows the row selected in
 * a table block. In `preview`, while the page is being edited, the form adds nothing, and a related block whose
 * table the page cannot show yet (one just added) says it appears once the page is saved. `wrap` puts each block in
 * the editing frame; `keys` keeps a block's state while blocks around it move. The blocks flow through a row of
 * twelve columns, each taking its width. Blocks on a tab show under the row of tabs while their tab is chosen; the row
 * selected in a table block stays selected across tabs, so a details block on another tab shows that record. A page
 * opened on a `record` shows that one in its details and related blocks instead, and its table blocks select nothing;
 * a table block that opens a page calls `onOpen` when a row is clicked. In `preview`, with no record chosen, the details
 * and related blocks show the table's newest record as a sample, so the fields a block shows appear while it is built.
 */
export function PageBlocks(props: {
  readonly view: OpenPageView;
  readonly blocks: readonly PageBlock[];
  readonly keys: readonly (string | number)[];
  readonly preview?: boolean;
  readonly wrap?: (index: number, block: ReactElement) => ReactNode;
  /** The tab shown, when the caller chooses it; otherwise the page keeps its own, starting on the first. */
  readonly tab?: string;
  readonly onTab?: (tab: string) => void;
  /** Moves tab `from` to where tab `to` is, when the tabs can be dragged onto one another, as in the editing mode. */
  readonly onMoveTab?: (from: string, to: string) => void;
  /** Shown at the end of the row of tabs, such as the editing mode's button that adds one. */
  readonly tabsEnd?: ReactNode;
  /** Shown under a tab that has no blocks yet, such as the editing mode's place to add one. */
  readonly emptyTab?: ReactNode;
  /** The record the page is opened on, which its details and related blocks show. */
  readonly record?: number;
  /** Opens page `page` on record `id`, for a table block that opens a page; without it, its rows select. */
  readonly onOpen?: (page: string, id: number) => void;
  /** Called once the record the page is opened on is deleted. */
  readonly onDeleted?: () => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const { table, related } = props.view;
  const [chosen, setChosen] = useState<number>();
  const wantsRecord = props.blocks.some(
    (block) =>
      block.kind === 'details' ||
      block.kind === 'related' ||
      (block.kind === 'external' && block.via !== undefined),
  );
  const sampling =
    props.preview === true &&
    props.record === undefined &&
    chosen === undefined &&
    wantsRecord;
  const samples = useRecords(table.name, 1, sampling);
  const sample = sampling ? samples.data?.records[0]?.id : undefined;
  const selected = props.record ?? chosen ?? sample;
  const sampled = sample !== undefined && selected === sample;
  const tabs = pageTabs(props.blocks);
  const [ownTab, setOwnTab] = useState<string>();
  const [draggedTab, setDraggedTab] = useState<string>();
  const [overTab, setOverTab] = useState<string>();
  const moveTab = props.onMoveTab;
  const wanted = props.tab ?? ownTab;
  const tab =
    wanted !== undefined && (tabs.includes(wanted) || props.tab !== undefined)
      ? wanted
      : tabs[0];
  const chooseTab = (next: string) => {
    setOwnTab(next);
    props.onTab?.(next);
  };
  const selectable = props.record === undefined && wantsRecord;
  const render = (block: PageBlock): ReactElement | null => {
    switch (block.kind) {
      case 'table':
        return (
          <TableBlock
            table={table}
            block={block}
            selectable={selectable}
            selected={selected}
            onSelect={setChosen}
            {...(props.preview ? { preview: true } : {})}
            {...(block.opens !== undefined && props.onOpen
              ? {
                  onOpen: (id: number) => props.onOpen?.(block.opens ?? '', id),
                }
              : {})}
          />
        );
      case 'kanban':
        return (
          <KanbanBlock
            table={table}
            block={block}
            selectable={selectable}
            onSelect={setChosen}
            {...(selected !== undefined ? { selected } : {})}
            {...(props.preview ? { preview: true } : {})}
            {...(block.opens !== undefined && props.onOpen
              ? {
                  onOpen: (id: number) => props.onOpen?.(block.opens ?? '', id),
                }
              : {})}
          />
        );
      case 'chart':
        return <ChartBlock table={table} block={block} />;
      case 'calendar':
        return (
          <CalendarBlock
            table={table}
            block={block}
            selectable={selectable}
            onSelect={setChosen}
            {...(selected !== undefined ? { selected } : {})}
            {...(props.preview ? { preview: true } : {})}
            {...(block.opens !== undefined && props.onOpen
              ? {
                  onOpen: (id: number) => props.onOpen?.(block.opens ?? '', id),
                }
              : {})}
          />
        );
      case 'form':
        return (
          <FormBlock
            table={table}
            block={block}
            {...(props.preview ? { preview: true } : {})}
          />
        );
      case 'details':
        return (
          <DetailsBlock
            table={table}
            block={block}
            selected={selected}
            {...(props.preview ? { preview: true } : {})}
            {...(sampled ? { sample: true } : {})}
            onDeleted={() =>
              props.record === undefined
                ? setChosen(undefined)
                : props.onDeleted?.()
            }
          />
        );
      case 'related': {
        const other = related.find((item) => item.name === block.table);
        const shown = {
          block,
          table: table.name,
          ...(selected !== undefined ? { selected } : {}),
          ...(sampled ? { sample: true } : {}),
        };
        // While the page is edited, a block just added reads its table itself: the page lists it once saved.
        if (!other && props.preview)
          return <UnsavedRelatedBlock key={block.table} {...shown} />;
        return <LinkedBlock other={other} {...shown} preview={props.preview} />;
      }
      case 'external':
        return (
          <ExternalBlock
            block={block}
            tables={props.view.external ?? []}
            pageTable={table.name}
            {...(selected !== undefined ? { selected } : {})}
            {...(props.preview ? { preview: true } : {})}
          />
        );
    }
  };
  const grid = (on: (block: PageBlock) => boolean) => {
    const cells = props.blocks.flatMap((block, index) => {
      if (!on(block)) return [];
      const element = render(block);
      if (!element) return [];
      return [
        <div key={props.keys[index]} className={`min-w-0 ${widthClass(block)}`}>
          {props.wrap ? props.wrap(index, element) : element}
        </div>,
      ];
    });
    return cells.length ? (
      <div className='grid grid-cols-12 gap-4'>{cells}</div>
    ) : null;
  };
  const shownTabs =
    tab !== undefined && !tabs.includes(tab) ? [...tabs, tab] : tabs;
  return (
    <div className='space-y-4'>
      {grid((block) => block.tab === undefined)}
      {shownTabs.length || props.tabsEnd ? (
        <div className='space-y-4'>
          <div
            role='tablist'
            aria-label={t('tabs.label')}
            className='flex flex-wrap items-end gap-1 border-b'
          >
            {shownTabs.map((title) => (
              <button
                key={title}
                type='button'
                role='tab'
                aria-selected={title === tab}
                className={`${
                  title === tab
                    ? '-mb-px rounded-t-lg border border-b-card bg-card px-3 py-1.5 text-sm font-medium text-primary'
                    : '-mb-px rounded-t-lg border border-transparent px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground'
                }${moveTab && tabs.includes(title) ? ' cursor-grab active:cursor-grabbing' : ''}${
                  overTab === title
                    ? ' outline-2 outline-primary outline-dashed'
                    : ''
                }`}
                onClick={() => chooseTab(title)}
                {...(moveTab && tabs.includes(title)
                  ? {
                      draggable: true,
                      title: t('tabs.drag'),
                      onDragStart: (event: DragEvent<HTMLButtonElement>) => {
                        event.dataTransfer.effectAllowed = 'move';
                        event.dataTransfer.setData('text/plain', title);
                        setDraggedTab(title);
                      },
                      onDragEnd: () => {
                        setDraggedTab(undefined);
                        setOverTab(undefined);
                      },
                      onDragOver: (event: DragEvent<HTMLButtonElement>) => {
                        if (draggedTab === undefined || draggedTab === title)
                          return;
                        event.preventDefault();
                        setOverTab(title);
                      },
                      onDragLeave: () => setOverTab(undefined),
                      onDrop: (event: DragEvent<HTMLButtonElement>) => {
                        event.preventDefault();
                        if (draggedTab !== undefined && draggedTab !== title)
                          moveTab(draggedTab, title);
                        setDraggedTab(undefined);
                        setOverTab(undefined);
                      },
                    }
                  : {})}
              >
                {title}
              </button>
            ))}
            {props.tabsEnd}
          </div>
          {tab !== undefined ? (
            <div role='tabpanel' aria-label={tab}>
              {grid((block) => block.tab === tab) ?? props.emptyTab ?? null}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
