import type { RecordCondition, RecordQuery } from '../../shared/data.js';
import { choicesFrom, type FieldView } from '../../shared/tables.js';

/** A kanban column: one choice of the field the block groups by, or `null` for the records without one. */
export type KanbanColumn = string | null;

/** The columns of a kanban grouped by `field`: each of its choices, in order, then the records without one. */
export function kanbanColumns(
  field: Pick<FieldView, 'choices'>,
): KanbanColumn[] {
  return [...(field.choices ?? []), null];
}

/** The query that lists one column: the block's fixed conditions, the person's search, and the column's choice. */
export function columnQuery(
  field: string,
  column: KanbanColumn,
  fixed: readonly RecordCondition[],
  search: string,
): RecordQuery {
  const condition: RecordCondition =
    column === null
      ? { field, op: 'empty' }
      : { field, op: 'eq', value: column };
  const text = search.trim();
  return {
    conditions: [...fixed, condition],
    ...(text ? { search: text } : {}),
  };
}

/**
 * The columns a card holding `current` may move to: the other choices its states allow, never the column of records
 * without a choice, so that a drag cannot empty the field by mistake.
 */
export function moveTargets(
  field: Pick<FieldView, 'choices' | 'transitions'>,
  current: unknown,
): string[] {
  return choicesFrom(field, current).filter((choice) => choice !== current);
}
