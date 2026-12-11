/**
 * Infers an external table's fields and rules from its physical schema. What the database guarantees is applied: a
 * column's kind, whether it is required, unique or filled by the database, its default, its length and numeric limits,
 * the values a MySQL `ENUM` or `SET`, or a check such as `status IN ('open', 'closed')`, allows, and the table a single
 * column foreign key reaches. What only a name or a convention suggests, such as a column called `email` holding
 * e-mail addresses, is offered as a suggestion the reviewer accepts or ignores. A column whose name says it holds a
 * secret starts restricted.
 *
 * Nothing here reads a database: the input is the schema inspector's description, so every rule can be tested as data.
 */
import { createHash } from 'node:crypto';

import type {
  PhysicalCheckConstraintSchema,
  PhysicalCollectionSchema,
} from '@nocobase/db';

import type {
  ExternalDefault,
  ExternalFieldChoice,
  ExternalFieldKind,
  ExternalFieldView,
  ExternalInspectionGap,
  ExternalLimits,
  ExternalSuggestion,
  ExternalTableDraft,
  ExternalTablePatch,
} from '../../shared/external.js';
import type { TextFormat } from '../../shared/formats.js';

/** One column of a physical table, as the schema inspector describes it. */
type PhysicalColumnSchema = PhysicalCollectionSchema['columns'][number];

/** The most characters a text field shows as a short text; a longer one is a long text. */
const SHORT_TEXT = 255;

/** «data_abertura» → «Data abertura», «ClienteID» → «Cliente ID», «orderNo» → «Order no». */
export function humanize(name: string): string {
  const words = name
    .replace(/([a-z\d])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .split(/[\s_\-.]+/)
    .filter(Boolean)
    .map((word, index) =>
      word === word.toUpperCase() && word.length > 1
        ? word
        : index === 0
          ? word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
          : word.toLowerCase(),
    );
  return words.length ? words.join(' ') : name;
}

/** The quoted values of a MySQL `enum('a','b')` or `set('a','b')` type, `''` standing for one quote. */
export function enumValues(
  nativeType: string,
): { readonly values: string[]; readonly multiple: boolean } | undefined {
  const match = /^\s*(enum|set)\s*\((.*)\)\s*$/is.exec(nativeType);
  if (!match?.[2]) return undefined;
  const values = quotedValues(match[2]);
  return values.length
    ? { values, multiple: match[1]?.toLowerCase() === 'set' }
    : undefined;
}

/** Every single-quoted literal of `text`, in order. */
function quotedValues(text: string): string[] {
  const values: string[] = [];
  const pattern = /'((?:[^']|'')*)'/g;
  for (const match of text.matchAll(pattern))
    values.push((match[1] ?? '').replace(/''/g, "'"));
  return values;
}

/** A column reference as a check writes it: `status`, `"status"`, `` `status` ``, `[status]`, `(status)::text`. */
function columnPattern(column: string): string {
  const name = column.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return `\\(*\\s*(?:"${name}"|\`${name}\`|\\[${name}\\]|${name})\\s*\\)*(?:::[a-z ]+)?\\)*`;
}

