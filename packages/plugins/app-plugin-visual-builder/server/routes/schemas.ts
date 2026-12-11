import type { OpenAPIV3_1 } from '@nocobase/app-server/router';
import { z } from 'zod';

import type { ChartPoints } from '../../shared/charts.js';
import {
  MAX_ROW_COLOR_CONDITIONS,
  MAX_ROW_COLORS,
  TODAY,
  TOTAL_KINDS,
  type RecordTotals,
  type TotalKind,
} from '../../shared/list-format.js';
import {
  MAX_EXPORT_TABLES,
  MAX_MODULE_NAME_LENGTH,
  type ExportRequest,
  type ExportResult,
} from '../../shared/export.js';

import type { VisualBuilderMe } from '../../shared/access.js';
import {
  MAX_WEBHOOK_URL_LENGTH,
  WEBHOOK_EVENTS,
  isWebhookName,
  type WebhookDelivery,
  type WebhookInput,
  type WebhookPatch,
  type WebhookView,
} from '../../shared/webhooks.js';
import {
  CHALLENGE_DIFFICULTY,
  MAX_DAILY_LIMIT,
  MAX_FORM_DESCRIPTION_LENGTH,
  MAX_FORM_MESSAGE_LENGTH,
  MAX_HOURLY_LIMIT,
  isFormName,
  type FormChallenge,
  type FormSubmission,
  type OpenPublicForm,
  type PublicFormInput,
  type PublicFormPatch,
  type PublicFormView,
} from '../../shared/public-forms.js';
import { MAX_DEFAULT_TEXT, type FieldDefault } from '../../shared/defaults.js';
import {
  EXTERNAL_OWNER_KEYS,
  EXTERNAL_FIELD_KINDS,
  EXTERNAL_OPERATORS,
  EXTERNAL_SOURCE_DIALECTS,
  EXTERNAL_WRITE_ACTIONS,
  MAX_EXTERNAL_CHANGES_PAGE_SIZE,
  MAX_EXTERNAL_CONDITIONS,
  MAX_EXTERNAL_PAGE_SIZE,
  MAX_REGISTER_TABLES,
  type ExternalChangeView,
  type ExternalCondition,
  type ExternalConnectionView,
  type ExternalDataTableView,
  type ExternalFieldChoice,
  type ExternalFieldView,
  type ExternalRecord,
  type ExternalRecordWrite,
  type ExternalSourceInput,
  type ExternalSourcesState,
  type ExternalSourceView,
  type ExternalTableCheck,
  type ExternalTableChoice,
  type ExternalTableDraft,
  type ExternalTablePatch,
  type ExternalTableView,
  type PhysicalTableOption,
  type RegisterExternalTables,
} from '../../shared/external.js';
import { TEXT_FORMATS, type TextFormat } from '../../shared/formats.js';
import type { FieldLimits } from '../../shared/limits.js';
import {
  MAX_SEQUENCE_DIGITS,
  MAX_SEQUENCE_PREFIX,
  MIN_SEQUENCE_DIGITS,
  type FieldSequence,
} from '../../shared/sequences.js';
import {
  MAX_FORMULA_LENGTH,
  type FieldFormula,
} from '../../shared/formulas.js';
import {
  MAX_BATCH_UPDATE,
  MAX_LINK_OPTIONS,
  type BatchUpdateResult,
  MAX_RECORDS_PAGE_SIZE,
  type BuilderRecord,
  type DataTableView,
  type LinkOption,
  CONDITION_OPERATORS,
  MAX_CONDITIONS,
  MAX_SEARCH_LENGTH,
  type RecordCondition,
  type RecordFile,
  type RecordSort,
  IMPORT_PROBLEM_CODES,
  MAX_IMPORT_BYTES,
  type EmptyTablePreview,
  type EmptyTableResult,
  type ImportRequest,
  type ImportResult,
  type RecordLabels,
  type RecordValues,
  MAX_CHANGES_PAGE_SIZE,
  MAX_TRASH_PAGE_SIZE,
  type TrashEntry,
  type RecordChangeView,
  type PersonOption,
} from '../../shared/data.js';
import {
  MAX_COMMENT_LENGTH,
  MAX_COMMENTS_PAGE_SIZE,
  type CommentInput,
  type CommentView,
} from '../../shared/comments.js';
import {
  MAX_DOCUMENT_LENGTH,
  isDocumentName,
  type DocumentInput,
  type DocumentPatch,
  type DocumentView,
} from '../../shared/documents.js';
import {
  isTemplateName,
  type TemplateInput,
  type TemplatePatch,
  type TemplateView,
} from '../../shared/templates.js';
import {
  FIELD_KINDS,
  MAX_CHOICES,
  MAX_CHOICE_LENGTH,
  MAX_DESCRIPTION_LENGTH,
  MAX_FIELDS,
  MAX_FIELD_NAME_LENGTH,
  MAX_TITLE_LENGTH,
  NAME_PATTERN,
  UNIQUE_KINDS,
  INDEX_KINDS,
  RENAME_LEFTOVERS,
  isFieldName,
  isTableName,
  type ChangePreview,
  type FieldCondition,
  type FieldInput,
  type FieldRenameResult,
  type FieldTransitions,
  type FieldView,
  type TableChange,
  type TableSummary,
  type TableView,
  type TitlesPatch,
} from '../../shared/tables.js';
import {
  BADGE_COLORS,
  BLOCK_KINDS,
  CHART_TYPES,
  DATE_BUCKETS,
  MAX_CHART_POINTS,
  type DateBucket,
  BUTTON_COLORS,
  MAX_BUTTONS,
  MAX_BUTTON_FIELDS,
  type BlockButton,
  BLOCK_WIDTHS,
  MAX_TAB_LENGTH,
  MAX_TABS,
  pageTabs,
  FIELD_COLUMNS,
  MAX_BLOCKS,
  MAX_BLOCK_FIELDS,
  MAX_VIEWS,
  isPageName,
  type SavedView,
  type OpenPageView,
  type PageBlock,
  type PageInput,
  type PagePatch,
  type PageView,
} from '../../shared/pages.js';
import {
  DATE_RELATIONS,
  MAX_EMAIL_ADDRESSES,
  MAX_EMAIL_BODY_LENGTH,
  MAX_EMAIL_SUBJECT_LENGTH,
  MAX_MESSAGE_BODY_LENGTH,
  MAX_MESSAGE_TITLE_LENGTH,
  MAX_RECIPIENTS,
  MAX_RULE_ACTIONS,
  MAX_SCHEDULE_DAYS,
  RULE_EVENTS,
  SCHEDULE_PERIODS,
  isRuleName,
  type ActionValue,
  type RuleAction,
  type RuleRun,
  type RuleSchedule,
  type RecipientOption,
  type RecipientOptions,
  type RuleCondition,
  type RuleInput,
  type RuleMessage,
  type RulePatch,
  type RuleRecipients,
  type RuleView,
} from '../../shared/rules.js';

export const MeSchema: z.ZodType<VisualBuilderMe> = z
  .object({
    manageTables: z.boolean().meta({
      description:
        'Whether the caller holds the `manage` action of the `visualBuilder.studio` settings item, and so may create, alter and drop the tables the builder owns.',
    }),
    renameFields: z.boolean().meta({
      description:
        'Whether the caller may rename a field of a builder table: only an unrestricted identity (root), and only where the application sets `visualBuilder.allowFieldRename` outside production.',
    }),
  })
  .meta({ ref: 'VisualBuilderMe' });

const TableName = z
  .string()
  .refine(isTableName, {
    message:
      'A table name is camel case: letters and digits, starting with a lower case letter, at most 40 characters.',
  })
  .meta({
    description:
      'The table name without the builder prefix, in camel case, such as `loanRequests`.',
  });

const FieldName = z
  .string()
  .refine(isFieldName, {
    message:
      'A field name is camel case: letters and digits, starting with a lower case letter, at most 40 characters, and not id, createdAt or updatedAt.',
  })
  .meta({ description: 'The field name, in camel case, such as `dueDate`.' });

/** A field a chart groups by: its own (`status`), or one of the table a link field links to (`place.city`). */
const ChartGroupName = z
  .string()
  .max(MAX_FIELD_NAME_LENGTH * 2 + 1)
  .regex(/^[a-z][a-zA-Z0-9]*(\.[a-z][a-zA-Z0-9]*)?$/);

const Title = z.string().trim().min(1).max(MAX_TITLE_LENGTH);
const Description = z.string().trim().max(MAX_DESCRIPTION_LENGTH);
const Choices = z
  .array(z.string().trim().min(1).max(MAX_CHOICE_LENGTH))
  .min(1)
  .max(MAX_CHOICES)
  .refine((choices) => new Set(choices).size === choices.length, {
    message: 'Choices must differ from each other.',
  });

export const FieldInputSchema: z.ZodType<FieldInput> = z
  .strictObject({
    name: FieldName,
    kind: z.enum(FIELD_KINDS).meta({
      description:
        'text (up to 255 characters), longText, integer, decimal (2 decimal places), boolean, date, datetime, choice (one of `choices`), link (a record of the builder table `target`), or attachment (files, uploaded through the record’s `files` routes; never required).',
    }),
    title: Title,
    description: Description.optional(),
    required: z.boolean().optional().meta({
      description:
        'Whether a record must have a value. Honoured only when the table is created; a field added later is optional.',
    }),
    choices: Choices.optional(),
    target: TableName.optional().meta({
      description: 'The builder table a link field links to.',
    }),
    unique: z.boolean().optional().meta({
      description:
        'Whether no two records may hold the same value. Not for boolean, longText and link fields.',
    }),
    indexed: z.boolean().optional().meta({
      description:
        'Whether the database keeps an index of the field, so that filtering and ordering by it stay fast. Not for longText fields; links are always indexed.',
    }),
  })
  .refine(
    (field) => (field.kind === 'choice') === (field.choices !== undefined),
    {
      message:
        'A choice field needs choices, and only a choice field has them.',
      path: ['choices'],
    },
  )
  .refine((field) => (field.kind === 'link') === (field.target !== undefined), {
    message: 'A link field needs a target, and only a link field has one.',
    path: ['target'],
  })
  .refine((field) => !field.unique || UNIQUE_KINDS.includes(field.kind), {
    message:
      'Only text, number, date, date and time and choice fields can be unique.',
    path: ['unique'],
  })
  .refine(
    (field) =>
      !field.indexed ||
      INDEX_KINDS.includes(field.kind) ||
      field.kind === 'link',
    {
      message: 'A long text field cannot be indexed.',
      path: ['indexed'],
    },
  )
  .refine((field) => field.kind !== 'attachment' || !field.required, {
    message: 'An attachment field cannot be required.',
    path: ['required'],
  })
  .meta({ ref: 'VisualBuilderFieldInput' });

const createTableShape = z.strictObject({
  name: TableName,
  title: Title,
  description: Description.optional(),
  fields: z
    .array(FieldInputSchema)
    .max(MAX_FIELDS)
    .refine(
      (fields) =>
        new Set(fields.map((field) => field.name)).size === fields.length,
      { message: 'Field names must differ from each other.' },
    ),
});

export const CreateTableSchema: z.ZodType<
  Omit<Extract<TableChange, { type: 'createTable' }>, 'type'>
> = createTableShape.meta({ ref: 'VisualBuilderCreateTable' });

export const TableChangeSchema: z.ZodType<TableChange> = z
  .discriminatedUnion('type', [
    createTableShape.extend({ type: z.literal('createTable') }),
    z.strictObject({ type: z.literal('dropTable'), table: TableName }),
    z.strictObject({
      type: z.literal('addField'),
      table: TableName,
      field: FieldInputSchema,
    }),
    z.strictObject({
      type: z.literal('dropField'),
      table: TableName,
      field: FieldName,
    }),
  ])
  .meta({ ref: 'VisualBuilderTableChange' });

export const TablePatchSchema: z.ZodType<TitlesPatch> = z
  .strictObject({
    title: Title.optional(),
    description: Description.nullable().optional(),
  })
  .meta({ ref: 'VisualBuilderTablePatch' });

const AnyFieldName = z
  .string()
  .max(MAX_FIELD_NAME_LENGTH)
  .regex(NAME_PATTERN)
  .meta({ description: 'A field of the table, by name.' });

/** A field of the table, or `link.field`: a field of the record one of its link fields links to. */
const FieldPath = z
  .string()
  .max(MAX_FIELD_NAME_LENGTH * 2 + 1)
  .regex(/^[a-z][a-zA-Z0-9]*(\.[a-z][a-zA-Z0-9]*)?$/)
  .meta({
    description:
      'A field of the table, or `link.field` for a field of the record the link field `link` links to.',
  });

const ConditionValue = z.union([z.string().max(255), z.number(), z.boolean()]);

