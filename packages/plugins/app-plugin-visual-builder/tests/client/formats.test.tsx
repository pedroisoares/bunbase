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

const cpf: FieldView = {
  name: 'cpf',
  kind: 'text',
  title: 'CPF',
  required: false,
  format: 'cpf',
};

const phone: FieldView = {
  name: 'phone',
  kind: 'text',
  title: 'Telefone',
  required: false,
  format: 'phone',
};

function Control(props: { readonly field?: FieldView }): ReactElement {
  const [value, setValue] = useState<string | boolean>('');
  return (
    <FieldControl
      field={props.field ?? email}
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

it('puts in a CPF’s dots and dash as it is typed, and writes a telephone the way it is stored once left', async () => {
  await renderWithApp(
    <>
      <Control field={cpf} />
      <Control field={phone} />
    </>,
    { plugins: [plugin()], namespace: VISUAL_BUILDER_PACKAGE },
  );
  const cpfInput = screen.getByLabelText('CPF') as HTMLInputElement;
  expect(cpfInput.placeholder).toBe('000.000.000-00');
  fireEvent.change(cpfInput, { target: { value: '5299822' } });
  expect(cpfInput.value).toBe('529.982.2');
  fireEvent.change(cpfInput, { target: { value: '529.982.24725x9' } });
  expect(cpfInput.value).toBe('529.982.247-25');

  const phoneInput = screen.getByLabelText('Telefone') as HTMLInputElement;
  fireEvent.change(phoneInput, { target: { value: '61999998888' } });
  expect(phoneInput.value).toBe('61999998888');
  fireEvent.blur(phoneInput);
  expect(phoneInput.value).toBe('(61) 99999-8888');
  expect(screen.queryByRole('alert')).toBeNull();
});
