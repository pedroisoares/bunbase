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
 * | `kanban`  | The records as cards in a column per choice of a choice field (`groupBy`); a card is    |
 * |           | dragged to another column to change the field, as its states allow                     |
 * | `chart`   | A figure over the records: one total as a KPI card or a dial, or a mark per group of a  |
 * |           | choice, yes or no, or date field (`groupBy`) as bars, columns, lines, areas, slices, a  |
 * |           | funnel, a treemap, a waterfall, a heatmap or a table (`CHART_TYPES`); the total is of  |
 * |           | the block's one field, `count` of `id` counting the records. A page of charts is a     |
 * |           | dashboard                                                                              |
 * | `calendar`| The records on a month calendar, each on the day of a date field (`dateField`); a      |
 * |           | record is dragged to another day to change it, and a day adds a record on that day     |
 *
 * The blocks flow through a row of twelve columns: a block takes its `width` of them (all twelve when it names none),
 * so blocks whose widths add up to twelve or less sit side by side, and on a narrow screen every block takes the whole
 * row. A form or details block lays its fields out in `columns` (two when it names none), and a field may take more
 * than one of them (`spans`).
 *
 * A block may sit on a `tab` of the page: the page then shows a row of tabs, in the order their first blocks come,
 * and only the blocks of the chosen tab under it; blocks without a tab show on every tab, above the row. A table or
 * details block may show the values of a choice field as coloured badges (`colors`), and a table block may show on
 * each saved view how many records it holds (`counts`).
 *
 * A page also opens on one record, at `/pages/{name}/{id}`: its details and related blocks then show that record, as
 * they show the row selected in a table block otherwise, so a page can be the record's own page with its tabs. A table
 * block may open such a page when a row is clicked (`opens`). A details block may change the record on the block
 * itself rather than in a dialog (`editInPlace`), keep some of its fields from being changed there (`readOnly`), and
 * offer buttons that each set fields to given values (`buttons`), such as «Return to level 0». A page may take the
 * whole width of the screen (`wide`).
 */
import type { DataTableView, RecordCondition, RecordSort } from './data.js';
import type { BlockTotals, RowColor, TotalKind } from './list-format.js';
import type { ExternalDataTableView } from './external.js';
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

export const BLOCK_KINDS = [
  'table',
  'form',
  'details',
  'related',
  'kanban',
  'chart',
  'calendar',
  'external',
] as const;

export type BlockKind = (typeof BLOCK_KINDS)[number];

/** The widths a block may take, in twelfths of the page's row: whole, three quarters, two thirds, half, a third, a quarter. */
export const BLOCK_WIDTHS = [12, 9, 8, 6, 4, 3] as const;

export type BlockWidth = (typeof BLOCK_WIDTHS)[number];

/** How many columns a form or details block may lay its fields out in. */
export const FIELD_COLUMNS = [1, 2, 3, 4] as const;

export type FieldColumns = (typeof FIELD_COLUMNS)[number];

/** The block kinds that lay their fields out in columns. */
export const COLUMN_KINDS: readonly BlockKind[] = ['form', 'details'];

/** The block kinds that show a choice field's values as coloured badges. */
export const COLOR_KINDS: readonly BlockKind[] = [
  'table',
  'details',
  'related',
  'kanban',
];

/** The block kinds that list the page table's records: they take a `filter`, and may open a page on a record. */
export const LIST_KINDS: readonly BlockKind[] = ['table', 'kanban', 'calendar'];

/** The field kinds a calendar block places its records by. */
export const CALENDAR_FIELD_KINDS = ['date', 'datetime'] as const;

/** The most records a calendar block shows on one month; it says how many more the month holds. */
export const CALENDAR_MONTH_SIZE = 100;

/** The block kinds that narrow the records they show by fixed conditions (`filter`). */
export const FILTER_KINDS: readonly BlockKind[] = [...LIST_KINDS, 'chart'];

/**
 * How a chart block shows its total:
 *
 * | Type        | Shows                                                                                       |
 * | ----------- | ------------------------------------------------------------------------------------------- |
 * | `number`    | A KPI card: one number, and its share of `goal` when the chart has one                     |
 * | `gauge`     | One number on a dial from zero to `goal`                                                    |
 * | `bars`      | A horizontal bar per group of `groupBy`, stacked by `seriesBy` when the chart has one       |
 * | `columns`   | The same, upright                                                                           |
 * | `line`      | A line through the groups, one per value of `seriesBy`                                      |
 * | `area`      | The same, filled to the baseline and stacked                                                |
 * | `pie`       | A slice per group                                                                           |
 * | `donut`     | A ring of a slice per group, the whole in its middle                                        |
 * | `funnel`    | A step per group, in the order of the groups, as the stages of a process                    |
 * | `treemap`   | A rectangle per group, its area its total                                                   |
 * | `waterfall` | The total of each group added to the one before, a floating column per group, and the sum  |
 * | `heatmap`   | A cell per group of `groupBy` and value of `seriesBy`, shaded by its total                  |
 * | `table`     | A table of the groups and their totals, by `seriesBy` in columns when the chart has one     |
 * | `scatter`   | A point per record at the values of its two number fields (`fields`), without a total       |
 */
