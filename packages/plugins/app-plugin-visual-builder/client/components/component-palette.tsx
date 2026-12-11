import { useTranslation } from '@nocobase/i18n/client';
import {
  CalendarDays,
  ChartArea,
  ChartBar,
  ChartColumn,
  ChartColumnStacked,
  ChartLine,
  ChartPie,
  ChartScatter,
  ChevronDown,
  ChevronRight,
  DatabaseZap,
  Donut,
  FileText,
  Funnel,
  Gauge,
  Grid3x3,
  Hash,
  LayoutGrid,
  Link2,
  Search,
  Sheet,
  SquareKanban,
  SquarePen,
  Table2,
  type LucideIcon,
} from 'lucide-react';
import { useState, type ReactElement } from 'react';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import {
  BLOCK_KINDS,
  CHART_TYPES,
  type BlockKind,
  type ChartType,
} from '../../shared/pages.js';
import type { TableView } from '../../shared/tables.js';
import { canChart } from '../lib/page-draft.js';
import {
  PALETTE_DRAG_TYPE,
  unavailableReason,
  type PaletteContext,
  type PaletteItem,
} from '../lib/palette.js';
import { Input } from './ui/input.js';

const KIND_ICONS: Record<BlockKind, LucideIcon> = {
  table: Table2,
  form: SquarePen,
  details: FileText,
  related: Link2,
  kanban: SquareKanban,
  chart: ChartColumn,
  calendar: CalendarDays,
  external: DatabaseZap,
};

const CHART_ICONS: Record<ChartType, LucideIcon> = {
  number: Hash,
  gauge: Gauge,
  bars: ChartBar,
  columns: ChartColumn,
  line: ChartLine,
  area: ChartArea,
  pie: ChartPie,
  donut: Donut,
  funnel: Funnel,
  treemap: LayoutGrid,
  waterfall: ChartColumnStacked,
  heatmap: Grid3x3,
  table: Sheet,
  scatter: ChartScatter,
};

/** `text` in lower case without accents, for a search that finds «Gráfico» by «grafico». */
function folded(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}

interface Tile {
  readonly item: PaletteItem;
  readonly label: string;
  readonly hint: string;
  readonly icon: LucideIcon;
  /** Why the tile cannot be added, shown in place of its hint; without it, it can. */
  readonly unavailable?: string;
}

/**
 * The component palette of the page editor, as an IDE has one: every kind of block, and every kind of chart, as a tile
 * that is dragged onto the page, where it lands between two blocks, after a block or on an empty tab, or clicked to
 * add it at the end of the tab shown. A tile the table has nothing for is disabled, with the reason.
 */
export function ComponentPalette(props: {
  readonly table: TableView;
  readonly context: PaletteContext;
  /** Whether the page holds as many blocks as it may, so nothing more is added. */
  readonly full: boolean;
  readonly onAdd: (item: PaletteItem) => void;
  readonly onDragStart: (item: PaletteItem) => void;
  readonly onDragEnd: () => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const [open, setOpen] = useState(true);
  const [query, setQuery] = useState('');
  const groups: { readonly id: string; readonly tiles: Tile[] }[] = [
    {
      id: 'blocks',
      tiles: BLOCK_KINDS.filter((kind) => kind !== 'chart').map((kind) => {
        const reason = unavailableReason(kind, props.context);
        return {
          item: { kind },
          label: t(`blocks.kinds.${kind}`),
          hint: t(`blocks.hints.${kind}`),
          icon: KIND_ICONS[kind],
          ...(reason ? { unavailable: t(reason) } : {}),
        };
      }),
    },
    {
      id: 'charts',
      tiles: CHART_TYPES.map((chart) => ({
        item: { kind: 'chart', chart },
        label: t(`charts.types.${chart}`),
        hint: t('inspector.palette.chartHint', {
          type: t(`charts.types.${chart}`),
        }),
        icon: CHART_ICONS[chart],
        ...(canChart(props.table, chart)
          ? {}
          : { unavailable: t('charts.unavailable') }),
      })),
    },
  ];
  const search = folded(query.trim());
  const shown = groups
    .map((group) => ({
      ...group,
      tiles: group.tiles.filter(
        (tile) =>
          search === '' ||
          folded(`${tile.label} ${tile.hint}`).includes(search),
      ),
    }))
    .filter((group) => group.tiles.length > 0);

  return (
    <section
      aria-labelledby='vb-palette-title'
      className='overflow-hidden rounded-lg border bg-card text-card-foreground shadow-sm'
    >
      <h2 id='vb-palette-title' className='m-0'>
        <button
          type='button'
          aria-expanded={open}
          className='flex w-full items-center gap-1 border-b px-3 py-2 text-left text-sm font-semibold hover:bg-muted'
          onClick={() => setOpen(!open)}
        >
          {open ? (
            <ChevronDown aria-hidden className='size-4' />
          ) : (
            <ChevronRight aria-hidden className='size-4' />
          )}
          {t('inspector.palette.title')}
        </button>
      </h2>
      {open ? (
        <div className='grid gap-2 p-3'>
          <label className='relative block'>
            <Search
              aria-hidden
              className='pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-muted-foreground'
            />
            <Input
              type='search'
              aria-label={t('inspector.palette.search')}
              placeholder={t('inspector.palette.search')}
              value={query}
              className='h-7 pl-7 text-xs'
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          {props.full ? (
            <p className='text-xs text-destructive'>{t('designer.full')}</p>
          ) : null}
          {shown.map((group) => (
            <div key={group.id} className='grid gap-1'>
              <h3 className='text-[0.7rem] font-semibold tracking-wide text-muted-foreground uppercase'>
                {t(`inspector.palette.groups.${group.id}`)}
              </h3>
              <ul
                aria-label={t(`inspector.palette.groups.${group.id}`)}
                className='grid grid-cols-3 gap-1'
              >
                {group.tiles.map((tile) => {
                  const Icon = tile.icon;
                  const disabled = props.full || tile.unavailable !== undefined;
                  return (
                    <li key={`${tile.item.kind}:${tile.item.chart ?? ''}`}>
                      <button
                        type='button'
                        draggable={!disabled}
                        disabled={disabled}
                        aria-label={t('inspector.palette.add', {
                          name:
                            tile.item.chart === undefined
                              ? tile.label
                              : `${t('blocks.kinds.chart')}: ${tile.label}`,
                        })}
                        title={tile.unavailable ?? tile.hint}
                        className='flex h-full w-full cursor-grab flex-col items-center gap-1 rounded-md border bg-background px-1 py-2 text-center text-[0.7rem] leading-tight transition-colors hover:border-primary hover:bg-primary/5 active:cursor-grabbing disabled:cursor-not-allowed disabled:opacity-40'
                        onClick={() => props.onAdd(tile.item)}
                        onDragStart={(event) => {
                          event.dataTransfer.effectAllowed = 'copy';
                          event.dataTransfer.setData(
                            PALETTE_DRAG_TYPE,
                            JSON.stringify(tile.item),
                          );
                          event.dataTransfer.setData('text/plain', tile.label);
                          props.onDragStart(tile.item);
                        }}
                        onDragEnd={props.onDragEnd}
                      >
                        <Icon aria-hidden className='size-4 text-primary' />
                        <span className='line-clamp-2'>{tile.label}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
          {shown.length === 0 ? (
            <p className='text-xs text-muted-foreground'>
              {t('inspector.palette.noMatch', { query })}
            </p>
          ) : null}
          <p className='text-[0.7rem] leading-snug text-muted-foreground'>
            {t('inspector.palette.hint')}
          </p>
        </div>
      ) : null}
    </section>
  );
}
