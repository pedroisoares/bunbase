import { useLocale } from '@nocobase/i18n/client';
import { useMemo } from 'react';

import type { RecordLabels, RecordValue } from '../../shared/data.js';
import type { FieldView } from '../../shared/tables.js';

/**
 * A stored value as a cell shows it, in the interface language; `yes` and `no` are translated by the caller. A link
 * shows the label `links` gives the record it links to, or its number.
 */
export function useRecordFormat(labels: {
  readonly yes: string;
  readonly no: string;
  /** How many files an attachment field holds, such as «2 files». */
  readonly files?: (count: number) => string;
  /** What a user field shows for a person whose name is unknown, such as a user removed since. */
  readonly someone?: string;
}): (
  field: FieldView,
  value: RecordValue | undefined,
  links?: RecordLabels,
) => string {
  const { locale } = useLocale();
  const format = useMemo((): ((
    field: FieldView,
    value: RecordValue | undefined,
    links?: RecordLabels,
  ) => string) => {
    const date = new Intl.DateTimeFormat(locale, {
      dateStyle: 'medium',
      timeZone: 'UTC',
    });
    const dateTime = new Intl.DateTimeFormat(locale, {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
    const decimal = new Intl.NumberFormat(locale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    const integer = new Intl.NumberFormat(locale);
    return (field, value, links) => {
      if (value === null || value === undefined || value === '') return '—';
      switch (field.kind) {
        case 'link':
          return links?.[field.name]?.[String(value)] ?? `#${String(value)}`;
        case 'user':
          return (
            links?.[field.name]?.[String(value)] ??
            labels.someone ??
            String(value)
          );
        case 'boolean':
          return value === true ? labels.yes : labels.no;
        case 'date': {
          const parsed = new Date(`${String(value)}T00:00:00Z`);
          return Number.isNaN(parsed.getTime())
            ? String(value)
            : date.format(parsed);
        }
        case 'datetime':
        case 'system': {
          if (field.kind === 'system' && field.name === 'id')
            return String(value);
          const parsed = new Date(String(value));
          return Number.isNaN(parsed.getTime())
            ? String(value)
            : dateTime.format(parsed);
        }
        case 'decimal':
          return typeof value === 'number'
            ? decimal.format(value)
            : String(value);
        case 'integer':
          return typeof value === 'number'
            ? integer.format(value)
            : String(value);
        default:
          return String(value);
      }
    };
  }, [locale, labels.yes, labels.no, labels.someone]);
  const files = labels.files;
  return (field, value, links) =>
    field.kind === 'attachment'
      ? !value
        ? '—'
        : (files?.(Number(value)) ?? String(value))
      : format(field, value, links);
}
