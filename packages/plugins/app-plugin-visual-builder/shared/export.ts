/**
 * Exporting to code: the builder writes what was built (tables and pages) as TypeScript an application made from the
 * default template owns, so a system that grew can move to the code path, with or without AI, without being rebuilt.
 * Each table becomes a migration, a records API with its business permissions, and each page a route with its blocks.
 * The migration creates the table and, where the builder made it, copies the builder table's records in and drops it,
 * so the builder stops listing it. Rules are not exported: the generated code sends no notifications.
 */

/** The longest module name. */
export const MAX_MODULE_NAME_LENGTH = 30;

/** The most tables one export carries. */
export const MAX_EXPORT_TABLES = 50;

/** `POST /api/visualBuilder/exportCode`. */
export interface ExportRequest {
  /** The module the code goes in, in camel case: its folder, its API path and its section of the role editor. */
  readonly module: string;
  /** The title of the module's section in the role editor. */
  readonly title: string;
  /** The builder tables to export, by name; the pages that show them go with them. */
  readonly tables: readonly string[];
}

/** One file of an export, by its path from the application's root. */
export interface ExportFile {
  readonly path: string;
  readonly content: string;
}

/** What an export leaves out, for the person who exports to read in their language. */
export type ExportWarning =
  /** The rules on the exported tables, which the generated code does not send. */
  | { readonly code: 'rulesLeftOut'; readonly rules: number }
  /** The printable documents of the exported tables, which the generated code does not print. */
  | { readonly code: 'documentsLeftOut'; readonly documents: number }
  /** The public forms of the exported tables, which the generated code does not serve. */
  | { readonly code: 'publicFormsLeftOut'; readonly forms: number }
  /** The fields a page's block shows that its table no longer has. */
  | {
      readonly code: 'fieldsLeftOut';
      readonly page: string;
      readonly fields: readonly string[];
    }
  /** The related blocks of a page, which the exported pages do not have. */
  | {
      readonly code: 'relatedLeftOut';
      readonly page: string;
      readonly blocks: number;
    }
  /**
   * The external blocks of a page the export leaves out: their external table is no longer registered, or the field
   * they list records by is restricted or hidden.
   */
  | {
      readonly code: 'externalLeftOut';
      readonly page: string;
      readonly blocks: number;
    }
  /** An external table the export reads only: the generated code writes none of its records and has no own level. */
  | { readonly code: 'externalReadOnly'; readonly table: string }
  /** The restricted columns of an external table, which the generated code does not read. */
  | {
      readonly code: 'externalRestrictedLeftOut';
      readonly table: string;
      readonly fields: readonly string[];
    }
  /** The kanban blocks of a page, which the exported pages show as table blocks. */
  | {
      readonly code: 'kanbanAsTable';
      readonly page: string;
      readonly blocks: number;
    }
  /** The chart blocks of a page, which the exported pages leave out. */
  | {
      readonly code: 'chartsLeftOut';
      readonly page: string;
      readonly blocks: number;
    }
  /** The calendar blocks of a page, which the exported pages show as table blocks. */
  | {
      readonly code: 'calendarAsTable';
      readonly page: string;
      readonly blocks: number;
    }
  /** The table blocks of a page with groups, totals or row colours, which the exported pages show as plain lists. */
  | {
      readonly code: 'listFormatLeftOut';
      readonly page: string;
      readonly blocks: number;
    }
  /** The attachment fields of a table, whose files stay in the builder's file storage. */
  | {
      readonly code: 'attachmentsLeftOut';
      readonly table: string;
      readonly fields: readonly string[];
    }
  /** The calculated fields of a table, exported as plain fields that the generated code does not work out. */
  | {
      readonly code: 'formulasLeftOut';
      readonly table: string;
      readonly fields: readonly string[];
    }
  /** The user fields of a table, exported as text fields holding the user's id. */
  | {
      readonly code: 'usersAsText';
      readonly table: string;
      readonly fields: readonly string[];
    }
  /** The states and conditional requirements of a table's fields, which the generated records API does not check. */
  | {
      readonly code: 'behavioursLeftOut';
      readonly table: string;
      readonly fields: readonly string[];
    }
  /** The restricted fields of a table, which the generated records API lets whoever reads the table read and change. */
  | {
      readonly code: 'restrictedLeftOut';
      readonly table: string;
      readonly fields: readonly string[];
    }
  /** The conditions a page's table blocks list their records by, which the exported pages do not have. */
  | {
      readonly code: 'filterLeftOut';
      readonly page: string;
      readonly blocks: number;
    }
  /** The saved views of a page's table blocks, which the exported pages do not have. */
  | {
      readonly code: 'viewsLeftOut';
      readonly page: string;
      readonly views: number;
      readonly titles: readonly string[];
    };

export interface ExportResult {
  readonly files: readonly ExportFile[];
  /** What the export leaves out or changes, such as rules or the fields a block shows that the table no longer has. */
  readonly warnings: readonly ExportWarning[];
}
