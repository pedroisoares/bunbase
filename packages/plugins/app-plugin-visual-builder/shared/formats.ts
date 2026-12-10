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

/** Fills the characters of `chars` into `pattern`, where each `#` takes the next one, stopping when they run out. */
function fill(pattern: string, chars: string): string {
  let out = '';
  let next = 0;
  for (const mark of pattern) {
    if (next >= chars.length) break;
    if (mark === '#') {
      out += chars[next];
      next += 1;
    } else out += mark;
  }
  return out;
}

const CPF_PATTERN = '###.###.###-##';
const CNPJ_PATTERN = '##.###.###/####-##';
const CEP_PATTERN = '#####-###';

/** The characters a CNPJ is written with, upper case: letters and digits in its first 12, digits in its check digits. */
function cnpjChars(value: string): string {
  const chars = value.toUpperCase().replace(/[^\dA-Z]/g, '');
  let out = '';
  for (const char of chars) {
    if (out.length >= 14) break;
    if (out.length >= 12 && !/\d/.test(char)) continue;
    out += char;
  }
  return out;
}

/**
 * Whether `digits` are a Brazilian number with its area code: two digits from 1 to 9, then a mobile of 9 digits that
 * starts with 9 or a landline of 8 that starts with 2 to 5. Other numbers, such as foreign ones, are kept as written.
 */
function isBrazilianNumber(digits: string): boolean {
  return /^[1-9]{2}(9\d{8}|[2-5]\d{7})$/.test(digits);
}

/** A Brazilian telephone's digits with its marks: `(00) 0000-0000` or `(00) 00000-0000`, as many digits as there are. */
function brazilianPhone(digits: string): string {
  return fill(
    digits.length > 10 ? '(##) #####-####' : '(##) ####-####',
    digits,
  );
}

/**
 * The text a person types into a field of `format`, with the format's dots, dashes and brackets put in as they type
 * (an input mask): a CPF as `000.000.000-00`, a CNPJ as `00.000.000/0000-00` (letters allowed and upper-cased in its
 * first 12 characters), a CPF or CNPJ as a CPF up to 11 digits and as a CNPJ past them or once it holds a letter, a
 * CEP as `00000-000`. Characters that cannot belong to the format are dropped, and the extra ones past its length too.
 * A mark is put in only before the character that follows it, so deleting the last character never leaves one behind.
 * Other formats leave the text as it is: a telephone may be local, national or international, so it takes its marks
 * only once it is complete (`canonicalFormat`).
 */
export function maskAsTyped(format: TextFormat, value: string): string {
  switch (format) {
    case 'cpf':
      return fill(CPF_PATTERN, value.replace(/\D/g, '').slice(0, 11));
    case 'cnpj':
      return fill(CNPJ_PATTERN, cnpjChars(value));
    case 'cpfCnpj': {
      const chars = cnpjChars(value);
      return chars.length <= 11 && /^\d*$/.test(chars)
        ? fill(CPF_PATTERN, chars)
        : fill(CNPJ_PATTERN, chars);
    }
    case 'cep':
      return fill(CEP_PATTERN, value.replace(/\D/g, '').slice(0, 8));
    default:
      return value;
  }
}

/**
 * The one way a value of `format` is stored, so that the same CPF, CNPJ, CEP, telephone or e-mail address written
 * with or without its marks, or in another case, is the same value to a unique field, a search and a rule:
 *
 * | Format    | Stored as                                                                       |
 * | --------- | ------------------------------------------------------------------------------- |
 * | `cpf`     | `000.000.000-00`                                                                |
 * | `cnpj`    | `00.000.000/0000-00`, letters upper case                                        |
 * | `cpfCnpj` | as a CPF or as a CNPJ, whichever it is                                          |
 * | `cep`     | `00000-000`                                                                     |
 * | `phone`   | a Brazilian number with its area code and without `+` as `(00) 0000-0000` or `(00) 00000-0000`; others as written |
 * | `email`   | lower case                                                                      |
 * | `url`     | as written                                                                      |
 *
 * Only a value that `meetsFormat` is changed, after trimming; any other value is answered as it came, for the checks
 * to refuse.
 */
export function canonicalFormat(format: TextFormat, value: string): string {
  const text = value.trim();
  if (!meetsFormat(format, text)) return value;
  switch (format) {
    case 'cpf':
    case 'cnpj':
    case 'cep':
      return maskAsTyped(format, text);
    case 'cpfCnpj':
      return isCpf(text) ? maskAsTyped('cpf', text) : maskAsTyped('cnpj', text);
    case 'phone': {
      const digits = text.replace(/\D/g, '');
      return !text.startsWith('+') && isBrazilianNumber(digits)
        ? brazilianPhone(digits)
        : text;
    }
    case 'email':
      return text.toLowerCase();
    case 'url':
      return text;
  }
}

/** The formats `maskAsTyped` puts marks into as a person types. */
export const MASKED_FORMATS: readonly TextFormat[] = [
  'cpf',
  'cnpj',
  'cpfCnpj',
  'cep',
];
