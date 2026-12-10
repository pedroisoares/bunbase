import type { RecordTotals } from '../../shared/list-format.js';
import type { FieldView } from '../../shared/tables.js';

/** One bar of a chart: a choice (`null` for the records without one), its total, and its length against the longest. */
export interface ChartBar {
  readonly value: string | null;
  readonly total: number | string | null;
  /** From 0 to 1: the total against the largest one; 0 for a total that is not a positive number. */
  readonly share: number;
}

/** The total `key` of every record a chart's block holds, or `null` when no record holds a value. */
export function chartValue(
  totals: RecordTotals,
  key: string,
): number | string | null {
  return totals.totals[key] ?? null;
}

/**
 * The bars of a chart grouped by `group`: one for each of its choices, in their order, a choice no record holds counting
 * zero, then one for the records without a choice while there are any.
 */
export function chartBars(
  group: Pick<FieldView, 'choices'>,
  totals: RecordTotals,
  key: string,
): ChartBar[] {
  const counting = key.startsWith('count.');
  const byValue = new Map(
    (totals.groups ?? []).map((item) => [item.value, item]),
  );
  const values: (string | null)[] = [...(group.choices ?? [])];
  if ((byValue.get(null)?.count ?? 0) > 0) values.push(null);
  const rows = values.map((value) => ({
    value,
    total: byValue.get(value)?.totals[key] ?? (counting ? 0 : null),
  }));
  const largest = Math.max(
    0,
    ...rows.map(({ total }) => (typeof total === 'number' ? total : 0)),
  );
  return rows.map((row) => ({
    ...row,
    share:
      largest > 0 && typeof row.total === 'number' && row.total > 0
        ? row.total / largest
        : 0,
  }));
}
