/**
 * Public forms: a form anyone may fill in without signing in, that adds a record to a builder table, such as a
 * support request or a sign-up. A public form opens at `/forms/{name}` and offers only the fields it names, of the
 * kinds a stranger can fill in without seeing other records: no link or user field, no file, no restricted field, and
 * no field the builder writes. It answers only its own message, never the record.
 *
 * Two guards keep it from being flooded. A proof of work stands in for a captcha without sending the visitor to anyone
 * else: the server hands out a challenge it signs, and the browser finds a number whose hash with the challenge starts
 * with enough zero bits, which takes it about a second and takes a script sending thousands of submissions as many
 * seconds; each challenge is accepted once and only for a while. And the submissions are counted: at most so many an
 * hour from one address, and so many a day in all.
 */
import { NAME_PATTERN, writtenByBuilder, type FieldView } from './tables.js';

/** The collections the forms and their submissions are kept in. */
export const PUBLIC_FORMS_COLLECTION = 'visualBuilderPublicForms';
export const FORM_SUBMISSIONS_COLLECTION = 'visualBuilderFormSubmissions';

/** Where the application shows a public form: `/forms/{name}`. */
export const PUBLIC_FORMS_PATH = '/forms';

/** The longest form name, description and message after a submission. */
export const MAX_FORM_NAME_LENGTH = 40;
export const MAX_FORM_DESCRIPTION_LENGTH = 2000;
export const MAX_FORM_MESSAGE_LENGTH = 500;

/** The largest submission body, in bytes. */
export const MAX_SUBMISSION_BYTES: number = 64 * 1024;

/** The most public forms one table has. */
export const MAX_TABLE_FORMS = 10;

/** The submissions one address may send to a form in an hour, unless the form says otherwise, and the most it may. */
export const DEFAULT_HOURLY_LIMIT = 5;
export const MAX_HOURLY_LIMIT = 100;

/** The submissions a form takes in a day from everyone, unless it says otherwise, and the most it may. */
export const DEFAULT_DAILY_LIMIT = 200;
export const MAX_DAILY_LIMIT = 10_000;

/** How many leading zero bits a challenge's answer needs: about 130,000 hashes, a second or so in a browser. */
export const CHALLENGE_DIFFICULTY = 17;

/** How long a challenge may be answered, in milliseconds. */
export const CHALLENGE_LIFETIME: number = 10 * 60 * 1000;

/** The field kinds a public form offers: those a visitor fills in without seeing any other record. */
export const PUBLIC_FIELD_KINDS = [
  'text',
  'longText',
  'integer',
  'decimal',
  'boolean',
  'date',
  'datetime',
  'choice',
] as const;

export interface PublicFormInput {
  /** The form's name, in camel case, which its address uses and which does not change. */
  readonly name: string;
  readonly title: string;
  readonly description?: string;
  /** The builder table it adds records to. */
  readonly table: string;
  /** The fields it offers, in order. */
  readonly fields: readonly string[];
  /** What the visitor reads once the form is sent; without it, a plain thanks. */
  readonly message?: string;
  /** Whether the form takes submissions; a form switched off answers that it is closed. */
  readonly enabled: boolean;
  /** The submissions one address may send in an hour. */
  readonly hourlyLimit?: number;
  /** The submissions the form takes in a day from everyone. */
  readonly dailyLimit?: number;
}

export type PublicFormPatch = Partial<Omit<PublicFormInput, 'name' | 'table'>>;

export interface PublicFormView extends PublicFormInput {
  readonly hourlyLimit: number;
  readonly dailyLimit: number;
  /** How many submissions it took in the last day. */
  readonly submissions: number;
  readonly createdAt: string;
  readonly updatedAt: string;
}

/** A challenge the server signed, which a submission answers with `nonce`. */
export interface FormChallenge {
  readonly salt: string;
  readonly difficulty: number;
  /** When it stops being accepted, in milliseconds since 1970. */
  readonly expires: number;
  readonly signature: string;
}

/** A public form as a visitor sees it: its fields and a fresh challenge, nothing of the table's records. */
export interface OpenPublicForm {
  readonly name: string;
  readonly title: string;
  readonly description?: string;
  readonly fields: readonly FieldView[];
  readonly challenge: FormChallenge;
}

/** What a visitor sends. `website` is a field people do not see; a robot that fills it in is refused. */
export interface FormSubmission {
  readonly values: Readonly<Record<string, string | number | boolean | null>>;
  readonly challenge: FormChallenge;
  readonly nonce: string;
  readonly website?: string;
}

/** Whether `name` can name a public form: camel case, like a table. */
export function isFormName(name: string): boolean {
  return NAME_PATTERN.test(name) && name.length <= MAX_FORM_NAME_LENGTH;
}

/** The fields of a table a public form may offer. */
export function publicFormFields(fields: readonly FieldView[]): FieldView[] {
  return fields.filter(
    (field) =>
      (PUBLIC_FIELD_KINDS as readonly string[]).includes(field.kind) &&
      !field.restricted &&
      !writtenByBuilder(field),
  );
}

/** How many zero bits `bytes` starts with. */
export function leadingZeroBits(bytes: Uint8Array): number {
  let bits = 0;
  for (const byte of bytes) {
    if (byte === 0) {
      bits += 8;
      continue;
    }
    return bits + Math.clz32(byte) - 24;
  }
  return bits;
}

/** The SHA-256 of a challenge's salt followed by `nonce`. */
export async function challengeHash(
  salt: string,
  nonce: string,
): Promise<Uint8Array> {
  return new Uint8Array(
    await crypto.subtle.digest(
      'SHA-256',
      new TextEncoder().encode(`${salt}:${nonce}`),
    ),
  );
}

/** Whether `nonce` answers the challenge: its hash with the salt starts with `difficulty` zero bits. */
export async function answers(
  challenge: Pick<FormChallenge, 'salt' | 'difficulty'>,
  nonce: string,
): Promise<boolean> {
  return (
    leadingZeroBits(await challengeHash(challenge.salt, nonce)) >=
    challenge.difficulty
  );
}

/** Finds the answer to a challenge, the first number that answers it, trying at most `limit`. */
export async function solveChallenge(
  challenge: Pick<FormChallenge, 'salt' | 'difficulty'>,
  limit: number = 2 ** 26,
): Promise<string | undefined> {
  for (let nonce = 0; nonce < limit; nonce += 1)
    if (await answers(challenge, String(nonce))) return String(nonce);
  return undefined;
}