export const FieldConditionSchema: z.ZodType<FieldCondition> = z
  .strictObject({
    field: AnyFieldName.meta({
      description: 'A text, choice, number, yes or no, or date field.',
    }),
    equals: ConditionValue.meta({
      description:
        'The value the field holds: text and choices as text, numbers, `true` or `false`, dates as `YYYY-MM-DD`.',
    }),
  })
  .meta({
    ref: 'VisualBuilderFieldCondition',
    description: 'A field of the record holding a value.',
  });

const Choice = z.string().trim().min(1).max(MAX_CHOICE_LENGTH);

export const FieldTransitionsSchema: z.ZodType<FieldTransitions> = z
  .record(Choice, z.array(Choice).max(MAX_CHOICES))
  .refine((transitions) => Object.keys(transitions).length <= MAX_CHOICES, {
    message: `At most ${MAX_CHOICES} choices.`,
  })
  .meta({
    ref: 'VisualBuilderFieldTransitions',
    description:
      'For each choice, the choices a saved record holding it may change to. A choice without an entry, or with an empty one, is final. A new record, or one without a value, may take any choice.',
  });

export const TextFormatSchema: z.ZodType<TextFormat> = z
  .enum(TEXT_FORMATS)
  .meta({
    ref: 'VisualBuilderTextFormat',
    description:
      'The format of a text field: `email`, `phone` (8 to 15 digits), `url` (http or https), `cpf`, `cnpj` (numeric or alphanumeric), `cpfCnpj` or `cep`.',
  });

const LimitEnd = z.union([
  z.number().finite(),
  z.string().regex(/^(\d{4}-\d{2}-\d{2}|today)$/u),
]);

export const FieldLimitsSchema: z.ZodType<FieldLimits> = z
  .strictObject({
    min: LimitEnd.optional(),
    max: LimitEnd.optional(),
    timeZone: z.string().min(1).max(64).optional(),
  })
  .meta({
    ref: 'VisualBuilderFieldLimits',
    description:
      "The range a field's values must stay in, either end optional: the fewest and most characters of a text or long text, the smallest and largest value of a number, or the earliest and latest day of a date (`YYYY-MM-DD`, or `today` read in `timeZone`). Empty values are not checked.",
  });

export const FieldDefaultSchema: z.ZodType<FieldDefault> = z
  .discriminatedUnion('kind', [
    z.strictObject({
      kind: z.literal('value'),
      value: z.union([
        z.string().max(MAX_DEFAULT_TEXT),
        z.number(),
        z.boolean(),
      ]),
    }),
    z.strictObject({
      kind: z.literal('today'),
      timeZone: z.string().min(1).max(64),
    }),
    z.strictObject({ kind: z.literal('now') }),
  ])
  .meta({
    ref: 'VisualBuilderFieldDefault',
    description:
      "The value a new record starts with: a fixed `value` of the field's kind, the day it is created in `timeZone` (`today`, date fields), or the instant it is created (`now`, date and time fields). Link, attachment and unique fields take none.",
  });

export const FieldSequenceSchema: z.ZodType<FieldSequence> = z
  .strictObject({
    prefix: z.string().max(MAX_SEQUENCE_PREFIX),
    digits: z.number().int().min(MIN_SEQUENCE_DIGITS).max(MAX_SEQUENCE_DIGITS),
    yearly: z.boolean(),
    timeZone: z.string().min(1).max(64),
  })
  .meta({
    ref: 'VisualBuilderFieldSequence',
    description:
      'The numbering of a unique text field: each new record gets `prefix`, the year in `timeZone` and a dash when `yearly` (starting again at 1 each year), and the next number with at least `digits` digits, such as `CH-2026-000123`. Numbers records already hold are skipped and numbers are never given twice.',
  });

export const FieldFormulaSchema: z.ZodType<FieldFormula> = z
  .strictObject({
    expression: z.string().trim().min(1).max(MAX_FORMULA_LENGTH),
  })
  .meta({
    ref: 'VisualBuilderFieldFormula',
    description:
      'The expression a calculated field is worked out with from the fields of its record, such as `{quantity} * {unitPrice}` or `IF({urgent}, "High", "Normal")`: `{field}` reads a field; numbers, `"text"`, `TRUE` and `FALSE`; `+ - * /`, `&` to join texts, `= <> < <= > >=`; and the functions IF, AND, OR, NOT, ROUND, ABS, MIN, MAX, SUM, CONCAT, UPPER, LOWER, TRIM, LEN, DAYS, ADD_DAYS, YEAR, MONTH, DAY, ISBLANK and COALESCE.',
  });

export const FieldPatchSchema: z.ZodType<
  TitlesPatch & {
    readonly choices?: readonly string[];
    readonly indexed?: boolean;
    readonly transitions?: FieldTransitions | null;
    readonly requiredWhen?: FieldCondition | null;
    readonly format?: TextFormat | null;
    readonly limits?: FieldLimits | null;
    readonly defaultValue?: FieldDefault | null;
    readonly sequence?: FieldSequence | null;
    readonly formula?: FieldFormula | null;
    readonly restricted?: boolean;
  }
> = z
  .strictObject({
    title: Title.optional(),
    description: Description.nullable().optional(),
    choices: Choices.optional().meta({
      description:
        'The full list of choices of a choice field. Choices may be added or reordered, never removed.',
    }),
    indexed: z.boolean().optional().meta({
      description:
        'Adds or drops the index of a text, number, date, date and time, choice or yes or no field that is not unique.',
    }),
    transitions: FieldTransitionsSchema.nullable().optional().meta({
      description:
        'The states of a choice field; `null` allows any change again.',
    }),
    requiredWhen: FieldConditionSchema.nullable().optional().meta({
      description:
        'Makes a field that is not always required required while another field of the record holds a value; `null` drops the condition.',
    }),
    format: TextFormatSchema.nullable().optional().meta({
      description:
        'Requires the values a text field is given to be written in a format; `null` accepts any text again. Values already stored are kept.',
    }),
    limits: FieldLimitsSchema.nullable().optional().meta({
      description:
        'Keeps the values a text, long text, number or date field is given within a range; `null` drops it. Values already stored are kept.',
    }),
    defaultValue: FieldDefaultSchema.nullable().optional().meta({
      description:
        'The value a new record starts with when it is created without one; `null` lets it start empty again.',
    }),
    sequence: FieldSequenceSchema.nullable().optional().meta({
      description:
        'Numbers the records of a unique text field from now on; `null` lets people fill it in again. Values already stored are kept.',
    }),
    formula: FieldFormulaSchema.nullable().optional().meta({
      description:
        'Calculates a text, number, yes or no or date field that is neither required nor unique from the fields of its record; every record is worked out again at once. `null` lets people fill it in again, keeping the values stored.',
    }),
    restricted: z.boolean().optional().meta({
      description:
        'Restricts the field: only the roles granted `read` on it as a `visualBuilder.field` resource (`{table}.{field}`) read it, and only those granted `update` change it.',
    }),
  })
  .meta({ ref: 'VisualBuilderFieldPatch' });

export const TableParams: z.ZodType<{ table: string }> = z.strictObject({
  table: TableName,
});
export const FieldParams: z.ZodType<{ table: string; field: string }> =
  z.strictObject({ table: TableName, field: FieldName });

export const ConfirmQuery: z.ZodType<{ confirm?: string }> = z.strictObject({
  confirm: z.string().optional().meta({
    description:
      'The name of what is dropped, repeated to confirm that its data is deleted. Without it the request is refused with `CONFIRMATION_REQUIRED`.',
  }),
});

export const TableSummarySchema: z.ZodType<TableSummary> = z
  .object({
    name: z.string(),
    collection: z
      .string()
      .meta({ description: 'The collection name, such as `bbLoanRequests`.' }),
    tableName: z
      .string()
      .meta({ description: 'The database table, such as `bb_loan_requests`.' }),
    title: z.string(),
    description: z.string().optional(),
    restricted: z
      .array(z.object({ name: z.string(), title: z.string() }))
      .optional()
      .meta({
        description:
          'In the list of tables: its restricted fields, which a role is granted as `visualBuilder.field` resources.',
      }),
  })
  .meta({ ref: 'VisualBuilderTableSummary' });

export const FieldViewSchema: z.ZodType<FieldView> = z
  .object({
    name: z.string(),
    kind: z.enum([...FIELD_KINDS, 'system']),
    title: z.string(),
    description: z.string().optional(),
    required: z.boolean(),
    choices: z.array(z.string()).optional(),
    target: z
      .string()
      .optional()
      .meta({ description: 'The builder table a link field links to.' }),
    unique: z.literal(true).optional().meta({
      description: 'Present when no two records may hold the same value.',
    }),
    indexed: z.literal(true).optional().meta({
      description:
        'Present when the database keeps an index of the field; links and unique fields always have one.',
    }),
    transitions: FieldTransitionsSchema.optional(),
    requiredWhen: FieldConditionSchema.optional().meta({
      description:
        'Present when the field is required only while the record meets this condition.',
    }),
    format: TextFormatSchema.optional().meta({
      description:
        'Present on a text field whose values must be written in this format.',
    }),
    limits: FieldLimitsSchema.optional().meta({
      description:
        "The range the field's values must stay in; absent when any value of its kind is accepted.",
    }),
    defaultValue: FieldDefaultSchema.optional().meta({
      description:
        'Present when a new record created without a value for the field starts with this one.',
    }),
    sequence: FieldSequenceSchema.optional().meta({
      description:
        'Present on a unique text field the builder numbers; the records API refuses a value for it.',
    }),
    formula: FieldFormulaSchema.optional().meta({
      description:
        'Present on a calculated field; the records API refuses a value for it.',
    }),
    restricted: z.literal(true).optional().meta({
      description:
        'Present when only the roles granted it as a `visualBuilder.field` resource read or change the field.',
    }),
    readOnly: z.literal(true).optional().meta({
      description:
        'Present, in a table read for its records, when the caller may read the field but not change it.',
    }),
  })
  .meta({ ref: 'VisualBuilderFieldView' });

export const TableViewSchema: z.ZodType<TableView> = z
  .object({
    name: z.string(),
    collection: z.string(),
    tableName: z.string(),
    title: z.string(),
    description: z.string().optional(),
    fields: z.array(FieldViewSchema),
  })
  .meta({ ref: 'VisualBuilderTableView' });

export const TablesMetaSchema: z.ZodType<{ total: number }> = z
  .object({ total: z.number().int() })
  .meta({ ref: 'VisualBuilderTablesMeta' });

export const ChangePreviewSchema: z.ZodType<ChangePreview> = z
  .object({
    destructive: z.boolean(),
    affectedRecords: z.number().int().optional(),
    sql: z.array(z.string()),
    warnings: z.array(z.string()),
  })
  .meta({ ref: 'VisualBuilderChangePreview' });

const RecordValueSchema = z
  .union([z.string(), z.number(), z.boolean(), z.null()])
  .meta({
    description:
      'Text, a number, true or false, a date as `YYYY-MM-DD`, an instant in ISO 8601, or null for no value.',
  });

export const RecordValuesSchema: z.ZodType<{ values: RecordValues }> = z
  .strictObject({
    values: z.record(z.string(), RecordValueSchema).meta({
      description:
        "The values by field name. Each is checked against the field's kind, whether it is required and its choices.",
    }),
  })
  .meta({ ref: 'VisualBuilderRecordValues' });

export const BatchUpdateRequestSchema: z.ZodType<{
  ids: number[];
  values: RecordValues;
}> = z
  .strictObject({
    ids: z
      .array(z.number().int().positive())
      .min(1)
      .max(MAX_BATCH_UPDATE)
      .refine((ids) => new Set(ids).size === ids.length, {
        message: 'Each record is named once.',
      })
      .meta({ description: 'The ids of the records to change.' }),
    values: z
      .record(z.string(), RecordValueSchema)
      .refine((values) => Object.keys(values).length > 0, {
        message: 'Name at least one field.',
      })
      .meta({
        description:
          'The values every record takes, by field name; the other fields stay as they are.',
      }),
  })
  .meta({ ref: 'VisualBuilderBatchUpdateRequest' });

export const BatchUpdateResultSchema: z.ZodType<BatchUpdateResult> = z
  .object({
    updated: z
      .array(z.number().int())
      .meta({ description: 'The records changed.' }),
    failed: z
      .array(
        z.object({
          id: z.number().int(),
          reason: z.string(),
          message: z.string(),
          fields: z.array(z.string()).optional(),
        }),
      )
      .meta({
        description:
          'The records not changed, with the reason their own update would have answered.',
      }),
  })
  .meta({ ref: 'VisualBuilderBatchUpdateResult' });

export const BuilderRecordSchema: z.ZodType<BuilderRecord> = z
  .object({
    id: z.number().int(),
    createdAt: z.string().nullable(),
    updatedAt: z.string().nullable(),
    createdById: z.string().nullable().optional().meta({
      description:
        'The user who created the record; null for a record a rule, an import before the builder kept it, or the system created.',
    }),
  })
  .catchall(RecordValueSchema)
  .meta({
    ref: 'VisualBuilderRecord',
    description:
      'A record: its id, when it was created and changed, and a value for each field of the table.',
  });

