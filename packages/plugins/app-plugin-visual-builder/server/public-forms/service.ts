/**
 * The builder's public forms, stored in `visualBuilderPublicForms`, and what they were sent, in
 * `visualBuilderFormSubmissions`. A form is checked against its table when it is saved, and again when it is sent,
 * since the table may have changed: it offers only fields a stranger may fill in, and every field the table requires.
 *
 * A submission is accepted only with the answer to a challenge the form signed, once, before it expires, and while the
 * sender's address and the form are under their limits. Every accepted challenge is kept for a day, whether or not
 * the record could be added, so a refused submission still counts and the same answer is never accepted twice.
 */
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

import { ApiError } from '@nocobase/app-server/router';
import type { DatabaseConnection, FilterBuilder } from '@nocobase/db';

import { VISUAL_BUILDER_NAMESPACE } from '../../shared/access.js';
import type { BuilderRecord } from '../../shared/data.js';
import {
  CHALLENGE_DIFFICULTY,
  CHALLENGE_LIFETIME,
  DEFAULT_DAILY_LIMIT,
  DEFAULT_HOURLY_LIMIT,
  FORM_SUBMISSIONS_COLLECTION,
  MAX_TABLE_FORMS,
  PUBLIC_FORMS_COLLECTION,
  answers,
  publicFormFields,
  type FormChallenge,
  type FormSubmission,
  type OpenPublicForm,
  type PublicFormInput,
  type PublicFormPatch,
  type PublicFormView,
} from '../../shared/public-forms.js';
import type { TableView } from '../../shared/tables.js';
import type { Violation, VisualBuilderRecords } from '../tables/records.js';
import type { VisualBuilderTables } from '../tables/service.js';

const domain = VISUAL_BUILDER_NAMESPACE;
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

function formNotFound(name: string): ApiError {
  return new ApiError({
    status: 'NOT_FOUND',
    reason: 'FORM_NOT_FOUND',
    domain,
    message: `The builder has no public form "${name}".`,
  });
}

function invalidForm(violations: readonly Violation[]): ApiError {
  return new ApiError({
    status: 'INVALID_ARGUMENT',
    reason: 'INVALID_INPUT',
    domain,
    message: 'The form does not fit its table.',
    fieldViolations: violations.map(({ field, description }) => ({
      field,
      description,
    })),
  });
}

/** One answer for every way a submission's proof is wrong, so a robot learns nothing from which. */
function challengeFailed(): ApiError {
  return new ApiError({
    status: 'INVALID_ARGUMENT',
    reason: 'CHALLENGE_FAILED',
    domain,
    message: 'The form could not be verified. Load it again and send it.',
  });
}

function tooMany(message: string): ApiError {
  return new ApiError({
    status: 'RESOURCE_EXHAUSTED',
    reason: 'TOO_MANY_SUBMISSIONS',
    domain,
    message,
  });
}

function instant(value: unknown): string {
  return value instanceof Date
    ? value.toISOString()
    : new Date(String(value)).toISOString();
}

/** Why `fields` cannot be the fields of a public form of `table`. */
export function formViolations(
  table: TableView,
  fields: readonly string[],
): Violation[] {
  const offered = new Set(
    publicFormFields(table.fields).map((field) => field.name),
  );
  const violations: Violation[] = [];
  for (const name of fields)
    if (!offered.has(name))
      violations.push({
        field: 'fields',
        description: `A public form cannot offer "${name}": only a field of the table that is not a link, a person, a file, restricted, numbered or calculated.`,
      });
  for (const field of table.fields)
    if (
      field.kind !== 'system' &&
      field.required &&
      !field.defaultValue &&
      !field.sequence &&
      !fields.includes(field.name)
    )
      violations.push({
        field: 'fields',
        description: `A public form must offer the required field "${field.name}".`,
      });
  return violations;
}

/** The signature of a challenge of the form `name`, with the form's own key. */
function sign(
  secret: string,
  name: string,
  challenge: Omit<FormChallenge, 'signature'>,
): string {
  return createHmac('sha256', secret)
    .update(
      `${name}:${challenge.salt}:${String(challenge.difficulty)}:${String(challenge.expires)}`,
    )
    .digest('hex');
}

