/**
 * The tables the visual builder owns, as the API and the pages see them. A builder table is a real database table
 * created through the database builder, named with `BUILDER_TABLE_PREFIX` so that it never collides with a table the
 * application's code and migrations own, and so that the builder never touches one of those. Its titles, descriptions
 * and choice lists live in the collection metadata store, beside the table.
 */

import type { FieldDefault } from './defaults.js';
import type { FieldFormula } from './formulas.js';
import type { FieldSequence } from './sequences.js';
import type { TextFormat } from './formats.js';
import type { FieldLimits } from './limits.js';

/** The length of the column of a `user` field, which tells it from a text field. */
export const USER_COLUMN_LENGTH = 64;

/** The value a condition on a `user` field compares with to mean the person who lists the records. */
export const USER_ME = '@me';

/** The prefix of every builder table's name in the database. */
export const BUILDER_TABLE_PREFIX = 'bb_';

/** The prefix of every builder table's collection name, which the database names `bb_…` in snake case. */
export const BUILDER_COLLECTION_PREFIX = 'bb';

/**
 * A table or field name, in camel case: letters and digits, starting with a lower case letter (`loanRequests`,
 * `dueDate`). The database stores it in snake case (`bb_loan_requests`, `due_date`).
 */
export const NAME_PATTERN: RegExp = /^[a-z][a-zA-Z0-9]*$/;

/** The longest table name, without the prefix; short enough for every supported database's identifiers. */
export const MAX_TABLE_NAME_LENGTH = 40;

/** The longest field name. */
export const MAX_FIELD_NAME_LENGTH = 40;

/** The longest title or description. */
export const MAX_TITLE_LENGTH = 100;
export const MAX_DESCRIPTION_LENGTH = 500;

/** The most fields a table may be created with in one change, and the most choices a choice field may offer. */
export const MAX_FIELDS = 100;
export const MAX_CHOICES = 100;
export const MAX_CHOICE_LENGTH = 64;

/**
 * The kinds of field the builder offers. Each maps to one portable database type:
 *
 * | Kind       | Stored as                                  |
 * | ---------- | ------------------------------------------ |
 * | `text`     | text of up to 255 characters               |
 * | `longText` | text without a length limit                |
 * | `integer`  | whole number                               |
 * | `decimal`  | exact number with 2 decimal places         |
 * | `boolean`  | yes or no                                  |
 * | `date`     | date without time                          |
 * | `datetime` | date and time, as an instant               |
 * | `choice`   | one of a fixed list of choices (`choices`) |
 * | `link`     | a record of another builder table (`target`)  |
 * | `attachment` | files, kept apart from the table (no column) |
 * | `user`     | a person of the application, such as who a ticket is assigned to |
 *
 * A `link` field holds the id of a record of its target table, in a column named after the field with `Id` (`place`
 * is stored as `place_id`). The database keeps no foreign key: the records API checks that the record exists, and
 * refuses to delete a record that other records link to. A record shows the record it links to by its label, the
 * value of the target table's first short text field (`labelFieldOf`).
 *
 * A `user` field holds the id of a user of the application in a text column of 64 characters, always indexed, which
 * is how the builder tells it from a text field (whose column holds 255). The records API checks that the user exists;
 * a record shows the person by name. A condition may compare it with `USER_ME`, the person who lists the records, so
 * that a view shows «assigned to me». When a change gives the field to someone other than the person making it, that
 * person is notified, if they may read the table.
 *
 * An `attachment` field holds files, stored through the application's file storage in `FILES_COLLECTION`: the table
 * keeps no column for it, only a relation by the record's id that says the field exists. A record answers how many
 * files the field holds; the files are listed, uploaded, downloaded and deleted through the record's `files` routes.
 * An attachment field is never required, unique or indexed, and is set only through those routes.
 */
export const FIELD_KINDS = [
  'text',
  'longText',
  'integer',
  'decimal',
  'boolean',
  'date',
  'datetime',
  'choice',
  'link',
  'attachment',
  'user',
] as const;

export type FieldKind = (typeof FIELD_KINDS)[number];

/** The collection that keeps the files of every builder table's attachment fields. */
export const FILES_COLLECTION = 'visualBuilderFiles';

/** The collection that keeps each field's states and the condition under which it is required. */
export const FIELD_BEHAVIOURS_COLLECTION = 'visualBuilderFieldBehaviours';

/** The most files one attachment field of one record holds. */
export const MAX_FILES_PER_FIELD = 20;

/** The fields every builder table has, which the builder fills and nobody adds, changes or drops. */
export const SYSTEM_FIELDS = ['id', 'createdAt', 'updatedAt'] as const;

export type SystemFieldName = (typeof SYSTEM_FIELDS)[number];

