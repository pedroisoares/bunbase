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
  return reasonKey(error instanceof ApiClientError ? error.reason : undefined);
}

/** The translation key of the message for an error's `reason`, or of the generic message for one the page does not know. */
export function reasonKey(reason: string | undefined): string {
  switch (reason) {
    case 'TABLE_EXISTS':
    case 'FIELD_EXISTS':
    case 'FIELD_RENAME_DISABLED':
    case 'UNRESTRICTED_REQUIRED':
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
    case 'WEBHOOK_EXISTS':
    case 'WEBHOOK_NOT_FOUND':
    case 'FORM_EXISTS':
    case 'FORM_NOT_FOUND':
    case 'CHALLENGE_FAILED':
    case 'TOO_MANY_SUBMISSIONS':
    case 'SUBMISSION_TOO_LARGE':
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
    case 'NOT_IN_TRASH':
    case 'TRASH_NOT_ALLOWED':
    case 'EXPORT_TOO_LARGE':
    case 'NOT_RECORD_OWNER':
    case 'FIELD_NOT_CHANGEABLE':
    case 'FIELD_IN_FORMULA':
    case 'TEMPLATE_EXISTS':
    case 'TEMPLATE_NOT_FOUND':
    case 'BATCH_UNIQUE_FIELD':
      return `errors.${reason}`;
    default:
      return 'errors.unknown';
  }
}

/** A line that says more about a failed request: a translation key and its values. */
export interface ErrorDetail {
  readonly key: string;
  readonly values?: Readonly<Record<string, string | number>>;
}

/** The translation keys of the parts of a field's settings a refused change names, by `fieldViolations[].field`. */
const VIOLATION_KEYS: Readonly<Record<string, string>> = {
  requiredWhen: 'errors.violations.requiredWhen',
  'requiredWhen.field': 'errors.violations.requiredWhenField',
  'requiredWhen.equals': 'errors.violations.requiredWhenEquals',
  transitions: 'errors.violations.transitions',
  choices: 'errors.violations.choices',
  indexed: 'errors.violations.indexed',
  format: 'errors.violations.format',
  limits: 'errors.violations.limits',
  defaultValue: 'errors.violations.defaultValue',
  sequence: 'errors.violations.sequence',
  formula: 'errors.violations.formula',
  url: 'errors.violations.url',
};

/**
 * What else a failed request tells: which settings a refused change got wrong, or, for a failure the page has no
 * message for, the HTTP status and the request id an administrator finds the cause under in the server's log.
 */
export function errorDetails(error: unknown): readonly ErrorDetail[] {
  if (!error) return [];
  if (!(error instanceof ApiClientError)) return [{ key: 'errors.noResponse' }];
  if (errorKey(error) !== 'errors.unknown') {
    const body = error.payload as {
      error?: { fieldViolations?: readonly { field?: unknown }[] };
    } | null;
    const keys = (body?.error?.fieldViolations ?? []).flatMap(({ field }) =>
      typeof field === 'string' && VIOLATION_KEYS[field]
        ? [VIOLATION_KEYS[field]]
        : [],
    );
    return [...new Set(keys)].map((key) => ({ key }));
  }
  return [
    { key: 'errors.server', values: { status: error.status } },
    ...(error.requestId
      ? [{ key: 'errors.requestId', values: { requestId: error.requestId } }]
      : []),
  ];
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