function sameText(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

interface StoredForm extends PublicFormView {
  readonly secret: string;
}

export class VisualBuilderPublicForms {
  public constructor(
    private readonly tables: VisualBuilderTables,
    private readonly connection: () => DatabaseConnection,
    private readonly records: () => VisualBuilderRecords,
    private readonly now: () => Date = () => new Date(),
    /** The zero bits a challenge's answer needs; only a test asks for fewer. */
    private readonly difficulty: number = CHALLENGE_DIFFICULTY,
  ) {}

  /** Every public form, or those of `table`, by title, each with how many submissions it took in the last day. */
  public async list(table?: string): Promise<PublicFormView[]> {
    const rows = await this.forms().findMany(
      table === undefined ? {} : { filter: { builderTable: table } as never },
    );
    const views = await Promise.all(rows.map((row) => this.stored(row)));
    return views
      .map((form) => this.view(form))
      .sort((a, b) => a.title.localeCompare(b.title));
  }

  public async get(name: string): Promise<PublicFormView> {
    return this.view(await this.find(name));
  }

  public async create(input: PublicFormInput): Promise<PublicFormView> {
    if (await this.row(input.name))
      throw new ApiError({
        status: 'ALREADY_EXISTS',
        reason: 'FORM_EXISTS',
        domain,
        message: `The builder already has a public form "${input.name}".`,
      });
    await this.check(input.table, input.fields);
    const count = await this.forms().count({
      filter: { builderTable: input.table } as never,
    });
    if (count >= MAX_TABLE_FORMS)
      throw invalidForm([
        {
          field: 'table',
          description: `A table has at most ${MAX_TABLE_FORMS} public forms.`,
        },
      ]);
    const now = this.now();
    await this.forms().createOne({
      values: {
        name: input.name,
        title: input.title,
        description: input.description ?? null,
        builderTable: input.table,
        fields: input.fields,
        message: input.message ?? null,
        enabled: input.enabled,
        hourlyLimit: input.hourlyLimit ?? DEFAULT_HOURLY_LIMIT,
        dailyLimit: input.dailyLimit ?? DEFAULT_DAILY_LIMIT,
        secret: randomBytes(32).toString('hex'),
        createdAt: now,
        updatedAt: now,
      } as never,
    });
    return this.get(input.name);
  }

  public async update(
    name: string,
    patch: PublicFormPatch,
  ): Promise<PublicFormView> {
    const current = await this.find(name);
    if (patch.fields !== undefined)
      await this.check(current.table, patch.fields);
    const values: Record<string, unknown> = { updatedAt: this.now() };
    for (const key of [
      'title',
      'fields',
      'enabled',
      'hourlyLimit',
      'dailyLimit',
    ] as const)
      if (patch[key] !== undefined) values[key] = patch[key];
    for (const key of ['description', 'message'] as const)
      if (key in patch) values[key] = patch[key] ?? null;
    await this.forms().updateOne({
      filter: { name } as never,
      values: values as never,
    });
    return this.get(name);
  }

  public async delete(name: string): Promise<void> {
    await this.find(name);
    await this.forms().deleteOne({ filter: { name } as never });
    await this.submissions().deleteMany({ filter: { form: name } as never });
  }

  /** Deletes the public forms of a table that was dropped. */
  public async deleteTable(table: string): Promise<void> {
    for (const form of await this.list(table)) await this.delete(form.name);
  }

  /**
   * The form as a visitor sees it, with a fresh challenge to answer: its title, its description and its fields, but
   * nothing of the table's records. A form switched off is not found, as one that does not exist.
   */
  public async open(name: string): Promise<OpenPublicForm> {
    const form = await this.find(name);
    if (!form.enabled) throw formNotFound(name);
    const table = await this.tables.get(form.table);
    const byName = new Map(
      publicFormFields(table.fields).map((field) => [field.name, field]),
    );
    const salt = randomBytes(16).toString('hex');
    const challenge = {
      salt,
      difficulty: this.difficulty,
      expires: this.now().getTime() + CHALLENGE_LIFETIME,
    };
    return {
      name: form.name,
      title: form.title,
      ...(form.description ? { description: form.description } : {}),
      fields: form.fields.flatMap((field) => byName.get(field) ?? []),
      challenge: {
        ...challenge,
        signature: sign(form.secret, form.name, challenge),
      },
    };
  }

  /**
   * Adds the record a visitor sent through the form, from `address`, and answers the record, its table and the form's
   * message.
   * The proof and the limits are checked before anything is written; the values as on any new record.
   */
  public async submit(
    name: string,
    submission: FormSubmission,
    address: string | undefined,
  ): Promise<{
    readonly record: BuilderRecord;
    readonly table: string;
    readonly message?: string;
  }> {
    const form = await this.find(name);
    if (!form.enabled) throw formNotFound(name);
    const now = this.now();
    const { challenge } = submission;
    // A field people do not see, which only a robot fills in.
    if (submission.website) throw challengeFailed();
    if (
      challenge.difficulty !== this.difficulty ||
      challenge.expires <= now.getTime() ||
      challenge.expires > now.getTime() + CHALLENGE_LIFETIME ||
      !sameText(challenge.signature, sign(form.secret, form.name, challenge)) ||
      !(await answers(challenge, submission.nonce))
    )
      throw challengeFailed();

    const table = await this.tables.get(form.table);
    const offered = new Set(
      publicFormFields(table.fields)
        .filter((field) => form.fields.includes(field.name))
        .map((field) => field.name),
    );
    const refused = Object.keys(submission.values).filter(
      (field) => !offered.has(field),
    );
    if (refused.length)
      throw new ApiError({
        status: 'INVALID_ARGUMENT',
        reason: 'INVALID_INPUT',
        domain,
        message: 'The form does not offer some of the values sent.',
        fieldViolations: refused.map((field) => ({
          field: `values.${field}`,
          description: 'The form does not offer this field.',
        })),
      });

    const client = createHmac('sha256', form.secret)
      .update(address ?? 'unknown')
      .digest('hex');
    const submissions = this.submissions();
    await submissions.deleteMany({
      filter: (builder: FilterBuilder) =>
        builder.and([
          builder.string('form').eq(name),
          builder.date('at').before(new Date(now.getTime() - DAY)),
        ]),
    });
    const hour = await submissions.count({
      filter: (builder: FilterBuilder) =>
        builder.and([
          builder.string('form').eq(name),
          builder.string('client').eq(client),
          builder.date('at').notBefore(new Date(now.getTime() - HOUR)),
        ]),
    });
    if (hour >= form.hourlyLimit)
      throw tooMany(
        `This form takes at most ${form.hourlyLimit} submissions an hour from one sender.`,
      );
    if (
      (await submissions.count({ filter: { form: name } as never })) >=
      form.dailyLimit
    )
      throw tooMany(
        `This form takes at most ${form.dailyLimit} submissions a day.`,
      );
    try {
      await submissions.createOne({
        values: {
          form: name,
          client,
          challenge: challenge.salt,
          at: now,
        } as never,
      });
    } catch {
      // The challenge was answered before: its row is already there.
      throw challengeFailed();
    }
    const record = await this.records().create(form.table, submission.values);
    return {
      record,
      table: form.table,
      ...(form.message ? { message: form.message } : {}),
    };
  }

  private async check(
    tableName: string,
    fields: readonly string[],
  ): Promise<void> {
    const table = await this.tables.get(tableName).catch((error: unknown) => {
      if (error instanceof ApiError && error.reason === 'TABLE_NOT_FOUND')
        throw invalidForm([
          {
            field: 'table',
            description: `The builder has no table "${tableName}".`,
          },
        ]);
      throw error;
    });
    const violations = formViolations(table, fields);
    if (violations.length) throw invalidForm(violations);
  }

  private async row(
    name: string,
  ): Promise<Record<string, unknown> | undefined> {
    return (
      (await this.forms().findOne({ filter: { name } as never })) ?? undefined
    );
  }

  private async find(name: string): Promise<StoredForm> {
    const row = await this.row(name);
    if (!row) throw formNotFound(name);
    return this.stored(row);
  }

  private async stored(row: Record<string, unknown>): Promise<StoredForm> {
    const name = String(row.name);
    const since = new Date(this.now().getTime() - DAY);
    const fields =
      typeof row.fields === 'string'
        ? (JSON.parse(row.fields) as string[])
        : ((row.fields ?? []) as string[]);
    return {
      name,
      title: String(row.title),
      ...(typeof row.description === 'string' && row.description
        ? { description: row.description }
        : {}),
      table: String(row.builderTable),
      fields,
      ...(typeof row.message === 'string' && row.message
        ? { message: row.message }
        : {}),
      enabled: row.enabled === true || row.enabled === 1,
      hourlyLimit: Number(row.hourlyLimit),
      dailyLimit: Number(row.dailyLimit),
      submissions: await this.submissions().count({
        filter: (builder: FilterBuilder) =>
          builder.and([
            builder.string('form').eq(name),
            builder.date('at').notBefore(since),
          ]),
      }),
      secret: String(row.secret),
      createdAt: instant(row.createdAt),
      updatedAt: instant(row.updatedAt),
    };
  }

  /** A form as the builder sees it: everything but its key. */
  private view(form: StoredForm): PublicFormView {
    const { secret: _secret, ...view } = form;
    return view;
  }

  private forms() {
    return this.connection().repository(PUBLIC_FORMS_COLLECTION);
  }

  private submissions() {
    return this.connection().repository(FORM_SUBMISSIONS_COLLECTION);
  }
}