/** The values a check allows a column, when the check lists them, in any of the shapes the databases write. */
export function checkChoices(
  column: string,
  checks: readonly PhysicalCheckConstraintSchema[],
): string[] | undefined {
  const col = columnPattern(column);
  for (const { expression } of checks) {
    // MySQL keeps a literal as _utf8mb4\'a\': drop the character set and the backslashes.
    const text = expression
      .trim()
      .replace(/\\'/g, "'")
      .replace(/(^|[\s(,=])_[a-z0-9]+(?=')/gi, '$1');
    // status IN ('a', 'b'), as SQLite, MySQL and Oracle keep it.
    const list = new RegExp(
      `^\\(*\\s*${col}\\s+in\\s*\\(([^)]*)\\)\\s*\\)*$`,
      'i',
    ).exec(text);
    if (list?.[1]) {
      const values = quotedValues(list[1]);
      if (values.length) return values;
    }
    // (status)::text = ANY ((ARRAY['a'::character varying, 'b'])::text[]), as PostgreSQL rewrites it.
    const any = new RegExp(
      `^\\(*\\s*${col}\\s*=\\s*any\\s*\\((.*)\\)\\s*\\)*$`,
      'i',
    ).exec(text);
    if (any?.[1] && /array\s*\[/i.test(any[1])) {
      const values = quotedValues(any[1]);
      if (values.length) return values;
    }
    // ([status]='a' OR [status]='b'), as SQL Server rewrites it.
    const parts = text
      .replace(/^\(+|\)+$/g, '')
      .split(/\s+or\s+/i)
      .map((part) => part.trim());
    if (parts.length > 1) {
      const equality = new RegExp(
        `^\\(*\\s*${col}\\s*=\\s*N?'((?:[^']|'')*)'\\s*\\)*$`,
        'i',
      );
      const values = parts.map((part) => equality.exec(part)?.[1]);
      if (values.every((value) => value !== undefined))
        return values.map((value) => (value ?? '').replace(/''/g, "'"));
    }
  }
  return undefined;
}

/** The numeric range a check keeps a column within: `total >= 0`, `n BETWEEN 1 AND 5`, `a > 0 AND a <= 10`. */
export function checkRange(
  column: string,
  checks: readonly PhysicalCheckConstraintSchema[],
): { min?: number; max?: number } | undefined {
  const col = columnPattern(column);
  const number = '\\(*\\s*(-?\\d+(?:\\.\\d+)?)\\s*\\)*';
  let range: { min?: number; max?: number } | undefined;
  for (const { expression } of checks) {
    const text = expression.trim().replace(/^\(+(.*?)\)+$/s, '$1');
    const between = new RegExp(
      `^${col}\\s+between\\s+${number}\\s+and\\s+${number}$`,
      'i',
    ).exec(text);
    if (between) {
      range = { ...range, min: Number(between[1]), max: Number(between[2]) };
      continue;
    }
    for (const part of text.split(/\s+and\s+/i)) {
      const comparison = new RegExp(
        `^\\(*\\s*${col}\\s*(>=|>|<=|<)\\s*${number}$`,
        'i',
      ).exec(part.trim());
      if (!comparison) continue;
      const value = Number(comparison[2]);
      if (comparison[1]?.startsWith('>')) range = { ...range, min: value };
      else range = { ...range, max: value };
    }
  }
  return range;
}

function kindOf(column: PhysicalColumnSchema): ExternalFieldKind {
  switch (column.dataType) {
    case 'integer':
    case 'bigInt':
      return 'integer';
    case 'char':
    case 'string':
      return column.length !== undefined && column.length <= SHORT_TEXT
        ? 'text'
        : 'longText';
    case 'text':
      return 'longText';
    case 'uuid':
    case 'time':
      return 'text';
    case 'boolean':
      return 'boolean';
    case 'decimal':
      // Oracle has no integer type: an INTEGER column is a NUMBER of scale 0, an id NUMBER(10,0).
      return /^number\b/i.test(column.nativeType) && column.scale === 0
        ? 'integer'
        : 'decimal';
    case 'float':
    case 'double':
      return 'decimal';
    case 'date':
      return 'date';
    case 'datetime':
    case 'datetimeTz':
      return 'datetime';
    case 'json':
      return 'json';
    default:
      return 'other';
  }
}

const FORMAT_NAMES: readonly (readonly [RegExp, TextFormat])[] = [
  [/(^|_|\b)e_?mail(s)?($|_)|email/i, 'email'],
  [/cpf_?cnpj|cnpj_?cpf/i, 'cpfCnpj'],
  [/(^|_)cnpj($|_)|cnpj$/i, 'cnpj'],
  [/(^|_)cpf($|_)|cpf$/i, 'cpf'],
  [/(^|_)cep($|_)|^cep/i, 'cep'],
  [/telefone|celular|phone|(^|_)fone($|_)|whatsapp/i, 'phone'],
  [/(^|_)(url|site|website|homepage)($|_)/i, 'url'],
];

/** The format a text column's name suggests. */
export function suggestedFormat(name: string): TextFormat | undefined {
  return FORMAT_NAMES.find(([pattern]) => pattern.test(name))?.[1];
}

/** Whether a column's name says it holds a secret, which the builder keeps restricted. */
export function sensitive(name: string): boolean {
  return /senha|password|passwd|(^|_)pwd($|_)|token|secret|segredo|(^|_)hash($|_)|_hash$|^hash|salt|api_?key|private_?key/i.test(
    name,
  );
}

/** A type the databases use for a yes or no stored as a number: `tinyint(1)`, `bit(1)`, `number(1)`. */
function booleanLike(column: PhysicalColumnSchema): boolean {
  return /^(tinyint\s*\(\s*1\s*\)|bit(\s*\(\s*1\s*\))?|number\s*\(\s*1\s*(,\s*0\s*)?\))$/i.test(
    column.nativeType.trim(),
  );
}

function defaultOf(
  column: PhysicalColumnSchema,
  kind: ExternalFieldKind,
): ExternalDefault | undefined {
  if (!column.default) return undefined;
  const { value, expression } = column.default;
  // SQL Server and MySQL write the default of a bit or tinyint(1) column as a number.
  if (
    kind === 'boolean' &&
    (value === 0 || value === 1 || value === '0' || value === '1')
  )
    return { value: value === 1 || value === '1' };
  if (
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean'
  )
    return { value };
  if (/^\s*null\s*$/i.test(expression)) return undefined;
  return { expression };
}

function limitsOf(
  column: PhysicalColumnSchema,
  kind: ExternalFieldKind,
  range: { min?: number; max?: number } | undefined,
): ExternalLimits | undefined {
  const limits: {
    maxLength?: number;
    maxBytes?: number;
    min?: number;
    max?: number;
  } = {};
  if (
    (kind === 'text' || kind === 'longText') &&
    column.length !== undefined &&
    column.lengthUnit !== 'bytes'
  )
    limits.maxLength = column.length;
  // A length in bytes is not one in characters: «ç» takes two. It is checked as bytes of UTF-8.
  if (
    (kind === 'text' || kind === 'longText') &&
    column.lengthUnit === 'bytes' &&
    column.maxByteLength !== undefined
  )
    limits.maxBytes = column.maxByteLength;
  if (kind === 'integer' || kind === 'decimal') {
    if (column.unsigned) limits.min = 0;
    if (
      kind === 'decimal' &&
      column.precision !== undefined &&
      column.scale !== undefined &&
      column.precision > column.scale
    ) {
      const max = Number(
        (10 ** (column.precision - column.scale) - 10 ** -column.scale).toFixed(
          column.scale,
        ),
      );
      if (Number.isFinite(max)) {
        limits.max = max;
        if (!column.unsigned) limits.min = -max;
      }
    }
    if (range?.min !== undefined)
      limits.min = Math.max(limits.min ?? -Infinity, range.min);
    if (range?.max !== undefined)
      limits.max = Math.min(limits.max ?? Infinity, range.max);
  }
  return Object.keys(limits).length ? limits : undefined;
}

/** The aspects the inspection reported as partial or unsupported, which may hide rules. */
function gapsOf(physical: PhysicalCollectionSchema): ExternalInspectionGap[] {
  const aspects: readonly ExternalInspectionGap[] = [
    'primaryKey',
    'uniqueConstraints',
    'indexes',
    'foreignKeys',
    'checkConstraints',
    'comments',
  ];
  return aspects.filter(
    (aspect) => physical.inspection.aspects[aspect] !== 'complete',
  );
}

/** A digest of what the fields are inferred from, so a change to the table's schema is noticed. */
export function fingerprintOf(physical: PhysicalCollectionSchema): string {
  const shape = {
    kind: physical.kind,
    columns: physical.columns.map((column) => [
      column.columnName,
      column.dataType,
      column.nativeType,
      column.nullable,
      column.default?.expression ?? null,
      column.autoIncrement,
      column.length ?? null,
      column.precision ?? null,
      column.scale ?? null,
      column.generated ? true : false,
    ]),
    primaryKey: physical.primaryKey?.columns ?? [],
    unique: physical.uniqueConstraints.map(({ columns }) => columns),
    indexes: physical.indexes.map(({ keys, unique }) => [
      keys.map((key) => key.columnName ?? key.expression),
      unique,
    ]),
    foreignKeys: physical.foreignKeys.map((key) => [
      key.columns,
      key.referencedCollection.schema,
      key.referencedCollection.tableName,
      key.referencedColumns,
    ]),
    checks: physical.checkConstraints.map(({ expression }) => expression),
  };
  return createHash('sha256').update(JSON.stringify(shape)).digest('hex');
}

/** Infers the draft of `physical` on `connection`, before anything the reviewer chooses. */
/**
 * The labels of the enumerated types a database defines apart from its columns, such as PostgreSQL's
 * `CREATE TYPE … AS ENUM`, by type name as a column's native type names it.
 */
export type EnumTypes = ReadonlyMap<string, readonly string[]>;

/** The name of the type a native type names, without its schema or quotes: `"erp"."status"` is `status`. */
export function typeNameOf(nativeType: string): string {
  const last = nativeType.trim().split('.').at(-1) ?? '';
  return last.replace(/^"(.*)"$/s, '$1').replace(/""/g, '"');
}

export function inferTable(
  connection: string,
  physical: PhysicalCollectionSchema,
  types: EnumTypes = new Map(),
): ExternalTableDraft {
  const view = physical.kind === 'view' || physical.kind === 'materializedView';
  const primaryKey = view ? [] : [...(physical.primaryKey?.columns ?? [])];
  const uniqueColumns = new Set<string>();
  for (const constraint of physical.uniqueConstraints)
    if (constraint.columns.length === 1 && constraint.columns[0])
      uniqueColumns.add(constraint.columns[0]);
  for (const index of physical.indexes)
    if (
      index.unique &&
      !index.partial &&
      index.valid !== false &&
      index.keys.length === 1 &&
      index.keys[0]?.columnName
    )
      uniqueColumns.add(index.keys[0].columnName);
  if (primaryKey.length === 1 && primaryKey[0])
    uniqueColumns.add(primaryKey[0]);
  const leading = new Set<string>();
  for (const index of physical.indexes) {
    const first = index.keys[0]?.columnName;
    if (first && index.valid !== false && !index.partial) leading.add(first);
  }
  for (const constraint of physical.uniqueConstraints)
    if (constraint.columns[0]) leading.add(constraint.columns[0]);
  if (primaryKey[0]) leading.add(primaryKey[0]);
  const links = new Map<string, ExternalFieldView['link']>();
  for (const key of physical.foreignKeys) {
    if (
      key.columns.length !== 1 ||
      !key.columns[0] ||
      !key.referencedColumns[0]
    )
      continue;
    links.set(key.columns[0], {
      schema: key.referencedCollection.schema,
      tableName: key.referencedCollection.tableName,
      column: key.referencedColumns[0],
    });
  }
  const columns = [...physical.columns].sort(
    (a, b) => a.ordinalPosition - b.ordinalPosition,
  );
  const fields = columns.map((column): ExternalFieldView => {
    const name = column.columnName;
    const labels = types.get(typeNameOf(column.nativeType));
    const enumerated =
      enumValues(column.nativeType) ??
      (labels?.length ? { values: [...labels], multiple: false } : undefined);
    const checked = enumerated
      ? undefined
      : checkChoices(name, physical.checkConstraints);
    let kind = kindOf(column);
    if (enumerated || (checked && (kind === 'text' || kind === 'longText')))
      kind = 'choice';
    const generated = column.autoIncrement || column.generated !== undefined;
    const defaultValue = generated ? undefined : defaultOf(column, kind);
    const suggestions: ExternalSuggestion[] = [];
    if (kind === 'text' || kind === 'longText') {
      const format = suggestedFormat(name);
      if (format) suggestions.push({ kind: 'format', format });
    }
    if (kind === 'integer' && booleanLike(column))
      suggestions.push({ kind: 'boolean' });
    const secret = sensitive(name);
    if (secret) suggestions.push({ kind: 'restricted' });
    const limits = limitsOf(
      column,
      kind,
      kind === 'integer' || kind === 'decimal'
        ? checkRange(name, physical.checkConstraints)
        : undefined,
    );
    const link = links.get(name);
    const choices = enumerated?.values ?? checked;
    return {
      name,
      title: humanize(name),
      ...(column.comment ? { description: column.comment } : {}),
      kind,
      nativeType: column.nativeType,
      required: !column.nullable && !generated && column.default === undefined,
      nullable: column.nullable,
      unique: uniqueColumns.has(name),
      primaryKey: primaryKey.includes(name),
      generated,
      indexed: leading.has(name),
      ...(defaultValue ? { defaultValue } : {}),
      ...(limits ? { limits } : {}),
      ...(kind === 'choice' && choices ? { choices } : {}),
      ...(enumerated?.multiple ? { multiple: true } : {}),
      ...(link ? { link } : {}),
      restricted: secret,
      hidden: kind === 'other',
      suggestions,
    };
  });
  return {
    connection,
    schema: physical.schema,
    tableName: physical.tableName,
    kind: view ? 'view' : 'table',
    title: humanize(physical.tableName),
    ...(physical.comment ? { description: physical.comment } : {}),
    primaryKey,
    ...(view
      ? { readOnlyReason: 'view' as const }
      : primaryKey.length === 0
        ? { readOnlyReason: 'noPrimaryKey' as const }
        : {}),
    fields,
    gaps: gapsOf(physical),
    fingerprint: fingerprintOf(physical),
  };
}

/** A problem with what the reviewer chose, by the path of the choice. */
export interface ChoiceProblem {
  readonly field: string;
  readonly description: string;
}

/** The choices that name a column the table does not have, or accept a suggestion it was not given. */
export function choiceProblems(
  draft: ExternalTableDraft,
  fields: Readonly<Record<string, ExternalFieldChoice>> | undefined,
): ChoiceProblem[] {
  const problems: ChoiceProblem[] = [];
  const known = new Map(draft.fields.map((field) => [field.name, field]));
  for (const [name, choice] of Object.entries(fields ?? {})) {
    const field = known.get(name);
    if (!field) {
      problems.push({
        field: `fields.${name}`,
        description: `The table has no column "${name}".`,
      });
      continue;
    }
    for (const accepted of choice.accept ?? [])
      if (!field.suggestions.some(({ kind }) => kind === accepted))
        problems.push({
          field: `fields.${name}.accept`,
          description: `Nothing suggests "${accepted}" for "${name}".`,
        });
    if (choice.hidden === false && field.kind === 'other')
      problems.push({
        field: `fields.${name}.hidden`,
        description: `The builder cannot show "${name}", a ${field.nativeType} column.`,
      });
    if (choice.restricted === true && field.primaryKey)
      problems.push({
        field: `fields.${name}.restricted`,
        description: `"${name}" is part of the primary key, which every reader needs to tell the records apart.`,
      });
    if (choice.hidden === true && field.primaryKey)
      problems.push({
        field: `fields.${name}.hidden`,
        description: `"${name}" is part of the primary key, which identifies each record.`,
      });
  }
  return problems;
}

/** The draft with the reviewer's choices applied; choices naming a column the table no longer has are ignored. */
export function applyChoices(
  draft: ExternalTableDraft,
  choices: ExternalTablePatch,
): ExternalTableDraft {
  const fields = draft.fields.map((field): ExternalFieldView => {
    const choice = choices.fields?.[field.name];
    if (!choice) return field;
    const accept = new Set(choice.accept ?? []);
    const format = field.suggestions.find(
      (
        suggestion,
      ): suggestion is Extract<ExternalSuggestion, { kind: 'format' }> =>
        suggestion.kind === 'format',
    );
    const toBoolean =
      accept.has('boolean') &&
      field.suggestions.some(({ kind }) => kind === 'boolean');
    const description = choice.description ?? field.description;
    const { description: _dropped, limits, ...rest } = field;
    void _dropped;
    return {
      ...rest,
      title: choice.title?.trim() || field.title,
      ...(description ? { description } : {}),
      ...(toBoolean ? { kind: 'boolean' as const } : limits ? { limits } : {}),
      ...(accept.has('format') && format ? { format: format.format } : {}),
      restricted: choice.restricted ?? field.restricted,
      hidden:
        field.kind === 'other' || field.primaryKey
          ? field.kind === 'other'
          : (choice.hidden ?? field.hidden),
      suggestions: field.suggestions.filter(
        ({ kind }) =>
          !(
            (kind === 'format' && accept.has('format')) ||
            (kind === 'boolean' && toBoolean)
          ),
      ),
    };
  });
  const description = choices.description ?? draft.description;
  const { description: _old, ...rest } = draft;
  void _old;
  return {
    ...rest,
    title: choices.title?.trim() || draft.title,
    ...(description ? { description } : {}),
    fields,
  };
}

/** Merges a patch into the choices kept for a table: a field's choice replaces its earlier one key by key. */
export function mergeChoices(
  kept: ExternalTablePatch,
  patch: ExternalTablePatch,
): ExternalTablePatch {
  const fields: Record<string, ExternalFieldChoice> = { ...kept.fields };
  for (const [name, choice] of Object.entries(patch.fields ?? {}))
    fields[name] = { ...fields[name], ...choice };
  const title = patch.title ?? kept.title;
  const description = patch.description ?? kept.description;
  const writable = patch.writable ?? kept.writable;
  const owner = patch.owner === undefined ? kept.owner : patch.owner;
  return {
    ...(title !== undefined ? { title } : {}),
    ...(description !== undefined ? { description } : {}),
    ...(writable !== undefined ? { writable } : {}),
    ...(owner ? { owner } : {}),
    ...(Object.keys(fields).length ? { fields } : {}),
  };
}
