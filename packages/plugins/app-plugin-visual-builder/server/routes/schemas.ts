import { z } from 'zod';

import {
  MAX_EXPORT_TABLES,
  MAX_MODULE_NAME_LENGTH,
  type ExportRequest,
  type ExportResult,
} from '../../shared/export.js';

import type { VisualBuilderMe } from '../../shared/access.js';
import {
  MAX_LINK_OPTIONS,
  MAX_RECORDS_PAGE_SIZE,
  type BuilderRecord,
  type DataTableView,
  type LinkOption,
  type RecordFilter,
  type RecordLabels,
  type RecordValues,
} from '../../shared/data.js';
import {
  FIELD_KINDS,
  MAX_CHOICES,
  MAX_CHOICE_LENGTH,
  MAX_DESCRIPTION_LENGTH,
  MAX_FIELDS,
  MAX_TITLE_LENGTH,
  NAME_PATTERN,
  UNIQUE_KINDS,
  isFieldName,
  isTableName,
  type ChangePreview,
  type FieldInput,
  type FieldView,
  type TableChange,
  type TableSummary,
  type TableView,
  type TitlesPatch,
} from '../../shared/tables.js';
import {
  BLOCK_KINDS,
  MAX_BLOCKS,
  MAX_BLOCK_FIELDS,
  isPageName,
  type OpenPageView,
  type PageBlock,
  type PageInput,
  type PagePatch,
  type PageView,
} from '../../shared/pages.js';
import {
  MAX_MESSAGE_BODY_LENGTH,
  MAX_MESSAGE_TITLE_LENGTH,
  MAX_RECIPIENTS,
  RULE_EVENTS,
  isRuleName,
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
        'text (up to 255 characters), longText, integer, decimal (2 decimal places), boolean, date, datetime, choice (one of `choices`), or link (a record of the builder table `target`).',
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

export const FieldPatchSchema: z.ZodType<
  TitlesPatch & { readonly choices?: readonly string[] }
> = z
  .strictObject({
    title: Title.optional(),
    description: Description.nullable().optional(),
    choices: Choices.optional().meta({
      description:
        'The full list of choices of a choice field. Choices may be added or reordered, never removed.',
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

export const BuilderRecordSchema: z.ZodType<BuilderRecord> = z
  .object({
    id: z.number().int(),
    createdAt: z.string().nullable(),
    updatedAt: z.string().nullable(),
  })
  .catchall(RecordValueSchema)
  .meta({
    ref: 'VisualBuilderRecord',
    description:
      'A record: its id, when it was created and changed, and a value for each field of the table.',
  });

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

const FilterSchema = z
  .string()
  .max(2000)
  .transform((text, context): RecordFilter => {
    try {
      const parsed: unknown = JSON.parse(text);
      const values = z.record(FieldName, RecordValueSchema).parse(parsed);
      if (Object.keys(values).length <= 10) return values;
    } catch {
      // Reported below.
    }
    context.addIssue({
      code: 'custom',
      message:
        'Expected a JSON object of at most 10 field names and the values they must equal.',
    });
    return z.NEVER;
  })
  .meta({
    description:
      'A JSON object of field names and the value each must equal, such as `{"ticket":12}` for the records whose link field `ticket` links to record 12.',
  });

export const RecordsQuery: z.ZodType<
  { page: number; pageSize: number; filter?: RecordFilter },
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

export const PageBlockSchema: z.ZodType<PageBlock> = z
  .strictObject({
    kind: z.enum(BLOCK_KINDS).meta({
      description:
        '`table` lists the records with the fields as columns, `form` adds a record with the fields, `details` shows the fields of the record selected in a table block, `related` lists the records of `table` whose link field `via` links to that record.',
    }),
    title: Title.optional(),
    table: TableName.optional().meta({
      description: 'For a related block, the table whose records it lists.',
    }),
    via: FieldName.optional().meta({
      description:
        "For a related block, the link field of `table` that links to the page's table.",
    }),
    fields: z
      .array(BlockFieldName)
      .min(1)
      .max(MAX_BLOCK_FIELDS)
      .refine((fields) => new Set(fields).size === fields.length, {
        message: 'A block shows each field once.',
      }),
  })
  .meta({ ref: 'VisualBuilderPageBlock' });

const Blocks = z.array(PageBlockSchema).min(1).max(MAX_BLOCKS);

export const PageInputSchema: z.ZodType<PageInput> = z
  .strictObject({
    name: PageName,
    title: Title,
    description: Description.optional(),
    table: TableName,
    blocks: Blocks,
  })
  .meta({ ref: 'VisualBuilderPageInput' });

export const PagePatchSchema: z.ZodType<PagePatch> = z
  .strictObject({
    title: Title.optional(),
    description: Description.nullable().optional(),
    table: TableName.optional(),
    blocks: Blocks.optional(),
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
    'When the rule fires: a record of the table is `created`, `updated` or `deleted`.',
});

export const RuleConditionSchema: z.ZodType<RuleCondition> = z
  .strictObject({
    field: BlockFieldName.meta({
      description:
        'A text, choice, number, yes or no, or date field of the rule table.',
    }),
    equals: z.union([z.string().max(255), z.number(), z.boolean()]).meta({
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

const RulePage = PageName.meta({
  description:
    'A builder page of the same table that the notification opens; without it the notification opens nothing.',
});

export const RuleInputSchema: z.ZodType<RuleInput> = z
  .strictObject({
    name: RuleName,
    title: Title,
    table: TableName,
    event: RuleEventSchema,
    condition: RuleConditionSchema.optional(),
    recipients: RuleRecipientsSchema,
    message: RuleMessageSchema,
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
    recipients: RuleRecipientsSchema.optional(),
    message: RuleMessageSchema.optional(),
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
    recipients: RuleRecipientsSchema,
    message: RuleMessageSchema,
    page: z.string().optional(),
    enabled: z.boolean(),
    createdAt: z.string(),
    updatedAt: z.string(),
  })
  .meta({ ref: 'VisualBuilderRule' });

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
        ]),
      )
      .meta({
        description:
          'What the export leaves out: the rules on the tables (`rulesLeftOut`), the fields a page shows that its table no longer has (`fieldsLeftOut`), and the related blocks of a page (`relatedLeftOut`).',
      }),
  })
  .meta({ ref: 'VisualBuilderExportResult' });
