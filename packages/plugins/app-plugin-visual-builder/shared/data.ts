/**
 * The records of the builder's tables and who may use them. Access to the data is separate from building: each builder
 * table is a record of the `visualBuilder.table` resource type, with four actions a role grants on one table or on
 * every table (`*`), including the tables created later. No permission set holds any of them by default; an
 * unrestricted identity (root) always does. «Visual builder · Use» and «Manage tables» grant nothing on the data.
 */
import type { FieldView, TableView } from './tables.js';

/** The authorization resource type of the builder's tables. */
export const TABLE_RESOURCE_TYPE = 'visualBuilder.table';

/** What a role may do with a table's records, in the order the role editor lists them. */
export const TABLE_ACTIONS = ['read', 'create', 'update', 'delete'] as const;

export type TableDataAction = (typeof TABLE_ACTIONS)[number];

/** The grant id that covers every builder table, those created later included. */
export const EVERY_TABLE = '*';

export interface TableDataAccess<A extends TableDataAction = TableDataAction> {
  readonly resource: {
    readonly type: typeof TABLE_RESOURCE_TYPE;
    readonly id: string;
  };
  readonly action: A;
}

/** The check for one action on one table's records. */
export function tableAccess<A extends TableDataAction>(
  table: string,
  action: A,
): TableDataAccess<A> {
  return { resource: { type: TABLE_RESOURCE_TYPE, id: table }, action };
}

/** A stored value: text, a number (a link holds the linked record's id), yes or no, a date (`YYYY-MM-DD`), an instant (ISO 8601) or nothing. */
export type RecordValue = string | number | boolean | null;

/** A record of a builder table: its id, the instants the database keeps, and a value for each field. */
export interface BuilderRecord {
  readonly id: number;
  readonly createdAt: string | null;
  readonly updatedAt: string | null;
  readonly [field: string]: RecordValue;
}

/** The values a person sends for a record, by field name. */
export type RecordValues = Readonly<Record<string, RecordValue>>;

/** What the caller may do with a table's records beyond reading them. */
export interface TableDataPermissions {
  readonly create: boolean;
  readonly update: boolean;
  readonly delete: boolean;
}

/** `GET /api/visualBuilder/data/{table}`: the table as its records need it, and what the caller may do. */
export interface DataTableView extends TableView {
  readonly permissions: TableDataPermissions;
}

/** The largest page of records one request lists. */
export const MAX_RECORDS_PAGE_SIZE = 100;

/** The longest long text a record may hold. */
export const MAX_LONG_TEXT_LENGTH = 100_000;

/** The largest absolute value of a decimal field, which keeps 12 digits before the point. */
export const MAX_DECIMAL = 999_999_999_999.99;

/**
 * How the records of a response name the records they link to, by link field and then by id: `{ place: { 3: 'Sala 2' } }`.
 * A record the caller may not read, or that has no label, is left out, and shows as its number.
 */
export type RecordLabels = Readonly<
  Record<string, Readonly<Record<string, string>>>
>;

/** A record a link field may link to, by its label, as `GET /api/visualBuilder/data/{table}/options` lists it. */
export interface LinkOption {
  readonly id: number;
  readonly label: string;
}

/** The most records `options` lists. */
export const MAX_LINK_OPTIONS = 20;

/** How a condition compares a field with its value; `empty` and `notEmpty` take no value. */
export const CONDITION_OPERATORS = [
  'eq',
  'ne',
  'contains',
  'notContains',
  'gt',
  'gte',
  'lt',
  'lte',
  'empty',
  'notEmpty',
] as const;

export type ConditionOperator = (typeof CONDITION_OPERATORS)[number];

/**
 * One condition a listed record meets: `{ field: 'status', op: 'eq', value: 'Open' }`. A date is `YYYY-MM-DD`, an
 * instant ISO 8601, a link the linked record's id. `ne` and `notContains` also match records without a value.
 */
export interface RecordCondition {
  readonly field: string;
  readonly op: ConditionOperator;
  readonly value?: RecordValue;
  /** How the value reads, such as the name of the linked record; shown only, never compared. */
  readonly label?: string;
}

/** The most conditions one list of records takes. */
export const MAX_CONDITIONS = 10;

/** The longest text a search looks for. */
export const MAX_SEARCH_LENGTH = 100;

/** The order of a list of records: by one field, then newest first. */
export interface RecordSort {
  readonly field: string;
  readonly direction: 'asc' | 'desc';
}

/** What narrows and orders a list of records; every condition must hold, and the search matches any text field. */
export interface RecordQuery {
  readonly conditions?: readonly RecordCondition[];
  readonly search?: string;
  readonly sort?: RecordSort;
}

const NO_VALUE: readonly ConditionOperator[] = ['empty', 'notEmpty'];

/** Whether `op` compares with a value. */
export function takesValue(op: ConditionOperator): boolean {
  return !NO_VALUE.includes(op);
}

/** The operators a condition on `field` may use; `id` compares as a number and the instants as instants. */
export function operatorsOf(
  field: Pick<FieldView, 'name' | 'kind'>,
): readonly ConditionOperator[] {
  const kind =
    field.kind === 'system'
      ? field.name === 'id'
        ? 'integer'
        : 'datetime'
      : field.kind;
  switch (kind) {
    case 'text':
      return ['contains', 'notContains', 'eq', 'ne', 'empty', 'notEmpty'];
    case 'longText':
      return ['contains', 'notContains', 'empty', 'notEmpty'];
    case 'integer':
    case 'decimal':
    case 'date':
      return ['eq', 'ne', 'gt', 'gte', 'lt', 'lte', 'empty', 'notEmpty'];
    case 'datetime':
      return ['gte', 'lt', 'empty', 'notEmpty'];
    case 'boolean':
      return ['eq', 'empty', 'notEmpty'];
    case 'choice':
    case 'link':
      return ['eq', 'ne', 'empty', 'notEmpty'];
  }
}

/** Whether a list may be ordered by `field`: every field but long text. */
export function isSortable(field: Pick<FieldView, 'kind'>): boolean {
  return field.kind !== 'longText';
}
