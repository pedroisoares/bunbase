import {
  answerApi,
  renderWithApp,
  type ApiCall,
} from '@nocobase/app-testing/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';

import {
  calendarQuery,
  dayOf,
  monthDays,
  shiftMonth,
  valueOnDay,
} from '../../client/lib/calendar.js';
import { newBlock } from '../../client/lib/page-draft.js';
import OpenPage from '../../client/pages/open-page.js';
import plugin from '../../client/plugin.js';
import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import type { BuilderRecord, DataTableView } from '../../shared/data.js';
import { localDay } from '../../shared/list-format.js';
import type { OpenPageView } from '../../shared/pages.js';

const table: DataTableView = {
  name: 'tasks',
  collection: 'bbTasks',
  tableName: 'bb_tasks',
  title: 'Tasks',
  permissions: { create: true, update: true, delete: true },
  fields: [
    { name: 'id', kind: 'system', title: 'ID', required: true },
    { name: 'summary', kind: 'text', title: 'Summary', required: true },
    { name: 'due', kind: 'date', title: 'Due', required: false },
    { name: 'createdAt', kind: 'system', title: 'Created', required: false },
    { name: 'updatedAt', kind: 'system', title: 'Updated', required: false },
  ],
};

describe('calendar days', () => {
  it('shows whole weeks from Sunday around the month', () => {
    const days = monthDays({ year: 2026, month: 11 });
    expect(days).toHaveLength(35);
    expect(days[0]).toBe('2026-11-29');
    expect(days[34]).toBe('2027-01-02');
    expect(monthDays({ year: 2027, month: 1 })[0]).toBe('2027-01-31');
    expect(shiftMonth({ year: 2026, month: 11 }, 1)).toEqual({
      year: 2027,
      month: 0,
    });
  });

  it('lists the records of the days shown, by date', () => {
    expect(
      calendarQuery(
        { name: 'due', kind: 'date' },
        ['2026-11-29', '2027-01-02'],
        [{ field: 'summary', op: 'notEmpty' }],
      ),
    ).toEqual({
      conditions: [
        { field: 'summary', op: 'notEmpty' },
        { field: 'due', op: 'gte', value: '2026-11-29' },
        { field: 'due', op: 'lte', value: '2027-01-02' },
      ],
      sort: { field: 'due', direction: 'asc' },
    });
    // An instant is listed from midnight of the first day to midnight after the last, where the viewer is.
    expect(
      calendarQuery({ name: 'at', kind: 'datetime' }, ['2026-12-01'], [])
        .conditions,
    ).toEqual([
      {
        field: 'at',
        op: 'gte',
        value: new Date(2026, 11, 1).toISOString(),
      },
      { field: 'at', op: 'lt', value: new Date(2026, 11, 2).toISOString() },
    ]);
  });

  it('moves a date to a day, and an instant to the same time on that day', () => {
    expect(valueOnDay({ kind: 'date' }, '2026-12-24')).toBe('2026-12-24');
    const at = new Date(2026, 11, 3, 14, 30).toISOString();
    expect(dayOf({ kind: 'datetime' }, at)).toBe('2026-12-03');
    expect(valueOnDay({ kind: 'datetime' }, '2026-12-24', at)).toBe(
      new Date(2026, 11, 24, 14, 30).toISOString(),
    );
    expect(valueOnDay({ kind: 'datetime' }, '2026-12-24')).toBe(
      new Date(2026, 11, 24, 9, 0).toISOString(),
    );
    expect(dayOf({ kind: 'date' }, null)).toBeUndefined();
  });

  it('starts a new calendar block on the first date field', () => {
    expect(newBlock('calendar', table)).toEqual({
      kind: 'calendar',
      dateField: 'due',
      fields: ['summary'],
    });
  });
});

describe('a calendar block', () => {
  it('places each record on its day, moves it to another day, and adds one on a day', async () => {
    const today = localDay(new Date());
    const now = new Date();
    const days = monthDays({ year: now.getFullYear(), month: now.getMonth() });
    const other = days[0] === today ? (days[1] ?? '') : (days[0] ?? '');
    const records = [
      {
        id: 1,
        summary: 'Pay the rent',
        due: today,
        createdAt: '2026-12-01T10:00:00.000Z',
        updatedAt: '2026-12-01T10:00:00.000Z',
      } as BuilderRecord,
    ];
    const view: OpenPageView = {
      page: {
        name: 'agenda',
        title: 'Agenda',
        table: 'tasks',
        blocks: [
          {
            kind: 'calendar',
            title: 'Agenda',
            dateField: 'due',
            fields: ['summary'],
          },
        ],
        createdAt: '2026-12-01T10:00:00.000Z',
        updatedAt: '2026-12-01T10:00:00.000Z',
      },
      table,
      related: [],
    };
    const calls: ApiCall[] = [];
    await renderWithApp(
      <QueryClientProvider client={new QueryClient()}>
        <Routes>
          <Route path='/pages/:page' element={<OpenPage />} />
        </Routes>
      </QueryClientProvider>,
      {
        plugins: [plugin()],
        namespace: VISUAL_BUILDER_PACKAGE,
        route: '/pages/agenda',
        fetch: answerApi((call) => {
          calls.push(call);
          if (call.path === 'visualBuilder/me')
            return Response.json(
              { error: { reason: 'AUTHORIZATION_DENIED', message: 'No.' } },
              { status: 403 },
            );
          if (call.path === 'visualBuilder/pageViews/agenda')
            return { data: view };
          if (call.path === 'visualBuilder/data/tasks/templates')
            return { data: [], meta: { total: 0 } };
          if (call.path === 'visualBuilder/data/tasks/records')
            return {
              data: records,
              meta: { page: 1, pageSize: 100, total: 1 },
            };
          if (
            call.path === 'visualBuilder/data/tasks/records/1' &&
            call.method === 'PATCH'
          )
            return { data: { ...records[0], due: other } };
          throw new Error(`Unexpected ${call.method} ${call.path}`);
        }),
      },
    );

    const cell = await screen.findByRole('gridcell', { name: today });
    const entry = await within(cell).findByText('Pay the rent');
    const listed = calls.find(
      (call) => call.path === 'visualBuilder/data/tasks/records',
    );
    expect(listed?.query).toMatchObject({
      pageSize: '100',
      sort: 'due',
      filter: JSON.stringify([
        { field: 'due', op: 'gte', value: days[0] },
        { field: 'due', op: 'lte', value: days[days.length - 1] },
      ]),
    });

    const target = screen.getByRole('gridcell', { name: other });
    const dataTransfer = { setData: () => undefined, dropEffect: '' };
    fireEvent.dragStart(entry.closest('li') ?? entry, { dataTransfer });
    fireEvent.dragOver(target, { dataTransfer });
    fireEvent.drop(target, { dataTransfer });
    await waitFor(() =>
      expect(calls.find((call) => call.method === 'PATCH')?.json).toEqual({
        values: { due: other },
      }),
    );

    fireEvent.click(
      within(target).getByRole('button', { name: `Add a record on ${other}` }),
    );
    expect(
      ((await screen.findByLabelText('Due')) as HTMLInputElement).value,
    ).toBe(other);
  });
});