const RecordReachSchema = z.enum(['all', 'own']);

export const DataTableViewSchema: z.ZodType<DataTableView> = z
  .object({
    name: z.string(),
    collection: z.string(),
    tableName: z.string(),
    title: z.string(),
    description: z.string().optional(),
    fields: z.array(FieldViewSchema),
    permissions: z
      .object({
        create: z.boolean(),
        update: z.boolean(),
        delete: z.boolean(),
        reach: z
          .object({
            read: RecordReachSchema,
            update: RecordReachSchema,
            delete: RecordReachSchema,
          })
          .optional()
          .meta({
            description:
              'For each action, whether it reaches every record (`all`) or only those the caller created (`own`).',
          }),
        user: z.string().optional().meta({
          description:
            "The caller's user id, as `createdById` names the records they created.",
        }),
      })
      .meta({
        description:
          "What the caller may do with the table's records beyond reading them.",
      }),
  })
  .meta({ ref: 'VisualBuilderDataTable' });

export const DataTableSummarySchema: z.ZodType<TableSummary> =
  TableSummarySchema;

export const RecordParams: z.ZodType<{ table: string; id: number }> =
  z.strictObject({
    table: TableName,
    id: z.coerce.number().int().positive(),
  });

export const RecordFieldParams: z.ZodType<{
  table: string;
  id: number;
  field: string;
}> = z.strictObject({
  table: TableName,
  id: z.coerce.number().int().positive(),
  field: FieldName,
});

export const RecordFileParams: z.ZodType<{
  table: string;
  id: number;
  fileId: string;
}> = z.strictObject({
  table: TableName,
  id: z.coerce.number().int().positive(),
  fileId: z.uuid(),
});

export const FileContentQuery: z.ZodType<{ download: boolean }> = z
  .strictObject({
    download: z.enum(['true', 'false']).optional().meta({
      description:
        'Whether to download the file even when the browser could show it in place.',
    }),
  })
  .transform(({ download }) => ({ download: download === 'true' }));

export const RecordFileSchema: z.ZodType<RecordFile> = z
  .object({
    id: z.string(),
    field: z.string().meta({ description: 'The attachment field.' }),
    filename: z.string(),
    mimeType: z.string(),
    size: z.number().int().meta({ description: 'In bytes.' }),
    createdAt: z.string(),
    previewable: z.boolean().meta({
      description: 'Whether the browser may show it in place: a raster image.',
    }),
  })
  .meta({ ref: 'VisualBuilderRecordFile' });

export const ImportRequestSchema: z.ZodType<ImportRequest> = z
  .strictObject({
    csv: z.string().min(1).max(MAX_IMPORT_BYTES).meta({
      description:
        'The file’s text: a header row whose columns name the fields by title or name, then one record a row, separated by `,`, `;` or a tab. Dates as `dd/mm/yyyy` or `yyyy-mm-dd`, numbers with `,` or `.` for decimals, yes or no as `sim`/`não`/`true`/`false`, a link by the label of the record or `#id`.',
    }),
    dryRun: z.boolean().optional().meta({
      description: 'Checks every row and adds none.',
    }),
    timeZoneOffset: z.number().int().min(-840).max(840).optional().meta({
      description:
        'The importer’s time zone, as minutes behind UTC, for dates and times written without one.',
    }),
    replace: z.boolean().optional().meta({
      description:
        'Empties the table first, in the same transaction, so that the file replaces its records and their ids start at 1 again on SQLite and PostgreSQL. Requires the `manage` action of the `visualBuilder.studio` settings item, and `confirm` unless it is a dry run; refused with `TABLE_RECORDS_LINKED` while records of other tables link to the table’s records.',
    }),
    confirm: z.string().optional().meta({
      description:
        'With `replace`, the table’s name, repeated to confirm that its records are deleted. Without it the import is refused with `CONFIRMATION_REQUIRED`.',
    }),
  })
  .meta({ ref: 'VisualBuilderImportRequest' });

export const ImportResultSchema: z.ZodType<ImportResult> = z
  .object({
    rows: z.number().int(),
    created: z.number().int().meta({
      description:
        'The records added: every row, or 0 on a dry run or when any cell has a problem.',
    }),
    columns: z.array(
      z.object({ column: z.string(), field: z.string().nullable() }),
    ),
    problems: z.array(
      z.object({
        row: z.number().int().meta({
          description: 'The line in the file; the header is line 1.',
        }),
        field: z.string(),
        code: z.enum(IMPORT_PROBLEM_CODES),
        value: z.string().optional(),
      }),
    ),
    problemCount: z.number().int(),
    deleted: z.number().int().optional().meta({
      description:
        'With `replace`: the records deleted before the import, or 0 on a dry run or when any cell has a problem.',
    }),
  })
  .meta({ ref: 'VisualBuilderImportResult' });

export const EmptyTableRequest: z.ZodType<{ confirm: string }> = z.strictObject(
  {
    confirm: z.string().meta({
      description:
        'The table’s name, repeated to confirm that its records are deleted. Any other value is refused with `CONFIRMATION_REQUIRED`.',
    }),
  },
);

export const EmptyTablePreviewSchema: z.ZodType<EmptyTablePreview> = z
  .object({
    records: z
      .number()
      .int()
      .meta({ description: 'The records emptying the table deletes.' }),
    linked: z
      .array(
        z.object({
          table: z.string(),
          tableTitle: z.string(),
          field: z.string(),
          fieldTitle: z.string(),
          count: z.number().int(),
        }),
      )
      .meta({
        description:
          'Each link field of another table whose records link to this table’s records, with how many do. While there are any, the table cannot be emptied.',
      }),
    restartsIds: z.boolean().meta({
      description:
        'Whether the next record gets id 1 again: true on SQLite and PostgreSQL.',
    }),
  })
  .meta({ ref: 'VisualBuilderEmptyTablePreview' });

export const EmptyTableResultSchema: z.ZodType<EmptyTableResult> = z
  .object({
    deleted: z.number().int().meta({ description: 'The records deleted.' }),
    idsRestarted: z.boolean().meta({
      description:
        'Whether the next record gets id 1 again: true on SQLite and PostgreSQL.',
    }),
  })
  .meta({ ref: 'VisualBuilderEmptyTableResult' });

/** A multipart body holding one `file`; validated by the handler, documented here. */
export const singleFileBody: OpenAPIV3_1.RequestBodyObject = {
  required: true,
  content: {
    'multipart/form-data': {
      schema: {
        type: 'object',
        required: ['file'],
        properties: {
          file: {
            type: 'string',
            format: 'binary',
            description: 'The file to upload.',
          },
        },
      },
    },
  },
};

export const RecordConditionSchema: z.ZodType<RecordCondition> = z
  .strictObject({
    field: z.string().min(1).max(MAX_FIELD_NAME_LENGTH),
    op: z.enum(CONDITION_OPERATORS),
    value: RecordValueSchema.optional(),
    label: z.string().max(255).optional().meta({
      description:
        'How the value reads, such as the name of the linked record; shown only, never compared.',
    }),
  })
  .meta({
    ref: 'VisualBuilderRecordCondition',
    description:
      "A condition a record meets: a field, how it compares, and the value it compares with (none for `empty` and `notEmpty`). A date is `YYYY-MM-DD`, an instant ISO 8601 and a link the linked record's id; `ne` and `notContains` also match records without a value.",
  });

const FilterSchema = z
  .string()
  .max(4000)
  .transform((text, context): RecordCondition[] => {
    try {
      const parsed: unknown = JSON.parse(text);
      const conditions = z
        .array(RecordConditionSchema)
        .max(MAX_CONDITIONS)
        .parse(parsed);
      return conditions;
    } catch {
      // Reported below.
    }
    context.addIssue({
      code: 'custom',
      message: `Expected a JSON array of at most ${MAX_CONDITIONS} conditions.`,
    });
    return z.NEVER;
  })
  .meta({
    description: `A JSON array of at most ${MAX_CONDITIONS} conditions every listed record meets, each \`{ "field", "op", "value" }\`, such as \`[{"field":"ticket","op":"eq","value":12}]\` for the records whose link field \`ticket\` links to record 12. \`op\` is one of ${CONDITION_OPERATORS.map((op) => `\`${op}\``).join(', ')}, as the field's kind allows.`,
  });

const SortSchema = z
  .string()
  .regex(/^-?[a-z][a-zA-Z0-9]*$/)
  .max(MAX_FIELD_NAME_LENGTH + 1)
  .transform((text): RecordSort =>
    text.startsWith('-')
      ? { field: text.slice(1), direction: 'desc' }
      : { field: text, direction: 'asc' },
  )
  .meta({
    description:
      'The field the records are ordered by, ascending, or descending with a leading `-` (`-createdAt`); records that tie, and lists without a sort, are newest first. Not a long text field.',
  });

export const RecordsQuery: z.ZodType<
  {
    page: number;
    pageSize: number;
    filter?: RecordCondition[];
    search?: string;
    sort?: RecordSort;
  },
  unknown
> = z.strictObject({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce
    .number()
    .int()
    .min(1)
    .max(MAX_RECORDS_PAGE_SIZE)
    .default(20),
  filter: FilterSchema.optional(),
  search: z.string().max(MAX_SEARCH_LENGTH).optional().meta({
    description:
      'Text the records contain in a text field, or the id of a record.',
  }),
  sort: SortSchema.optional(),
});

const TotalValueSchema = z.union([z.number(), z.string(), z.null()]);

export const RecordTotalsSchema: z.ZodType<RecordTotals> = z
  .object({
    count: z
      .number()
      .int()
      .meta({ description: 'How many records the list holds.' }),
    totals: z.record(z.string(), TotalValueSchema).meta({
      description:
        'By `kind.field` (`sum.amount`), the total; null when no record holds a value. A date is `YYYY-MM-DD`, an instant ISO 8601, a sum or an average rounded to two places.',
    }),
    groups: z
      .array(
        z.object({
          value: z.string().nullable(),
          series: z.string().nullable().optional(),
          count: z.number().int(),
          totals: z.record(z.string(), TotalValueSchema),
        }),
      )
      .optional()
      .meta({
        description:
          'With `groupBy`, the same for each value of the field that a record holds, records without one as `null`.',
      }),
    labels: z.record(z.string(), z.string()).optional().meta({
      description:
        'For groups of linked records or users, the name of each, by the value of its group.',
    }),
  })
  .meta({ ref: 'VisualBuilderRecordTotals' });

export const TotalsQuery: z.ZodType<
  {
    filter?: RecordCondition[];
    search?: string;
    totals?: (readonly [string, TotalKind])[];
    groupBy?: string;
    bucket?: DateBucket;
    seriesBy?: string;
    timeZone?: string;
  },
  unknown
> = z.strictObject({
  filter: FilterSchema.optional(),
  search: z.string().max(MAX_SEARCH_LENGTH).optional().meta({
    description:
      'Text the records contain in a text field, or the id of a record.',
  }),
  totals: z
    .string()
    .max(2000)
    .regex(
      new RegExp(
        `^(${TOTAL_KINDS.join('|')})\\.[a-z][a-zA-Z0-9]*(,(${TOTAL_KINDS.join('|')})\\.[a-z][a-zA-Z0-9]*)*$`,
      ),
    )
    .transform((text) =>
      text.split(',').map((item) => {
        const [kind, field] = item.split('.') as [TotalKind, string];
        return [field, kind] as const;
      }),
    )
    .optional()
    .meta({
      description: `The totals to work out, as \`kind.field\` separated by commas (\`sum.amount,max.dueOn\`), \`kind\` one of ${TOTAL_KINDS.map((kind) => `\`${kind}\``).join(', ')}. Without it, only how many records there are.`,
    }),
  groupBy: ChartGroupName.optional().meta({
    description:
      'A choice, yes or no, date, link or user field to work out the same for each of its values, a date, or date and time, by the period `bucket`; or `link.field`, a choice, yes or no, or date field of the table the link field `link` links to, which the caller must be able to read. The linked records the caller may not read count together as `@unreadable`.',
  }),
  bucket: z.enum(DATE_BUCKETS).optional().meta({
    description:
      'For a date, or date and time, `groupBy`: the period of each group, keyed `2026-12-10`, `2026-12`, `2026-Q4` or `2026`. Without it, the month.',
  }),
  seriesBy: z
    .string()
    .regex(/^[a-z][a-zA-Z0-9]*$/)
    .max(MAX_FIELD_NAME_LENGTH)
    .optional()
    .meta({
      description:
        'A choice or yes or no field other than `groupBy` to work out the same for each value of both.',
    }),
  timeZone: z.string().max(64).optional().meta({
    description:
      'The IANA time zone (`America/Sao_Paulo`) the periods of a date and time `groupBy` are counted in. Without it, UTC.',
  }),
});

export const PointsQuery: z.ZodType<
  {
    filter?: RecordCondition[];
    search?: string;
    x: string;
    y: string;
  },
  unknown
> = z.strictObject({
  filter: FilterSchema.optional(),
  search: z.string().max(MAX_SEARCH_LENGTH).optional().meta({
    description:
      'Text the records contain in a text field, or the id of a record.',
  }),
  x: FieldName.meta({
    description: 'The number field of the horizontal axis.',
  }),
  y: FieldName.meta({ description: 'The number field of the vertical axis.' }),
});

export const ChartPointsSchema: z.ZodType<ChartPoints> = z
  .object({
    total: z.number().int().meta({
      description: 'How many records the list holds that hold both values.',
    }),
    points: z.array(z.tuple([z.number(), z.number()]).readonly()).meta({
      description: `The values \`[x, y]\` of the most recent ${String(MAX_CHART_POINTS)} of them.`,
    }),
  })
  .meta({ ref: 'VisualBuilderChartPoints' });

