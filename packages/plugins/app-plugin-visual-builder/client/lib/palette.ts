import type { BlockKind, ChartType } from '../../shared/pages.js';

/** What the component palette adds: a block of a kind and, for a chart, the kind of chart it starts as. */
export interface PaletteItem {
  readonly kind: BlockKind;
  readonly chart?: ChartType;
}

/** The type of the data a palette item carries while it is dragged, so a drop knows it from a block being moved. */
export const PALETTE_DRAG_TYPE = 'application/x-visual-builder-palette';

/** What a page offers the blocks that need something of its table or of the builder. */
export interface PaletteContext {
  /** Whether the builder reads an external table an external block may list. */
  readonly external: boolean;
  /** Whether another table links to the page's table, so a related block can list its records. */
  readonly linked: boolean;
  /** Whether the table has a choice field a kanban block may group by. */
  readonly groupable: boolean;
  /** Whether the table has a date field a calendar block may place its records by. */
  readonly datable: boolean;
}

/**
 * Why a block of `kind` cannot be added to the page, as a translation key, or nothing when it can: an external block
 * needs an external table, a related block a link to the page's table, a kanban a choice field and a calendar a date.
 */
export function unavailableReason(
  kind: BlockKind,
  context: PaletteContext,
): string | undefined {
  if (kind === 'external' && !context.external)
    return 'external.block.noTables';
  if (kind === 'related' && !context.linked) return 'blocks.noLinks';
  if (kind === 'kanban' && !context.groupable) return 'blocks.noChoiceField';
  if (kind === 'calendar' && !context.datable) return 'blocks.noDateField';
  return undefined;
}
