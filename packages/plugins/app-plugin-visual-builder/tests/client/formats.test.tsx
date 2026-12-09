import { renderWithApp } from '@nocobase/app-testing/client';
import { fireEvent, screen } from '@testing-library/react';
import { useState, type ReactElement } from 'react';
import { expect, it } from 'vitest';

import plugin from '../../client/plugin.js';
import { FieldControl } from '../../client/components/record-dialog.js';
import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import type { FieldView } from '../../shared/tables.js';

const email: FieldView = {
  name: 'email',
  kind: 'text',
  title: 'E-mail',
  required: false,
  format: 'email',
};

function Control(): ReactElement {
  const [value, setValue] = useState<string | boolean>('');
  return (
    <FieldControl
      field={email}
      value={value}
      invalid={false}
      onChange={setValue}
    />
  );
}

it('offers the keyboard of a field’s format and says when a value left does not fit it', async () => {
  await renderWithApp(<Control />, {
    plugins: [plugin()],
    namespace: VISUAL_BUILDER_PACKAGE,
  });
  const input = screen.getByLabelText('E-mail');
  expect(input.getAttribute('type')).toBe('email');

  fireEvent.change(input, { target: { value: 'ana@empresa' } });
  expect(screen.queryByRole('alert')).toBeNull();
  fireEvent.blur(input);
  expect(screen.getByRole('alert').textContent).toBe(
    'Not a valid e-mail address.',
  );

  fireEvent.change(input, { target: { value: ' ana@empresa.com ' } });
  expect(screen.queryByRole('alert')).toBeNull();
});