export const ExportRecordsQuery: z.ZodType<
  {
    filter?: RecordCondition[];
    search?: string;
    sort?: RecordSort;
    fields?: string[];
    timeZoneOffset: number;
    language?: string;
  },
  unknown
> = z.strictObject({
  filter: FilterSchema.optional(),
  search: z.string().max(MAX_SEARCH_LENGTH).optional().meta({
    description:
      'Text the records contain in a text field, or the id of a record.',
  }),
  sort: SortSchema.optional(),
  fields: z
    .string()
    .max(4000)
    .regex(/^[a-z][a-zA-Z0-9]*(,[a-z][a-zA-Z0-9]*)*$/)
    .transform((text) => text.split(','))
    .optional()
    .meta({
      description:
        'The fields to write, by name, separated by commas, in the order of the columns. By default `id`, every field of the table and then `createdAt` and `updatedAt`. Attachment fields are left out.',
    }),
  timeZoneOffset: z.coerce.number().int().min(-840).max(840).default(0).meta({
    description:
      'The reader’s time zone, as minutes behind UTC, in which dates and times are written.',
  }),
  language: z
    .string()
    .regex(/^[a-zA-Z]{2,3}(-[a-zA-Z0-9]{2,8})*$/)
    .max(35)
    .optional()
    .meta({
      description:
        'The reader’s language, such as `pt-BR`, for the words of yes or no fields (`Sim`/`Não` in Portuguese, `Yes`/`No` otherwise).',
    }),
});

export const RecordLabelsSchema: z.ZodType<RecordLabels> = z
  .record(z.string(), z.record(z.string(), z.string()))
  .meta({
    ref: 'VisualBuilderRecordLabels',
    description:
      'The labels of the records the link fields link to, by link field and then by id. A record the caller may not read is left out.',
  });

export const RecordsMetaSchema: z.ZodType<{
  page: number;
  pageSize: number;
  total: number;
  labels: RecordLabels;
}> = z
  .object({
    page: z.number().int(),
    pageSize: z.number().int(),
    total: z.number().int(),
    labels: RecordLabelsSchema,
  })
  .meta({ ref: 'VisualBuilderRecordsMeta' });

export const LinkOptionSchema: z.ZodType<LinkOption> = z
  .object({
    id: z.number().int(),
    label: z.string(),
  })
  .meta({ ref: 'VisualBuilderLinkOption' });

export const PersonOptionSchema: z.ZodType<PersonOption> = z
  .object({
    id: z.string(),
    label: z.string(),
    detail: z.string().optional(),
  })
  .meta({ ref: 'VisualBuilderPersonOption' });

export const PeopleQuery: z.ZodType<{ search: string }> = z.strictObject({
  search: z.string().trim().min(1).max(100).meta({
    description: 'Text the person’s name, user name or e-mail contains.',
  }),
});

export const OptionsQuery: z.ZodType<{ search?: string }> = z.strictObject({
  search: z.string().trim().max(100).optional().meta({
    description: 'Text the label must contain; without it, the newest records.',
  }),
});

export const OptionsMetaSchema: z.ZodType<{ limit: number }> = z
  .object({
    limit: z.literal(MAX_LINK_OPTIONS).meta({
      description: 'The most records the list holds.',
    }),
  })
  .meta({ ref: 'VisualBuilderOptionsMeta' });

const PageName = z
  .string()
  .refine(isPageName, {
    message:
      'A page name is camel case: letters and digits, starting with a lower case letter, at most 40 characters.',
  })
  .meta({
    description:
      'The page name, in camel case, such as `loanDesk`; its address uses it and it does not change.',
  });

const BlockFieldName = z
  .string()
  .regex(NAME_PATTERN)
  .meta({ description: 'A field of the page table, by name.' });

const RecordSortSchema: z.ZodType<RecordSort> = z.strictObject({
  field: z.string().min(1).max(MAX_FIELD_NAME_LENGTH),
  direction: z.enum(['asc', 'desc']),
});

export const SavedViewSchema: z.ZodType<SavedView> = z
  .strictObject({
    title: Title,
    conditions: z.array(RecordConditionSchema).max(MAX_CONDITIONS),
    sort: RecordSortSchema.optional(),
  })
  .meta({ ref: 'VisualBuilderSavedView' });

const BlockButtonSchema: z.ZodType<BlockButton> = z
  .strictObject({
    title: Title,
    set: z
      .record(
        BlockFieldName,
        z.union([z.string().max(200), z.boolean(), z.null()]),
      )
      .refine(
        (set) => {
          const count = Object.keys(set).length;
          return count >= 1 && count <= MAX_BUTTON_FIELDS;
        },
        {
          message: `A button sets from 1 to ${String(MAX_BUTTON_FIELDS)} fields.`,
        },
      )
      .meta({
        description:
          'The fields the button sets, by name: a choice field to one of its choices or to none (`null`), a yes or no field to `true` or `false`.',
      }),
    color: z.enum(BUTTON_COLORS).optional(),
  })
  .meta({ ref: 'VisualBuilderBlockButton' });

export const PageBlockSchema: z.ZodType<PageBlock> = z
  .strictObject({
    kind: z.enum(BLOCK_KINDS).meta({
      description:
        '`table` lists the records with the fields as columns, `form` adds a record with the fields, `details` shows the fields of the record selected in a table block, `related` lists the records of `table` whose link field `via` links to that record, `kanban` shows the records as cards in a column per choice of the choice field `groupBy`, and moving a card changes that field, `calendar` shows the records on a month calendar on the day of the date field `dateField`, and moving a record to another day changes that field, `chart` shows the `chart.total` of its one field, as a KPI card, a dial, or a chart with a mark per group of `groupBy` (see `chart`), and `external` lists, read-only, the records of the external table `table`, those whose field `via` equals the field `match` of the record the page shows when it has `via`.',
    }),
    title: Title.optional(),
    table: TableName.optional().meta({
      description:
        'For a related block, the table whose records it lists; for an external block, the external table.',
    }),
    via: z.string().min(1).max(128).optional().meta({
      description:
        "For a related block, the link field of `table` that links to the page's table, in camel case. For an external block, the column of the external table that equals `match` on the record the page shows.",
    }),
    match: AnyFieldName.optional().meta({
      description:
        "For an external block with `via`: the field of the page's table, `id` included, whose value on the record the page shows the external records' `via` equals.",
    }),
    groupBy: ChartGroupName.optional().meta({
      description:
        'For a kanban block, the choice field whose choices are its columns; required there. For a table block, the choice field its records are grouped by, each group with how many records it holds and its totals. For a chart block with groups, the choice, yes or no, date, link or user field it groups the records by, `createdAt` and `updatedAt` included, or `link.field`, a choice, yes or no, or date field of the table a link field links to.',
    }),
    chart: z
      .strictObject({
        type: z.enum(CHART_TYPES),
        total: z.enum(TOTAL_KINDS),
        bucket: z.enum(DATE_BUCKETS).optional().meta({
          description:
            'For a chart grouped by a date, or date and time, field: the period of each group. Without it, the month.',
        }),
        seriesBy: FieldName.optional().meta({
          description:
            'For a chart of `bars`, `columns`, `line`, `area` or a `table`, the choice or yes or no field other than `groupBy` that splits each group; required for a `heatmap`, as its rows.',
        }),
        goal: z.number().positive().max(1e15).optional().meta({
          description:
            'For a `number` or `gauge` chart: the total aimed at, shown as a share on the card and as the end of the dial; required for a gauge.',
        }),
      })
      .optional()
      .meta({
        description:
          'For a chart block, required there: the total of its one field it shows (`count` of `id` counts the records), as a KPI card (`number`) or a dial (`gauge`), or as a mark per group of the choice, yes or no, or date field `groupBy`: `bars`, `columns`, `line`, `area`, `pie`, `donut`, `funnel`, `treemap`, `waterfall`, `heatmap` or a `table`. A `scatter` chart shows a point per record at the values of its two number fields instead, and takes the total `count`.',
      }),
    dateField: FieldName.optional().meta({
      description:
        'For a calendar block, the date, or date and time, field that places each record on a day; required there.',
    }),
    totals: z.record(BlockFieldName, z.enum(TOTAL_KINDS)).optional().meta({
      description:
        'For a table block, by field, the total under its column over every record the list holds: `sum`, `avg`, `min` or `max` of a number, `min` or `max` of a date, or `count`, how many records hold a value.',
    }),
    rowColors: z
      .array(
        z.strictObject({
          when: z
            .array(RecordConditionSchema)
            .min(1)
            .max(MAX_ROW_COLOR_CONDITIONS),
          color: z.enum(BADGE_COLORS),
        }),
      )
      .min(1)
      .max(MAX_ROW_COLORS)
      .optional()
      .meta({
        description: `For a table block, the colour of the rows whose record meets every condition of \`when\`, the first that matches winning. A date or a date and time may be compared with \`${TODAY}\`, the day the list is looked at in the viewer's time zone, such as a deadline before today.`,
      }),
    fields: z
      .array(z.string().min(1).max(128))
      .min(1)
      .max(MAX_BLOCK_FIELDS)
      .refine((fields) => new Set(fields).size === fields.length, {
        message: 'A block shows each field once.',
      })
      .meta({
        description:
          "The fields the block shows, in order, by name: of the page's table, of a related block's `table`, or the columns of an external block's external table.",
      }),
    views: z.array(SavedViewSchema).max(MAX_VIEWS).optional().meta({
      description:
        'For a table block, the saved views offered above it after «All», each the records that meet its conditions, in its order.',
    }),
    filter: z
      .array(RecordConditionSchema)
      .min(1)
      .max(MAX_CONDITIONS)
      .optional()
      .meta({
        description:
          'For a table or kanban block, the conditions every record it lists meets, on top of the view, search and conditions the person chooses. A display choice, not a permission.',
      }),
    width: z.literal(BLOCK_WIDTHS).optional().meta({
      description:
        "The twelfths of the page's row the block takes (12, 9, 8, 6, 4 or 3); blocks that fit in a row sit side by side. Without it, the whole row.",
    }),
    columns: z.literal(FIELD_COLUMNS).optional().meta({
      description:
        'For a form or details block, the columns its fields are laid out in (1 to 4). Without it, two.',
    }),
    spans: z.record(BlockFieldName, z.literal(FIELD_COLUMNS)).optional().meta({
      description:
        'For a form or details block, by field name, the columns a field takes (1 to 4). Without it, one.',
    }),
    tab: z.string().trim().min(1).max(MAX_TAB_LENGTH).optional().meta({
      description:
        'The tab of the page the block sits on, by title. Blocks without a tab show on every tab, above the tabs.',
    }),
    colors: z
      .record(
        BlockFieldName,
        z.record(z.string().max(200), z.enum(BADGE_COLORS)),
      )
      .optional()
      .meta({
        description:
          "For a table, details, related or kanban block, by choice field and then by choice, the colour of the value's badge (for a kanban block's `groupBy`, of its column).",
      }),
    counts: z.boolean().optional().meta({
      description:
        'For a table block with saved views, whether each view shows how many records it holds.',
    }),
    opens: PageName.optional().meta({
      description:
        'For a table or kanban block, the page of the same table that opens on a record when its row or card is clicked.',
    }),
    editInPlace: z.boolean().optional().meta({
      description:
        'For a details block, whether the record is changed on the block itself rather than in a dialog.',
    }),
    readOnly: z.array(BlockFieldName).max(MAX_BLOCK_FIELDS).optional().meta({
      description:
        'For a details block, the fields it shows that are not changed from it.',
    }),
    buttons: z.array(BlockButtonSchema).max(MAX_BUTTONS).optional().meta({
      description:
        'For a details block, buttons that each set fields of the record shown.',
    }),
  })
  .superRefine((block, context) => {
    // An external table's columns keep the names its database gives them; every other block names builder fields.
    if (block.kind === 'external') return;
    for (const [index, name] of block.fields.entries())
      if (!NAME_PATTERN.test(name))
        context.addIssue({
          code: 'custom',
          path: ['fields', index],
          message: 'A field name is camel case: letters and digits.',
        });
    if (block.via !== undefined && !isFieldName(block.via))
      context.addIssue({
        code: 'custom',
        path: ['via'],
        message:
          'A field name is camel case: letters and digits, starting with a lower case letter, at most 40 characters, and not id, createdAt or updatedAt.',
      });
  })
  .meta({ ref: 'VisualBuilderPageBlock' });

