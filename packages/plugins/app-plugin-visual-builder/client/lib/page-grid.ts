import type {
  BlockWidth,
  FieldColumns,
  PageBlock,
} from '../../shared/pages.js';

/**
 * The classes that place a block in the page's row of twelve columns. Written out in full, so that Tailwind finds
 * every one of them in the sources; below `md` every block takes the whole row.
 */
const WIDTH_CLASSES: Record<BlockWidth, string> = {
  12: 'col-span-12',
  9: 'col-span-12 md:col-span-9',
  8: 'col-span-12 md:col-span-8',
  6: 'col-span-12 md:col-span-6',
  4: 'col-span-12 md:col-span-4',
  3: 'col-span-12 md:col-span-3',
};

const COLUMN_CLASSES: Record<FieldColumns, string> = {
  1: 'grid-cols-1',
  2: 'sm:grid-cols-2',
  3: 'sm:grid-cols-2 lg:grid-cols-3',
  4: 'sm:grid-cols-2 lg:grid-cols-4',
};

/** The classes that give `block` its width in the page's row. */
export function widthClass(block: Pick<PageBlock, 'width'>): string {
  return WIDTH_CLASSES[block.width ?? 12];
}

/** The classes that lay a form's or details block's fields out in its columns. */
export function columnsClass(block: Pick<PageBlock, 'columns'>): string {
  return COLUMN_CLASSES[block.columns ?? 2];
}

/** `items` with the one at `from` taken out and put back at `to`, as a block dragged onto another lands there. */
export function movedTo<T>(items: readonly T[], from: number, to: number): T[] {
  const next = [...items];
  if (from === to || from < 0 || from >= next.length) return next;
  const [item] = next.splice(from, 1);
  next.splice(Math.min(Math.max(to, 0), next.length), 0, item);
  return next;
}
