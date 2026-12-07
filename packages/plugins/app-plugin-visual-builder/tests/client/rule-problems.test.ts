import { ApiClientError } from '@nocobase/app-client';
import { describe, expect, it } from 'vitest';

import {
  EMPTY_VALUE,
  type ActionDraft,
} from '../../client/lib/action-draft.js';
import { EMPTY_RULE, draftProblems } from '../../client/lib/rule-draft.js';
import {
  ruleViolations,
  templateProblems,
} from '../../client/lib/rule-problems.js';
import type { TableView } from '../../shared/tables.js';

// The repair desk of the service desk guide: a repair links to an equipment of a ticket.
const items = {
  name: 'equipamentosChamado',
  title: 'Equipamentos do chamado',
  fields: [
    { name: 'patrimonio', kind: 'text', title: 'Patrimônio (automático)' },
    {
      name: 'situacao',
      kind: 'choice',
      title: 'Situação (automático)',
      choices: ['ABERTO', 'REPARO'],
    },
    { name: 'termo', kind: 'attachment', title: 'Termo assinado' },
  ],
} as unknown as TableView;
const repairs = {
  name: 'reparos',
  title: 'Reparos',
  fields: [
    { name: 'patrimonio', kind: 'text', title: 'Patrimônio (automático)' },
    {
      name: 'equipamentoDoChamado',
      kind: 'link',
      title: 'Equipamento do chamado',
      target: 'equipamentosChamado',
    },
    {
      name: 'status',
      kind: 'choice',
      title: 'Status (automático)',
      choices: ['ABERTO'],
    },
  ],
} as unknown as TableView;
const tableOf = (name: string) =>
  ({ reparos: repairs, equipamentosChamado: items })[
    name as 'reparos' | 'equipamentosChamado'
  ];

const actions: ActionDraft[] = [
  { type: 'set', field: 'status', to: { ...EMPTY_VALUE, input: 'ABERTO' } },
  {
    type: 'set',
    field: 'patrimonio',
    to: { ...EMPTY_VALUE, source: 'template', template: '{{item.patrimonio}}' },
  },
  {
    type: 'update',
    via: 'equipamentoDoChamado',
    values: { situacao: { ...EMPTY_VALUE, input: 'REPARO' } },
  },
];

describe('placeholders a rule cannot fill', () => {
  it('names the placeholder, the table and what is missing', () => {
    expect(templateProblems('{{item.patrimonio}}', repairs, tableOf)).toEqual([
      {
        key: 'noLink',
        values: {
          placeholder: '{{item.patrimonio}}',
          table: 'Reparos',
          field: 'item',
        },
      },
    ]);
    expect(
      templateProblems(
        '{{equipamentoDoChamado.patrimonio}} {{equipamentoDoChamado.termo}} {{numero}}',
        repairs,
        tableOf,
      ).map(({ key, values }) => [key, values.field]),
    ).toEqual([
      ['noLinkedField', 'termo'],
      ['noField', 'numero'],
    ]);
    // A linked table that has not loaded yet is not judged.
    expect(
      templateProblems('{{equipamentoDoChamado.x}}', repairs, () => undefined),
    ).toEqual([]);
  });

  it('keeps a rule whose text names a missing field from being saved', () => {
    const draft = {
      ...EMPTY_RULE,
      title: 'Reparo iniciado',
      name: 'i1AoIniciar',
      table: 'reparos',
      notify: false,
      actions,
    };
    expect(draftProblems(draft, repairs, tableOf)).toEqual(['placeholders']);
    const fixed = actions.map((action, index) =>
      index === 1
        ? {
            ...action,
            to: {
              ...EMPTY_VALUE,
              source: 'template' as const,
              template: '{{equipamentoDoChamado.patrimonio}}',
            },
          }
        : action,
    ) as ActionDraft[];
    expect(
      draftProblems({ ...draft, actions: fixed }, repairs, tableOf),
    ).toEqual([]);
  });
});

describe('a refused rule', () => {
  it('says which action and field the server refused', () => {
    const error = new ApiClientError('Refused', {
      status: 400,
      reason: 'INVALID_INPUT',
      method: 'POST',
      url: '/api/visualBuilder/rules',
      payload: {
        error: {
          reason: 'INVALID_INPUT',
          fieldViolations: [
            { field: 'actions.1.to', description: 'No field.' },
            {
              field: 'actions.2.values.situacao',
              description: 'Not a choice.',
            },
            { field: 'recipients', description: 'Nobody.' },
            { field: 'somethingElse', description: 'Odd.' },
          ],
        },
      },
    });
    expect(
      ruleViolations(error, actions, repairs, tableOf).map(
        ({ path: _path, ...violation }) => violation,
      ),
    ).toEqual([
      {
        where: {
          key: 'rules.where.actionField',
          values: {
            number: 2,
            kind: 'ruleActions.set',
            field: 'Patrimônio (automático)',
          },
        },
        description: 'No field.',
      },
      {
        where: {
          key: 'rules.where.actionField',
          values: {
            number: 3,
            kind: 'ruleActions.update',
            field: 'Situação (automático)',
          },
        },
        description: 'Not a choice.',
      },
      { where: { key: 'rules.where.recipients' }, description: 'Nobody.' },
      {
        where: { key: 'rules.where.other', values: { path: 'somethingElse' } },
        description: 'Odd.',
      },
    ]);
    expect(ruleViolations(new Error('x'), actions, repairs, tableOf)).toEqual(
      [],
    );
  });
});
