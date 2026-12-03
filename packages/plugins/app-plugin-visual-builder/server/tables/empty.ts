/**
 * Emptying a builder table: every record goes, with its history, and the next record gets id 1 again, so that a table
 * filled from another system can be filled again from scratch. The ids start over only on the databases this file
 * knows how to reset; elsewhere the records are still deleted and the ids carry on.
 */
import { ApiError } from '@nocobase/app-server/router';
import type { DatabaseConnection } from '@nocobase/db';

import { VISUAL_BUILDER_NAMESPACE } from '../../shared/access.js';
import type { LinkedRecords } from '../../shared/data.js';

const domain = VISUAL_BUILDER_NAMESPACE;

/** The databases on which emptying a table starts its ids at 1 again. */
const RESTARTING_DIALECTS = new Set(['sqlite', 'postgres']);

/** Whether emptying a table on `connection` starts its ids at 1 again. */
export function restartsIds(connection: DatabaseConnection): boolean {
  return RESTARTING_DIALECTS.has(connection.dialect);
}

/** The part of the native client this file uses: Knex's `raw`. */
interface RawClient {
  raw(sql: string, bindings?: readonly unknown[]): Promise<unknown>;
}

/** A PostgreSQL identifier, quoted. */
const quoted = (name: string) => `"${name.replaceAll('"', '""')}"`;

/**
 * Starts the ids of the collection's table at 1 again; call it on the transaction that emptied the table. Answers
 * whether it could, which only SQLite and PostgreSQL can.
 */
export async function restartIds(
  connection: DatabaseConnection,
  collection: string,
): Promise<boolean> {
  if (!restartsIds(connection)) return false;
  const physical = await connection.collections.getPhysical(collection);
  if (!physical) return false;
  const client = await connection.client<RawClient>();
  if (connection.dialect === 'sqlite') {
    // AUTOINCREMENT keeps the highest id it gave in sqlite_sequence, which exists once a table uses it.
    const exists = (await client.raw(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'sqlite_sequence'",
    )) as readonly unknown[];
    if (exists.length)
      await client.raw('DELETE FROM sqlite_sequence WHERE name = ?', [
        physical.tableName,
      ]);
    return true;
  }
  const table = physical.schema
    ? `${quoted(physical.schema)}.${quoted(physical.tableName)}`
    : quoted(physical.tableName);
  const result = (await client.raw(
    "SELECT pg_get_serial_sequence(?, 'id') AS sequence",
    [table],
  )) as { readonly rows?: readonly { readonly sequence?: string | null }[] };
  const sequence = result.rows?.[0]?.sequence;
  if (!sequence) return false;
  await client.raw('SELECT setval(?::regclass, 1, false)', [sequence]);
  return true;
}

/** Refuses to empty a table whose records other tables' records link to. */
export function recordsLinked(
  table: string,
  linked: readonly LinkedRecords[],
): ApiError {
  const list = linked
    .map((link) => `${link.tableTitle} · ${link.fieldTitle} (${link.count})`)
    .join(', ');
  return new ApiError({
    status: 'FAILED_PRECONDITION',
    reason: 'TABLE_RECORDS_LINKED',
    domain,
    message: `Records of other tables link to the records of "${table}": ${list}. Empty those tables, or clear those fields, first.`,
    metadata: { linked: list },
  });
}
