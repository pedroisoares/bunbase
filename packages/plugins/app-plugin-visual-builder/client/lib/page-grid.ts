import type {
  ButtonColor,
  BadgeColor,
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

const SPAN_CLASSES: Record<FieldColumns, string> = {
  1: '',
  2: 'sm:col-span-2',
  3: 'sm:col-span-2 lg:col-span-3',
  4: 'sm:col-span-2 lg:col-span-4',
};

/** The classes that let the field `name` of a form or details block take its columns, never more than the block has. */
export function spanClass(
  block: Pick<PageBlock, 'columns' | 'spans'>,
  name: string,
): string {
  const span = Math.min(block.spans?.[name] ?? 1, block.columns ?? 2);
  return SPAN_CLASSES[span as FieldColumns];
}

/** A badge's surface and words, and its dot, for each colour; light and dark. */
const BADGE_CLASSES: Record<BadgeColor, { badge: string; dot: string }> = {
  gray: {
    badge: 'bg-muted text-foreground',
    dot: 'bg-muted-foreground',
  },
  red: {
    badge: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200',
    dot: 'bg-red-500',
  },
  orange: {
    badge:
      'bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-200',
    dot: 'bg-orange-500',
  },
  yellow: {
    badge:
      'bg-yellow-100 text-yellow-900 dark:bg-yellow-950 dark:text-yellow-200',
    dot: 'bg-yellow-400',
  },
  green: {
    badge: 'bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-200',
    dot: 'bg-green-500',
  },
  blue: {
    badge: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-200',
    dot: 'bg-blue-500',
  },
  purple: {
    badge:
      'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-200',
    dot: 'bg-purple-500',
  },
};

/** The classes of a badge of `color`. */
export function badgeClasses(color: BadgeColor): {
  readonly badge: string;
  readonly dot: string;
} {
  return BADGE_CLASSES[color];
}

/** The colour `block` gives the value `value` of the field `name`, if any. */
export function valueColor(
  block: Pick<PageBlock, 'colors'>,
  name: string,
  value: unknown,
): BadgeColor | undefined {
  return typeof value === 'string' ? block.colors?.[name]?.[value] : undefined;
}

/** The classes of a row of each colour, written out for Tailwind to find: a tinted background and a bar on its left. */
const ROW_CLASSES: Readonly<Record<BadgeColor, string>> = {
  gray: 'bg-muted/60 shadow-[inset_3px_0_0_var(--color-gray-400)]',
  red: 'bg-red-50 shadow-[inset_3px_0_0_var(--color-red-500)] dark:bg-red-950/40',
  orange:
    'bg-orange-50 shadow-[inset_3px_0_0_var(--color-orange-500)] dark:bg-orange-950/40',
  yellow:
    'bg-yellow-50 shadow-[inset_3px_0_0_var(--color-yellow-400)] dark:bg-yellow-950/40',
  green:
    'bg-green-50 shadow-[inset_3px_0_0_var(--color-green-500)] dark:bg-green-950/40',
  blue: 'bg-blue-50 shadow-[inset_3px_0_0_var(--color-blue-500)] dark:bg-blue-950/40',
  purple:
    'bg-purple-50 shadow-[inset_3px_0_0_var(--color-purple-500)] dark:bg-purple-950/40',
};

/** The classes of a table row a row colour of `color` marks. */
export function rowClass(color: BadgeColor | undefined): string {
  return color ? ROW_CLASSES[color] : '';
}

/** The classes of a block's button in each colour, written out for Tailwind to find. */
const BUTTON_CLASSES: Readonly<
  Record<Exclude<ButtonColor, 'default'>, string>
> = {
  green: 'bg-green-600 text-white hover:bg-green-700',
  yellow: 'bg-yellow-400 text-yellow-950 hover:bg-yellow-500',
  red: 'bg-red-600 text-white hover:bg-red-700',
};

/** The classes that colour a block's button, added to the default button; none for the default colour. */
export function buttonClass(color: ButtonColor | undefined): string {
  return color === undefined || color === 'default'
    ? ''
    : BUTTON_CLASSES[color];
}
