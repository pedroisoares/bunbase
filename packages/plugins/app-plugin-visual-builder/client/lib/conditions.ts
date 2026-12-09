import {
  operatorsOf,
  takesValue,
  type ConditionOperator,
  type RecordCondition,
  type RecordQuery,
  type RecordSort,
  type RecordValue,
} from '../../shared/data.js';
import { TODAY } from '../../shared/list-format.js';
import type { SavedView } from '../../shared/pages.js';
import type { FieldView, TableView } from '../../shared/tables.js';

/** A condition as it is being chosen: the value is the text its control holds. */
export interface ConditionDraft {
  readonly key: string;
  readonly field: string;
  readonly op: ConditionOperator;
  readonly input: string;
  readonly label?: string;
}

let next = 0;

/** How a condition's field compares: `id` as a whole number, the instants a table keeps as instants. */
export function compareKind(
  field: FieldView,
): Exclude<FieldView['kind'], 'system'> {
  if (field.kind !== 'system') return field.kind;
  return field.name === 'id' ? 'integer' : 'datetime';
}

const pad = (value: number) => String(value).padStart(2, '0');

/** The start of a day in the browser's time zone, as an instant. */
function dayStart(day: string): string | undefined {
  const [year, month, date] = day.split('-').map(Number);
  if (!year || !month || !date) return undefined;
  const start = new Date(year, month - 1, date);
  return Number.isNaN(start.getTime()) ? undefined : start.toISOString();
}

/** The day of an instant in the browser's time zone. */
function dayOf(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function newCondition(table: TableView): ConditionDraft {
  next += 1;
  const field =
    table.fields.find(
      (item) => item.kind !== 'system' && operatorsOf(item).length > 0,
    ) ?? table.fields[0];
  const ops = field ? operatorsOf(field) : [];
  return {
    key: `condition-${next}`,
    field: field?.name ?? '',
    op: ops[0] ?? 'eq',
    input: field && compareKind(field) === 'boolean' ? 'true' : '',
  };
}

/** A condition being chosen, from a saved one. */
export function draftOf(
  table: TableView,
  condition: RecordCondition,
): ConditionDraft {
  next += 1;
  const field = table.fields.find((item) => item.name === condition.field);
  const value = condition.value;
  const input =
    value === undefined || value === null
      ? ''
      : value === TODAY
        ? TODAY
        : field && compareKind(field) === 'datetime'
          ? dayOf(String(value))
          : String(value);
  return {
    key: `condition-${next}`,
    field: condition.field,
    op: condition.op,
    input,
    ...(condition.label ? { label: condition.label } : {}),
  };
}

/** The draft with another field: the first comparison the field offers, and no value. */
export function withField(
  draft: ConditionDraft,
  field: FieldView,
): ConditionDraft {
  const ops = operatorsOf(field);
  return {
    key: draft.key,
    field: field.name,
    op: ops.includes(draft.op) ? draft.op : (ops[0] ?? 'eq'),
    input: compareKind(field) === 'boolean' ? 'true' : '',
  };
}

/** The value a condition's control holds, as the API compares it, or undefined when it cannot be one. */
function valueOf(field: FieldView, input: string): RecordValue | undefined {
  const text = input.trim();
  if (text === '') return undefined;
  // Today stands for the day the list is looked at, which only a row colour compares with.
  if (text === TODAY)
    return compareKind(field) === 'date' || compareKind(field) === 'datetime'
      ? TODAY
      : undefined;
  switch (compareKind(field)) {
    case 'integer':
    case 'link': {
      const number = Number(text);
      return Number.isSafeInteger(number) ? number : undefined;
    }
    case 'decimal': {
      const number = Number(text.replace(',', '.'));
      return Number.isFinite(number) ? number : undefined;
    }
    case 'boolean':
      return text === 'true';
    case 'datetime':
      return dayStart(text);
    default:
      return text;
  }
}

/** The condition a draft describes, or undefined while it is not complete. */
export function conditionOf(
  table: TableView,
  draft: ConditionDraft,
): RecordCondition | undefined {
  const field = table.fields.find((item) => item.name === draft.field);
  if (!field || !operatorsOf(field).includes(draft.op)) return undefined;
  if (!takesValue(draft.op)) return { field: field.name, op: draft.op };
  const value = valueOf(field, draft.input);
  if (value === undefined) return undefined;
  return {
    field: field.name,
    op: draft.op,
    value,
    ...(draft.label &&
    (compareKind(field) === 'link' || compareKind(field) === 'user')
      ? { label: draft.label }
      : {}),
  };
}

/** The complete conditions of `drafts`, leaving out the ones still being chosen. */
export function conditionsOf(
  table: TableView,
  drafts: readonly ConditionDraft[],
): RecordCondition[] {
  return drafts.flatMap((draft) => conditionOf(table, draft) ?? []);
}

/**
 * What a table block lists: the conditions of the chosen view, the person's own conditions and search, and the order
 * the person chose, otherwise the view's.
 */
export function effectiveQuery(
  view: SavedView | undefined,
  own: RecordQuery,
  fixed: readonly RecordCondition[] = [],
): RecordQuery {
  const conditions = [
    ...fixed,
    ...(view?.conditions ?? []),
    ...(own.conditions ?? []),
  ];
  const sort: RecordSort | undefined = own.sort ?? view?.sort;
  return {
    ...(conditions.length ? { conditions } : {}),
    ...(own.search?.trim() ? { search: own.search.trim() } : {}),
    ...(sort ? { sort } : {}),
  };
}

/** The next order when a column header is clicked: ascending, then descending, then none. */
export function nextSort(
  current: RecordSort | undefined,
  field: string,
): RecordSort | undefined {
  if (current?.field !== field) return { field, direction: 'asc' };
  return current.direction === 'asc' ? { field, direction: 'desc' } : undefined;
}
