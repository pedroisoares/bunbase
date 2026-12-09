import type { DatabaseConnection } from '@nocobase/db';

import {
  sequencePeriod,
  sequenceValue,
  type FieldSequence,
} from '../../shared/sequences.js';
import { SEQUENCES_COLLECTION, type TableView } from '../../shared/tables.js';

/** How many times a number is taken again when another change took it first, before giving up. */
const MAX_ATTEMPTS = 50;

/** How many values are looked up at once when skipping those records already hold. */
const BATCH = 500;

/**
 * Reserves `count` numbers of the numbering of `field` of `table` in the period of `at`: the last number given moves
 * from the value it was read with to that value plus `count`, so that two changes never reserve the same numbers, on
 * any database. Returns the first number reserved.
 */
async function reserve(
  connection: DatabaseConnection,
  table: string,
  field: string,
  period: string,
  count: number,
): Promise<number> {
  const repository = connection.repository(SEQUENCES_COLLECTION);
  const key = { builderTable: table, field, period };
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const row = await repository.findOne({ filter: key as never });
    const updatedAt = new Date();
    if (!row) {
      try {
        await repository.createOne({
          values: { ...key, last: count, updatedAt } as never,
        });
        return 1;
      } catch {
        // Another change started the period first: read its number again.
        continue;
      }
    }
    const last = Number(row.last);
    const { updatedCount } = await repository.updateMany({
      filter: { ...key, last } as never,
      values: { last: last + count, updatedAt } as never,
    });
    if (updatedCount === 1) return last + 1;
  }
  throw new Error(
    `The numbering of "${table}.${field}" is taken by too many changes at once.`,
  );
}

/** Which of `values` a record of `table` already holds in `field`. */
async function held(
  connection: DatabaseConnection,
  table: TableView,
  field: string,
  values: readonly string[],
): Promise<Set<string>> {
  const found = new Set<string>();
  for (let start = 0; start < values.length; start += BATCH) {
    const chunk = values.slice(start, start + BATCH);
    const rows = await connection.repository(table.collection).findMany({
      filter: (filter) =>
        filter.or(chunk.map((value) => filter.string(field).eq(value))),
    });
    for (const row of rows) {
      const value = row[field];
      if (typeof value === 'string') found.add(value);
    }
  }
  return found;
}

/**
 * The next `count` values of the numbering `sequence` of `field`, for records created at `at`, in order. A value a
 * record already holds, such as one imported from an earlier system, is skipped.
 */
export async function takeSequenceValues(
  connection: DatabaseConnection,
  table: TableView,
  field: string,
  sequence: FieldSequence,
  count: number,
  at: Date,
): Promise<string[]> {
  const period = sequencePeriod(sequence, at);
  const taken: string[] = [];
  let missing = count;
  while (missing > 0) {
    const first = await reserve(connection, table.name, field, period, missing);
    const values = Array.from({ length: missing }, (_, index) =>
      sequenceValue(sequence, period, first + index),
    );
    const already = await held(connection, table, field, values);
    for (const value of values) if (!already.has(value)) taken.push(value);
    missing = count - taken.length;
  }
  return taken;
}

/** Forgets where the numberings of `table`, or of its field `field`, stand, so that they start again at 1. */
export async function forgetSequences(
  connection: DatabaseConnection,
  table: string,
  field?: string,
): Promise<void> {
  await connection.repository(SEQUENCES_COLLECTION).deleteMany({
    filter: (field === undefined
      ? { builderTable: table }
      : { builderTable: table, field }) as never,
  });
}
