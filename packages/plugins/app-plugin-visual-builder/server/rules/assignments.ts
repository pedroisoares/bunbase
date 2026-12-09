/**
 * Tells a person when a change gives them a record through a user field, such as a ticket assigned to them: once per
 * field that comes to hold someone other than the person making the change, and only if they may read the table. It
 * sends through the notification plugin as the kind `visualBuilder.assignment`, worded in each person's language.
 */
import { ASSIGNMENT_KIND } from '../../shared/rules.js';
import { recordPagePath } from '../../shared/pages.js';
import type { RecordValue } from '../../shared/data.js';
import { labelFieldOf, type TableView } from '../../shared/tables.js';
import type { VisualBuilderPages } from '../pages/service.js';
import type { RecipientDirectory } from './directory.js';
import type { RecordChange } from './runner.js';

export { ASSIGNMENT_KIND };

/** What a person given a record is told. */
export interface AssignmentNotification {
  readonly to: readonly string[];
  readonly data: {
    readonly table: string;
    readonly field: string;
    readonly record: string;
    readonly by: string;
  };
  readonly target?: { readonly type: 'route'; readonly path: string };
  readonly source: { readonly type: string; readonly referenceId: string };
  readonly idempotencyKey: string;
}

export type AssignmentNotifier = (
  notification: AssignmentNotification,
) => Promise<void>;

/** A record as a notification names it: `#12 Printer jammed`, or `#12` when it has no label. */
export function recordTitle(
  table: TableView,
  record: Readonly<Record<string, RecordValue>> & { readonly id: number },
): string {
  const label = labelFieldOf(table);
  const named = label === undefined ? undefined : record[label];
  return typeof named === 'string' && named.trim()
    ? `#${record.id} ${named}`
    : `#${record.id}`;
}

/** Where a notification about a record opens it: its page on the first page of its table, by name, if there is one. */
export async function recordTarget(
  pages: VisualBuilderPages,
  table: string,
  id: number,
): Promise<{ readonly type: 'route'; readonly path: string } | undefined> {
  const page = (await pages.list())
    .filter((item) => item.table === table)
    .sort((a, b) => a.name.localeCompare(b.name))[0];
  return page
    ? { type: 'route', path: recordPagePath(page.name, id) }
    : undefined;
}

/** Notifies each person a user field of `change` comes to hold, but the actor and those who may not read the table. */
export async function notifyAssignments(
  change: RecordChange,
  directory: RecipientDirectory,
  pages: VisualBuilderPages,
  notify: AssignmentNotifier,
): Promise<number> {
  const after = change.after;
  if (!after || change.event === 'deleted') return 0;
  const given = change.table.fields.flatMap((field) => {
    if (field.kind !== 'user') return [];
    const to = after[field.name];
    const from = change.before?.[field.name];
    return typeof to === 'string' && to && to !== from && to !== change.actor
      ? [{ field, to }]
      : [];
  });
  if (!given.length) return 0;
  const record = recordTitle(change.table, after);
  const [actor] = change.actor ? await directory.users([change.actor]) : [];
  const by = typeof actor?.title === 'string' ? actor.title : '';
  const target = await recordTarget(pages, change.table.name, after.id);
  let sent = 0;
  for (const { field, to } of given) {
    if (!(await directory.mayRead(to, change.table.name))) continue;
    await notify({
      to: [to],
      data: { table: change.table.title, field: field.title, record, by },
      ...(target ? { target } : {}),
      source: {
        type: ASSIGNMENT_KIND,
        referenceId: `${change.table.name}:${after.id}`,
      },
      idempotencyKey: `${ASSIGNMENT_KIND}:${change.table.name}:${after.id}:${field.name}:${to}:${String(after.updatedAt)}`,
    });
    sent += 1;
  }
  return sent;
}
