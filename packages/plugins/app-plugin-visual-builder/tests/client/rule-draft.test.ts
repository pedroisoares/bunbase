import { describe, expect, it } from 'vitest';

import {
  EMPTY_VALUE,
  actionDraftOf,
  actionOf,
  linkedTable,
  type ActionDraft,
} from '../../client/lib/action-draft.js';
import {
  draftOf,
  draftProblems,
  rulePatchOf,
} from '../../client/lib/rule-draft.js';
import type { RuleView } from '../../shared/rules.js';
import type { TableView } from '../../shared/tables.js';

const table = {
  name: 'loanRequests',
  fields: [
    { name: 'borrower', kind: 'text', title: 'Borrower', required: true },
    { name: 'urgent', kind: 'boolean', title: 'Urgent', required: false },
    { name: 'amount', kind: 'integer', title: 'Amount', required: false },
  ],
} as unknown as TableView;

const rule: RuleView = {
  name: 'urgentLoans',
  title: 'Urgent loans',
  table: 'loanRequests',
  event: 'created',
  condition: { field: 'urgent', equals: true },
  recipients: { roles: ['loans'], users: [] },
  message: { title: 'Urgent: {{borrower}}' },
  page: 'loanDesk',
  enabled: true,
  createdAt: '',
  updatedAt: '',
};

describe('rule drafts', () => {
  it('edits a saved rule and clears the condition and page it drops', () => {
    const draft = draftOf(rule, table);
    expect(draft).toMatchObject({ conditional: true, conditionInput: true });
    expect(rulePatchOf(draft, table)).toMatchObject({
      condition: { field: 'urgent', equals: true },
      page: 'loanDesk',
    });
    expect(
      rulePatchOf({ ...draft, conditional: false, page: '' }, table),
    ).toMatchObject({ condition: null, page: null });
  });

  it('names what is missing before a rule can be saved', () => {
    const draft = draftOf(rule, table);
    expect(draftProblems(draft, table)).toEqual([]);
    expect(
      draftProblems(
        {
          ...draft,
          title: ' ',
          conditionField: 'amount',
          conditionInput: '1,5',
          roles: [],
          messageTitle: '',
        },
        table,
      ),
    ).toEqual(['title', 'condition', 'recipients', 'message']);
    expect(draftProblems(draft, undefined)).toEqual(['table']);
  });
});

describe('update action drafts', () => {
  const tickets = {
    name: 'tickets',
    fields: [
      {
        name: 'status',
        kind: 'choice',
        title: 'Status',
        required: true,
        choices: ['Open', 'Closed'],
      },
      { name: 'note', kind: 'longText', title: 'Note', required: false },
    ],
  } as unknown as TableView;
  const closings = {
    name: 'closings',
    fields: [
      {
        name: 'ticket',
        kind: 'link',
        title: 'Ticket',
        required: true,
        target: 'tickets',
      },
      { name: 'reason', kind: 'text', title: 'Reason', required: true },
    ],
  } as unknown as TableView;
  const tableOf = (name: string) =>
    ({ tickets, closings })[name as 'tickets' | 'closings'];

  it('keeps the fields it does not name and needs one it changes', () => {
    const draft: ActionDraft = { type: 'update', via: 'ticket', values: {} };
    expect(actionOf(draft, tableOf, 'closings')).toBeUndefined();
    const action = actionOf(
      {
        ...draft,
        values: {
          status: { ...EMPTY_VALUE, input: 'Closed' },
          note: {
            ...EMPTY_VALUE,
            source: 'template',
            template: 'Closed: {{reason}}',
          },
        },
      },
      tableOf,
      'closings',
    );
    expect(action).toEqual({
      type: 'update',
      via: 'ticket',
      values: {
        status: { value: 'Closed' },
        note: { template: 'Closed: {{reason}}' },
      },
    });
    expect(actionDraftOf(action!, tableOf, 'closings')).toMatchObject({
      type: 'update',
      via: 'ticket',
      values: { status: { source: 'value', input: 'Closed' } },
    });
    expect(linkedTable(closings, 'ticket')).toBe('tickets');
    expect(linkedTable(closings, 'reason')).toBeUndefined();
  });
});