const Blocks = z
  .array(PageBlockSchema)
  .min(1)
  .max(MAX_BLOCKS)
  .refine((blocks) => pageTabs(blocks).length <= MAX_TABS, {
    message: `A page has at most ${String(MAX_TABS)} tabs.`,
  });

const Wide = z.boolean().meta({
  description:
    'Whether the page takes the whole width of the screen; without it, its blocks keep to a readable width.',
});

export const PageInputSchema: z.ZodType<PageInput> = z
  .strictObject({
    name: PageName,
    title: Title,
    description: Description.optional(),
    table: TableName,
    blocks: Blocks,
    wide: Wide.optional(),
  })
  .meta({ ref: 'VisualBuilderPageInput' });

export const PagePatchSchema: z.ZodType<PagePatch> = z
  .strictObject({
    title: Title.optional(),
    description: Description.nullable().optional(),
    table: TableName.optional(),
    blocks: Blocks.optional(),
    wide: Wide.optional(),
  })
  .meta({ ref: 'VisualBuilderPagePatch' });

export const PageViewSchema: z.ZodType<PageView> = z
  .object({
    name: z.string(),
    title: z.string(),
    description: z.string().optional(),
    table: z
      .string()
      .meta({ description: 'The builder table the page shows.' }),
    blocks: z.array(PageBlockSchema),
    wide: Wide.optional(),
    createdAt: z.string(),
    updatedAt: z.string(),
  })
  .meta({ ref: 'VisualBuilderPage' });

export const OpenPageViewSchema: z.ZodType<OpenPageView> = z
  .object({
    page: PageViewSchema,
    table: DataTableViewSchema,
    related: z.array(DataTableViewSchema).meta({
      description:
        "The tables the page's related blocks list that the caller may read.",
    }),
    external: z
      .array(z.lazy(() => ExternalDataTableSchema))
      .optional()
      .meta({
        description:
          "The external tables the page's external blocks show that the caller may read, with the columns they may see.",
      }),
  })
  .meta({
    ref: 'VisualBuilderOpenPage',
    description:
      "A page with its table's fields and what the caller may do with the records beyond reading them.",
  });

export const PageParams: z.ZodType<{ page: string }> = z.strictObject({
  page: PageName,
});

const RuleName = z
  .string()
  .refine(isRuleName, {
    message:
      'A rule name is camel case: letters and digits, starting with a lower case letter, at most 40 characters.',
  })
  .meta({
    description:
      'The rule name, in camel case, such as `notifyNewLoans`; it does not change.',
  });

const RuleEventSchema = z.enum(RULE_EVENTS).meta({
  description:
    'When the rule fires: a record of the table is `created`, `updated` or `deleted`, or `scheduled` at the times its `schedule` names.',
});

export const RuleScheduleSchema: z.ZodType<RuleSchedule> = z
  .strictObject({
    every: z.enum(SCHEDULE_PERIODS).meta({
      description:
        'How often the rule runs: every `hour`, `day`, `week` or `month`.',
    }),
    at: z
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
      .meta({
        description:
          'The time of day it runs, `HH:MM`; an hourly rule runs at its minutes past every hour.',
      }),
    weekday: z.number().int().min(0).max(6).optional().meta({
      description:
        'The day a weekly rule runs, 0 for Sunday to 6 for Saturday.',
    }),
    day: z.number().int().min(1).max(28).optional().meta({
      description: 'The day of the month a monthly rule runs, 1 to 28.',
    }),
    timezone: z.string().min(1).max(64).meta({
      description:
        'The IANA time zone the times are in, such as `America/Sao_Paulo`.',
    }),
    date: z
      .strictObject({
        field: AnyFieldName.meta({
          description:
            'A date or date and time field of the rule table, or `createdAt` or `updatedAt`.',
        }),
        is: z.enum(DATE_RELATIONS).meta({
          description:
            '`olderThan`: the date passed more than `days` days ago (0: it has passed); `within`: it falls between now and `days` days from now.',
        }),
        days: z.number().int().min(0).max(MAX_SCHEDULE_DAYS),
      })
      .optional()
      .meta({ description: 'Acts only on the records whose date meets this.' }),
  })
  .meta({
    ref: 'VisualBuilderRuleSchedule',
    description:
      'When a scheduled rule runs. Each run acts on every record of the table that meets the condition and the date condition.',
  });

export const RuleConditionSchema: z.ZodType<RuleCondition> = z
  .strictObject({
    field: BlockFieldName.meta({
      description:
        'A text, choice, number, yes or no, or date field of the rule table.',
    }),
    equals: ConditionValue.meta({
      description:
        'The value the field holds: text and choices as text, numbers, `true` or `false`, dates as `YYYY-MM-DD`.',
    }),
  })
  .meta({
    ref: 'VisualBuilderRuleCondition',
    description:
      'Fires the rule only when the field holds the value; a change fires when the record comes to hold it.',
  });

const Ids = z
  .array(z.string().min(1).max(100))
  .max(MAX_RECIPIENTS)
  .refine((ids) => new Set(ids).size === ids.length, {
    message: 'Each one is named once.',
  });

export const RuleRecipientsSchema: z.ZodType<RuleRecipients> = z
  .strictObject({
    roles: Ids.meta({
      description:
        'Roles (permission set keys): every person each is assigned to.',
    }),
    users: Ids.meta({ description: 'People, by user id.' }),
  })
  .meta({
    ref: 'VisualBuilderRuleRecipients',
    description:
      'Who the rule notifies; only those who may read the table receive it, and never the person who made the change.',
  });

export const RuleMessageSchema: z.ZodType<RuleMessage> = z
  .strictObject({
    title: z.string().trim().min(1).max(MAX_MESSAGE_TITLE_LENGTH),
    body: z.string().trim().max(MAX_MESSAGE_BODY_LENGTH).optional(),
  })
  .meta({
    ref: 'VisualBuilderRuleMessage',
    description:
      'What the notification says. `{{field}}` is replaced by the record’s value of that field.',
  });

export const ActionValueSchema: z.ZodType<ActionValue> = z
  .union([
    z.strictObject({
      value: z
        .union([
          z.string().max(MAX_MESSAGE_BODY_LENGTH),
          z.number(),
          z.boolean(),
        ])
        .nullable()
        .meta({
          description:
            'A value as the field holds it (dates as `YYYY-MM-DD`, instants in ISO 8601, links by record id), or `null` for none.',
        }),
    }),
    z.strictObject({
      template: z.string().min(1).max(MAX_MESSAGE_BODY_LENGTH).meta({
        description:
          'Text for a text field; `{{field}}` is replaced by the value of that field of the record that set the rule off.',
      }),
    }),
    z.strictObject({
      field: AnyFieldName.meta({
        description:
          'A field of the record that set the rule off whose value is copied; it holds the same kind of value.',
      }),
    }),
    z.strictObject({
      now: z.literal(true).meta({
        description: 'The moment the rule fires, for a date and time field.',
      }),
    }),
    z.strictObject({
      record: z.literal(true).meta({
        description:
          'The record that set the rule off, for a link field to its table; only when adding a record.',
      }),
    }),
  ])
  .meta({
    ref: 'VisualBuilderActionValue',
    description: 'Where an action takes a field’s value from.',
  });

export const RuleActionSchema: z.ZodType<RuleAction> = z
  .discriminatedUnion('type', [
    z.strictObject({
      type: z.literal('set').meta({
        description:
          'Fills a field of the record that set the rule off, as part of the same change, before it is checked and saved; not for deleted records.',
      }),
      field: AnyFieldName,
      to: ActionValueSchema,
    }),
    z.strictObject({
      type: z.literal('create').meta({
        description:
          'Adds a record to a table once the change is saved; the new record sets off no rules of its own.',
      }),
      table: TableName,
      values: z
        .record(AnyFieldName, ActionValueSchema)
        .refine((values) => Object.keys(values).length <= MAX_FIELDS, {
          message: `At most ${MAX_FIELDS} fields.`,
        }),
    }),
    z.strictObject({
      type: z.literal('update').meta({
        description:
          'Changes the record a link field of the record that set the rule off links to, once the change is saved; the changed record sets off no rules of its own.',
      }),
      via: AnyFieldName.meta({
        description:
          'The link field of the rule table whose record is changed.',
      }),
      values: z
        .record(AnyFieldName, ActionValueSchema)
        .refine((values) => Object.keys(values).length >= 1, {
          message: 'At least one field.',
        })
        .refine((values) => Object.keys(values).length <= MAX_FIELDS, {
          message: `At most ${MAX_FIELDS} fields.`,
        }),
    }),
    z.strictObject({
      type: z.literal('email').meta({
        description:
          'Sends an e-mail once the change is saved, through the first e-mail channel of the notification settings.',
      }),
      to: z.strictObject({
        addresses: z
          .array(z.string().trim().min(3).max(254))
          .max(MAX_EMAIL_ADDRESSES)
          .meta({ description: 'Addresses written here.' }),
        fields: z.array(FieldPath).max(MAX_FIELDS).meta({
          description:
            'Text fields of the rule table, or of a record it links to (`link.field`), whose values are addresses, such as the requester’s e-mail.',
        }),
      }),
      subject: z.string().trim().min(1).max(MAX_EMAIL_SUBJECT_LENGTH).meta({
        description:
          '`{{field}}` is replaced by the record’s value of that field.',
      }),
      body: z.string().max(MAX_EMAIL_BODY_LENGTH).meta({
        description: 'Plain text; `{{field}}` is replaced as in the subject.',
      }),
    }),
  ])
  .meta({ ref: 'VisualBuilderRuleAction' });

const RuleActions = z.array(RuleActionSchema).max(MAX_RULE_ACTIONS).meta({
  description: 'What the rule does to records besides notifying.',
});

const RulePage = PageName.meta({
  description:
    'A builder page of the same table that the notification opens, on the record that set the rule off unless it was deleted; without it the notification opens nothing.',
});

export const RuleInputSchema: z.ZodType<RuleInput> = z
  .strictObject({
    name: RuleName,
    title: Title,
    table: TableName,
    event: RuleEventSchema,
    condition: RuleConditionSchema.optional(),
    schedule: RuleScheduleSchema.optional(),
    recipients: RuleRecipientsSchema.default({ roles: [], users: [] }),
    message: RuleMessageSchema.optional().meta({
      description:
        'What the notification says; without it the rule notifies nobody and only acts.',
    }),
    actions: RuleActions.optional(),
    page: RulePage.optional(),
    enabled: z.boolean().default(true),
  })
  .meta({ ref: 'VisualBuilderRuleInput' });

export const RulePatchSchema: z.ZodType<RulePatch> = z
  .strictObject({
    title: Title.optional(),
    table: TableName.optional(),
    event: RuleEventSchema.optional(),
    condition: RuleConditionSchema.nullable().optional(),
    schedule: RuleScheduleSchema.nullable().optional(),
    recipients: RuleRecipientsSchema.optional(),
    message: RuleMessageSchema.nullable().optional(),
    actions: RuleActions.optional(),
    page: RulePage.nullable().optional(),
    enabled: z.boolean().optional(),
  })
  .meta({ ref: 'VisualBuilderRulePatch' });

export const RuleViewSchema: z.ZodType<RuleView> = z
  .object({
    name: z.string(),
    title: z.string(),
    table: z
      .string()
      .meta({ description: 'The builder table the rule watches.' }),
    event: z.enum(RULE_EVENTS),
    condition: RuleConditionSchema.optional(),
    schedule: RuleScheduleSchema.optional(),
    recipients: RuleRecipientsSchema,
    message: RuleMessageSchema.optional(),
    actions: z.array(RuleActionSchema).optional(),
    page: z.string().optional(),
    enabled: z.boolean(),
    createdAt: z.string(),
    updatedAt: z.string(),
    lastRunAt: z.string().optional().meta({
      description:
        'When a scheduled rule last ran on its schedule, or the moment its schedule was set.',
    }),
  })
  .meta({ ref: 'VisualBuilderRule' });

export const RuleRunSchema: z.ZodType<RuleRun> = z
  .object({
    records: z
      .number()
      .int()
      .meta({ description: 'How many records the run acted on.' }),
  })
  .meta({ ref: 'VisualBuilderRuleRun' });

export const RuleParams: z.ZodType<{ rule: string }> = z.strictObject({
  rule: RuleName,
});

const RecipientOptionSchema: z.ZodType<RecipientOption> = z
  .object({
    id: z.string(),
    title: z.union([z.string(), z.object({ key: z.string(), ns: z.string() })]),
    detail: z.string().optional(),
  })
  .meta({ ref: 'VisualBuilderRecipientOption' });

