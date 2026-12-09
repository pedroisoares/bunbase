import { isEmailAddress } from './rules.js';

/**
 * The formats a text field may require of its values, checked by the records API, the CSV import and the forms:
 *
 * | Format    | A value                                                                                     |
 * | --------- | ------------------------------------------------------------------------------------------- |
 * | `email`   | one e-mail address                                                                          |
 * | `phone`   | a telephone number: 8 to 15 digits, with an optional leading `+`, spaces, dots, `-` and `()` |
 * | `url`     | a web address starting with `http://` or `https://`                                         |
 * | `cpf`     | a Brazilian CPF with valid check digits, with or without its dots and dash                  |
 * | `cnpj`    | a Brazilian CNPJ with valid check digits, numeric or alphanumeric, with or without its marks |
 * | `cpfCnpj` | a CPF or a CNPJ                                                                             |
 * | `cep`     | a Brazilian postal code, `00000-000` or `00000000`                                          |
 *
 * A format checks a value when it is written: records saved before the format was chosen keep their values until a
 * change writes the field again.
 */
export const TEXT_FORMATS = [
  'email',
  'phone',
  'url',
  'cpf',
  'cnpj',
  'cpfCnpj',
  'cep',
] as const;

export type TextFormat = (typeof TEXT_FORMATS)[number];

/** Whether `value` names a text format. */
export function isTextFormat(value: unknown): value is TextFormat {
  return (TEXT_FORMATS as readonly unknown[]).includes(value);
}

function isPhone(value: string): boolean {
  if (!/^\+?[\d\s().-]+$/.test(value)) return false;
  const digits = value.replace(/\D/g, '').length;
  return digits >= 8 && digits <= 15;
}

function isWebAddress(value: string): boolean {
  if (/\s/.test(value)) return false;
  try {
    const url = new URL(value);
    return (
      (url.protocol === 'http:' || url.protocol === 'https:') &&
      url.hostname !== ''
    );
  } catch {
    return false;
  }
}

/** A CPF's 11 digits, or undefined when `value` is not written as one. */
function cpfDigits(value: string): string | undefined {
  if (!/^\d{3}\.?\d{3}\.?\d{3}-?\d{2}$/.test(value)) return undefined;
  return value.replace(/\D/g, '');
}

function isCpf(value: string): boolean {
  const digits = cpfDigits(value);
  if (!digits || /^(\d)\1{10}$/.test(digits)) return false;
  const check = (length: number): number => {
    let sum = 0;
    for (let index = 0; index < length; index += 1)
      sum += Number(digits[index]) * (length + 1 - index);
    const rest = (sum * 10) % 11;
    return rest === 10 ? 0 : rest;
  };
  return check(9) === Number(digits[9]) && check(10) === Number(digits[10]);
}

/**
 * Whether `value` is a CNPJ. Since July 2026 the first 12 characters may be letters as well as digits; each counts as
 * its character code minus 48 (`0` is 0, `A` is 17), which keeps the check digits of the numeric CNPJs as they were.
 */
function isCnpj(value: string): boolean {
  const upper = value.toUpperCase();
  if (!/^[\dA-Z]{2}\.?[\dA-Z]{3}\.?[\dA-Z]{3}\/?[\dA-Z]{4}-?\d{2}$/.test(upper))
    return false;
  const chars = upper.replace(/[./-]/g, '');
  if (/^(.)\1{13}$/.test(chars)) return false;
  const check = (length: number): number => {
    let sum = 0;
    for (let index = 0; index < length; index += 1) {
      const weight = ((length - 1 - index) % 8) + 2;
      sum += (chars.charCodeAt(index) - 48) * weight;
    }
    const rest = sum % 11;
    return rest < 2 ? 0 : 11 - rest;
  };
  return check(12) === Number(chars[12]) && check(13) === Number(chars[13]);
}

/** Whether the text `value` is written in `format`. */
export function meetsFormat(format: TextFormat, value: string): boolean {
  switch (format) {
    case 'email':
      return isEmailAddress(value);
    case 'phone':
      return isPhone(value);
    case 'url':
      return isWebAddress(value);
    case 'cpf':
      return isCpf(value);
    case 'cnpj':
      return isCnpj(value);
    case 'cpfCnpj':
      return isCpf(value) || isCnpj(value);
    case 'cep':
      return /^\d{5}-?\d{3}$/.test(value);
  }
}

/** The English description of a value that is not written in `format`, as the records API answers it. */
export function formatProblem(format: TextFormat): string {
  switch (format) {
    case 'email':
      return 'Expected an e-mail address.';
    case 'phone':
      return 'Expected a telephone number of 8 to 15 digits.';
    case 'url':
      return 'Expected a web address starting with http:// or https://.';
    case 'cpf':
      return 'Expected a valid CPF.';
    case 'cnpj':
      return 'Expected a valid CNPJ.';
    case 'cpfCnpj':
      return 'Expected a valid CPF or CNPJ.';
    case 'cep':
      return 'Expected a CEP as 00000-000.';
  }
}
