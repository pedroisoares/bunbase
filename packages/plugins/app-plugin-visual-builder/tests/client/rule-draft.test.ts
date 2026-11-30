import { describe, expect, it } from 'vitest';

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
