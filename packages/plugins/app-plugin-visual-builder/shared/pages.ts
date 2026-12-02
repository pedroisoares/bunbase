/**
 * The pages the visual builder makes for the people who use a system: each page shows one builder table through a
 * list of blocks, and is opened under «Pages» in the application's menu. A page holds no data and grants nothing:
 * what a person sees and may do on it is decided by their grants on its table (`visualBuilder.table`), so a page
 * about a table the person may not read is not listed for them, and the buttons to add, change and delete follow the
 * same grants as the records API.
 *
 * | Block     | Shows                                                                                  |
 * | --------- | -------------------------------------------------------------------------------------- |
 * | `table`   | The records, with the chosen fields as columns, a search, an order and saved `views`;  |
 * |           | a row can be selected                                                                  |
 * | `form`    | A form with the chosen fields that adds a record (with `create` on the table)          |
 * | `details` | The chosen fields of the row selected in a table block, with edit and delete buttons   |
 * | `related` | The records of another table that link to the selected row (`table`, `via`), and a     |
 * |           | button that adds one already linked                                                     |
 *
 * The blocks flow through a row of twelve columns: a block takes its `width` of them (all twelve when it names none),
 * so blocks whose widths add up to twelve or less sit side by side, and on a narrow screen every block takes the whole
 * row. A form or details block lays its fields out in `columns` (two when it names none).
 */
import type { DataTableView, RecordCondition, RecordSort } from './data.js';
import { NAME_PATTERN, SYSTEM_FIELDS } from './tables.js';

/** The page grant of «Pages» in the application's menu, listed under Page access in the role editor. */
export const PAGES_PAGE_ID = 'visual-builder-pages';

/** Where the application shows the builder's pages to the people who use them; a page opens at `/pages/{name}`. */
export const OPEN_PAGES_PATH = '/pages';

/** The longest page name. */
export const MAX_PAGE_NAME_LENGTH = 40;

/** The most blocks a page holds, and the most fields a block shows. */
export const MAX_BLOCKS = 10;
export const MAX_BLOCK_FIELDS = 100;

export const BLOCK_KINDS = ['table', 'form', 'details', 'related'] as const;

export type BlockKind = (typeof BLOCK_KINDS)[number];

/** The widths a block may take, in twelfths of the page's row: whole, three quarters, two thirds, half, a third, a quarter. */
export const BLOCK_WIDTHS = [12, 9, 8, 6, 4, 3] as const;

export type BlockWidth = (typeof BLOCK_WIDTHS)[number];

/** How many columns a form or details block may lay its fields out in. */
export const FIELD_COLUMNS = [1, 2, 3, 4] as const;

export type FieldColumns = (typeof FIELD_COLUMNS)[number];

/** The block kinds that lay their fields out in columns. */
export const COLUMN_KINDS: readonly BlockKind[] = ['form', 'details'];

export interface PageBlock {
  readonly kind: BlockKind;
  /** A heading over the block; without it the block has none. */
  readonly title?: string;
  /** The fields the block shows, in order, by name; for a `related` block, fields of its `table`. */
  readonly fields: readonly string[];
  /** For a `related` block: the table whose records it lists. */
  readonly table?: string;
  /** For a `related` block: the link field of `table` that links to the page's table. */
  readonly via?: string;
  /** For a `table` block: the saved views offered above it, after «All». */
  readonly views?: readonly SavedView[];
  /** The twelfths of the page's row the block takes; without it, the whole row. */
  readonly width?: BlockWidth;
  /** For a `form` or `details` block: the columns its fields are laid out in; without it, two. */
  readonly columns?: FieldColumns;
}

/** A named list of a table block: the records that meet its conditions, in its order. */
export interface SavedView {
  readonly title: string;
  readonly conditions: readonly RecordCondition[];
  readonly sort?: RecordSort;
}

/** The most saved views one table block offers. */
export const MAX_VIEWS = 10;

/** A page as the builder creates it. */
export interface PageInput {
  /** The page's name, in camel case, which its address uses and which does not change. */
  readonly name: string;
  readonly title: string;
  readonly description?: string;
  /** The builder table the page shows, without the prefix. */
  readonly table: string;
  readonly blocks: readonly PageBlock[];
}

/** A change to a page: anything but its name. */
export interface PagePatch {
  readonly title?: string;
  readonly description?: string | null;
  readonly table?: string;
  readonly blocks?: readonly PageBlock[];
}

/** A page as the API answers it. */
export interface PageView extends PageInput {
  readonly createdAt: string;
  readonly updatedAt: string;
}

/** A page as someone who uses it opens it: the page and its table, with what they may do with the records. */
export interface OpenPageView {
  readonly page: PageView;
  readonly table: DataTableView;
  /** The tables the page's `related` blocks list that the person may read; a block whose table is missing is hidden. */
  readonly related: readonly DataTableView[];
}

/** Whether `name` is a valid page name. */
export function isPageName(name: string): boolean {
  return NAME_PATTERN.test(name) && name.length <= MAX_PAGE_NAME_LENGTH;
}

/** Whether a block of `kind` may show `name`, a field every table has: a form never may, every other block may. */
export function showsSystemField(kind: BlockKind, name: string): boolean {
  return kind !== 'form' && (SYSTEM_FIELDS as readonly string[]).includes(name);
}
