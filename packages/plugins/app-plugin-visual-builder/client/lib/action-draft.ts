import {
  isEmailAddress,
  type ActionValue,
  type RuleAction,
} from '../../shared/rules.js';
import {
  writtenByBuilder,
  type FieldView,
  type TableView,
} from '../../shared/tables.js';
import { inputOf, valueOf, type InputValue } from './record-values.js';

/**
 * Where an action's value comes from, as its editor offers it; `skip` leaves a field of a new record empty, and a field
 * of a linked record as it is.
 */
export type ValueSource =
  'skip' | 'value' | 'template' | 'field' | 'now' | 'record';

/** One field's value in an action, as its editor holds it. */
export interface ValueDraft {
  readonly source: ValueSource;
  /** The value given here, as the field's control holds it. */
  readonly input: InputValue;
  readonly template: string;
  /** The field of the record that set the rule off whose value is copied. */
  readonly field: string;
}

export type ActionDraft =
  | {
      readonly type: 'set';
      readonly field: string;
      readonly to: ValueDraft;
    }
  | {
      readonly type: 'create';
      readonly table: string;
      readonly values: Readonly<Record<string, ValueDraft>>;
    }
  | {
      readonly type: 'update';
      /** The link field of the rule's table whose linked record is changed. */
      readonly via: string;
      readonly values: Readonly<Record<string, ValueDraft>>;
    }
  | {
      readonly type: 'email';
      /** Addresses as typed, separated by commas, semicolons or spaces. */
      readonly addresses: string;
      /** Text fields of the rule's table that hold addresses. */
      readonly fields: readonly string[];
      readonly subject: string;
      readonly body: string;
    };

export const EMPTY_EMAIL: ActionDraft = {
  type: 'email',
  addresses: '',
  fields: [],
  subject: '',
  body: '',
};

/** The fields of the rule's table an e-mail can take addresses from: its text fields. */
export function addressFields(table: TableView): FieldView[] {
  return table.fields.filter((field) => field.kind === 'text');
}

/** The addresses typed into an e-mail action, and those that are not addresses. */
export function typedAddresses(text: string): {
  readonly valid: string[];
  readonly invalid: string[];
} {
  const parts = text.split(/[\s,;]+/).filter(Boolean);
  return {
    valid: parts.filter(isEmailAddress),
    invalid: parts.filter((part) => !isEmailAddress(part)),
  };
}

export const EMPTY_VALUE: ValueDraft = {
  source: 'value',
  input: '',
  template: '',
  field: '',
};

/** The fields an action can fill: every field that holds a value. */
export function settableFields(table: TableView): FieldView[] {
  return table.fields.filter(
    (field) =>
      field.kind !== 'system' &&
      field.kind !== 'attachment' &&
      field.kind !== 'user' &&
      !writtenByBuilder(field),
  );
}

/** The kind of value a field holds, a system field's included. */
function valueKind(field: FieldView): string {
  if (field.kind !== 'system') return field.kind;
  return field.name === 'id' ? 'integer' : 'datetime';
}

/** The fields of the rule's table whose value `target` can take. */
export function copyableFields(
  source: TableView,
  target: FieldView,
): FieldView[] {
  return source.fields.filter(
    (field) =>
      field.kind !== 'attachment' &&
      valueKind(field) === valueKind(target) &&
      (target.kind !== 'link' || field.target === target.target) &&
      (target.kind !== 'choice' ||
        (field.choices ?? []).every((choice) =>
          target.choices?.includes(choice),
        )),
  );
}

/**
 * Where `target` can take its value from, in a rule on `source`, the first being the usual one; `changing` for a field
 * of a linked record, which may also be kept as it is.
 */
export function sourcesFor(
  target: FieldView,
  source: TableView,
  adding: boolean,
  changing = false,
): ValueSource[] {
  const sources: ValueSource[] = changing ? ['skip'] : [];
  if (adding && target.kind === 'link' && target.target === source.name)
    sources.push('record');
  if (target.kind === 'datetime') sources.push('now');
  sources.push('value');
  if (target.kind === 'text' || target.kind === 'longText')
    sources.push('template');
  if (copyableFields(source, target).length) sources.push('field');
  if (adding && !target.required) sources.push('skip');
  return sources;
}

/** A value for a new action's field: the usual source, and nothing for a field a new record may leave empty. */
export function firstValue(
  target: FieldView,
  source: TableView,
  adding: boolean,
): ValueDraft {
  const sources = sourcesFor(target, source, adding);
  return {
    ...EMPTY_VALUE,
    source: adding && !target.required ? 'skip' : (sources[0] ?? 'value'),
  };
}

