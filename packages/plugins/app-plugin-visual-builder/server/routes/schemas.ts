import { z } from 'zod';

import type { VisualBuilderMe } from '../../shared/access.js';
import {
  MAX_RECORDS_PAGE_SIZE,
  type BuilderRecord,
  type DataTableView,
  type RecordValues,
} from '../../shared/data.js';
import {
  FIELD_KINDS,
  MAX_CHOICES,
  MAX_CHOICE_LENGTH,
  MAX_DESCRIPTION_LENGTH,
  MAX_FIELDS,
  MAX_TITLE_LENGTH,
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
        'text (up to 255 characters), longText, integer, decimal (2 decimal places), boolean, date, datetime, or choice (one of `choices`).',
    }),
    title: Title,
    description: Description.optional(),
    required: z.boolean().optional().meta({
      description:
        'Whether a record must have a value. Honoured only when the table is created; a field added later is optional.',
    }),
    choices: Choices.optional(),
  })
  .refine(
    (field) => (field.kind === 'choice') === (field.choices !== undefined),
    {
      message:
        'A choice field needs choices, and only a choice field has them.',
      path: ['choices'],
    },
  )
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

export const RecordsQuery: z.ZodType<{ page: number; pageSize: number }> =
  z.strictObject({
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce
      .number()
      .int()
      .min(1)
      .max(MAX_RECORDS_PAGE_SIZE)
      .default(20),
  });

export const RecordsMetaSchema: z.ZodType<{
  page: number;
  pageSize: number;
  total: number;
}> = z
  .object({
    page: z.number().int(),
    pageSize: z.number().int(),
    total: z.number().int(),
  })
  .meta({ ref: 'VisualBuilderRecordsMeta' });
