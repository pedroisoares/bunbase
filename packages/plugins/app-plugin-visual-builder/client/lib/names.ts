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
    case 'RECORD_NOT_FOUND':
    case 'PAGE_EXISTS':
    case 'PAGE_NOT_FOUND':
    case 'RULE_EXISTS':
    case 'DOCUMENT_EXISTS':
    case 'DOCUMENT_NOT_FOUND':
    case 'RULE_NOT_FOUND':
    case 'TABLE_LINKED':
    case 'RECORD_LINKED':
    case 'TABLE_RECORDS_LINKED':
    case 'VALUES_NOT_UNIQUE':
    case 'LINK_TARGET_NOT_EXPORTED':
    case 'FILE_TOO_LARGE':
    case 'FILES_UNAVAILABLE':
    case 'TOO_MANY_FILES':
    case 'INVALID_FILE':
    case 'FILE_NOT_FOUND':
    case 'IMPORT_TOO_LARGE':
    case 'NOT_RECORD_OWNER':
    case 'FIELD_NOT_CHANGEABLE':
      return `errors.${reason}`;
    default:
      return 'errors.unknown';
  }
}

/** The fields a refused record names, as `fieldViolations` lists them (`values.borrower` is `borrower`). */
export function violatedFields(error: unknown): readonly string[] {
  if (!(error instanceof ApiClientError)) return [];
  const body = error.payload as {
    error?: { fieldViolations?: readonly { field?: unknown }[] };
  } | null;
  return (body?.error?.fieldViolations ?? []).flatMap(({ field }) =>
    typeof field === 'string' && field.startsWith('values.')
      ? [field.slice('values.'.length)]
      : [],
  );
}
