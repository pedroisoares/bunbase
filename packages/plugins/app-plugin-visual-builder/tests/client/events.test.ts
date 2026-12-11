import { describe, expect, it } from 'vitest';

import type { RuleView } from '../../shared/rules.js';
import {
  componentEvents,
  eventTable,
  rulesFor,
} from '../../client/lib/events.js';

const rule = (
  name: string,
  event: RuleView['event'],
  extra: Partial<RuleView> = {},
): RuleView => ({
  name,
  title: name,
  table: 'tickets',
  event,
  recipients: { roles: [], users: [] },
  enabled: true,
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
  ...extra,
});

describe('the events of a page and its blocks', () => {
  it('names what each kind of component does, and the page its table events', () => {
    expect(componentEvents(undefined).map((event) => event.id)).toEqual([
      'created',
      'updated',
      'deleted',
      'scheduled',
    ]);
    expect(
      componentEvents({
        kind: 'details',
        fields: ['title'],
        buttons: [{ title: 'Close', set: { status: 'Closed' } }],
      }),
    ).toEqual([
      { id: 'edit', name: 'edit', fires: 'updated' },
      { id: 'remove', name: 'remove', fires: 'deleted' },
      {
        id: 'button:0',
        name: 'button',
        values: { title: 'Close' },
        fires: 'updated',
        fields: ['status'],
      },
    ]);
    expect(
      componentEvents({ kind: 'kanban', fields: [], groupBy: 'status' }),
    ).toEqual([
      { id: 'rowClick', name: 'rowClick', opens: true },
      {
        id: 'cardMove',
        name: 'cardMove',
        fires: 'updated',
        fields: ['status'],
      },
    ]);
    expect(componentEvents({ kind: 'chart', fields: ['id'] })).toEqual([]);
    expect(
      eventTable({ kind: 'related', fields: [], table: 'notes' }, 'tickets'),
    ).toBe('notes');
    expect(eventTable({ kind: 'form', fields: [] }, 'tickets')).toBe('tickets');
  });

  it('lists the rules an event sets off, by table, event and the fields it sets', () => {
    const rules = [
      rule('any', 'updated'),
      rule('closed', 'updated', {
        condition: { field: 'status', equals: 'Closed' },
      }),
      rule('urgent', 'updated', {
        condition: { field: 'priority', equals: 'High' },
      }),
      rule('added', 'created'),
      rule('elsewhere', 'updated', { table: 'notes' }),
    ];
    const names = (fields?: string[]) =>
      rulesFor(
        { id: 'x', name: 'x', fires: 'updated', ...(fields ? { fields } : {}) },
        rules,
        'tickets',
      ).map((item) => item.name);
    expect(names()).toEqual(['any', 'closed', 'urgent']);
    expect(names(['status'])).toEqual(['any', 'closed']);
  });
});