export const RecipientOptionsSchema: z.ZodType<RecipientOptions> = z
  .object({
    roles: z.array(RecipientOptionSchema),
    users: z.array(RecipientOptionSchema),
  })
  .meta({ ref: 'VisualBuilderRecipientOptions' });

export const RecipientsQuery: z.ZodType<{ search?: string; ids?: string }> =
  z.strictObject({
    search: z.string().trim().max(100).optional().meta({
      description: 'Offers the people whose name, user name or email matches.',
    }),
    ids: z
      .string()
      .max(MAX_RECIPIENTS * 101)
      .optional()
      .meta({
        description: 'User ids, separated by commas, to answer as people too.',
      }),
  });

export const ExportRequestSchema: z.ZodType<ExportRequest> = z
  .strictObject({
    module: z
      .string()
      .max(MAX_MODULE_NAME_LENGTH)
      .regex(
        NAME_PATTERN,
        'A module name is camel case: letters and digits, starting with a lower case letter.',
      )
      .meta({
        description:
          'The module the code goes in, in camel case: its folders, its API path (`/api/{module}`) and its section of the role editor.',
      }),
    title: Title.meta({
      description: 'The title of the module’s section in the role editor.',
    }),
    tables: z
      .array(TableName)
      .min(1)
      .max(MAX_EXPORT_TABLES)
      .refine(
        (tables) => new Set(tables).size === tables.length,
        'Each table once.',
      )
      .meta({
        description:
          'The builder tables to export; the pages that show them go with them.',
      }),
  })
  .meta({ ref: 'VisualBuilderExportRequest' });

export const ExportResultSchema: z.ZodType<ExportResult> = z
  .object({
    files: z.array(
      z.object({
        path: z.string().meta({
          description: 'The file’s path from the application’s root.',
        }),
        content: z.string(),
      }),
    ),
    warnings: z
      .array(
        z.discriminatedUnion('code', [
          z.object({
            code: z.literal('rulesLeftOut'),
            rules: z.number().int(),
          }),
          z.object({
            code: z.literal('fieldsLeftOut'),
            page: z.string(),
            fields: z.array(z.string()),
          }),
          z.object({
            code: z.literal('relatedLeftOut'),
            page: z.string(),
            blocks: z.number().int(),
          }),
          z.object({
            code: z.literal('externalLeftOut'),
            page: z.string(),
            blocks: z.number().int(),
          }),
          z.object({
            code: z.literal('externalReadOnly'),
            table: z.string(),
          }),
          z.object({
            code: z.literal('externalRestrictedLeftOut'),
            table: z.string(),
            fields: z.array(z.string()),
          }),
          z.object({
            code: z.literal('kanbanAsTable'),
            page: z.string(),
            blocks: z.number().int(),
          }),
          z.object({
            code: z.literal('chartsLeftOut'),
            page: z.string(),
            blocks: z.number().int(),
          }),
          z.object({
            code: z.literal('calendarAsTable'),
            page: z.string(),
            blocks: z.number().int(),
          }),
          z.object({
            code: z.literal('listFormatLeftOut'),
            page: z.string(),
            blocks: z.number().int(),
          }),
          z.object({
            code: z.literal('attachmentsLeftOut'),
            table: z.string(),
            fields: z.array(z.string()),
          }),
          z.object({
            code: z.literal('formulasLeftOut'),
            table: z.string(),
            fields: z.array(z.string()),
          }),
          z.object({
            code: z.literal('usersAsText'),
            table: z.string(),
            fields: z.array(z.string()),
          }),
          z.object({
            code: z.literal('behavioursLeftOut'),
            table: z.string(),
            fields: z.array(z.string()),
          }),
          z.object({
            code: z.literal('documentsLeftOut'),
            documents: z.number().int(),
          }),
          z.object({
            code: z.literal('publicFormsLeftOut'),
            forms: z.number().int(),
          }),
          z.object({
            code: z.literal('restrictedLeftOut'),
            table: z.string(),
            fields: z.array(z.string()),
          }),
          z.object({
            code: z.literal('filterLeftOut'),
            page: z.string(),
            blocks: z.number().int(),
          }),
          z.object({
            code: z.literal('viewsLeftOut'),
            page: z.string(),
            views: z.number().int(),
            titles: z.array(z.string()),
          }),
        ]),
      )
      .meta({
        description:
          'What the export leaves out: the rules on the tables (`rulesLeftOut`), the fields a page shows that its table no longer has (`fieldsLeftOut`), the related blocks of a page (`relatedLeftOut`), the external blocks whose table is no longer registered or whose list field is restricted (`externalLeftOut`), the external tables it exports for reading only (`externalReadOnly`), the restricted columns of an external table it does not read (`externalRestrictedLeftOut`), the kanban blocks it exports as table blocks (`kanbanAsTable`), the calendar blocks it exports as table blocks (`calendarAsTable`), the chart blocks it leaves out (`chartsLeftOut`), the groups, totals and row colours of its table blocks (`listFormatLeftOut`), the attachment fields of a table and their files (`attachmentsLeftOut`), the states and conditional requirements of its fields (`behavioursLeftOut`), the user fields it exports as text (`usersAsText`), the calculated fields it does not work out (`formulasLeftOut`), who may read its restricted fields (`restrictedLeftOut`), the documents printed from its records (`documentsLeftOut`), the saved views of its table blocks (`viewsLeftOut`), and the conditions its table blocks list their records by (`filterLeftOut`).',
      }),
  })
  .meta({ ref: 'VisualBuilderExportResult' });

export const RecordChangeSchema: z.ZodType<RecordChangeView> = z
  .object({
    id: z.number().int(),
    event: z.enum(['created', 'updated', 'deleted', 'restored']).meta({
      description:
        'What the change did; `restored` brings the record back from the trash.',
    }),
    at: z.string(),
    actor: z
      .object({ id: z.string(), name: z.string() })
      .optional()
      .meta({ description: 'The person who made the change.' }),
    rule: z
      .string()
      .optional()
      .meta({ description: 'The rule whose action made the change.' }),
    changes: z
      .array(
        z.object({
          field: z.string(),
          from: RecordValueSchema.optional(),
          to: RecordValueSchema.optional(),
        }),
      )
      .meta({
        description:
          'What the change did to each field the caller may read: its value before (`from`), after (`to`), or both.',
      }),
  })
  .meta({ ref: 'VisualBuilderRecordChange' });

export const TrashEntrySchema: z.ZodType<TrashEntry> = z
  .object({
    recordId: z.number().int().meta({ description: 'The id the record had.' }),
    deletedAt: z.string(),
    actor: z
      .object({ id: z.string(), name: z.string() })
      .optional()
      .meta({ description: 'The person who deleted it.' }),
    rule: z
      .string()
      .optional()
      .meta({ description: 'The rule whose action deleted it.' }),
    values: z.record(z.string(), RecordValueSchema).meta({
      description:
        'The values the record held when it was deleted, of the fields the caller may read.',
    }),
  })
  .meta({ ref: 'VisualBuilderTrashEntry' });

export const TrashQuery: z.ZodType<{ page: number; pageSize: number }> =
  z.strictObject({
    page: z.coerce.number().int().positive().default(1),
    pageSize: z.coerce
      .number()
      .int()
      .positive()
      .max(MAX_TRASH_PAGE_SIZE)
      .default(20),
  });

export const ChangesQuery: z.ZodType<{ page: number; pageSize: number }> =
  z.strictObject({
    page: z.coerce.number().int().positive().default(1),
    pageSize: z.coerce
      .number()
      .int()
      .positive()
      .max(MAX_CHANGES_PAGE_SIZE)
      .default(20),
  });

export const CommentParams: z.ZodType<{
  table: string;
  id: number;
  comment: number;
}> = z.strictObject({
  table: TableName,
  id: z.coerce.number().int().positive(),
  comment: z.coerce.number().int().positive(),
});

export const CommentSchema: z.ZodType<CommentView> = z
  .object({
    id: z.number().int(),
    author: z
      .object({ id: z.string(), name: z.string() })
      .meta({ description: 'Who wrote the comment.' }),
    body: z.string().meta({
      description:
        'The text, a mention of a person written as `@[Name](userId)`.',
    }),
    at: z.string(),
    mine: z
      .boolean()
      .meta({ description: 'Whether the caller wrote it, and may delete it.' }),
  })
  .meta({ ref: 'VisualBuilderComment' });

export const CommentInputSchema: z.ZodType<CommentInput> = z
  .strictObject({
    body: z
      .string()
      .trim()
      .min(1)
      .max(MAX_COMMENT_LENGTH)
      .meta({
        description: `The text, at most ${MAX_COMMENT_LENGTH} characters; \`@[Name](userId)\` mentions a person, who is notified if they may read the table.`,
      }),
  })
  .meta({ ref: 'VisualBuilderCommentInput' });

export const CommentsQuery: z.ZodType<{ page: number; pageSize: number }> =
  z.strictObject({
    page: z.coerce.number().int().positive().default(1),
    pageSize: z.coerce
      .number()
      .int()
      .positive()
      .max(MAX_COMMENTS_PAGE_SIZE)
      .default(20),
  });

export const ChangesMetaSchema: z.ZodType<{
  page: number;
  pageSize: number;
  total: number;
}> = z
  .object({
    page: z.number().int(),
    pageSize: z.number().int(),
    total: z.number().int(),
  })
  .meta({ ref: 'VisualBuilderChangesMeta' });

const DocumentName = z
  .string()
  .refine(isDocumentName, {
    message:
      'A document name is camel case: letters and digits, starting with a lower case letter, at most 40 characters.',
  })
  .meta({
    description:
      'The document name, in camel case, such as `workOrder`; it does not change.',
  });

const DocumentBody = z.string().min(1).max(MAX_DOCUMENT_LENGTH).meta({
  description:
    'The text, with `{{field}}` placeholders for the values of the record and `{{today}}` for the date it is printed; `#` and `##` start a heading, `**words**` are bold and `---` is a line.',
});

export const DocumentInputSchema: z.ZodType<DocumentInput> = z
  .strictObject({
    name: DocumentName,
    title: Title,
    table: TableName,
    body: DocumentBody,
  })
  .meta({ ref: 'VisualBuilderDocumentInput' });

export const DocumentPatchSchema: z.ZodType<DocumentPatch> = z
  .strictObject({
    title: Title.optional(),
    body: DocumentBody.optional(),
  })
  .meta({ ref: 'VisualBuilderDocumentPatch' });

export const DocumentViewSchema: z.ZodType<DocumentView> = z
  .object({
    name: z.string(),
    title: z.string(),
    table: z
      .string()
      .meta({ description: 'The builder table it is printed from.' }),
    body: z.string(),
    createdAt: z.string(),
    updatedAt: z.string(),
  })
  .meta({ ref: 'VisualBuilderDocument' });

export const DocumentParams: z.ZodType<{ document: string }> = z.strictObject({
  document: DocumentName,
});

export const DocumentsQuery: z.ZodType<{ table?: string }> = z.strictObject({
  table: TableName.optional().meta({
    description: 'Only the documents of this table.',
  }),
});

const FormName = z
  .string()
  .refine(isFormName, {
    message:
      'A form name is camel case: letters and digits, starting with a lower case letter, at most 40 characters.',
  })
  .meta({
    description:
      'The form name, in camel case, such as `supportRequest`; its address is `/forms/{name}` and it does not change.',
  });

const FormFields = z
  .array(FieldName)
  .min(1)
  .max(100)
  .refine((fields) => new Set(fields).size === fields.length, {
    message: 'Name each field once.',
  })
  .meta({
    description:
      'The fields the form offers, in order: fields a stranger may fill in (text, number, yes/no, date, choice), not restricted, and every field the table requires.',
  });

const FormDescription = z
  .string()
  .trim()
  .max(MAX_FORM_DESCRIPTION_LENGTH)
  .meta({ description: 'Text shown above the fields.' });

const FormMessage = z
  .string()
  .trim()
  .max(MAX_FORM_MESSAGE_LENGTH)
  .meta({ description: 'What the visitor reads once the form is sent.' });

const HourlyLimit = z.number().int().min(1).max(MAX_HOURLY_LIMIT).meta({
  description: 'The submissions one address may send in an hour.',
});

const DailyLimit = z.number().int().min(1).max(MAX_DAILY_LIMIT).meta({
  description: 'The submissions the form takes in a day from everyone.',
});

export const PublicFormInputSchema: z.ZodType<PublicFormInput> = z
  .strictObject({
    name: FormName,
    title: Title,
    description: FormDescription.optional(),
    table: TableName,
    fields: FormFields,
    message: FormMessage.optional(),
    enabled: z.boolean(),
    hourlyLimit: HourlyLimit.optional(),
    dailyLimit: DailyLimit.optional(),
  })
  .meta({ ref: 'VisualBuilderPublicFormInput' });

