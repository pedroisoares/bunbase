import {
  BLOCK_KINDS,
  type BlockKind,
  type PageBlock,
} from '../../shared/pages.js';
import type { TableView } from '../../shared/tables.js';
import {
  blockFieldOptions,
  canChart,
  dateFields,
  groupFields,
  newBlock,
  newChart,
} from './page-draft.js';

/**
 * The blocks copied from a page being edited, kept in the browser so they can be pasted on another page: the table
 * of the page they were copied from, which the fields they show belong to, and the blocks as they were.
 */
export interface BlockClipboard {
  readonly version: 1;
  readonly table: string;
  readonly blocks: readonly PageBlock[];
}

/** Where the browser keeps the copied blocks, shared by every page of the builder. */
export const CLIPBOARD_KEY = 'visualBuilder.blockClipboard';

/** Keeps `blocks`, copied from a page of `table`, for a later paste; answers whether the browser kept them. */
export function writeClipboard(
  storage: Pick<Storage, 'setItem'> | undefined,
  table: string,
  blocks: readonly PageBlock[],
): boolean {
  if (!storage || blocks.length === 0) return false;
  const clip: BlockClipboard = { version: 1, table, blocks };
  try {
    storage.setItem(CLIPBOARD_KEY, JSON.stringify(clip));
    return true;
  } catch {
    return false;
  }
}

/** The blocks copied last, or nothing when there are none or what the browser keeps is not blocks. */
export function readClipboard(
  storage: Pick<Storage, 'getItem'> | undefined,
): BlockClipboard | undefined {
  try {
    const text = storage?.getItem(CLIPBOARD_KEY);
    if (!text) return undefined;
    const clip = JSON.parse(text) as Partial<BlockClipboard>;
    if (
      clip.version !== 1 ||
      typeof clip.table !== 'string' ||
      !Array.isArray(clip.blocks) ||
      clip.blocks.length === 0 ||
      !clip.blocks.every(
        (block: Partial<PageBlock> | null) =>
          typeof block === 'object' &&
          block !== null &&
          (BLOCK_KINDS as readonly string[]).includes(block.kind ?? '') &&
          Array.isArray(block.fields),
      )
    )
      return undefined;
    return clip as BlockClipboard;
  } catch {
    return undefined;
  }
}

/** `record` with only the entries whose key is in `keep`, or nothing when none is left. */
function kept<T>(
  record: Readonly<Record<string, T>> | undefined,
  keep: readonly string[],
): Record<string, T> | undefined {
  if (!record) return undefined;
  const entries = Object.entries(record).filter(([name]) =>
    keep.includes(name),
  );
  return entries.length ? Object.fromEntries(entries) : undefined;
}

/**
 * `block`, copied from a page of another table, as a block of `table`: its kind, heading, width and columns, and the
 * fields of the same names the table also has, or the fields a new block of its kind starts with when there are none.
 * What names fields of the other table only (colours, row colours, views, conditions, buttons, the page a row opens)
 * is left behind. A related block lists the records that link to its page's table, so it is not pasted; nor is an
 * external block that matches its records by a field the table does not have.
 */
export function adaptedBlock(
  block: PageBlock,
  table: TableView,
): PageBlock | undefined {
  if (block.kind === 'related') return undefined;
  if (block.kind === 'external') {
    if (
      block.match !== undefined &&
      !table.fields.some((field) => field.name === block.match)
    )
      return undefined;
    const { opens: _opens, ...rest } = block;
    return rest;
  }
  const start =
    block.kind === 'chart' && block.chart && canChart(table, block.chart.type)
      ? newChart(table, block.chart.type)
      : newBlock(block.kind, table);
  const options = blockFieldOptions(block.kind, table).map(
    (field) => field.name,
  );
  const fields =
    block.kind === 'chart'
      ? start.fields
      : block.fields.filter((name) => options.includes(name));
  const shown = fields.length ? fields : start.fields;
  const spans = kept(block.spans, shown);
  const readOnly = (block.readOnly ?? []).filter((name) =>
    shown.includes(name),
  );
  const totals = kept(block.totals, shown);
  const groupBy =
    block.kind === 'table' &&
    block.groupBy !== undefined &&
    groupFields(table).some((field) => field.name === block.groupBy)
      ? block.groupBy
      : start.groupBy;
  const dateField =
    block.kind === 'calendar' &&
    dateFields(table).some((field) => field.name === block.dateField)
      ? block.dateField
      : start.dateField;
  return {
    ...start,
    fields:
      block.kind === 'kanban' ? shown.filter((n) => n !== groupBy) : shown,
    ...(block.title !== undefined ? { title: block.title } : {}),
    ...(block.width !== undefined ? { width: block.width } : {}),
    ...(block.columns !== undefined ? { columns: block.columns } : {}),
    ...(groupBy !== undefined ? { groupBy } : {}),
    ...(dateField !== undefined ? { dateField } : {}),
    ...(spans ? { spans } : {}),
    ...(readOnly.length ? { readOnly } : {}),
    ...(totals ? { totals } : {}),
    ...(block.editInPlace ? { editInPlace: true } : {}),
  };
}

/** What a paste puts on the page, and what it changed or left behind on the way. */
export interface Paste {
  readonly blocks: PageBlock[];
  /** How many blocks came from a page of another table and were fitted to this one. */
  readonly adapted: number;
  /** How many blocks were left behind: blocks that do not fit the table, and those past the page's room. */
  readonly skipped: number;
}

/**
 * The blocks of `clip` as they land on a page of `table`, on `tab` (or on every tab without it), at most `room` of
 * them. Blocks copied from a page of the same table land as they were; those of another table are fitted to it.
 */
export function pastedBlocks(
  clip: BlockClipboard,
  table: TableView,
  tab: string | undefined,
  room: number,
): Paste {
  const same = clip.table === table.name;
  const fitted = clip.blocks.flatMap((block) => {
    const landed = same ? block : adaptedBlock(block, table);
    if (!landed) return [];
    const { tab: _tab, ...rest } = landed;
    return [tab === undefined ? rest : { ...rest, tab }];
  });
  const blocks = fitted.slice(0, Math.max(0, room));
  return {
    blocks,
    adapted: same ? 0 : blocks.length,
    skipped: clip.blocks.length - blocks.length,
  };
}

/** The kinds a multiple selection holds, to tell which shared properties all of them have. */
export function kindsOf(blocks: readonly PageBlock[]): BlockKind[] {
  return [...new Set(blocks.map((block) => block.kind))];
}
