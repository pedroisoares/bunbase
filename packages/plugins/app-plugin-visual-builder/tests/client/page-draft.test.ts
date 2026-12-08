import { describe, expect, it } from 'vitest';

import {
  relinkedBlock,
  type IncomingLink,
} from '../../client/lib/page-draft.js';
import type { TableView } from '../../shared/tables.js';

const services: TableView = {
  name: 'ticketServices',
  collection: 'bbTicketServices',
  tableName: 'bb_ticket_services',
  title: 'Services',
  fields: [
    { name: 'id', kind: 'system', title: 'ID', required: true },
    { name: 'service', kind: 'text', title: 'Service', required: true },
    {
      name: 'ticket',
      kind: 'link',
      title: 'Ticket',
      required: true,
      target: 'tickets',
    },
    { name: 'createdAt', kind: 'system', title: 'Created', required: false },
    { name: 'updatedAt', kind: 'system', title: 'Updated', required: false },
  ],
};

const link: IncomingLink = {
  table: services,
  via: services.fields[2]!,
};

describe('choosing the table a related block lists', () => {
  it('keeps the block on its tab, with its heading and width', () => {
    expect(
      relinkedBlock(
        {
          kind: 'related',
          title: 'Services',
          tab: 'Services',
          width: 6,
          table: 'ticketItems',
          via: 'ticket',
          fields: ['item'],
        },
        link,
      ),
    ).toEqual({
      kind: 'related',
      title: 'Services',
      tab: 'Services',
      width: 6,
      table: 'ticketServices',
      via: 'ticket',
      fields: ['service', 'updatedAt'],
    });
  });

  it('leaves a block without a tab above the tabs', () => {
    expect(
      relinkedBlock(
        { kind: 'related', table: 'ticketItems', via: 'ticket', fields: [] },
        link,
      ).tab,
    ).toBeUndefined();
  });
});