export const PublicFormPatchSchema: z.ZodType<PublicFormPatch> = z
  .strictObject({
    title: Title.optional(),
    description: FormDescription.optional(),
    fields: FormFields.optional(),
    message: FormMessage.optional(),
    enabled: z.boolean().optional(),
    hourlyLimit: HourlyLimit.optional(),
    dailyLimit: DailyLimit.optional(),
  })
  .meta({ ref: 'VisualBuilderPublicFormPatch' });

export const PublicFormViewSchema: z.ZodType<PublicFormView> = z
  .object({
    name: z.string(),
    title: z.string(),
    description: z.string().optional(),
    table: z
      .string()
      .meta({ description: 'The builder table it adds records to.' }),
    fields: z.array(z.string()),
    message: z.string().optional(),
    enabled: z.boolean(),
    hourlyLimit: z.number().int(),
    dailyLimit: z.number().int(),
    submissions: z.number().int().meta({
      description: 'How many submissions it took in the last day.',
    }),
    createdAt: z.string(),
    updatedAt: z.string(),
  })
  .meta({ ref: 'VisualBuilderPublicForm' });

export const PublicFormParams: z.ZodType<{ form: string }> = z.strictObject({
  form: FormName,
});

export const PublicFormsQuery: z.ZodType<{ table?: string }> = z.strictObject({
  table: TableName.optional().meta({
    description: 'Only the forms of this table.',
  }),
});

const FormChallengeSchema: z.ZodType<FormChallenge> = z
  .strictObject({
    salt: z.string().regex(/^[0-9a-f]{32}$/u),
    difficulty: z.number().int().min(1).max(64),
    expires: z.number().int(),
    signature: z.string().regex(/^[0-9a-f]{64}$/u),
  })
  .meta({
    ref: 'VisualBuilderFormChallenge',
    description: `A challenge the server signed. Its answer is a number whose SHA-256 with the salt, \`{salt}:{nonce}\`, starts with \`difficulty\` zero bits (${CHALLENGE_DIFFICULTY} today); it is accepted once, before \`expires\`.`,
  });

export const OpenPublicFormSchema: z.ZodType<OpenPublicForm> = z
  .object({
    name: z.string(),
    title: z.string(),
    description: z.string().optional(),
    fields: z.array(FieldViewSchema),
    challenge: FormChallengeSchema,
  })
  .meta({ ref: 'VisualBuilderOpenPublicForm' });

export const FormSubmissionSchema: z.ZodType<FormSubmission> = z
  .strictObject({
    values: z.record(z.string(), RecordValueSchema).meta({
      description:
        'The values by field name, only of the fields the form offers.',
    }),
    challenge: FormChallengeSchema,
    nonce: z
      .string()
      .regex(/^[0-9]{1,12}$/u)
      .meta({ description: 'The answer to the challenge.' }),
    website: z.string().max(200).optional().meta({
      description: 'Leave it out: a field people do not see.',
    }),
  })
  .meta({ ref: 'VisualBuilderFormSubmission' });

export const FormSubmittedSchema: z.ZodType<{ message?: string }> = z
  .object({
    message: z.string().optional().meta({
      description: "The form's message to show, if it has one.",
    }),
  })
  .meta({ ref: 'VisualBuilderFormSubmitted' });

const TemplateName = z
  .string()
  .refine(isTemplateName, {
    message:
      'A template name is camel case: letters and digits, starting with a lower case letter, at most 40 characters.',
  })
  .meta({
    description:
      'The template name, in camel case, such as `standardOrder`; it does not change.',
  });

const TemplateValues = z.record(z.string(), RecordValueSchema).meta({
  description:
    'The values a new record starts with, by field name: fields people fill in, but not files, numbered, calculated or unique fields.',
});

export const TemplateInputSchema: z.ZodType<TemplateInput> = z
  .strictObject({
    name: TemplateName,
    title: Title,
    table: TableName,
    values: TemplateValues,
  })
  .meta({ ref: 'VisualBuilderTemplateInput' });

export const TemplatePatchSchema: z.ZodType<TemplatePatch> = z
  .strictObject({
    title: Title.optional(),
    values: TemplateValues.optional(),
  })
  .meta({ ref: 'VisualBuilderTemplatePatch' });

export const TemplateViewSchema: z.ZodType<TemplateView> = z
  .object({
    name: z.string(),
    title: z.string(),
    table: z.string().meta({
      description: 'The builder table whose new records it fills in.',
    }),
    values: z.record(z.string(), RecordValueSchema),
    createdAt: z.string(),
    updatedAt: z.string(),
  })
  .meta({ ref: 'VisualBuilderTemplate' });

export const TemplateParams: z.ZodType<{ template: string }> = z.strictObject({
  template: TemplateName,
});

export const TemplatesQuery: z.ZodType<{ table?: string }> = z.strictObject({
  table: TableName.optional().meta({
    description: 'Only the templates of this table.',
  }),
});

const WebhookName = z
  .string()
  .refine(isWebhookName, {
    message:
      'A webhook name is camel case: letters and digits, starting with a lower case letter, at most 40 characters.',
  })
  .meta({
    description:
      'The webhook name, in camel case, such as `toChat`; it does not change.',
  });

const WebhookEvents = z
  .array(z.enum(WEBHOOK_EVENTS))
  .min(1)
  .max(WEBHOOK_EVENTS.length)
  .refine((events) => new Set(events).size === events.length, {
    message: 'Name each event once.',
  })
  .meta({
    description: 'The changes it sends: `created`, `updated` and `deleted`.',
  });

const WebhookUrl = z.string().trim().min(1).max(MAX_WEBHOOK_URL_LENGTH).meta({
  description:
    'Where it sends them: an `https` address (`http` only where the application allows it) whose name resolves to public addresses only, unless the application allows private networks.',
});

export const WebhookInputSchema: z.ZodType<WebhookInput> = z
  .strictObject({
    name: WebhookName,
    title: Title,
    table: TableName,
    events: WebhookEvents,
    url: WebhookUrl,
    enabled: z.boolean(),
  })
  .meta({ ref: 'VisualBuilderWebhookInput' });

export const WebhookPatchSchema: z.ZodType<WebhookPatch> = z
  .strictObject({
    title: Title.optional(),
    events: WebhookEvents.optional(),
    url: WebhookUrl.optional(),
    enabled: z.boolean().optional(),
  })
  .meta({ ref: 'VisualBuilderWebhookPatch' });

export const WebhookViewSchema: z.ZodType<WebhookView> = z
  .object({
    name: z.string(),
    title: z.string(),
    table: z
      .string()
      .meta({ description: 'The builder table whose changes it sends.' }),
    events: z.array(z.enum(WEBHOOK_EVENTS)),
    url: z.string(),
    enabled: z.boolean(),
    secret: z.string().meta({
      description:
        'The key the deliveries are signed with: `x-webhook-signature` is `t={seconds},v1={hex}`, the HMAC-SHA256 of `{seconds}.{body}` with this key.',
    }),
    createdAt: z.string(),
    updatedAt: z.string(),
  })
  .meta({ ref: 'VisualBuilderWebhook' });

export const WebhookDeliverySchema: z.ZodType<WebhookDelivery> = z
  .object({
    id: z.number().int(),
    event: z.enum([...WEBHOOK_EVENTS, 'ping']),
    recordId: z.number().int().optional(),
    status: z.number().int().optional().meta({
      description:
        'The HTTP status the other system answered; absent when it was not reached.',
    }),
    error: z.string().optional(),
    duration: z.number().int(),
    at: z.string(),
  })
  .meta({ ref: 'VisualBuilderWebhookDelivery' });

export const WebhookParams: z.ZodType<{ webhook: string }> = z.strictObject({
  webhook: WebhookName,
});

export const WebhooksQuery: z.ZodType<{ table?: string }> = z.strictObject({
  table: TableName.optional().meta({
    description: 'Only the webhooks of this table.',
  }),
});

export const FieldRenameRequest: z.ZodType<{ name: string }> = z.strictObject({
  name: FieldName.meta({
    description: 'The field’s new name, in camel case, such as `item`.',
  }),
});

export const FieldRenameResultSchema: z.ZodType<FieldRenameResult> = z
  .object({
    table: TableViewSchema,
    updated: z
      .object({
        pages: z.number().int(),
        rules: z.number().int(),
        documents: z.number().int(),
        forms: z.number().int(),
        templates: z.number().int(),
        behaviours: z.number().int(),
        history: z.number().int(),
        files: z.number().int(),
      })
      .meta({
        description:
          'How many pages, rules, documents, field states and conditions, history entries and attached files the rename rewrote.',
      }),
    notUpdated: z.array(z.enum(RENAME_LEFTOVERS)).meta({
      description:
        'What still names the field by its old name and has to be changed by hand: `restrictedGrants`, the grants on a restricted field in the permission sets, and `outsideBuilder`, anything outside the builder such as API clients, CSV files kept for import and systems exported earlier.',
    }),
  })
  .meta({ ref: 'VisualBuilderFieldRenameResult' });

// External tables: tables of a database another system owns.

const ExternalConnectionName = z
  .string()
  .regex(/^[A-Za-z_][A-Za-z0-9_-]{0,63}$/)
  .meta({
    description:
      'A connection configured with `schemaManagement: external` and listed in `visualBuilder.externalConnections`.',
  });

const ExternalTableName = z
  .string()
  .regex(/^[a-z][a-zA-Z0-9]{0,63}$/)
  .meta({ description: "The external table's name in the builder." });

const PhysicalName = z.string().min(1).max(128);

export const ExternalConnectionParams: z.ZodType<{ connection: string }> =
  z.strictObject({ connection: ExternalConnectionName });

export const ExternalInspectQuery: z.ZodType<{
  schema: string;
  table: string;
}> = z.strictObject({
  schema: PhysicalName.meta({
    description: 'The schema the table is in, as the table list names it.',
  }),
  table: PhysicalName.meta({ description: 'The physical table name.' }),
});

export const ExternalTableParams: z.ZodType<{ table: string }> = z.strictObject(
  { table: ExternalTableName },
);

export const ExternalRecordParams: z.ZodType<{ table: string; key: string }> =
  z.strictObject({
    table: ExternalTableName,
    key: z.string().min(2).max(2000).meta({
      description:
        "The record's key as a list answered it: its primary key values as a JSON array, such as `[42]`.",
    }),
  });

export const ExternalConnectionSchema: z.ZodType<ExternalConnectionView> = z
  .object({
    name: z.string(),
    dialect: z.string(),
    databaseName: z.string().optional(),
    writable: z.boolean().meta({
      description:
        'Listed in `visualBuilder.externalWrites`, or registered on screen with writing allowed, so its tables may be made writable.',
    }),
    origin: z.enum(['config', 'screen']).meta({
      description:
        'Declared in the configuration file, or registered on screen.',
    }),
  })
  .meta({ ref: 'VisualBuilderExternalConnection' });

export const ExternalSourceParams: z.ZodType<{ source: string }> =
  z.strictObject({ source: ExternalConnectionName });

const externalSourceShape = {
  title: z.string().trim().max(200).optional(),
  dialect: z.enum(EXTERNAL_SOURCE_DIALECTS),
  host: z.string().trim().min(1).max(255).meta({
    description:
      'The server, by name or IP address; only one `visualBuilder.externalHosts` lists.',
  }),
  port: z.number().int().min(1).max(65535).optional(),
  database: z.string().trim().min(1).max(128),
  username: z.string().trim().min(1).max(128),
  password: z.string().max(1000).optional().meta({
    description:
      'Kept encrypted and never answered. Left out of a change, the saved one stays.',
  }),
  ssl: z.boolean().optional().meta({
    description: 'MySQL and PostgreSQL: connect over TLS.',
  }),
  encrypt: z.boolean().optional().meta({
    description: 'SQL Server: encrypt the connection.',
  }),
  trustServerCertificate: z.boolean().optional().meta({
    description:
      "SQL Server: accept the server's certificate without checking it.",
  }),
  writable: z.boolean().optional().meta({
    description:
      "Its tables' records may be written, once a manager allows it on each table.",
  }),
};

export const ExternalSourceInputSchema: z.ZodType<ExternalSourceInput> = z
  .strictObject({ name: ExternalConnectionName, ...externalSourceShape })
  .meta({ ref: 'VisualBuilderExternalSourceInput' });

export const ExternalSourcePatchSchema: z.ZodType<
  Omit<ExternalSourceInput, 'name'>
> = z.strictObject(externalSourceShape);

export const ExternalSourceSchema: z.ZodType<ExternalSourceView> = z
  .object({
    name: z.string(),
    origin: z.enum(['config', 'screen']),
    title: z.string().optional(),
    dialect: z.string(),
    host: z.string().optional(),
    port: z.number().int().optional(),
    database: z.string().optional(),
    username: z.string().optional(),
    ssl: z.boolean().optional(),
    encrypt: z.boolean().optional(),
    trustServerCertificate: z.boolean().optional(),
    writable: z.boolean(),
    createdBy: z.string().optional(),
    updatedBy: z.string().optional(),
    createdAt: z.string().optional(),
    updatedAt: z.string().optional(),
  })
  .meta({ ref: 'VisualBuilderExternalSource' });