export const CHART_TYPES = [
  'number',
  'gauge',
  'bars',
  'columns',
  'line',
  'area',
  'pie',
  'donut',
  'funnel',
  'treemap',
  'waterfall',
  'heatmap',
  'table',
  'scatter',
] as const;

export type ChartType = (typeof CHART_TYPES)[number];

/** The chart types that show one total, without groups. */
export const SINGLE_CHART_TYPES: readonly ChartType[] = ['number', 'gauge'];

/** The chart types that split each group by a second field (`seriesBy`); a heatmap requires it. */
export const SERIES_CHART_TYPES: readonly ChartType[] = [
  'bars',
  'columns',
  'line',
  'area',
  'heatmap',
  'table',
];

/** Whether a chart of `type` has a group per value of `groupBy`. */
export function chartHasGroups(type: ChartType): boolean {
  return !SINGLE_CHART_TYPES.includes(type) && type !== 'scatter';
}

/** The field kinds a chart groups its records by: a choice, a yes or no, or a date, by `bucket`. */
export const CHART_GROUP_KINDS = [
  'choice',
  'boolean',
  'date',
  'datetime',
] as const;

/** The field kinds a chart splits its groups by (`seriesBy`). */
export const CHART_SERIES_KINDS = ['choice', 'boolean'] as const;

/** The periods a chart grouped by a date puts its records in: a day, a month, a quarter or a year. */
export const DATE_BUCKETS = ['day', 'month', 'quarter', 'year'] as const;

export type DateBucket = (typeof DATE_BUCKETS)[number];

/** The most points a scatter chart shows, the most recent records first. */
export const MAX_CHART_POINTS = 1000;

/**
 * What a chart block shows: its total, of the block's one field, as a KPI card, a dial, or a figure with a mark per
 * group of `groupBy`, split by `seriesBy`. `count` of `id` is how many records there are; `sum` of an amount their
 * total amount. A scatter chart shows the block's two number fields of each record instead.
 */
export interface BlockChart {
  readonly type: ChartType;
  readonly total: TotalKind;
  /** For a chart grouped by a date or a date and time: the period of each group; without it, the month. */
  readonly bucket?: DateBucket;
  /** For a chart that splits its groups (`SERIES_CHART_TYPES`): the choice or yes or no field it splits them by. */
  readonly seriesBy?: string;
  /** For a KPI card or a gauge: the total aimed at, the end of the dial. */
  readonly goal?: number;
}

/** The most cards a kanban column shows; the column says how many more it holds. */
export const KANBAN_COLUMN_SIZE = 20;

/** The colours a badge may take. */
export const BADGE_COLORS = [
  'gray',
  'red',
  'orange',
  'yellow',
  'green',
  'blue',
  'purple',
] as const;

export type BadgeColor = (typeof BADGE_COLORS)[number];

/** The colours a block's button may take. */
export const BUTTON_COLORS = ['default', 'green', 'yellow', 'red'] as const;

export type ButtonColor = (typeof BUTTON_COLORS)[number];

/** The field kinds a button sets: a choice to one of its choices, a yes or no to either. */
export const BUTTON_FIELD_KINDS = ['choice', 'boolean'] as const;

/** The most buttons a details block offers, and the most fields one button sets. */
export const MAX_BUTTONS = 5;
export const MAX_BUTTON_FIELDS = 5;

/**
 * A button of a details block that changes the record shown: it sets each field it names to its value, a choice field
 * to one of its choices or to none (`null`), a yes or no field to `true` or `false`. The change goes through the
 * records API as any other, so it follows the person's grants and sets off the table's rules, such as one that adds a
 * record to another table when a status becomes «Imported».
 */
export interface BlockButton {
  readonly title: string;
  readonly set: Readonly<Record<string, string | boolean | null>>;
  /** The button's colour; without it, the default. */
  readonly color?: ButtonColor;
}

/** The longest tab title. */
export const MAX_TAB_LENGTH = 40;

/** The most tabs a page holds. */
export const MAX_TABS = 10;

