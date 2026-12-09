import { useTranslation } from '@nocobase/i18n/client';
import type { ReactNode } from 'react';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import type {
  DataTableView,
  RecordLabels,
  RecordValue,
} from '../../shared/data.js';
import type { PageBlock } from '../../shared/pages.js';
import { ValueBadge } from '../components/value-badge.js';
import type { FieldView } from '../../shared/tables.js';
import { valueColor } from './page-grid.js';
import { useRecordFormat } from './record-format.js';

/** The fields of `block` the table still has, in the block's order. */
export function shownFields(
  table: DataTableView,
  block: PageBlock,
): readonly FieldView[] {
  const byName = new Map(table.fields.map((field) => [field.name, field]));
  return block.fields.flatMap((name) => byName.get(name) ?? []);
}

function useFormat() {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  return useRecordFormat({
    yes: t('records.yes'),
    someone: t('records.someone'),
    no: t('records.no'),
    files: (count) => t('files.count', { count }),
  });
}

export function useFieldTitle(): (field: FieldView) => string {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  return (field) =>
    field.kind === 'system'
      ? t(`table.systemTitles.${field.name}`)
      : field.title;
}

/** `format` with the values `block` colours shown as badges. */
export function useBlockFormat(
  block: PageBlock,
): (
  field: FieldView,
  value: RecordValue | undefined,
  labels?: RecordLabels,
) => ReactNode {
  const format = useFormat();
  return (field, value, labels) => {
    const color = valueColor(block, field.name, value);
    const shown = format(field, value, labels);
    return color ? <ValueBadge color={color}>{shown}</ValueBadge> : shown;
  };
}
