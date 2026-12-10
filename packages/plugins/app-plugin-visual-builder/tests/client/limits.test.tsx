import { renderWithApp } from '@nocobase/app-testing/client';
import { fireEvent, screen } from '@testing-library/react';
import { useState, type ReactElement } from 'react';
import { describe, expect, it } from 'vitest';

import { FieldControl } from '../../client/components/record-dialog.js';
import { limitsOf, sameLimits } from '../../client/lib/limits-draft.js';
import plugin from '../../client/plugin.js';
import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import type { FieldView } from '../../shared/tables.js';

const copies: FieldView = {
  name: 'copies',
  kind: 'integer',
  title: 'Copies',
  required: false,
  limits: { min: 1, max: 10 },
};

const summary: FieldView = {
  name: 'summary',
  kind: 'text',
  title: 'Summary',
  required: false,
  limits: { min: 5, max: 40 },
};

function Control(props: { readonly field: FieldView }): ReactElement {
  const [value, setValue] = useState<string | boolean>('');
  return (
    <FieldControl
      field={props.field}
      value={value}
      invalid={false}
      onChange={setValue}
    />
  );
}

describe('limits in forms', () => {
  it('lets the browser hold a number in range and says which end a value left breaks', async () => {
    await renderWithApp(
      <>
        <Control field={copies} />
        <Control field={summary} />
      </>,
      { plugins: [plugin()], namespace: VISUAL_BUILDER_PACKAGE },
    );
    const number = screen.getByLabelText('Copies') as HTMLInputElement;
    expect(number.min).toBe('1');
    expect(number.max).toBe('10');
    fireEvent.change(number, { target: { value: '12' } });
    expect(screen.queryByRole('alert')).toBeNull();
    fireEvent.blur(number);
    expect(screen.getByRole('alert').textContent).toBe('Must be 10 or less.');
    fireEvent.change(number, { target: { value: '3' } });
    expect(screen.queryByRole('alert')).toBeNull();

    const text = screen.getByLabelText('Summary') as HTMLInputElement;
    expect(text.maxLength).toBe(40);
    fireEvent.change(text, { target: { value: 'abc' } });
    fireEvent.blur(text);
    expect(screen.getByRole('alert').textContent).toBe(
      'At least 5 characters.',
    );
  });
});

describe('limitsOf', () => {
  it('reads a field dialog’s ends, and refuses ends that do not fit', () => {
    expect(
      limitsOf(copies, { min: '', max: '', minToday: false, maxToday: false }),
    ).toBeNull();
    expect(
      limitsOf(copies, { min: '2', max: '', minToday: false, maxToday: false }),
    ).toEqual({ min: 2 });
    expect(
      limitsOf(copies, {
        min: '9',
        max: '2',
        minToday: false,
        maxToday: false,
      }),
    ).toBeUndefined();
    expect(
      limitsOf(summary, {
        min: '1.5',
        max: '',
        minToday: false,
        maxToday: false,
      }),
    ).toBeUndefined();
    const day: FieldView = { ...copies, kind: 'date', limits: undefined };
    expect(
      limitsOf(day, {
        min: '2026-01-01',
        max: '',
        minToday: false,
        maxToday: true,
      }),
    ).toMatchObject({ min: '2026-01-01', max: 'today' });
    expect(sameLimits({ min: 1 }, { min: 1 })).toBe(true);
    expect(sameLimits({ min: 1 }, null)).toBe(false);
  });
});