export interface PageBlock {
  readonly kind: BlockKind;
  /** A heading over the block; without it the block has none. */
  readonly title?: string;
  /** The fields the block shows, in order, by name; for a `related` block, fields of its `table`. */
  readonly fields: readonly string[];
  /** For a `related` block: the table whose records it lists; for an `external` block, the external table. */
  readonly table?: string;
  /**
   * For a `related` block: the link field of `table` that links to the page's table; for an `external` block, the field
   * of the external table that equals `match` on the record the page shows.
   */
  readonly via?: string;
  /**
   * For an `external` block with `via`: the field of the page's table, `id` included, whose value on the record the
   * page shows the external records' `via` field equals, such as a customer's code in another system.
   */
  readonly match?: string;
  /**
   * For a `kanban` block: the choice field whose choices are its columns; for a `table` block, its groups; for a
   * `chart` block with groups, the choice, yes or no, or date field it groups the records by.
   */
  readonly groupBy?: string;
  /** For a `chart` block: how it shows the total of its one field. */
  readonly chart?: BlockChart;
  /** For a `calendar` block: the date, or date and time, field that places each record on a day. */
  readonly dateField?: string;
  /** For a `table` block: by field, the total shown under its column, over every record the list holds. */
  readonly totals?: BlockTotals;
  /** For a `table` block: the colour of the rows whose record meets conditions; the first that matches wins. */
  readonly rowColors?: readonly RowColor[];
  /** For a `table` block: the saved views offered above it, after «All». */
  readonly views?: readonly SavedView[];
  /**
   * For a `table` block: the conditions every record it lists meets, whatever view, search or conditions the person
   * chooses, such as only the open tickets. Not a permission: the records API still answers the others.
   */
  readonly filter?: readonly RecordCondition[];
  /** The twelfths of the page's row the block takes; without it, the whole row. */
  readonly width?: BlockWidth;
  /** For a `form` or `details` block: the columns its fields are laid out in; without it, two. */
  readonly columns?: FieldColumns;
  /** For a `form` or `details` block: by field name, the columns a field takes; without it, one. */
  readonly spans?: Readonly<Record<string, FieldColumns>>;
  /** The tab of the page the block sits on, by title; without it, the block shows on every tab. */
  readonly tab?: string;
  /** For a `table`, `details` or `related` block: by choice field, then by choice, the colour of its badge. */
  readonly colors?: Readonly<
    Record<string, Readonly<Record<string, BadgeColor>>>
  >;
  /** For a `table` block with saved views: whether each view shows how many records it holds. */
  readonly counts?: boolean;
  /** For a `table` block: the page of the same table that opens on the record when a row is clicked. */
  readonly opens?: string;
  /** For a `details` block: whether the record is changed on the block itself rather than in a dialog. */
  readonly editInPlace?: boolean;
  /** For a `details` block: the fields it shows that are not changed from it. */
  readonly readOnly?: readonly string[];
  /** For a `details` block: buttons that each set fields of the record shown. */
  readonly buttons?: readonly BlockButton[];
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
  /** Whether the page takes the whole width of the screen; without it, its blocks keep to a readable width. */
  readonly wide?: boolean;
}

/** A change to a page: anything but its name. */
export interface PagePatch {
  readonly title?: string;
  readonly description?: string | null;
  readonly table?: string;
  readonly blocks?: readonly PageBlock[];
  readonly wide?: boolean;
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
  /**
   * The external tables the page's `external` blocks show that the person may read, with the fields they may see; a
   * block whose table is missing is hidden.
   */
  readonly external?: readonly ExternalDataTableView[];
}

/** Whether `name` is a valid page name. */
export function isPageName(name: string): boolean {
  return NAME_PATTERN.test(name) && name.length <= MAX_PAGE_NAME_LENGTH;
}

/** Whether a block of `kind` may show `name`, a field every table has: a form never may, every other block may. */
export function showsSystemField(kind: BlockKind, name: string): boolean {
  return kind !== 'form' && (SYSTEM_FIELDS as readonly string[]).includes(name);
}

/** The tabs of a page, in the order their first blocks come. */
export function pageTabs(blocks: readonly Pick<PageBlock, 'tab'>[]): string[] {
  const tabs: string[] = [];
  for (const block of blocks)
    if (block.tab !== undefined && !tabs.includes(block.tab))
      tabs.push(block.tab);
  return tabs;
}

/** Where page `name` opens on the record `id`, below `OPEN_PAGES_PATH`. */
export function recordPagePath(name: string, id: number): string {
  return `${OPEN_PAGES_PATH}/${name}/${String(id)}`;
}
