/**
 * The records of the builder's tables. Every value a person sends is checked against the table's fields as they are
 * now (kind, whether it is required, its choices) before it reaches the database, and the fields every table has
 * (`id`, `createdAt`, `updatedAt`) are filled by the server and never accepted. Who may read or change a table's
 * records is decided by the routes, per table, and passed in as a `RecordAccess`: whether the caller reaches only the
 * records they created, and which restricted fields they may not read or change. Every change a person or a rule makes
 * is kept in the record's history.
 */
import { withFormulas } from '../../shared/formulas.js';
import { forgetComments } from './comments.js';
import { ApiError } from '@nocobase/app-server/router';
import type {
  AggregateBuilder,
  DatabaseConnection,
  FilterBuilder,
  FilterNode,
} from '@nocobase/db';

import { VISUAL_BUILDER_NAMESPACE } from '../../shared/access.js';
import { defaultValueAt } from '../../shared/defaults.js';
import { limitProblem } from '../../shared/limits.js';
import {
  canonicalFormat,
  formatProblem,
  meetsFormat,
} from '../../shared/formats.js';
import {
  bucketKey,
  isChartSeries,
  isInstantField,
  isTimeField,
  isTimeZone,
  resolveChartGroup,
  UNREADABLE_GROUP,
  type ChartPoints,
} from '../../shared/charts.js';
import {
  totalKey,
  totalKindsOf,
  type RecordTotals,
  type TotalKind,
  type TotalsGrouping,
} from '../../shared/list-format.js';
import { MAX_CHART_POINTS } from '../../shared/pages.js';
import { takeSequenceValues } from './sequences.js';
import {
  MAX_DECIMAL,
  MAX_LINK_OPTIONS,
  MAX_LONG_TEXT_LENGTH,
  type BuilderRecord,
  type LinkOption,
  operatorsOf,
  isSortable,
  takesValue,
  type RecordCondition,
  type RecordQuery,
  type RecordSort,
  type RecordLabels,
  type RecordValue,
  type RecordValues,
  type FieldChange,
  MAX_TRASH_ENTRIES,
  type RecordEvent,
} from '../../shared/data.js';
import {
  FILES_COLLECTION,
  OWNER_COLUMN,
  RECORD_CHANGES_COLLECTION,
  labelFieldOf,
  meetsCondition,
  linkColumnOf,
  type FieldView,
  type TableView,
  USER_COLUMN_LENGTH,
  writtenByBuilder,
} from '../../shared/tables.js';
import type { VisualBuilderTables } from './service.js';

/** Text is searched whatever its case; without this it follows the database, and PostgreSQL tells the cases apart. */
const INSENSITIVE = { mode: 'insensitive' } as const;

const domain = VISUAL_BUILDER_NAMESPACE;

const DATE = /^\d{4}-\d{2}-\d{2}$/;

export interface Violation {
  readonly field: string;
  readonly description: string;
}

function invalidValues(violations: readonly Violation[]): ApiError {
  return new ApiError({
    status: 'INVALID_ARGUMENT',
    reason: 'INVALID_INPUT',
    domain,
    message: 'Some values do not fit the table’s fields.',
    fieldViolations: violations.map(({ field, description }) => ({
      field: `values.${field}`,
      description,
    })),
  });
}

function recordNotFound(table: string, id: number): ApiError {
  return new ApiError({
    status: 'NOT_FOUND',
    reason: 'RECORD_NOT_FOUND',
    domain,
    message: `The builder table "${table}" has no record ${id}.`,
  });
}

