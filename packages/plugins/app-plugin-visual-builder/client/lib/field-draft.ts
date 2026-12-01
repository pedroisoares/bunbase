import {
  INDEX_KINDS,
  UNIQUE_KINDS,
  isFieldName,
  type FieldInput,
  type FieldKind,
} from '../../shared/tables.js';

/** A field as it is being typed: the name follows the title until the person edits it. */
export interface FieldDraft {
  readonly key: string;
  readonly title: string;
  readonly name: string;
  readonly nameEdited: boolean;
  readonly kind: FieldKind;
  readonly required: boolean;
  /** The choices of a choice field, one per line. */
  readonly choices: string;
  /** The table a link field links to, or empty until one is chosen. */
  readonly target: string;
  /** Whether no two records may hold the same value, for the kinds that can be unique. */
  readonly unique: boolean;
  /** Whether the database keeps an index of the field, for the kinds that can have one. */
  readonly indexed: boolean;
}

let next = 0;

export function emptyField(): FieldDraft {
  next += 1;
  return {
    key: `field-${next}`,
    title: '',
    name: '',
    nameEdited: false,
    kind: 'text',
    required: false,
    choices: '',
    target: '',
    unique: false,
    indexed: false,
  };
}

function choicesOf(draft: FieldDraft): string[] {
  return draft.choices
    .split('\n')
    .map((choice) => choice.trim())
    .filter(Boolean);
}

/** Whether the draft can be sent: a title, a valid name and, for a choice field, distinct choices. */
export function isFieldReady(draft: FieldDraft): boolean {
  if (!draft.title.trim() || !isFieldName(draft.name)) return false;
  if (draft.kind === 'link') return draft.target !== '';
  if (draft.kind !== 'choice') return true;
  const choices = choicesOf(draft);
  return choices.length > 0 && new Set(choices).size === choices.length;
}

export function fieldInputOf(draft: FieldDraft): FieldInput {
  return {
    name: draft.name,
    kind: draft.kind,
    title: draft.title.trim(),
    ...(draft.required && draft.kind !== 'attachment'
      ? { required: true }
      : {}),
    ...(draft.kind === 'choice' ? { choices: choicesOf(draft) } : {}),
    ...(draft.kind === 'link' ? { target: draft.target } : {}),
    ...(draft.unique && UNIQUE_KINDS.includes(draft.kind)
      ? { unique: true }
      : draft.indexed && INDEX_KINDS.includes(draft.kind)
        ? { indexed: true }
        : {}),
  };
}
