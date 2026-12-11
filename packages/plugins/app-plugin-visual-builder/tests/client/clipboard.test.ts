import { describe, expect, it } from 'vitest';

import type { TableView } from '../../shared/tables.js';
import {
  CLIPBOARD_KEY,
  adaptedBlock,
  pastedBlocks,
  readClipboard,
  writeClipboard,
} from '../../client/lib/clipboard.js';

const table = (name: string, fields: TableView['fields']): TableView =>
  ({
    name,
    title: name,
    collection: name,
    tableName: name,
    fields: [
      { name: 'id', kind: 'system', title: 'ID', required: false },
      ...fields,
    ],
  }) as TableView;

const tickets = table('tickets', [
  { name: 'title', kind: 'text', title: 'Title', required: true },
  {
    name: 'status',
    kind: 'choice',
    title: 'Status',
    required: false,
    choices: ['Open', 'Closed'],
  },
  { name: 'notes', kind: 'longText', title: 'Notes', required: false },
]);

const loans = table('loans', [
  { name: 'title', kind: 'text', title: 'Title', required: true },
  {
    name: 'stage',
    kind: 'choice',
    title: 'Stage',
    required: false,
    choices: ['Asked', 'Lent'],
  },
]);

function memory(): Storage {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
  } as Storage;
}

describe('copying blocks to paste on a page', () => {
  it('keeps the copied blocks in the browser, and reads back only blocks', () => {
    const storage = memory();
    expect(readClipboard(storage)).toBeUndefined();
    expect(
      writeClipboard(storage, 'tickets', [{ kind: 'form', fields: ['title'] }]),
    ).toBe(true);
    expect(readClipboard(storage)).toEqual({
      version: 1,
      table: 'tickets',
      blocks: [{ kind: 'form', fields: ['title'] }],
    });
    storage.setItem(CLIPBOARD_KEY, '{"version":1,"table":"x","blocks":[{}]}');
    expect(readClipboard(storage)).toBeUndefined();
    storage.setItem(CLIPBOARD_KEY, 'not json');
    expect(readClipboard(storage)).toBeUndefined();
  });

  it('pastes blocks of the same table as they were, on the tab shown and within the room left', () => {
    const clip = {
      version: 1 as const,
      table: 'tickets',
      blocks: [
        { kind: 'table' as const, fields: ['title'], tab: 'Old', opens: 'x' },
        { kind: 'form' as const, fields: ['title', 'notes'] },
      ],
    };
    expect(pastedBlocks(clip, tickets, 'Main', 10)).toEqual({
      blocks: [
        { kind: 'table', fields: ['title'], opens: 'x', tab: 'Main' },
        { kind: 'form', fields: ['title', 'notes'], tab: 'Main' },
      ],
      adapted: 0,
      skipped: 0,
    });
    expect(pastedBlocks(clip, tickets, undefined, 1)).toEqual({
      blocks: [{ kind: 'table', fields: ['title'], opens: 'x' }],
      adapted: 0,
      skipped: 1,
    });
  });

  it('fits blocks of another table to this one, and leaves behind what cannot fit', () => {
    expect(
      adaptedBlock(
        {
          kind: 'table',
          title: 'Queue',
          width: 6,
          fields: ['title', 'status', 'notes'],
          groupBy: 'status',
          colors: { status: { Open: 'red' } },
          filter: [{ field: 'status', op: 'eq', value: 'Open' } as never],
          totals: { notes: 'count' },
          opens: 'ticketPage',
        },
        loans,
      ),
    ).toEqual({ kind: 'table', title: 'Queue', width: 6, fields: ['title'] });
    // A kanban keeps grouping by a choice field of the table it lands on.
    expect(
      adaptedBlock(
        { kind: 'kanban', fields: ['title'], groupBy: 'status' },
        loans,
      ),
    ).toEqual({ kind: 'kanban', fields: ['title'], groupBy: 'stage' });
    // With no field of the same name, a block shows what a new one would.
    expect(adaptedBlock({ kind: 'details', fields: ['notes'] }, loans)).toEqual(
      {
        kind: 'details',
        fields: ['title', 'stage'],
      },
    );
    expect(
      adaptedBlock(
        { kind: 'related', fields: ['title'], table: 'notes', via: 'ticket' },
        loans,
      ),
    ).toBeUndefined();
    const result = pastedBlocks(
      {
        version: 1,
        table: 'tickets',
        blocks: [
          { kind: 'form', fields: ['title'] },
          { kind: 'related', fields: ['title'], table: 'notes', via: 'ticket' },
        ],
      },
      loans,
      undefined,
      10,
    );
    expect(result).toEqual({
      blocks: [{ kind: 'form', fields: ['title'] }],
      adapted: 1,
      skipped: 1,
    });
  });
});