/** A field as a change describes it. */
export interface FieldInput {
  readonly name: string;
  readonly kind: FieldKind;
  readonly title: string;
  readonly description?: string;
  /** Whether a record must have a value. Only when the table is created; a field added later is optional. */
  readonly required?: boolean;
  /** The choices of a `choice` field, in the order they are offered. */
  readonly choices?: readonly string[];
  /** The table a `link` field links to, by name without the prefix. */
  readonly target?: string;
  /** Whether no two records may hold the same value; not for yes or no, long text and link fields. */
  readonly unique?: boolean;
  /** Whether the database keeps an index of the field, so that filtering and ordering by it stay fast. */
  readonly indexed?: boolean;
}

/** The kinds of field the database can index; a link is always indexed, and a unique field already is. */
export const INDEX_KINDS: readonly FieldKind[] = [
  'text',
  'integer',
  'decimal',
  'date',
  'datetime',
  'choice',
  'boolean',
];

/** The kinds of field that can hold a value no other record holds. */
export const UNIQUE_KINDS: readonly FieldKind[] = [
  'text',
  'integer',
  'decimal',
  'date',
  'datetime',
  'choice',
];

/** A change to the builder's tables, previewed with `POST /api/visualBuilder/previewChange` before it is made. */
export type TableChange =
  | {
      readonly type: 'createTable';
      readonly name: string;
      readonly title: string;
      readonly description?: string;
      readonly fields: readonly FieldInput[];
    }
  | { readonly type: 'dropTable'; readonly table: string }
  | {
      readonly type: 'addField';
      readonly table: string;
      readonly field: FieldInput;
    }
  | {
      readonly type: 'dropField';
      readonly table: string;
      readonly field: string;
    };

/** What a change would do, before it is made. */
export interface ChangePreview {
  /** Whether the change deletes data; a destructive change must be confirmed by name. */
  readonly destructive: boolean;
  /** How many records the dropped table holds, for `dropTable` and `dropField`. */
  readonly affectedRecords?: number;
  /** The SQL the database would run, when the database adapter can show it. */
  readonly sql: readonly string[];
  /** What the database builder warns about, such as a type a database stores differently. */
  readonly warnings: readonly string[];
}

/** One builder table in a list. */
export interface TableSummary {
  /** The name without the prefix, as the API and the pages use it (`loanRequests`). */
  readonly name: string;
  /** The collection the table is, for the database layer and later data APIs (`bbLoanRequests`). */
  readonly collection: string;
  /** The table's name in the database (`bb_loan_requests`). */
  readonly tableName: string;
  readonly title: string;
  readonly description?: string;
  /** In the list of tables: the restricted fields, which a role is granted apart from the table. */
  readonly restricted?: readonly {
    readonly name: string;
    readonly title: string;
  }[];
}

/** One field of a builder table. */
export interface FieldView {
  readonly name: string;
  /** The builder kind; `system` for the fields every table has. */
  readonly kind: FieldKind | 'system';
  readonly title: string;
  readonly description?: string;
  readonly required: boolean;
  readonly choices?: readonly string[];
  /** The table a `link` field links to. */
  readonly target?: string;
  /** Present, and true, when no two records may hold the same value. */
  readonly unique?: boolean;
  /** Present, and true, when the database keeps an index of the field (links and unique fields always have one). */
  readonly indexed?: boolean;
  /** For a choice field, the changes a record may make (`FieldTransitions`); absent when any change is allowed. */
  readonly transitions?: FieldTransitions;
  /** For a field that is not always required, the condition under which a record must have a value. */
  readonly requiredWhen?: FieldCondition;
  /** For a text field, the format its values must be written in (`TEXT_FORMATS`); absent when any text is accepted. */
  readonly format?: TextFormat;
  /** For a text, long text, number or date field, the range its values must stay in (`FieldLimits`). */
  readonly limits?: FieldLimits;
  /** The value a new record starts with when it is created without one (`FieldDefault`); absent when it starts empty. */
  readonly defaultValue?: FieldDefault;
  /** For a unique text field, the numbering the builder gives each new record (`FieldSequence`); nobody writes it. */
  readonly sequence?: FieldSequence;
  /** For a calculated field, the expression the builder works its value out with (`FieldFormula`); nobody writes it. */
  readonly formula?: FieldFormula;
  /**
   * Present, and true, when only the roles granted it read the field (`visualBuilder.field` `read` on
   * `{table}.{field}`) and only those granted `update` change it.
   */
  readonly restricted?: boolean;
  /** Present, and true, in a table read for its records when the caller may read the field but not change it. */
  readonly readOnly?: boolean;
}

/**
 * The field kinds a condition may compare: an instant or a long text is never meant to be matched exactly.
 */
export const CONDITION_FIELD_KINDS: readonly string[] = [
  'text',
  'choice',
  'integer',
  'decimal',
  'boolean',
  'date',
];

/** A field holding a value: text and choices as text, numbers, `true` or `false`, dates as `YYYY-MM-DD`. */
export interface FieldCondition {
  readonly field: string;
  readonly equals: string | number | boolean;
}

