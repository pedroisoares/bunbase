import path from 'node:path';

import { ApiError } from '@nocobase/app-server/router';
import { createDatabaseTest } from '@nocobase/app-testing/server';
import { describe, expect, it } from 'vitest';

import { VisualBuilderImport } from '../../server/tables/import.js';
import { VisualBuilderRecords } from '../../server/tables/records.js';
import { VisualBuilderTables } from '../../server/tables/service.js';
import { meetsFormat } from '../../shared/formats.js';

describe('meetsFormat', () => {
  it('reads e-mail addresses, telephones and web addresses', () => {
    expect(meetsFormat('email', 'ana@empresa.gov.br')).toBe(true);
    expect(meetsFormat('email', 'ana@empresa')).toBe(false);
    expect(meetsFormat('phone', '+55 (61) 3333-4444')).toBe(true);
    expect(meetsFormat('phone', '61 99999.8888')).toBe(true);
    expect(meetsFormat('phone', '1234')).toBe(false);
    expect(meetsFormat('phone', 'ramal 12345678')).toBe(false);
    expect(meetsFormat('url', 'https://intranet.local/chamados?id=1')).toBe(
      true,
    );
    expect(meetsFormat('url', 'javascript:alert(1)')).toBe(false);
    expect(meetsFormat('url', 'ftp://arquivos.local')).toBe(false);
    expect(meetsFormat('url', 'intranet.local')).toBe(false);
  });

  it('checks the digits of a CPF and a CNPJ, numeric or alphanumeric', () => {
    expect(meetsFormat('cpf', '529.982.247-25')).toBe(true);
    expect(meetsFormat('cpf', '52998224725')).toBe(true);
    expect(meetsFormat('cpf', '529.982.247-24')).toBe(false);
    expect(meetsFormat('cpf', '111.111.111-11')).toBe(false);
    expect(meetsFormat('cnpj', '11.222.333/0001-81')).toBe(true);
    expect(meetsFormat('cnpj', '11222333000181')).toBe(true);
    expect(meetsFormat('cnpj', '11.222.333/0001-82')).toBe(false);
    expect(meetsFormat('cnpj', '00.000.000/0000-00')).toBe(false);
    // The example of the Receita Federal for the alphanumeric CNPJ.
    expect(meetsFormat('cnpj', '12.ABC.345/01DE-35')).toBe(true);
    expect(meetsFormat('cnpj', '12abc34501de35')).toBe(true);
    expect(meetsFormat('cnpj', '12.ABC.345/01DE-36')).toBe(false);
    expect(meetsFormat('cpfCnpj', '529.982.247-25')).toBe(true);
    expect(meetsFormat('cpfCnpj', '11.222.333/0001-81')).toBe(true);
    expect(meetsFormat('cpfCnpj', '123')).toBe(false);
    expect(meetsFormat('cep', '70040-010')).toBe(true);
    expect(meetsFormat('cep', '70040010')).toBe(true);
    expect(meetsFormat('cep', '7004-010')).toBe(false);
  });
});

const test = createDatabaseTest({
  migrations: [
    {
      packageName: '@nocobase/app-plugin-visual-builder',
      directory: path.resolve(import.meta.dirname, '../../database/migrations'),
    },
  ],
});

/** Every failure reason, then each field it names. */
async function failure(promise: Promise<unknown>): Promise<string[]> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof ApiError)
      return [
        error.reason,
        ...(error.fieldViolations ?? []).map(({ field }) => field),
      ];
    throw error;
  }
  return [];
}

test('a text field refuses values written outside its format, on save and on import', async ({
  connection,
}) => {
  const tables = new VisualBuilderTables(() => connection);
  const records = new VisualBuilderRecords(tables, () => connection);
  const importer = new VisualBuilderImport(tables, () => connection);
  await tables.apply({
    type: 'createTable',
    name: 'requesters',
    title: 'Solicitantes',
    fields: [
      { name: 'name', kind: 'text', title: 'Nome', required: true },
      { name: 'email', kind: 'text', title: 'E-mail' },
      { name: 'note', kind: 'longText', title: 'Observação' },
    ],
  });
  const old = await records.create('requesters', {
    name: 'Ana',
    email: 'sem e-mail',
  });

  expect(
    await failure(
      tables.updateField('requesters', 'note', { format: 'email' }),
    ),
  ).toEqual(['INVALID_INPUT', 'format']);
  const table = await tables.updateField('requesters', 'email', {
    format: 'email',
  });
  expect(table.fields.find(({ name }) => name === 'email')).toMatchObject({
    format: 'email',
  });

  expect(
    await failure(
      records.create('requesters', { name: 'Bia', email: 'bia@empresa' }),
    ),
  ).toEqual(['INVALID_INPUT', 'values.email']);
  await records.create('requesters', { name: 'Bia', email: 'bia@empresa.com' });
  await records.create('requesters', { name: 'Caio' });

  // A record saved before keeps its value until the field is written again.
  await records.update('requesters', old.id, { name: 'Ana Souza' });
  expect(
    await failure(
      records.update('requesters', old.id, { email: 'ainda sem e-mail' }),
    ),
  ).toEqual(['INVALID_INPUT', 'values.email']);

  const result = await importer.run('requesters', {
    csv: 'Nome;E-mail\nDani;dani@empresa.com\nEdu;edu arroba empresa',
    dryRun: true,
  });
  expect(result.problems).toEqual([
    { row: 3, field: 'email', code: 'format', value: 'edu arroba empresa' },
  ]);

  // Choosing no format accepts any text again.
  const cleared = await tables.updateField('requesters', 'email', {
    format: null,
  });
  expect(
    cleared.fields.find(({ name }) => name === 'email')?.format,
  ).toBeUndefined();
  await records.update('requesters', old.id, { email: 'ainda sem e-mail' });
});
