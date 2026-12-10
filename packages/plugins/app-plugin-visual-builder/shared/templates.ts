/**
 * Record templates: named sets of values a new record of a builder table starts with, such as a recurring ticket or a
 * standard order. A template grants nothing: whoever may create records of its table chooses it in the new record's
 * form, which fills in its values for the fields they may change, and the record is checked as any other when saved.
 */
import type { RecordValues } from './data.js';
import { NAME_PATTERN, writtenByBuilder, type FieldView } from './tables.js';

/** The collection the templates are stored in. */
export const TEMPLATES_COLLECTION = 'visualBuilderTemplates';

/** The longest template name. */
export const MAX_TEMPLATE_NAME_LENGTH = 40;

/** The most templates one table has. */
export const MAX_TABLE_TEMPLATES = 20;

export interface TemplateInput {
  readonly name: string;
  readonly title: string;
  /** The builder table whose new records it fills in. */
  readonly table: string;
  /** The values by field name. */
  readonly values: RecordValues;
}

export interface TemplatePatch {
  readonly title?: string;
  readonly values?: RecordValues;
}

export interface TemplateView extends TemplateInput {
  readonly createdAt: string;
  readonly updatedAt: string;
}

/** Whether `name` can name a template: camel case, like a table. */
export function isTemplateName(name: string): boolean {
  return NAME_PATTERN.test(name) && name.length <= MAX_TEMPLATE_NAME_LENGTH;
}

/**
 * The fields a template may fill in: those people fill in, but not files, the fields the builder writes (numbered and
 * calculated), or a unique field, whose value only one record could hold.
 */
export function templateFields(fields: readonly FieldView[]): FieldView[] {
  return fields.filter(
    (field) =>
      field.kind !== 'system' &&
      field.kind !== 'attachment' &&
      !writtenByBuilder(field) &&
      !field.unique,
  );
}
