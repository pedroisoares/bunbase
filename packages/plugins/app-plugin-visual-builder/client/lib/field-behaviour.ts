import type {
  FieldCondition,
  FieldTransitions,
  FieldView,
  TableView,
} from '../../shared/tables.js';
import { inputOf, valueOf, type InputValue } from './record-values.js';
import { conditionFields } from './rule-draft.js';

/** A field's conditional requirement as its editor holds it. */
export interface RequiredWhenDraft {
  readonly on: boolean;
  readonly field: string;
  readonly input: InputValue;
}

/** Whether a field can be required under a condition: one that holds a value and is not always required. */
export function mayRequireWhen(field: FieldView): boolean {
  return (
    field.kind !== 'system' && field.kind !== 'attachment' && !field.required
  );
}

/** The editor's starting point for `field` of `table`. */
export function requiredWhenDraftOf(
  table: TableView,
  field: FieldView,
): RequiredWhenDraft {
  const condition = field.requiredWhen;
  const source = condition
    ? table.fields.find(({ name }) => name === condition.field)
    : undefined;
  return {
    on: !!condition,
    field: condition?.field ?? '',
    input: condition && source ? inputOf(source, condition.equals) : '',
  };
}

/**
 * The condition the draft describes: `null` when it is off, `undefined` while it is on but does not name a field and
 * a value yet.
 */
export function requiredWhenOf(
  table: TableView,
  draft: RequiredWhenDraft,
): FieldCondition | null | undefined {
  if (!draft.on) return null;
  const source = conditionFields(table).find(
    ({ name }) => name === draft.field,
  );
  if (!source) return undefined;
  const equals = valueOf(source, draft.input);
  return equals === undefined || equals === null
    ? undefined
    : { field: source.name, equals };
}

/** The states the editor holds for the field's choices as they will be, without choices since removed. */
export function transitionsOf(
  transitions: FieldTransitions | undefined,
  choices: readonly string[],
): FieldTransitions | null {
  if (!transitions) return null;
  return Object.fromEntries(
    choices.map((from) => [
      from,
      (transitions[from] ?? []).filter((to) => choices.includes(to)),
    ]),
  );
}
