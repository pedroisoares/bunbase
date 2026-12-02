/**
 * The visual builder table the tickets are copied into. It is an ordinary builder table, so the people who build the
 * service desk show it on a page, link their tickets to it and write rules on it like on any other; the copy only
 * expects the fields below, by name and kind.
 */
import type {
  FieldInput,
  TableView,
} from '@nocobase/app-plugin-visual-builder/shared/tables';

/** The fields the copy fills, by name. */
export const FIELDS = {
  otoboId: 'otoboId',
  number: 'number',
  subject: 'subject',
  sender: 'sender',
  queue: 'queue',
  openedAt: 'openedAt',
  messages: 'messages',
  link: 'link',
  status: 'status',
} as const;

/** The three situations of a copied ticket, as the positions of the status field's choices. */
export const STATUS = { pending: 0, opened: 1, left: 2 } as const;

interface Titles {
  readonly table: string;
  readonly description: string;
  readonly fields: Readonly<Record<keyof typeof FIELDS, string>>;
  readonly status: readonly [string, string, string];
}

const TITLES: Readonly<Record<'en' | 'pt', Titles>> = {
  en: {
    table: 'OTOBO tickets',
    description:
      'Tickets the service desk triaged in OTOBO, copied every few minutes. Do not edit them: the copy overwrites them.',
    fields: {
      otoboId: 'OTOBO id',
      number: 'Ticket number',
      subject: 'Subject',
      sender: 'Sender',
      queue: 'OTOBO queue',
      openedAt: 'Opened at',
      messages: 'Messages',
      link: 'Link in OTOBO',
      status: 'Status',
    },
    status: ['Pending', 'Ticket opened', 'Left triage'],
  },
  pt: {
    table: 'Tickets do OTOBO',
    description:
      'Tickets que o Nível 0 triou no OTOBO, copiados a cada poucos minutos. Não edite: a cópia sobrescreve.',
    fields: {
      otoboId: 'ID no OTOBO',
      number: 'Número do ticket',
      subject: 'Assunto',
      sender: 'Remetente',
      queue: 'Fila no OTOBO',
      openedAt: 'Aberto em',
      messages: 'Mensagens',
      link: 'Link no OTOBO',
      status: 'Situação',
    },
    status: ['Pendente', 'Chamado aberto', 'Saiu da triagem'],
  },
};

/** The titles in the application's language: Portuguese for a `pt` locale, English otherwise. */
export function titlesFor(locale: string | undefined): Titles {
  return locale?.toLowerCase().startsWith('pt') ? TITLES.pt : TITLES.en;
}

/** The table the copy makes when it does not exist yet. */
export function tableDefinition(
  name: string,
  locale: string | undefined,
): {
  readonly type: 'createTable';
  readonly name: string;
  readonly title: string;
  readonly description: string;
  readonly fields: readonly FieldInput[];
} {
  const titles = titlesFor(locale);
  const field = (
    name: keyof typeof FIELDS,
    input: Omit<FieldInput, 'name' | 'title'>,
  ): FieldInput => ({
    name: FIELDS[name],
    title: titles.fields[name],
    ...input,
  });
  return {
    type: 'createTable',
    name,
    title: titles.table,
    description: titles.description,
    fields: [
      field('number', { kind: 'text', required: true, unique: true }),
      field('subject', { kind: 'text' }),
      field('sender', { kind: 'text' }),
      field('queue', { kind: 'text', indexed: true }),
      field('openedAt', { kind: 'datetime', indexed: true }),
      field('status', {
        kind: 'choice',
        required: true,
        indexed: true,
        choices: titles.status,
      }),
      field('messages', { kind: 'longText' }),
      field('link', { kind: 'text' }),
      field('otoboId', { kind: 'integer', required: true, unique: true }),
    ],
  };
}

/** The kind each field must have for the copy to fill it. */
const KINDS: Readonly<Record<keyof typeof FIELDS, string>> = {
  otoboId: 'integer',
  number: 'text',
  subject: 'text',
  sender: 'text',
  queue: 'text',
  openedAt: 'datetime',
  messages: 'longText',
  link: 'text',
  status: 'choice',
};

/** The status choices of `table`, pending, opened and left, or why the copy cannot fill it. */
export function statusChoicesOf(
  table: TableView,
): readonly [string, string, string] | string {
  const missing: string[] = [];
  for (const [key, kind] of Object.entries(KINDS)) {
    const name = FIELDS[key as keyof typeof FIELDS];
    const field = table.fields.find((candidate) => candidate.name === name);
    if (field?.kind !== kind) missing.push(`${name} (${kind})`);
  }
  if (missing.length)
    return `The table "${table.name}" lacks the fields the OTOBO copy fills: ${missing.join(', ')}.`;
  const choices =
    table.fields.find((field) => field.name === FIELDS.status)?.choices ?? [];
  if (choices.length < 3)
    return `The status field of "${table.name}" needs three choices: pending, ticket opened and left triage.`;
  return [choices[0], choices[1], choices[2]];
}