function isRealDate(value: string): boolean {
  if (!DATE.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return (
    !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}

/** Why `value` does not fit `field`, or undefined when it does; `null` is judged by the caller. */
export function problemOf(
  field: FieldView,
  value: RecordValue,
): string | undefined {
  switch (field.kind) {
    case 'text':
      return typeof value === 'string' && value.length <= 255
        ? undefined
        : 'Expected text of at most 255 characters.';
    case 'longText':
      return typeof value === 'string' && value.length <= MAX_LONG_TEXT_LENGTH
        ? undefined
        : `Expected text of at most ${MAX_LONG_TEXT_LENGTH} characters.`;
    case 'integer':
      return Number.isSafeInteger(value)
        ? undefined
        : 'Expected a whole number.';
    case 'decimal':
      return typeof value === 'number' &&
        Number.isFinite(value) &&
        Math.abs(value) <= MAX_DECIMAL &&
        Math.abs(Math.round(value * 100) - value * 100) < 1e-6
        ? undefined
        : 'Expected a number with at most 2 decimal places.';
    case 'boolean':
      return typeof value === 'boolean' ? undefined : 'Expected true or false.';
    case 'date':
      return typeof value === 'string' && isRealDate(value)
        ? undefined
        : 'Expected a date as YYYY-MM-DD.';
    case 'datetime':
      return typeof value === 'string' &&
        /^\d{4}-\d{2}-\d{2}T/.test(value) &&
        !Number.isNaN(Date.parse(value))
        ? undefined
        : 'Expected an instant in ISO 8601.';
    case 'choice':
      return typeof value === 'string' && field.choices?.includes(value)
        ? undefined
        : `Expected one of: ${(field.choices ?? []).join(', ')}.`;
    case 'link':
      return Number.isSafeInteger(value) && (value as number) > 0
        ? undefined
        : 'Expected the id of a record.';
    case 'user':
      return typeof value === 'string' &&
        value !== '' &&
        value.length <= USER_COLUMN_LENGTH
        ? undefined
        : 'Expected the id of a user.';
    case 'attachment':
      return 'Files are added and removed through the record’s files.';
    case 'system':
      return 'This field is filled automatically.';
  }
}

/**
 * A total as the list shows it: a number rounded as its field holds numbers (an average to two places), a date as
 * `YYYY-MM-DD`, an instant in ISO 8601; null when no record holds a value.
 */
function totalValue(
  field: FieldView,
  kind: TotalKind,
  value: unknown,
): number | string | null {
  if (
    typeof value !== 'number' &&
    typeof value !== 'string' &&
    !(value instanceof Date)
  )
    return null;
  if (kind === 'count') return Number(value);
  if (kind === 'sum' || kind === 'avg') {
    const number = Number(value);
    return Number.isFinite(number)
      ? Math.round((number + Number.EPSILON) * 100) / 100
      : null;
  }
  if (field.kind === 'integer' || field.kind === 'decimal')
    return Number(value);
  if (field.kind === 'date')
    return value instanceof Date
      ? value.toISOString().slice(0, 10)
      : String(value).slice(0, 10);
  const time = value instanceof Date ? value : new Date(String(value));
  return Number.isNaN(time.getTime()) ? String(value) : time.toISOString();
}

/** The attribute a field is stored under: a link's column, or the field itself. */
function columnOf(field: FieldView): string {
  return field.kind === 'link' ? linkColumnOf(field.name) : field.name;
}

/** Why each condition that does not fit the table's fields does not, by its position. */
export function conditionViolations(
  table: TableView,
  conditions: readonly RecordCondition[],
): Violation[] {
  const fields = new Map(table.fields.map((field) => [field.name, field]));
  const violations: Violation[] = [];
  for (const [index, condition] of conditions.entries()) {
    const field = fields.get(condition.field);
    const problem = !field
      ? `The table has no field "${condition.field}".`
      : !operatorsOf(field).includes(condition.op)
        ? `A ${field.kind} field cannot be compared with "${condition.op}".`
        : takesValue(condition.op)
          ? condition.value === undefined || condition.value === null
            ? 'A value is required.'
            : conditionProblem(field, condition)
          : condition.value === undefined
            ? undefined
            : 'This comparison takes no value.';
    if (problem)
      violations.push({ field: String(index), description: problem });
  }
  return violations;
}

/** Why a list cannot be ordered by `sort`, or undefined when it can. */
export function sortProblem(
  table: TableView,
  sort: RecordSort,
): string | undefined {
  const field = table.fields.find((item) => item.name === sort.field);
  return !field
    ? `The table has no field "${sort.field}".`
    : isSortable(field)
      ? undefined
      : 'A long text or attachment field cannot order a list.';
}

/** Why a condition's value does not fit its field, or undefined when it does. */
function conditionProblem(
  field: FieldView,
  condition: RecordCondition,
): string | undefined {
  const value = condition.value as RecordValue;
  if (condition.op === 'contains' || condition.op === 'notContains')
    return typeof value === 'string' && value.length > 0 && value.length <= 255
      ? undefined
      : 'Expected text of at most 255 characters.';
  if (field.kind === 'system')
    return field.name === 'id'
      ? Number.isSafeInteger(value)
        ? undefined
        : 'Expected a whole number.'
      : problemOf({ ...field, kind: 'datetime' }, value);
  // A choice compared with a value it no longer offers matches nothing, which is not wrong.
  if (field.kind === 'choice')
    return typeof value === 'string' ? undefined : 'Expected a choice.';
  return problemOf(field, value);
}

/** The database condition of a checked condition. */
function nodeOf(
  builder: FilterBuilder,
  field: FieldView,
  condition: RecordCondition,
): FilterNode {
  const column = columnOf(field);
  const value = condition.value as RecordValue;
  const kind =
    field.kind === 'system'
      ? field.name === 'id'
        ? 'integer'
        : 'datetime'
      : field.kind;
  const orEmpty = (node: FilterNode): FilterNode => builder.or([node, empty()]);
  const empty = (): FilterNode => {
    switch (kind) {
      case 'text':
        return builder.or([
          builder.string(column).empty(),
          builder.string(column).eq(''),
        ]);
      case 'choice':
      case 'user':
        return builder.string(column).empty();
      case 'longText':
        return builder.or([
          builder.text(column).empty(),
          builder.text(column).eq(''),
        ]);
      case 'date':
      case 'datetime':
        return builder.date(column).empty();
      case 'boolean':
        return builder.boolean(column).empty();
      default:
        return builder.number(column).empty();
    }
  };
  if (condition.op === 'empty') return empty();
  if (condition.op === 'notEmpty')
    return builder.and([
      kind === 'text' || kind === 'choice' || kind === 'user'
        ? builder.string(column).notEmpty()
        : kind === 'longText'
          ? builder.text(column).notEmpty()
          : kind === 'date' || kind === 'datetime'
            ? builder.date(column).notEmpty()
            : kind === 'boolean'
              ? builder.boolean(column).notEmpty()
              : builder.number(column).notEmpty(),
      ...(kind === 'text'
        ? [builder.string(column).ne('')]
        : kind === 'longText'
          ? [builder.text(column).ne('')]
          : []),
    ]);
  switch (kind) {
    case 'text':
    case 'longText': {
      const text =
        kind === 'text' ? builder.string(column) : builder.text(column);
      const string = String(value);
      switch (condition.op) {
        case 'contains':
          return text.includes(string, INSENSITIVE);
        case 'notContains':
          return orEmpty(text.notIncludes(string, INSENSITIVE));
        case 'ne':
          return orEmpty(text.ne(string));
        default:
          return text.eq(string);
      }
    }
    case 'choice':
    case 'user':
      return condition.op === 'ne'
        ? orEmpty(builder.string(column).ne(String(value)))
        : builder.string(column).eq(String(value));
    case 'boolean':
      return value === true
        ? builder.boolean(column).isTrue()
        : builder.boolean(column).isFalse();
    case 'date':
    case 'datetime': {
      const date = builder.date(column);
      const at = kind === 'datetime' ? new Date(String(value)) : String(value);
      switch (condition.op) {
        case 'eq':
          return date.on(at);
        case 'ne':
          return orEmpty(date.notOn(at));
        case 'gt':
          return date.after(at);
        case 'gte':
          return date.notBefore(at);
        case 'lt':
          return date.before(at);
        default:
          return date.notAfter(at);
      }
    }
    default: {
      const number = builder.number(column);
      const amount = Number(value);
      switch (condition.op) {
        case 'ne':
          return orEmpty(number.ne(amount));
        case 'gt':
          return number.gt(amount);
        case 'gte':
          return number.gte(amount);
        case 'lt':
          return number.lt(amount);
        case 'lte':
          return number.lte(amount);
        default:
          return number.eq(amount);
      }
    }
  }
}

/** The value as the database takes it: an instant as a `Date`, text trimmed of nothing. */
function stored(field: FieldView, value: RecordValue): unknown {
  if (value === null) return null;
  if (field.kind === 'datetime') return new Date(value as string);
  return value;
}

/** A stored value as the API answers it. */
function answered(field: FieldView | undefined, value: unknown): RecordValue {
  if (value === null || value === undefined) return null;
  const kind = field?.kind;
  if (value instanceof Date)
    return kind === 'date'
      ? value.toISOString().slice(0, 10)
      : value.toISOString();
  if (typeof value === 'bigint') return Number(value);
  if (
    (kind === 'decimal' || kind === 'integer' || kind === 'link') &&
    typeof value === 'string'
  )
    return Number(value);
  if (kind === 'boolean' && typeof value === 'number') return value !== 0;
  if (kind === 'datetime' && typeof value === 'string')
    return new Date(value).toISOString();
  if (
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean'
  )
    return value;
  return JSON.stringify(value);
}

export interface RecordPage {
  readonly records: BuilderRecord[];
  readonly total: number;
}

/** The text a record is shown by where a link points to it: its label field, or nothing. */
function labelOf(table: TableView, row: Record<string, unknown>): string {
  const field = labelFieldOf(table);
  const value = field === undefined ? undefined : row[field];
  return typeof value === 'string' && value.trim() !== ''
    ? value
    : `#${Number(row.id)}`;
}

/**
 * A record about to be created or changed, as automations see it: the values the person sent, and the record as it
 * will be once they are saved.
 */
export interface PendingChange {
  readonly table: TableView;
  readonly event: 'created' | 'updated';
  readonly before?: BuilderRecord;
  readonly values: RecordValues;
  readonly after: Readonly<Record<string, RecordValue>>;
}

/** Answers the values automations add to a change before it is saved, which win over the person's. */
export type RecordAutomation = (change: PendingChange) => Promise<RecordValues>;

/** Finds the users of the application a user field may hold. */
export interface PeopleLookup {
  /** The ids of `ids` that name an existing user. */
  existing(ids: readonly string[]): Promise<ReadonlySet<string>>;
}

/** How many records a recalculation reads at a time. */
const RECALCULATE_BATCH = 500;

/** How many linked records a chart grouped through a link reads at a time. */
const LINKED_BATCH = 500;

/** A value given for a numbered or calculated field, which only the builder writes. */
export function numberedViolations(
  table: TableView,
  values: RecordValues,
): Violation[] {
  return table.fields.flatMap((field) =>
    writtenByBuilder(field) && values[field.name] !== undefined
      ? [
          {
            field: field.name,
            description: field.sequence
              ? 'This field is numbered automatically.'
              : 'This field is calculated automatically.',
          },
        ]
      : [],
  );
}

/**
 * The calculated fields of `table` worked out for the record `values` leave, after `before`: on a creation every one,
 * on a change only those whose value changes.
 */
export function calculated(
  table: TableView,
  values: RecordValues,
  before?: BuilderRecord,
): RecordValues {
  const computed = withFormulas(table.fields, { ...before, ...values });
  return before
    ? Object.fromEntries(
        Object.entries(computed).filter(
          ([name, value]) => before[name] !== value,
        ),
      )
    : computed;
}

/**
 * `values` with each text of a field that has a format written the one way the format is stored (`canonicalFormat`),
 * so that `123.456.789-09` and `12345678909` are the same CPF to a unique field. Values that do not fit are left for
 * the checks to refuse.
 */
export function withCanonicalFormats(
  table: TableView,
  values: RecordValues,
): RecordValues {
  let out: Record<string, RecordValue> | undefined;
  for (const field of table.fields) {
    const value = values[field.name];
    if (!field.format || typeof value !== 'string') continue;
    const canonical = canonicalFormat(field.format, value);
    if (canonical === value) continue;
    out ??= { ...values };
    out[field.name] = canonical;
  }
  return out ?? values;
}

/** `values` with the default of each field it does not name, as a record created at `at` starts. */
export function withDefaults(
  table: TableView,
  values: RecordValues,
  at: Date,
): RecordValues {
  const defaults: Record<string, RecordValue> = {};
  for (const field of table.fields)
    if (field.defaultValue && values[field.name] === undefined)
      defaults[field.name] = defaultValueAt(field.defaultValue, at);
  return { ...defaults, ...values };
}

/** Whether a stored value counts as no value: nothing, or empty text. */
function isEmpty(value: RecordValue | undefined): boolean {
  return value === null || value === undefined || value === '';
}

/**
 * Why the record as it will be (`after`) breaks the table's states or conditional requirements: a choice changed to
 * one its previous choice does not lead to, or a field without a value while the record meets its condition.
 */
export function behaviourViolations(
  table: TableView,
  before: BuilderRecord | undefined,
  values: RecordValues,
  after: Readonly<Record<string, RecordValue>>,
  at: Date = new Date(),
): Violation[] {
  const violations: Violation[] = [];
  for (const field of table.fields) {
    if (field.transitions && before && field.name in values) {
      const from = before[field.name];
      const to = after[field.name];
      if (
        typeof from === 'string' &&
        from !== '' &&
        typeof to === 'string' &&
        to !== from &&
        !(field.transitions[from] ?? []).includes(to)
      )
        violations.push({
          field: field.name,
          description: `A record cannot change from "${from}" to "${to}".`,
        });
    }
    if (
      field.format &&
      field.name in values &&
      typeof after[field.name] === 'string' &&
      after[field.name] !== '' &&
      !meetsFormat(field.format, after[field.name] as string)
    )
      violations.push({
        field: field.name,
        description: formatProblem(field.format),
      });
    if (field.limits && field.name in values) {
      const problem = limitProblem(
        field.kind,
        field.limits,
        after[field.name],
        at,
      );
      if (problem) violations.push({ field: field.name, description: problem });
    }
    if (
      field.requiredWhen &&
      meetsCondition(after, field.requiredWhen) &&
      isEmpty(after[field.name])
    )
      violations.push({
        field: field.name,
        description: 'A value is required.',
      });
  }
  return violations;
}

/**
 * What the caller reaches of a table's records: with `owner`, only the records that user created; never the fields of
 * `hidden`, and never a change to those of `readOnly`. The rules and the system act with no access, which reaches all.
 */
export interface RecordAccess {
  readonly owner?: string;
  readonly hidden?: ReadonlySet<string>;
  readonly readOnly?: ReadonlySet<string>;
}

/** Who makes a change, for the record's history: a user, a rule, or neither for the system. */
export interface RecordWriter {
  readonly actor?: string;
  readonly rule?: string;
}

/** A deleted record in the trash as it is kept, before the actor is named. */
export interface StoredTrashEntry {
  readonly recordId: number;
  readonly deletedAt: string;
  readonly actorId?: string;
  readonly rule?: string;
  readonly values: Readonly<Record<string, RecordValue>>;
}

/** One change of a record's history as it is kept, before the actor is named. */
export interface StoredChange {
  readonly id: number;
  readonly event: RecordEvent;
  readonly at: string;
  readonly actorId?: string;
  readonly rule?: string;
  readonly changes: readonly FieldChange[];
}

/** The part of the native client `moveRecordId` uses: Knex's `raw`. */
interface RawClient {
  raw(sql: string, bindings?: readonly unknown[]): Promise<unknown>;
}

/**
 * Gives the row `from` of `collection` the id `to`, which no row holds: the repository lets the database choose ids, so a
 * restored record gets its old id back through the native client, with the table and column as bound identifiers.
 */
async function moveRecordId(
  connection: DatabaseConnection,
  collection: string,
  from: number,
  to: number,
): Promise<void> {
  const physical = await connection.collections.getPhysical(collection);
  if (!physical) return;
  const client = await connection.client<RawClient>();
  await client.raw('UPDATE ?? SET ?? = ? WHERE ?? = ?', [
    physical.schema
      ? `${physical.schema}.${physical.tableName}`
      : physical.tableName,
    'id',
    to,
    'id',
    from,
  ]);
}

function notOwner(table: string, id: number): ApiError {
  return new ApiError({
    status: 'PERMISSION_DENIED',
    reason: 'NOT_RECORD_OWNER',
    domain,
    message: `Record ${id} of "${table}" was created by someone else, and you may change only your own.`,
  });
}

/** `table` without the fields the caller may not read. */
export function visibleTable(
  table: TableView,
  access: RecordAccess = {},
): TableView {
  const hidden = access.hidden;
  return hidden?.size
    ? {
        ...table,
        fields: table.fields.filter((field) => !hidden.has(field.name)),
      }
    : table;
}

/** The fields of `values` the caller may not change, as violations. */
function forbiddenViolations(
  values: RecordValues,
  access: RecordAccess,
): Violation[] {
  return Object.keys(values).flatMap((name) =>
    access.hidden?.has(name) || access.readOnly?.has(name)
      ? [{ field: name, description: 'You may not change this field.' }]
      : [],
  );
}

/** The fields whose value differs between `before` and `after`; either may be absent for a created or deleted record. */
export function changesOf(
  table: TableView,
  before: Readonly<Record<string, RecordValue>> | undefined,
  after: Readonly<Record<string, RecordValue>> | undefined,
): FieldChange[] {
  const changes: FieldChange[] = [];
  for (const field of table.fields) {
    if (field.kind === 'system' || field.kind === 'attachment') continue;
    const from = before?.[field.name] ?? null;
    const to = after?.[field.name] ?? null;
    if (from === to) continue;
    changes.push({
      field: field.name,
      ...(before && from !== null ? { from } : {}),
      ...(after && to !== null ? { to } : {}),
    });
  }
  return changes;
}

/** A value of a choice or yes or no field as a group's: the choice, `true` or `false`; `null` without one. */
function groupValue(field: FieldView, value: unknown): string | null {
  if (field.kind === 'boolean')
    return value === null || value === undefined
      ? null
      : String(value === true || value === 1 || value === '1' || value === 't');
  return typeof value === 'string' && value !== '' ? value : null;
}

/**
 * One row of totals from the rows of the database a period gathers: the records and counts added up, the sums added,
 * the lowest and highest compared, and an average worked out from the sum and count each row carries beside it.
 */
function gather(
  rows: readonly Record<string, unknown>[],
  totals: readonly (readonly [string, TotalKind])[],
  aliases: readonly string[],
): Record<string, unknown> {
  const number = (value: unknown) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  };
  const held = (alias: string) =>
    rows
      .map((row) => row[alias])
      .filter((value) => value !== null && value !== undefined);
  const result: Record<string, unknown> = {
    records: rows.reduce((sum, row) => sum + number(row.records), 0),
  };
  totals.forEach(([, kind], index) => {
    const alias = aliases[index];
    const values = held(alias);
    if (kind === 'count')
      result[alias] = values.reduce<number>(
        (sum, value) => sum + number(value),
        0,
      );
    else if (kind === 'sum')
      result[alias] = values.length
        ? values.reduce<number>((sum, value) => sum + number(value), 0)
        : null;
    else if (kind === 'avg') {
      const sum = held(`s${String(index)}`).reduce<number>(
        (total, value) => total + number(value),
        0,
      );
      const count = held(`c${String(index)}`).reduce<number>(
        (total, value) => total + number(value),
        0,
      );
      result[alias] = count > 0 ? sum / count : null;
    } else {
      // A date compares as text, `YYYY-MM-DD` or ISO 8601, as a number compares as a number.
      const comparable = (value: unknown) =>
        value instanceof Date
          ? value.toISOString()
          : typeof value === 'number'
            ? value
            : Number.isFinite(Number(value)) &&
                typeof value === 'string' &&
                /^-?[\d.]+$/.test(value)
              ? Number(value)
              : String(value);
      result[alias] =
        values.reduce<unknown>((best, value) => {
          if (best === undefined) return value;
          const a = comparable(value);
          const b = comparable(best);
          return (kind === 'min' ? a < b : a > b) ? value : best;
        }, undefined) ?? null;
    }
  });
  return result;
}

export class VisualBuilderRecords {
  public constructor(
    private readonly tables: VisualBuilderTables,
    private readonly connection: () => DatabaseConnection,
    /** Fills in what the builder's rules set when a record is created or changed. */
    private readonly automation: () => RecordAutomation | undefined = () =>
      undefined,
    /** Finds the users a user field may hold; without it, any id is taken. */
    private readonly people: () => PeopleLookup | undefined = () => undefined,
  ) {}

  /**
   * One page of the table's records that meet every condition and match the search, ordered by the sort and then
   * newest first.
   */
  public async list(
    name: string,
    page: RecordQuery & {
      readonly page: number;
      readonly pageSize: number;
    },
    access: RecordAccess = {},
  ): Promise<RecordPage> {
    const table = visibleTable(await this.tables.get(name), access);
    await this.tables.ensureOwnerColumn(name);
    const repository = this.connection().repository(table.collection);
    const where = this.where(
      table,
      page.conditions ?? [],
      page.search,
      access.owner,
    );
    const sort = this.sortOf(table, page.sort);
    const filter =
      where === undefined
        ? {}
        : {
            filter: (builder: FilterBuilder) =>
              builder.and(where(builder)) as never,
          };
    const [total, rows] = await Promise.all([
      repository.count(filter as never),
      repository.findMany({
        ...(filter as object),
        sort: (builder) =>
          sort === undefined || sort.field === 'id'
            ? [builder.field('id')[sort?.direction ?? 'desc']()]
            : [
                builder.field(sort.column)[sort.direction](),
                builder.field('id').desc(),
              ],
        limit: page.pageSize,
        offset: (page.page - 1) * page.pageSize,
      }),
    ]);
    const counts = await this.fileCounts(
      table,
      rows.map((row) => Number(row.id)),
    );
    return {
      total,
      records: rows.map((row) => this.answer(table, row, counts)),
    };
  }

  /**
   * The totals of the records of `name` that meet `query`, as the list holds them for the caller: how many there are,
   * and each total of `totals` (`[field, kind]`), worked out by the database; with `groupBy`, a choice, yes or no, or
   * date field, also for each of its values, a date by the period `grouping.bucket` in `grouping.timeZone`; with
   * `grouping.seriesBy`, a choice or yes or no field, for each value of both. A field the caller may not read, or that
   * has no such total, is refused.
   */
  public async totals(
    name: string,
    query: RecordQuery,
    totals: readonly (readonly [string, TotalKind])[],
    groupBy: string | undefined,
    access: RecordAccess = {},
    grouping: TotalsGrouping = {},
    /** What the caller may read of another table, for a group by a link: nothing without it. */
    reach: (table: string) => Promise<RecordAccess | undefined> = () =>
      Promise.resolve(undefined),
  ): Promise<RecordTotals> {
    const table = visibleTable(await this.tables.get(name), access);
    await this.tables.ensureOwnerColumn(name);
    const fields = new Map(table.fields.map((field) => [field.name, field]));
    const violations: Violation[] = [];
    for (const [field, kind] of totals) {
      const found = fields.get(field);
      if (!found || !totalKindsOf(found).includes(kind))
        violations.push({
          field: 'totals',
          description: found
            ? `"${field}" has no ${kind} total.`
            : `The table has no field "${field}".`,
        });
    }
    // A group through a link reads the linked table as the caller may: their own records only at the own level, and
    // never a restricted field they hold no grant on, which is refused like one that does not exist.
    const linkName = groupBy?.split('.')[0];
    const linkField = linkName === undefined ? undefined : fields.get(linkName);
    const targetAccess =
      linkField?.kind === 'link' && linkField.target
        ? await reach(linkField.target)
        : undefined;
    const targetView =
      linkField?.target && targetAccess
        ? visibleTable(await this.tables.get(linkField.target), targetAccess)
        : undefined;
    const resolved =
      groupBy === undefined
        ? undefined
        : resolveChartGroup(table, groupBy, (name) =>
            name === linkField?.target ? targetView : undefined,
          );
    if (typeof resolved === 'string')
      violations.push({ field: 'groupBy', description: resolved });
    const chartGroup = typeof resolved === 'object' ? resolved : undefined;
    const group = chartGroup?.field;
    const { seriesBy } = grouping;
    const series = seriesBy === undefined ? undefined : fields.get(seriesBy);
    if (seriesBy !== undefined && (!series || !isChartSeries(series)))
      violations.push({
        field: 'seriesBy',
        description: `The table has no choice or yes or no field "${seriesBy}".`,
      });
    else if (
      seriesBy !== undefined &&
      (groupBy === undefined || seriesBy === groupBy.split('.')[0])
    )
      violations.push({
        field: 'seriesBy',
        description: 'A second field splits the groups of another field.',
      });
    const timeZone = grouping.timeZone ?? 'UTC';
    if (!isTimeZone(timeZone))
      violations.push({
        field: 'timeZone',
        description: `"${timeZone}" is not a time zone.`,
      });
    if (violations.length)
      throw new ApiError({
        status: 'INVALID_ARGUMENT',
        reason: 'INVALID_INPUT',
        domain,
        message: 'The totals do not fit the table.',
        fieldViolations: violations,
      });
    const where = this.where(
      table,
      query.conditions ?? [],
      query.search,
      access.owner,
    );
    const filter =
      where === undefined
        ? {}
        : {
            filter: (builder: FilterBuilder) =>
              builder.and(where(builder)) as never,
          };
    // Each total under a key of letters only, which any database takes as a column alias. A group by a period, or
    // through a link, gathers several rows of the database, so an average is worked out again from its sum and how
    // many hold a value.
    const aliases = totals.map((_, index) => `t${String(index)}`);
    const period =
      group && isTimeField(group) ? (grouping.bucket ?? 'month') : undefined;
    const throughLink =
      chartGroup?.link !== undefined || chartGroup?.field.kind === 'link';
    const gathering = period !== undefined || throughLink;
    const selection = (
      aggregate: AggregateBuilder<Record<string, unknown>>,
    ) => {
      const selected: Record<string, ReturnType<typeof aggregate.count>> = {
        records: aggregate.count(),
      };
      totals.forEach(([field, kind], index) => {
        const column = columnOf(fields.get(field)!);
        selected[aliases[index]] = aggregate[kind](column) as never;
        if (gathering && kind === 'avg') {
          selected[`s${String(index)}`] = aggregate.sum(column) as never;
          selected[`c${String(index)}`] = aggregate.count(column);
        }
      });
      return selected;
    };
    const read = (row: Readonly<Record<string, unknown>>) => ({
      count: Number(row.records ?? 0),
      totals: Object.fromEntries(
        totals.map(([field, kind], index) => [
          totalKey(field, kind),
          totalValue(fields.get(field)!, kind, row[aliases[index]]),
        ]),
      ),
    });
    const repository = this.connection().repository(table.collection);
    const all = await repository.aggregate({
      ...(filter as object),
      aggregate: selection,
    });
    if (!chartGroup || !group) return read(all);
    const column = columnOf(
      chartGroup.link ? (chartGroup.link as FieldView) : group,
    );
    const by = series ? [column, series.name] : [column];
    const rows = (await repository.groupBy({
      ...(filter as object),
      by,
      aggregate: selection as never,
    } as never)) as readonly Record<string, unknown>[];
    // The linked records the groups name, as the caller may read them; the others count together, unnamed.
    const linked = throughLink
      ? await this.linkedRows(
          targetView,
          targetAccess,
          rows.map((row) => row[column]),
        )
      : new Map<number, Record<string, unknown>>();
    const labels: Record<string, string> = {};
    const valueOf = (field: FieldView, value: unknown): string | null =>
      period && field === group
        ? bucketKey(value, period, isInstantField(field), timeZone)
        : groupValue(field, value);
    const groupOf = (value: unknown): string | null => {
      if (!throughLink) return valueOf(group, value);
      if (value === null || value === undefined) return null;
      const row = linked.get(Number(value));
      if (!row || !targetView) return UNREADABLE_GROUP;
      if (chartGroup.link) return valueOf(group, row[columnOf(group)]);
      const id = String(Number(value));
      labels[id] = labelOf(targetView, row);
      return id;
    };
    // The rows of one group and series, gathered: one each, but for the days, instants or months of one period, and
    // the linked records of one value.
    const gathered = new Map<
      string,
      {
        value: string | null;
        series?: string | null;
        rows: Record<string, unknown>[];
      }
    >();
    for (const row of rows) {
      const value = groupOf(row[column]);
      const split = series ? valueOf(series, row[series.name]) : undefined;
      const key = JSON.stringify([value, split ?? null]);
      const found = gathered.get(key);
      if (found) found.rows.push(row);
      else
        gathered.set(key, {
          value,
          ...(series ? { series: split ?? null } : {}),
          rows: [row],
        });
    }
    return {
      ...read(all),
      groups: [...gathered.values()].map(({ rows: parts, ...item }) => ({
        ...item,
        ...read(parts.length === 1 ? parts[0] : gather(parts, totals, aliases)),
      })),
      ...(Object.keys(labels).length ? { labels } : {}),
    };
  }

  /** The records of `table` with the ids `ids` that the caller may read, by id: none without `access`. */
  private async linkedRows(
    table: TableView | undefined,
    access: RecordAccess | undefined,
    ids: readonly unknown[],
  ): Promise<Map<number, Record<string, unknown>>> {
    const found = new Map<number, Record<string, unknown>>();
    if (!table || !access) return found;
    const wanted = [
      ...new Set(
        ids.flatMap((id) =>
          id === null || id === undefined || !Number.isFinite(Number(id))
            ? []
            : [Number(id)],
        ),
      ),
    ];
    if (!wanted.length) return found;
    const owner = access.owner;
    if (owner !== undefined) await this.tables.ensureOwnerColumn(table.name);
    const repository = this.connection().repository(table.collection);
    for (let start = 0; start < wanted.length; start += LINKED_BATCH) {
      const batch = wanted.slice(start, start + LINKED_BATCH);
      const rows = await repository.findMany({
        filter: (filter) =>
          filter.and([
            filter.or(batch.map((id) => filter.number('id').eq(id))),
            ...(owner === undefined
              ? []
              : [filter.string(OWNER_COLUMN).eq(owner)]),
          ]),
      });
      for (const row of rows) found.set(Number(row.id), row);
    }
    return found;
  }

  /**
   * The values of the number fields `x` and `y` of the records of `name` that meet `query` and hold both, as the list
   * holds them for the caller, the most recent `MAX_CHART_POINTS` of them, and how many records hold both. A field the
   * caller may not read is refused like one that is not a number field.
   */
  public async points(
    name: string,
    query: RecordQuery,
    x: string,
    y: string,
    access: RecordAccess = {},
  ): Promise<ChartPoints> {
    const table = visibleTable(await this.tables.get(name), access);
    await this.tables.ensureOwnerColumn(name);
    const violations: Violation[] = [];
    const numbers = [x, y].map((field, index) => {
      const found = table.fields.find((item) => item.name === field);
      if (found?.kind !== 'integer' && found?.kind !== 'decimal')
        violations.push({
          field: index === 0 ? 'x' : 'y',
          description: `The table has no number field "${field}".`,
        });
      return found;
    });
    if (violations.length)
      throw new ApiError({
        status: 'INVALID_ARGUMENT',
        reason: 'INVALID_INPUT',
        domain,
        message: 'The points do not fit the table.',
        fieldViolations: violations,
      });
    const where = this.where(
      table,
      [
        ...(query.conditions ?? []),
        { field: x, op: 'notEmpty' },
        { field: y, op: 'notEmpty' },
      ],
      query.search,
      access.owner,
    )!;
    const filter = {
      filter: (builder: FilterBuilder) => builder.and(where(builder)) as never,
    };
    const repository = this.connection().repository(table.collection);
    const [total, rows] = await Promise.all([
      repository.count(filter as never),
      repository.findMany({
        ...(filter as object),
        sort: (builder) => [builder.field('id').desc()],
        limit: MAX_CHART_POINTS,
      }),
    ]);
    const [left, right] = numbers as [FieldView, FieldView];
    return {
      total,
      points: rows.map(
        (row) =>
          [Number(row[columnOf(left)]), Number(row[columnOf(right)])] as const,
      ),
    };
  }

  /** The table `name`, as records are checked against it. */
  public table(name: string): Promise<TableView> {
    return this.tables.get(name);
  }

  /** One record; with `access.owner`, only one that user created (404 otherwise). */
  public async get(
    name: string,
    id: number,
    access: RecordAccess = {},
  ): Promise<BuilderRecord> {
    const table = visibleTable(await this.tables.get(name), access);
    await this.tables.ensureOwnerColumn(name);
    const row = await this.find(table, id);
    if (access.owner !== undefined && row[OWNER_COLUMN] !== access.owner)
      throw recordNotFound(name, id);
    return this.answer(table, row, await this.fileCounts(table, [id]));
  }

  /**
   * One page of the history of a record, newest first, without the fields of `access.hidden`; the history of a deleted
   * record is kept, so it is read without the record.
   */
  public async changes(
    name: string,
    id: number,
    page: { readonly page: number; readonly pageSize: number },
    access: RecordAccess = {},
  ): Promise<{ readonly changes: StoredChange[]; readonly total: number }> {
    const repository = this.connection().repository(RECORD_CHANGES_COLLECTION);
    const filter = { builderTable: name, recordId: id } as never;
    const [total, rows] = await Promise.all([
      repository.count({ filter }),
      repository.findMany({
        filter,
        sort: (builder) => [builder.field('id').desc()],
        limit: page.pageSize,
        offset: (page.page - 1) * page.pageSize,
      }),
    ]);
    return {
      total,
      changes: rows.map((row) => {
        const kept =
          typeof row.changes === 'string'
            ? (JSON.parse(row.changes) as FieldChange[])
            : ((row.changes ?? []) as FieldChange[]);
        return {
          id: Number(row.id),
          event: row.event as StoredChange['event'],
          at: new Date(row.at as string | Date).toISOString(),
          ...(typeof row.actorId === 'string' && row.actorId
            ? { actorId: row.actorId }
            : {}),
          ...(typeof row.rule === 'string' && row.rule
            ? { rule: row.rule }
            : {}),
          changes: kept.filter((change) => !access.hidden?.has(change.field)),
        };
      }),
    };
  }

  /**
   * Creates a record; every required field needs a value, and the others default to nothing. Unless `automate` is
   * false, the rules' automations fill in their values first.
   */
  public async create(
    name: string,
    input: RecordValues,
    options: RecordWriter & {
      readonly automate?: boolean;
      readonly access?: RecordAccess;
    } = {},
  ): Promise<BuilderRecord> {
    const table = await this.tables.get(name);
    const forbidden = [
      ...forbiddenViolations(input, options.access ?? {}),
      ...numberedViolations(table, input),
    ];
    if (forbidden.length) throw invalidValues(forbidden);
    await this.tables.ensureOwnerColumn(name);
    const at = new Date();
    const automated = await this.automated(
      table,
      'created',
      undefined,
      withDefaults(table, withCanonicalFormats(table, input), at),
      options.automate,
    );
    const canonical = withCanonicalFormats(table, automated);
    const values = { ...canonical, ...calculated(table, canonical) };
    const data = this.checked(table, values, 'create');
    await this.checkReferences(table, values);
    // Numbers are taken once the record is known to be valid, so that a refused record uses none.
    for (const field of table.fields)
      if (field.sequence)
        [data[field.name]] = await takeSequenceValues(
          this.connection(),
          table,
          field.name,
          field.sequence,
          1,
          at,
        );
    const { record } = await this.connection()
      .repository(table.collection)
      .createOne({
        values: { ...data, [OWNER_COLUMN]: options.actor ?? null } as never,
      });
    const created = this.answer(table, record);
    await this.keep(table, created.id, 'created', undefined, created, options);
    return this.answer(visibleTable(table, options.access), record);
  }

  /**
   * Changes the fields `values` names and leaves the others as they are. Unless `automate` is false, the rules'
   * automations fill in their values first.
   */
  public async update(
    name: string,
    id: number,
    input: RecordValues,
    options: RecordWriter & {
      readonly automate?: boolean;
      readonly access?: RecordAccess;
    } = {},
  ): Promise<BuilderRecord> {
    const table = await this.tables.get(name);
    await this.tables.ensureOwnerColumn(name);
    const access = options.access ?? {};
    const row = await this.find(table, id);
    if (access.owner !== undefined && row[OWNER_COLUMN] !== access.owner)
      throw notOwner(name, id);
    const forbidden = [
      ...forbiddenViolations(input, access),
      ...numberedViolations(table, input),
    ];
    if (forbidden.length) throw invalidValues(forbidden);
    const before = this.answer(table, row, await this.fileCounts(table, [id]));
    const automated = await this.automated(
      table,
      'updated',
      before,
      withCanonicalFormats(table, input),
      options.automate,
    );
    const canonical = withCanonicalFormats(table, automated);
    const values = {
      ...canonical,
      ...calculated(table, canonical, before),
    };
    const data = this.checked(table, values, 'update', before);
    await this.checkReferences(table, values, id);
    const { record } = await this.connection()
      .repository(table.collection)
      .updateOne({
        filter: { id } as never,
        values: { ...data, updatedAt: new Date() } as never,
      });
    const counts = await this.fileCounts(table, [id]);
    await this.keep(
      table,
      id,
      'updated',
      before,
      this.answer(table, record, counts),
      options,
    );
    return this.answer(visibleTable(table, access), record, counts);
  }

  /**
   * Works the calculated fields of every record of `name` out again, as after a formula is set or changed, and saves
   * the values that differ. It is not a person's change, so it keeps no history and leaves `updatedAt` as it was.
   * Answers how many records changed.
   */
  public async recalculate(name: string): Promise<number> {
    const table = await this.tables.get(name);
    if (!table.fields.some((field) => field.formula)) return 0;
    const repository = this.connection().repository(table.collection);
    let changed = 0;
    for (let offset = 0; ; offset += RECALCULATE_BATCH) {
      const rows = await repository.findMany({
        sort: (builder) => [builder.field('id').asc()],
        limit: RECALCULATE_BATCH,
        offset,
      });
      for (const row of rows) {
        const record = this.answer(table, row);
        const values = calculated(table, {}, record);
        if (!Object.keys(values).length) continue;
        const data: Record<string, unknown> = {};
        for (const field of table.fields)
          if (field.name in values)
            data[field.name] = stored(field, values[field.name] ?? null);
        await repository.updateOne({
          filter: { id: record.id } as never,
          values: data as never,
        });
        changed += 1;
      }
      if (rows.length < RECALCULATE_BATCH) return changed;
    }
  }

  /**
   * Deletes a record that no other record links to; with `owner`, only one that user created (403 otherwise). Its
   * history is kept.
   */
  public async delete(
    name: string,
    id: number,
    options: RecordWriter & { readonly owner?: string } = {},
  ): Promise<void> {
    const table = await this.tables.get(name);
    await this.tables.ensureOwnerColumn(name);
    const row = await this.find(table, id);
    if (options.owner !== undefined && row[OWNER_COLUMN] !== options.owner)
      throw notOwner(name, id);
    const before = this.answer(table, row);
    const linked: string[] = [];
    for (const link of await this.tables.linksTo(name)) {
      const source = await this.tables.get(link.table);
      const count = await this.connection()
        .repository(source.collection)
        .count({ filter: { [linkColumnOf(link.field)]: id } as never });
      // A record that links to itself does not keep itself from being deleted.
      const own =
        link.table === name &&
        Number((await this.find(table, id))[linkColumnOf(link.field)]) === id
          ? 1
          : 0;
      if (count > own) linked.push(`${source.title} (${count - own})`);
    }
    if (linked.length)
      throw new ApiError({
        status: 'FAILED_PRECONDITION',
        reason: 'RECORD_LINKED',
        domain,
        message: `Other records link to record ${id} of "${name}": ${linked.join(', ')}.`,
        metadata: { linked: linked.join(', ') },
      });
    await this.connection()
      .repository(table.collection)
      .deleteOne({ filter: { id } as never });
    // A deleted record's history is kept, but its conversation goes with it.
    await forgetComments(this.connection(), name, id);
    await this.keep(table, id, 'deleted', before, undefined, options);
  }

  /**
   * The records of `name` in the trash, last deleted first: each deletion of the table's latest `MAX_TRASH_ENTRIES` that
   * no later restore brought back, with the values the record held, without the fields of `access.hidden`.
   */
  public async trash(
    name: string,
    page: { readonly page: number; readonly pageSize: number },
    access: RecordAccess = {},
  ): Promise<{ readonly entries: StoredTrashEntry[]; readonly total: number }> {
    await this.tables.get(name);
    const entries = (await this.trashed(name)).map((entry) => ({
      ...entry,
      values: Object.fromEntries(
        Object.entries(entry.values).filter(
          ([field]) => !access.hidden?.has(field),
        ),
      ),
    }));
    const start = (page.page - 1) * page.pageSize;
    return {
      total: entries.length,
      entries: entries.slice(start, start + page.pageSize),
    };
  }

  /**
   * Brings the record `recordId` of `name` back from the trash with the values it held when it was deleted, under the same
   * id while no record holds it, otherwise under a new one, and keeps `restored` in its history. The values are checked
   * against the table as it is now: fields dropped since are left out, calculated fields are worked out again, and a
   * value that no longer fits (a required field added since, a value another record now holds, a linked record deleted
   * since) is refused like any other. Its creator, and when it was created, are taken back from its history. Its files
   * and comments were deleted with it and do not come back, and no rule runs.
   */
  public async restore(
    name: string,
    recordId: number,
    writer: RecordWriter & { readonly access?: RecordAccess } = {},
  ): Promise<BuilderRecord> {
    const table = await this.tables.get(name);
    await this.tables.ensureOwnerColumn(name);
    const entry = (await this.trashed(name)).find(
      (item) => item.recordId === recordId,
    );
    if (!entry)
      throw new ApiError({
        status: 'NOT_FOUND',
        reason: 'NOT_IN_TRASH',
        domain,
        message: `Record ${recordId} of "${name}" is not in the trash.`,
      });
    const fields = new Map(table.fields.map((field) => [field.name, field]));
    const kept: Record<string, RecordValue> = {};
    for (const [field, value] of Object.entries(entry.values)) {
      const current = fields.get(field);
      if (
        current &&
        current.kind !== 'system' &&
        current.kind !== 'attachment' &&
        !current.formula
      )
        kept[field] = value;
    }
    const values = { ...kept, ...calculated(table, kept) };
    // A numbered field keeps the number the record had: it was given once and is never given again.
    const numbered = Object.fromEntries(
      table.fields.flatMap((field) =>
        field.sequence && typeof values[field.name] === 'string'
          ? [[field.name, values[field.name]] as const]
          : [],
      ),
    );
    const data = this.checked(table, values, 'create');
    await this.checkReferences(table, values);
    const created = await this.connection()
      .repository(RECORD_CHANGES_COLLECTION)
      .findOne({
        filter: {
          builderTable: name,
          recordId,
          event: 'created',
        } as never,
      });
    const repository = this.connection().repository(table.collection);
    const free = !(await repository.count({
      filter: { id: recordId } as never,
    }));
    const { record: inserted } = await repository.createOne({
      values: {
        ...data,
        ...numbered,
        ...(created?.at ? { createdAt: new Date(created.at as string) } : {}),
        [OWNER_COLUMN]:
          typeof created?.actorId === 'string' && created.actorId
            ? created.actorId
            : null,
      } as never,
    });
    // The database gives every new row its next id; while nobody holds the old one, the record takes it back.
    if (free)
      await moveRecordId(
        this.connection(),
        table.collection,
        Number(inserted.id),
        recordId,
      );
    const record = free
      ? await this.find(table, recordId)
      : (inserted as Record<string, unknown>);
    const restored = this.answer(table, record);
    await this.keep(
      table,
      restored.id,
      'restored',
      undefined,
      restored,
      writer,
    );
    // Restored under a new id, the deletion is marked as restored too, so the record leaves the trash.
    if (restored.id !== recordId)
      await this.keep(table, recordId, 'restored', undefined, restored, writer);
    return this.answer(visibleTable(table, writer.access), record);
  }

  /** The deletions of `name` still in the trash, last deleted first. */
  private async trashed(name: string): Promise<StoredTrashEntry[]> {
    const repository = this.connection().repository(RECORD_CHANGES_COLLECTION);
    const [deletions, restores] = await Promise.all(
      (['deleted', 'restored'] as const).map((event) =>
        repository.findMany({
          filter: { builderTable: name, event } as never,
          sort: (builder) => [builder.field('id').desc()],
          limit: MAX_TRASH_ENTRIES,
        }),
      ),
    );
    // The latest restore of each record: a deletion before it was undone.
    const restoredAt = new Map<number, number>();
    for (const row of restores ?? []) {
      const id = Number(row.recordId);
      restoredAt.set(id, Math.max(restoredAt.get(id) ?? 0, Number(row.id)));
    }
    const seen = new Set<number>();
    const entries: StoredTrashEntry[] = [];
    for (const row of deletions ?? []) {
      const recordId = Number(row.recordId);
      // Only a record's last deletion is in the trash, and only until it is restored.
      if (seen.has(recordId)) continue;
      seen.add(recordId);
      if ((restoredAt.get(recordId) ?? 0) > Number(row.id)) continue;
      const changes =
        typeof row.changes === 'string'
          ? (JSON.parse(row.changes) as FieldChange[])
          : ((row.changes ?? []) as FieldChange[]);
      entries.push({
        recordId,
        deletedAt: new Date(row.at as string | Date).toISOString(),
        ...(typeof row.actorId === 'string' && row.actorId
          ? { actorId: row.actorId }
          : {}),
        ...(typeof row.rule === 'string' && row.rule ? { rule: row.rule } : {}),
        values: Object.fromEntries(
          changes.flatMap((change) =>
            change.from === undefined ? [] : [[change.field, change.from]],
          ),
        ),
      });
    }
    return entries;
  }

  /** Keeps a change in the record's history; an update that changed no field leaves none. */
  private async keep(
    table: TableView,
    id: number,
    event: RecordEvent,
    before: Readonly<Record<string, RecordValue>> | undefined,
    after: Readonly<Record<string, RecordValue>> | undefined,
    writer: RecordWriter,
  ): Promise<void> {
    const changes = changesOf(table, before, after);
    if (event === 'updated' && !changes.length) return;
    await this.connection()
      .repository(RECORD_CHANGES_COLLECTION)
      .createOne({
        values: {
          builderTable: table.name,
          recordId: id,
          event,
          actorId: writer.actor ?? null,
          rule: writer.rule ?? null,
          changes,
          at: new Date(),
        } as never,
      });
  }

  /**
   * The labels of the records `records` link to, by link field and id, for the link fields whose target the caller
   * reaches, as `reach` answers: only the records they reach are named, by a field they may read.
   */
  public async labels(
    table: TableView,
    records: readonly BuilderRecord[],
    reach: (table: string) => Promise<RecordAccess | undefined>,
  ): Promise<RecordLabels> {
    const labels: Record<string, Record<string, string>> = {};
    for (const field of table.fields) {
      if (field.kind !== 'link' || !field.target) continue;
      const ids = [
        ...new Set(
          records.flatMap((record) => {
            const value = record[field.name];
            return typeof value === 'number' ? [value] : [];
          }),
        ),
      ];
      if (!ids.length) continue;
      const access = await reach(field.target);
      if (!access) continue;
      const target = visibleTable(await this.tables.get(field.target), access);
      if (access.owner !== undefined)
        await this.tables.ensureOwnerColumn(field.target);
      const owner = access.owner;
      const rows = await this.connection()
        .repository(target.collection)
        .findMany({
          filter: (filter) =>
            filter.and([
              filter.or(ids.map((id) => filter.number('id').eq(id))),
              ...(owner === undefined
                ? []
                : [filter.string(OWNER_COLUMN).eq(owner)]),
            ]),
        });
      labels[field.name] = Object.fromEntries(
        rows.map((row) => [String(Number(row.id)), labelOf(target, row)]),
      );
    }
    return labels;
  }

  /** The records a link to `name` may choose, by label: those whose label contains `search`, or the newest. */
  public async options(
    name: string,
    search?: string,
    access: RecordAccess = {},
  ): Promise<LinkOption[]> {
    const table = visibleTable(await this.tables.get(name), access);
    const label = labelFieldOf(table);
    const owner = access.owner;
    if (owner !== undefined) await this.tables.ensureOwnerColumn(name);
    const rows = await this.connection()
      .repository(table.collection)
      .findMany({
        filter: (filter) =>
          filter.and([
            ...(search && label
              ? [
                  filter.or([
                    filter.string(label).includes(search, INSENSITIVE),
                    ...(/^\d+$/.test(search)
                      ? [filter.number('id').eq(Number(search))]
                      : []),
                  ]),
                ]
              : search && /^\d+$/.test(search)
                ? [filter.number('id').eq(Number(search))]
                : []),
            ...(owner === undefined
              ? []
              : [filter.string(OWNER_COLUMN).eq(owner)]),
          ]),
        sort: (sort) =>
          label ? sort.field(label).asc() : sort.field('id').desc(),
        limit: MAX_LINK_OPTIONS,
      });
    return rows.map((row) => ({
      id: Number(row.id),
      label: labelOf(table, row),
    }));
  }

  /**
   * The database conditions of `conditions` and `search`, after checking each names a field of the table with an
   * operator and a value that fit it; undefined when nothing narrows the list.
   */
  private where(
    table: TableView,
    conditions: readonly RecordCondition[],
    search: string | undefined,
    owner?: string,
  ): ((builder: FilterBuilder) => FilterNode[]) | undefined {
    const fields = new Map(table.fields.map((field) => [field.name, field]));
    const violations = conditionViolations(table, conditions);
    if (violations.length)
      throw new ApiError({
        status: 'INVALID_ARGUMENT',
        reason: 'INVALID_INPUT',
        domain,
        message: 'The conditions do not fit the table’s fields.',
        fieldViolations: violations.map(({ field, description }) => ({
          field: `filter.${field}`,
          description,
        })),
      });
    const text = search?.trim() ?? '';
    if (!conditions.length && !text && owner === undefined) return undefined;
    return (builder) => [
      ...conditions.map((condition) =>
        nodeOf(builder, fields.get(condition.field)!, condition),
      ),
      ...(text ? [this.searchNode(builder, table, text)] : []),
      ...(owner === undefined ? [] : [builder.string(OWNER_COLUMN).eq(owner)]),
    ];
  }

  /** A record matches a search when a text field, or the label of a record it links to, contains it, or its id is it. */
  private searchNode(
    builder: FilterBuilder,
    table: TableView,
    text: string,
  ): FilterNode {
    const nodes: FilterNode[] = [];
    for (const field of table.fields) {
      if (field.kind === 'text')
        nodes.push(builder.string(field.name).includes(text, INSENSITIVE));
      else if (field.kind === 'longText')
        nodes.push(builder.text(field.name).includes(text, INSENSITIVE));
    }
    if (/^\d{1,15}$/.test(text))
      nodes.push(builder.number('id').eq(Number(text)));
    // Nothing to search in: no record matches.
    if (!nodes.length) nodes.push(builder.number('id').eq(-1));
    return builder.or(nodes);
  }

  /** The column and direction of `sort`, after checking it names a field the list may be ordered by. */
  private sortOf(
    table: TableView,
    sort: RecordQuery['sort'],
  ): { field: string; column: string; direction: 'asc' | 'desc' } | undefined {
    if (sort === undefined) return undefined;
    const field = table.fields.find((item) => item.name === sort.field);
    const problem = sortProblem(table, sort);
    if (problem || !field)
      throw new ApiError({
        status: 'INVALID_ARGUMENT',
        reason: 'INVALID_INPUT',
        domain,
        message: 'The list cannot be ordered by that field.',
        fieldViolations: [{ field: 'sort', description: problem ?? '' }],
      });
    return {
      field: field.name,
      column: columnOf(field),
      direction: sort.direction,
    };
  }

  /** Checks the records the links name exist, and that unique fields hold a value no other record holds. */
  private async checkReferences(
    table: TableView,
    values: RecordValues,
    id?: number,
  ): Promise<void> {
    const violations: Violation[] = [];
    for (const field of table.fields) {
      const value = values[field.name];
      if (value === undefined || value === null) continue;
      if (field.kind === 'user') {
        const people = this.people();
        if (people && !(await people.existing([String(value)])).size)
          violations.push({
            field: field.name,
            description: `The application has no user ${String(value)}.`,
          });
      } else if (field.kind === 'link' && field.target) {
        const target = await this.tables.get(field.target);
        const found = await this.connection()
          .repository(target.collection)
          .count({ filter: { id: value } as never });
        if (!found)
          violations.push({
            field: field.name,
            description: `The table "${field.target}" has no record ${String(value)}.`,
          });
      } else if (field.unique) {
        const holders = await this.connection()
          .repository(table.collection)
          .findMany({
            filter: { [field.name]: stored(field, value) } as never,
            limit: 2,
          });
        const repeated = holders.some((row) => Number(row.id) !== id);
        if (repeated)
          violations.push({
            field: field.name,
            description: 'Another record already holds this value.',
          });
      }
    }
    if (violations.length) throw invalidValues(violations);
  }

  private async find(
    table: TableView,
    id: number,
  ): Promise<Record<string, unknown>> {
    const row = await this.connection()
      .repository(table.collection)
      .findOne({ filter: { id } as never });
    if (!row) throw recordNotFound(table.name, id);
    return row;
  }

  /** `values` with what the rules' automations add to the change, which win over the person's. */
  private async automated(
    table: TableView,
    event: 'created' | 'updated',
    before: BuilderRecord | undefined,
    values: RecordValues,
    automate = true,
  ): Promise<RecordValues> {
    const automation = automate ? this.automation() : undefined;
    if (!automation) return values;
    const added = await automation({
      table,
      event,
      ...(before ? { before } : {}),
      values,
      after: this.after(table, before, values),
    });
    return Object.keys(added).length ? { ...values, ...added } : values;
  }

  /** The record as it will be once `values` are saved over `before`, or over an empty record. */
  private after(
    table: TableView,
    before: BuilderRecord | undefined,
    values: RecordValues,
  ): Record<string, RecordValue> {
    const after: Record<string, RecordValue> = {};
    for (const field of table.fields)
      after[field.name] =
        field.name in values
          ? (values[field.name] ?? null)
          : (before?.[field.name] ?? null);
    return after;
  }

  /** The values as the database takes them, or every reason they do not fit. */
  private checked(
    table: TableView,
    values: RecordValues,
    mode: 'create' | 'update',
    before?: BuilderRecord,
  ): Record<string, unknown> {
    const fields = new Map(table.fields.map((field) => [field.name, field]));
    const violations: Violation[] = [];
    const data: Record<string, unknown> = {};
    for (const [name, value] of Object.entries(values)) {
      const field = fields.get(name);
      if (!field) {
        violations.push({
          field: name,
          description: 'The table has no such field.',
        });
        continue;
      }
      if (field.kind === 'system') {
        violations.push({
          field: name,
          description: 'This field is filled automatically.',
        });
        continue;
      }
      if (value === null) {
        if (field.required)
          violations.push({ field: name, description: 'A value is required.' });
        else data[columnOf(field)] = null;
        continue;
      }
      const problem = problemOf(field, value);
      if (problem) violations.push({ field: name, description: problem });
      else if (field.required && field.kind === 'text' && value === '')
        violations.push({ field: name, description: 'A value is required.' });
      else data[columnOf(field)] = stored(field, value);
    }
    if (mode === 'create')
      for (const field of table.fields)
        if (
          field.kind !== 'system' &&
          field.required &&
          !field.sequence &&
          !(field.name in values)
        )
          violations.push({
            field: field.name,
            description: 'A value is required.',
          });
    if (!violations.length)
      violations.push(
        ...behaviourViolations(
          table,
          before,
          values,
          this.after(table, before, values),
        ),
      );
    if (violations.length) throw invalidValues(violations);
    if (mode === 'create') {
      const now = new Date();
      data.createdAt = now;
      data.updatedAt = now;
    }
    return data;
  }

  /** How many files each attachment field of each record holds, by `${id}:${field}`; empty without attachment fields. */
  private async fileCounts(
    table: TableView,
    ids: readonly number[],
  ): Promise<ReadonlyMap<string, number>> {
    const counts = new Map<string, number>();
    if (
      !ids.length ||
      !table.fields.some((field) => field.kind === 'attachment')
    )
      return counts;
    const rows = await this.connection()
      .repository(FILES_COLLECTION)
      .findMany({
        filter: (filter) =>
          filter.and([
            filter.string('builderTable').eq(table.name),
            filter.or(ids.map((id) => filter.number('recordId').eq(id))),
          ]),
      });
    for (const row of rows) {
      const key = `${Number(row.recordId)}:${row.field as string}`;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return counts;
  }

  private answer(
    table: TableView,
    row: Record<string, unknown>,
    counts: ReadonlyMap<string, number> = new Map(),
  ): BuilderRecord {
    const record: Record<string, RecordValue> = {};
    for (const field of table.fields)
      record[field.name] =
        field.kind === 'attachment'
          ? (counts.get(`${Number(row.id)}:${field.name}`) ?? 0)
          : answered(field, row[columnOf(field)]);
    if (OWNER_COLUMN in row) {
      const owner = row[OWNER_COLUMN];
      record[OWNER_COLUMN] = typeof owner === 'string' ? owner : null;
    }
    return record as unknown as BuilderRecord;
  }
}