export const ExternalSourcesMetaSchema: z.ZodType<
  ExternalSourcesState & { total: number }
> = z.object({
  total: z.number().int(),
  enabled: z.boolean().meta({
    description:
      'Whether connections may be registered on screen: servers are listed in `visualBuilder.externalHosts` and the application secrets are configured.',
  }),
  reason: z.enum(['noHosts', 'noSecrets']).optional(),
  hosts: z.array(z.string()),
});

export const PhysicalTableOptionSchema: z.ZodType<PhysicalTableOption> = z
  .object({
    schema: z.string(),
    tableName: z.string(),
    kind: z.enum(['table', 'view']),
    comment: z.string().optional(),
    registered: z.string().optional().meta({
      description: 'The external table that already shows it.',
    }),
  })
  .meta({ ref: 'VisualBuilderPhysicalTableOption' });

export const PhysicalTablesMetaSchema: z.ZodType<{
  total: number;
  truncated: boolean;
}> = z.object({
  total: z.number().int(),
  truncated: z.boolean().meta({
    description: 'Whether the database holds more tables than are listed.',
  }),
});

const ExternalFieldSchema: z.ZodType<ExternalFieldView> = z
  .object({
    name: z.string().meta({ description: 'The physical column name.' }),
    title: z.string(),
    description: z.string().optional(),
    kind: z.enum(EXTERNAL_FIELD_KINDS),
    nativeType: z.string(),
    required: z.boolean(),
    nullable: z.boolean(),
    unique: z.boolean(),
    primaryKey: z.boolean(),
    generated: z.boolean().meta({
      description:
        'The database fills it: auto-increment, identity or generated.',
    }),
    indexed: z.boolean(),
    defaultValue: z
      .object({
        value: z.union([z.string(), z.number(), z.boolean()]).optional(),
        expression: z.string().optional(),
      })
      .optional(),
    limits: z
      .object({
        maxLength: z.number().optional(),
        maxBytes: z.number().optional(),
        min: z.number().optional(),
        max: z.number().optional(),
      })
      .optional(),
    choices: z.array(z.string()).optional(),
    multiple: z.boolean().optional(),
    format: z.enum(TEXT_FORMATS).optional(),
    link: z
      .object({
        schema: z.string(),
        tableName: z.string(),
        column: z.string(),
        table: z.string().optional(),
      })
      .optional(),
    restricted: z.boolean(),
    hidden: z.boolean(),
    suggestions: z.array(
      z.union([
        z.object({ kind: z.literal('format'), format: z.enum(TEXT_FORMATS) }),
        z.object({ kind: z.literal('boolean') }),
        z.object({ kind: z.literal('restricted') }),
      ]),
    ),
  })
  .meta({ ref: 'VisualBuilderExternalField' });

const externalDraftShape = {
  connection: z.string(),
  schema: z.string(),
  tableName: z.string(),
  kind: z.enum(['table', 'view']),
  title: z.string(),
  description: z.string().optional(),
  primaryKey: z.array(z.string()),
  readOnlyReason: z.enum(['view', 'noPrimaryKey']).optional(),
  fields: z.array(ExternalFieldSchema),
  gaps: z
    .array(
      z.enum([
        'primaryKey',
        'uniqueConstraints',
        'indexes',
        'foreignKeys',
        'checkConstraints',
        'comments',
      ]),
    )
    .meta({
      description:
        'What the database could not report completely, so rules of that kind may be missing.',
    }),
  fingerprint: z.string(),
};

export const ExternalTableDraftSchema: z.ZodType<ExternalTableDraft> = z
  .object(externalDraftShape)
  .meta({ ref: 'VisualBuilderExternalTableDraft' });

const ExternalOwnerSchema = z
  .strictObject({
    column: z.string().min(1).max(128),
    by: z.enum(EXTERNAL_OWNER_KEYS).meta({
      description:
        'What the column holds of the person a record belongs to: their user id, user name or email.',
    }),
  })
  .meta({ ref: 'VisualBuilderExternalOwner' });

const externalViewShape = {
  ...externalDraftShape,
  name: z.string(),
  writable: z.boolean().meta({
    description:
      'A manager allowed writing its records; writing also needs its connection listed in `visualBuilder.externalWrites` and a role granted the action.',
  }),
  owner: ExternalOwnerSchema.optional().meta({
    description:
      'The column naming whom each record belongs to, which `readOwn`, `updateOwn` and `deleteOwn` compare with the caller.',
  }),
  createdAt: z.string(),
  updatedAt: z.string(),
};

export const ExternalTableViewSchema: z.ZodType<ExternalTableView> = z
  .object(externalViewShape)
  .meta({ ref: 'VisualBuilderExternalTable' });

export const ExternalTableCheckSchema: z.ZodType<ExternalTableCheck> = z
  .object({
    ...externalViewShape,
    schemaState: z.enum(['current', 'changed', 'missing', 'unreachable']),
  })
  .meta({ ref: 'VisualBuilderExternalTableCheck' });

export const ExternalRefreshSchema: z.ZodType<{
  table: ExternalTableView;
  added: string[];
  removed: string[];
}> = z.object({
  table: ExternalTableViewSchema,
  added: z.array(z.string()),
  removed: z.array(z.string()),
});

const ExternalFieldChoiceSchema: z.ZodType<ExternalFieldChoice> =
  z.strictObject({
    title: z.string().trim().max(200).optional(),
    description: z.string().max(1000).optional(),
    restricted: z.boolean().optional(),
    hidden: z.boolean().optional(),
    accept: z.array(z.enum(['format', 'boolean'])).optional(),
  });

const ExternalFieldChoices = z
  .record(PhysicalName, ExternalFieldChoiceSchema)
  .optional()
  .meta({ description: 'What changes on each column, by its physical name.' });

const ExternalTableChoiceSchema: z.ZodType<ExternalTableChoice> =
  z.strictObject({
    schema: PhysicalName,
    tableName: PhysicalName,
    title: z.string().trim().max(200).optional(),
    description: z.string().max(1000).optional(),
    fields: ExternalFieldChoices,
  });

export const RegisterExternalTablesSchema: z.ZodType<RegisterExternalTables> =
  z.strictObject({
    connection: ExternalConnectionName,
    tables: z.array(ExternalTableChoiceSchema).min(1).max(MAX_REGISTER_TABLES),
  });

export const ExternalTablePatchSchema: z.ZodType<ExternalTablePatch> =
  z.strictObject({
    title: z.string().trim().min(1).max(200).optional(),
    description: z.string().max(1000).optional(),
    writable: z.boolean().optional().meta({
      description:
        'Allows writing its records. Refused for a view, a table without a primary key, or a connection not listed in `visualBuilder.externalWrites`.',
    }),
    owner: ExternalOwnerSchema.nullable().optional().meta({
      description:
        'The owner column, a text or whole number column; `null` takes it away, and the own level of a grant then reaches no record.',
    }),
    fields: ExternalFieldChoices,
  });

const ExternalConditionSchema: z.ZodType<ExternalCondition> = z.strictObject({
  field: PhysicalName,
  operator: z.enum(EXTERNAL_OPERATORS),
  value: z.union([z.string().max(500), z.number(), z.boolean()]).optional(),
});

export const ExternalRecordsQuery: z.ZodType<
  {
    pageSize: number;
    cursor?: string;
    sort?: string;
    filter?: ExternalCondition[];
  },
  unknown
> = z.strictObject({
  pageSize: z.coerce
    .number()
    .int()
    .min(1)
    .max(MAX_EXTERNAL_PAGE_SIZE)
    .default(20),
  cursor: z.string().max(4000).optional().meta({
    description: 'The `nextCursor` of the page before, to read the next one.',
  }),
  sort: z.string().min(1).max(129).optional().meta({
    description:
      'The field the records are ordered by, ascending, or descending with a leading `-`. Only a field that is never empty and an index starts with; without it, the primary key, newest first.',
  }),
  filter: z
    .string()
    .max(4000)
    .transform((text, context): ExternalCondition[] => {
      try {
        return z
          .array(ExternalConditionSchema)
          .max(MAX_EXTERNAL_CONDITIONS)
          .parse(JSON.parse(text));
      } catch {
        // Reported below.
      }
      context.addIssue({
        code: 'custom',
        message: `Expected a JSON array of at most ${String(MAX_EXTERNAL_CONDITIONS)} conditions.`,
      });
      return z.NEVER;
    })
    .optional()
    .meta({
      description: `A JSON array of conditions, each \`{ "field", "operator", "value" }\`, on the primary key or a field an index starts with. \`operator\` is one of ${EXTERNAL_OPERATORS.map((op) => `\`${op}\``).join(', ')}.`,
    }),
});

export const ExternalRecordSchema: z.ZodType<ExternalRecord> = z
  .object({
    key: z.string().meta({
      description:
        'The primary key values as a JSON array; empty for a table without one.',
    }),
    version: z.string().optional().meta({
      description:
        'A digest of the values read, which a change sends back so it is refused when the record changed since. Absent for a table without a primary key.',
    }),
    values: z.record(
      z.string(),
      z.union([z.string(), z.number(), z.boolean(), z.null()]),
    ),
  })
  .meta({ ref: 'VisualBuilderExternalRecord' });

export const ExternalRecordsMetaSchema: z.ZodType<{
  nextCursor?: string;
  labels: Record<string, Record<string, string>>;
}> = z.object({
  nextCursor: z.string().optional().meta({
    description: 'Where the next page starts; absent on the last page.',
  }),
  labels: z.record(z.string(), z.record(z.string(), z.string())).meta({
    description:
      'Per link field, the name of each linked record on the page, by its key value.',
  }),
});

export const ExternalDataTableSchema: z.ZodType<ExternalDataTableView> = z
  .object({
    name: z.string(),
    title: z.string(),
    description: z.string().optional(),
    primaryKey: z.array(z.string()),
    readOnlyReason: z.enum(['view', 'noPrimaryKey']).optional(),
    fields: z.array(ExternalFieldSchema),
    actions: z.array(z.enum(EXTERNAL_WRITE_ACTIONS)).meta({
      description:
        'The writes the caller may make now: the table and its connection allow writing, and their role grants these.',
    }),
    ownColumn: z.string().optional().meta({
      description:
        'The owner column, when the caller reaches only their own records: a record they create gets their value there.',
    }),
  })
  .meta({ ref: 'VisualBuilderExternalDataTable' });

const ExternalValueSchema = z.union([
  z.string().max(1_000_000),
  z.number(),
  z.boolean(),
  z.null(),
]);

export const ExternalRecordWriteSchema: z.ZodType<ExternalRecordWrite> =
  z.strictObject({
    values: z.record(PhysicalName, ExternalValueSchema).meta({
      description:
        'The values by field name. A field the database fills is never written, nor the primary key of a record that exists.',
    }),
    version: z.string().max(64).optional().meta({
      description:
        'For a change, the `version` of the record as the writer read it. The change is refused with `EXTERNAL_RECORD_CHANGED` (409) when the record changed since.',
    }),
    confirmed: z.boolean().optional().meta({
      description:
        "Must be `true`: the person writing acknowledged that the write changes another system's database directly. Without it the write is refused with `CONFIRMATION_REQUIRED`.",
    }),
  });

export const ExternalWriteConfirmQuery: z.ZodType<{
  confirmed?: string;
  version?: string;
}> = z.strictObject({
  version: z.string().max(64).optional().meta({
    description:
      'The `version` of the record as the person deleting it read it; refused with `EXTERNAL_RECORD_CHANGED` (409) when it changed since.',
  }),
  confirmed: z.string().max(5).optional().meta({
    description:
      "Must be `true`: the person deleting acknowledged that it changes another system's database directly.",
  }),
});

export const ExternalChangesQuery: z.ZodType<
  { pageSize: number; before?: number },
  unknown
> = z.strictObject({
  pageSize: z.coerce
    .number()
    .int()
    .min(1)
    .max(MAX_EXTERNAL_CHANGES_PAGE_SIZE)
    .default(20),
  before: z.coerce.number().int().min(1).optional().meta({
    description: 'The `meta.next` of the page before, to read the next one.',
  }),
});

export const ExternalChangeSchema: z.ZodType<ExternalChangeView> = z
  .object({
    id: z.number().int(),
    table: z.string(),
    action: z.enum(EXTERNAL_WRITE_ACTIONS),
    key: z.string(),
    before: z.record(z.string(), ExternalValueSchema).optional(),
    after: z.record(z.string(), ExternalValueSchema).optional(),
    actor: z
      .string()
      .optional()
      .meta({ description: 'The user who wrote it.' }),
    at: z.string(),
  })
  .meta({ ref: 'VisualBuilderExternalChange' });

export const ExternalChangesMetaSchema: z.ZodType<{ next?: number }> = z.object(
  {
    next: z.number().int().optional().meta({
      description: 'Where the next page starts; absent on the last page.',
    }),
  },
);