/**
 * The states of a choice field: for each choice, the choices a saved record holding it may change to. A choice with
 * no entry, or an empty one, is final: a record that holds it keeps it. A new record may start with any choice, and
 * a record without a value may take any. «Fechado» → [] makes a closed ticket stay closed; «Aberto» → [«Em
 * atendimento», «Fechado»] lets an open ticket be taken or closed.
 */
export type FieldTransitions = Readonly<Record<string, readonly string[]>>;

/** What the builder keeps about a field beside its definition: its states, when it is required, who reads it. */
export interface FieldBehaviour {
  readonly transitions?: FieldTransitions;
  readonly requiredWhen?: FieldCondition;
  readonly format?: TextFormat;
  readonly limits?: FieldLimits;
  readonly defaultValue?: FieldDefault;
  readonly sequence?: FieldSequence;
  readonly formula?: FieldFormula;
  readonly restricted?: boolean;
}

/** The collection that keeps the last number each numbered field gave in each period. */
export const SEQUENCES_COLLECTION = 'visualBuilderSequences';

/** The column every builder table keeps the creator of each record in; it is not a field. */
export const OWNER_COLUMN = 'createdById';

/** The collection the history of the builder tables' records is kept in. */
export const RECORD_CHANGES_COLLECTION = 'visualBuilderRecordChanges';

/** Whether `record` meets `condition`: the field holds exactly that value. */
export function meetsCondition(
  record: Readonly<Record<string, unknown>> | undefined,
  condition: FieldCondition,
): boolean {
  if (!record || !(condition.field in record)) return false;
  return record[condition.field] === condition.equals;
}

/** Whether the builder, not a person, writes the field's values: a numbered or a calculated field. */
export function writtenByBuilder(
  field: Pick<FieldView, 'sequence' | 'formula'>,
): boolean {
  return !!field.sequence || !!field.formula;
}

/** The choices a record holding `current` may be given: itself and its transitions, or every choice. */
export function choicesFrom(
  field: Pick<FieldView, 'choices' | 'transitions'>,
  current: unknown,
): readonly string[] {
  const all = field.choices ?? [];
  if (!field.transitions || typeof current !== 'string' || !current) return all;
  const next = new Set([current, ...(field.transitions[current] ?? [])]);
  return all.filter((choice) => next.has(choice));
}

/** One builder table with its fields. */
export interface TableView extends TableSummary {
  readonly fields: readonly FieldView[];
}

/** A change of a table's or a field's title or description, which changes no structure. */
export interface TitlesPatch {
  readonly title?: string;
  readonly description?: string | null;
}

/** Whether `name` is a valid table name without the prefix. */
export function isTableName(name: string): boolean {
  return NAME_PATTERN.test(name) && name.length <= MAX_TABLE_NAME_LENGTH;
}

/** Whether `name` is a valid field name a person may add. */
export function isFieldName(name: string): boolean {
  return (
    NAME_PATTERN.test(name) &&
    name.length <= MAX_FIELD_NAME_LENGTH &&
    !(SYSTEM_FIELDS as readonly string[]).includes(name) &&
    name !== 'createdById'
  );
}

/** The collection name of the builder table `name`: `loanRequests` is `bbLoanRequests`. */
export function collectionNameOf(name: string): string {
  return `${BUILDER_COLLECTION_PREFIX}${name.charAt(0).toUpperCase()}${name.slice(1)}`;
}

/** The builder table name of a builder collection, or undefined for any other collection. */
export function tableNameFromCollection(
  collection: string,
): string | undefined {
  if (!/^bb[A-Z]/.test(collection)) return undefined;
  const name = `${collection.charAt(2).toLowerCase()}${collection.slice(3)}`;
  return isTableName(name) ? name : undefined;
}

/** The column a `link` field stores the linked record's id in: `place` is stored as `placeId`. */
export function linkColumnOf(field: string): string {
  return `${field}Id`;
}

/** The field whose value names a record of `table` where it is shown linked: its first short text field. */
export function labelFieldOf(table: {
  readonly fields: readonly FieldView[];
}): string | undefined {
  return table.fields.find((field) => field.kind === 'text')?.name;
}

/** What renaming a field changed besides the field itself, and what still names it by its old name. */
export interface FieldRenameResult {
  readonly table: TableView;
  /** How many of each the rename rewrote. */
  readonly updated: {
    readonly pages: number;
    readonly rules: number;
    readonly documents: number;
    /** Public forms that offer the field. */
    readonly forms: number;
    readonly templates: number;
    readonly behaviours: number;
    readonly history: number;
    readonly files: number;
  };
  /** What still names the field by its old name and has to be changed by hand. */
  readonly notUpdated: readonly RenameLeftover[];
}

/**
 * What a rename cannot reach: `restrictedGrants`, the grants on a restricted field in the permission sets, and
 * `outsideBuilder`, anything outside the builder that uses the name, such as API clients, CSV files kept for import and
 * systems exported earlier.
 */
export const RENAME_LEFTOVERS = ['restrictedGrants', 'outsideBuilder'] as const;

export type RenameLeftover = (typeof RENAME_LEFTOVERS)[number];
