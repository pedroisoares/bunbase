import { ApiClientError } from '@nocobase/app-client';

import { NAME_PATTERN } from '../../shared/tables.js';

/** A camel case name suggested from a title: «Data de devolução» is `dataDeDevolucao`. */
export function suggestName(title: string, maxLength = 40): string {
  const words = title
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^A-Za-z0-9]+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);
  const name = words
    .map((word, index) =>
      index === 0
        ? word.toLowerCase()
        : word.charAt(0).toUpperCase() + word.slice(1).toLowerCase(),
    )
    .join('')
    .replace(/^[0-9]+/, '');
  const trimmed = name.slice(0, maxLength);
  return NAME_PATTERN.test(trimmed) ? trimmed : '';
}

/** The translation key of the message for a failed request, by the reason the server gave. */
export function errorKey(error: unknown): string {
  const reason = error instanceof ApiClientError ? error.reason : undefined;
  switch (reason) {
    case 'TABLE_EXISTS':
    case 'FIELD_EXISTS':
    case 'CHOICES_REMOVED':
    case 'CONFIRMATION_REQUIRED':
    case 'INVALID_INPUT':
    case 'AUTHORIZATION_DENIED':
      return `errors.${reason}`;
    default:
      return 'errors.unknown';
  }
}