/** The value a draft gives `target`: `undefined` while it is incomplete, `null` to leave a new record's field out. */
export function actionValueOf(
  target: FieldView,
  draft: ValueDraft,
): ActionValue | null | undefined {
  switch (draft.source) {
    case 'skip':
      return null;
    case 'now':
      return { now: true };
    case 'record':
      return { record: true };
    case 'template':
      return draft.template.trim() ? { template: draft.template } : undefined;
    case 'field':
      return draft.field ? { field: draft.field } : undefined;
    case 'value': {
      const value = valueOf(target, draft.input);
      if (value === undefined) return undefined;
      if (value === null && target.required) return undefined;
      return { value };
    }
  }
}

/** The editor's draft of a saved value. */
export function valueDraftOf(
  target: FieldView | undefined,
  to: ActionValue,
): ValueDraft {
  if ('now' in to) return { ...EMPTY_VALUE, source: 'now' };
  if ('record' in to) return { ...EMPTY_VALUE, source: 'record' };
  if ('template' in to)
    return { ...EMPTY_VALUE, source: 'template', template: to.template };
  if ('field' in to)
    return { ...EMPTY_VALUE, source: 'field', field: to.field };
  return {
    ...EMPTY_VALUE,
    input: target ? inputOf(target, to.value) : String(to.value ?? ''),
  };
}

/** The link fields of the rule's table whose linked record an action can change. */
export function linkFields(table: TableView): FieldView[] {
  return table.fields.filter((field) => field.kind === 'link' && field.target);
}

/** The table a link field of `table` named `via` links to. */
export function linkedTable(
  table: TableView | undefined,
  via: string,
): string | undefined {
  return table?.fields.find(
    (field) => field.name === via && field.kind === 'link',
  )?.target;
}

/** The editor's draft of a saved action; `tables` gives the tables it names, once loaded. */
export function actionDraftOf(
  action: RuleAction,
  table: (name: string) => TableView | undefined,
  ruleTable: string,
): ActionDraft {
  if (action.type === 'set') {
    const field = table(ruleTable)?.fields.find(
      ({ name }) => name === action.field,
    );
    return {
      type: 'set',
      field: action.field,
      to: valueDraftOf(field, action.to),
    };
  }
  if (action.type === 'email')
    return {
      type: 'email',
      addresses: action.to.addresses.join(', '),
      fields: action.to.fields,
      subject: action.subject,
      body: action.body,
    };
  if (action.type === 'update') {
    const name = linkedTable(table(ruleTable), action.via);
    const target = name ? table(name) : undefined;
    return {
      type: 'update',
      via: action.via,
      values: Object.fromEntries(
        Object.entries(action.values).map(([field, to]) => [
          field,
          valueDraftOf(
            target?.fields.find((item) => item.name === field),
            to,
          ),
        ]),
      ),
    };
  }
  const target = table(action.table);
  return {
    type: 'create',
    table: action.table,
    values: Object.fromEntries(
      Object.entries(action.values).map(([name, to]) => [
        name,
        valueDraftOf(
          target?.fields.find((field) => field.name === name),
          to,
        ),
      ]),
    ),
  };
}

/** The action the draft describes, or undefined while it is incomplete; `tables` gives the tables it names. */
export function actionOf(
  draft: ActionDraft,
  table: (name: string) => TableView | undefined,
  ruleTable: string,
): RuleAction | undefined {
  if (draft.type === 'set') {
    const field = table(ruleTable)?.fields.find(
      ({ name }) => name === draft.field,
    );
    if (!field) return undefined;
    const to = actionValueOf(field, draft.to);
    return to ? { type: 'set', field: field.name, to } : undefined;
  }
  if (draft.type === 'email') {
    const { valid, invalid } = typedAddresses(draft.addresses);
    if (invalid.length || !draft.subject.trim()) return undefined;
    if (!valid.length && !draft.fields.length) return undefined;
    return {
      type: 'email',
      to: { addresses: [...new Set(valid)], fields: [...draft.fields] },
      subject: draft.subject.trim(),
      body: draft.body,
    };
  }
  if (draft.type === 'update') {
    const source = table(ruleTable);
    const name = linkedTable(source, draft.via);
    const target = name ? table(name) : undefined;
    if (!target || !source) return undefined;
    const values: Record<string, ActionValue> = {};
    for (const field of settableFields(target)) {
      const value = draft.values[field.name];
      if (!value || value.source === 'skip') continue;
      const to = actionValueOf({ ...field, required: false }, value);
      if (to === undefined) return undefined;
      if (to !== null) values[field.name] = to;
    }
    if (!Object.keys(values).length) return undefined;
    return { type: 'update', via: draft.via, values };
  }
  const target = table(draft.table);
  const source = table(ruleTable);
  if (!target || !source) return undefined;
  const values: Record<string, ActionValue> = {};
  for (const field of settableFields(target)) {
    const value = draft.values[field.name] ?? firstValue(field, source, true);
    const to = actionValueOf(field, value);
    if (to === undefined) return undefined;
    if (to !== null) values[field.name] = to;
  }
  return { type: 'create', table: target.name, values };
}
