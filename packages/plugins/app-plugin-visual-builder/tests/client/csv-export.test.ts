import { describe, expect, it } from 'vitest';

import { exportParams } from '../../client/lib/csv.js';

describe('the query of a CSV export', () => {
  it('carries the list’s conditions, search and order, the columns, the language and the time zone', () => {
    expect(
      exportParams(
        {
          conditions: [{ field: 'status', op: 'eq', value: 'Aberto' }],
          search: '  rede ',
          sort: { field: 'openedAt', direction: 'desc' },
        },
        ['summary', 'status'],
        'pt-BR',
        180,
      ),
    ).toEqual({
      filter: '[{"field":"status","op":"eq","value":"Aberto"}]',
      search: 'rede',
      sort: '-openedAt',
      fields: 'summary,status',
      language: 'pt-BR',
      timeZoneOffset: '180',
    });
    expect(exportParams({ search: ' ' }, [], 'en', -60)).toEqual({
      language: 'en',
      timeZoneOffset: '-60',
    });
  });
});
