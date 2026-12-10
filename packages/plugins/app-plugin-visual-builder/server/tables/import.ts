/**
 * Adding records from a CSV file, as a spreadsheet saves it: a header row whose columns name the fields by title or by
 * name, and one record a row. Cells are read the way a person writes them (`31/12/2026`, `1.234,56`, `sim`, a linked
 * record by its label), checked like any record's values, and either every row is added, in one transaction, or none.
 * Importing fires no rules: thousands of notifications at once help nobody. A replacing import empties the table in
 * the same transaction first, so that the records it adds start again at id 1.
 */
import { ApiError } from '@nocobase/app-server/router';
import type {
  DatabaseConnection,
  FilterBuilder,
  FilterNode,
} from '@nocobase/db';

import { VISUAL_BUILDER_NAMESPACE } from '../../shared/access.js';
import { defaultValueAt } from '../../shared/defaults.js';
import { limitProblem } from '../../shared/limits.js';
import { canonicalFormat, meetsFormat } from '../../shared/formats.js';
import { withFormulas } from '../../shared/formulas.js';
import { takeSequenceValues } from './sequences.js';

import {
  MAX_DECIMAL,
  MAX_IMPORT_PROBLEMS,
  MAX_IMPORT_ROWS,
  MAX_LONG_TEXT_LENGTH,
  isValueField,
  type ImportProblem,
  type ImportProblemCode,
  type ImportRequest,
  type ImportResult,
  type RecordValue,
} from '../../shared/data.js';
import {
  labelFieldOf,
  linkColumnOf,
  OWNER_COLUMN,
  type FieldView,
  type TableView,
} from '../../shared/tables.js';
import type { RecordAccess } from './records.js';
import type { VisualBuilderTables } from './service.js';

/** How many records one insert adds. */
const BATCH = 500;

/** What a backslash before each letter stands for in a file MySQL wrote; `\N`, NULL, only as a whole cell. */
const BACKSLASH_ESCAPES: Readonly<Record<string, string>> = {
  n: '\n',
  r: '\r',
  t: '\t',
  '0': '',
  Z: '\u001a',
};

interface CsvRead {
  readonly rows: string[][];
  /** Whether a quoted cell was left open at the end of the text, or something other than a separator followed one. */
  readonly malformed: boolean;
}

/** The rows of `source`, with `\` escaping the character after it when `backslash` is set. */
function readCsv(
  source: string,
  separator: string,
  backslash: boolean,
): CsvRead {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  let malformed = false;
  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    if (backslash && char === '\\' && index + 1 < source.length) {
      index += 1;
      const next = source[index] ?? '';
      if (next === 'N' && !quoted && cell === '') continue;
      if (next === '\r' && source[index + 1] === '\n') index += 1;
      cell += next === '\r' ? '\n' : (BACKSLASH_ESCAPES[next] ?? next);
      continue;
    }
    if (quoted) {
      if (char === '"') {
        if (source[index + 1] === '"') {
          cell += '"';
          index += 1;
        } else {
          quoted = false;
          const after = source[index + 1];
          if (
            after !== undefined &&
            after !== separator &&
            after !== '\n' &&
            after !== '\r'
          )
            malformed = true;
        }
      } else cell += char;
    } else if (char === '"' && cell.trim() === '') {
      cell = '';
      quoted = true;
    } else if (char === separator) {
      row.push(cell);
      cell = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && source[index + 1] === '\n') index += 1;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else cell += char;
  }
  if (cell !== '' || row.length) {
    row.push(cell);
    rows.push(row);
  }
  // Lines with nothing in them, such as the last line break of the file, are not rows.
  return {
    rows: rows.filter((cells) => cells.some((value) => value.trim() !== '')),
    malformed: malformed || quoted,
  };
}

/**
 * The rows of a CSV text: `,`, `;` or a tab between cells, as the header uses, and `"` around a cell that holds them,
 * with `""` for a quote inside it. A file MySQL wrote (`SELECT … INTO OUTFILE`, Workbench and other clients that
 * follow it) escapes with a backslash instead: `\"` for a quote, `\n` for a line break and `\N` for NULL. Read
 * the usual way, such a file leaves a quote open, text after a closing quote or rows longer than the header, or holds
 * `\N` cells, and is then read the MySQL way, unless that reads no better.
 */
export function parseCsv(text: string): string[][] {
  const source = text.replace(/^\uFEFF/u, '');
  const header = source.slice(0, source.search(/\r?\n|$/u));
  const separator = [';', '\t', ','].reduce((best, candidate) =>
    header.split(candidate).length > header.split(best).length
      ? candidate
      : best,
  );
  const plain = readCsv(source, separator, false);
  if (!source.includes('\\')) return plain.rows;
  const width = plain.rows[0]?.length ?? 0;
  const broken =
    plain.malformed || plain.rows.some((cells) => cells.length > width);
  const nulls = plain.rows.some((cells) => cells.includes('\\N'));
  if (!broken && !nulls) return plain.rows;
  const escaped = readCsv(source, separator, true);
  return escaped.malformed || escaped.rows.some((cells) => cells.length > width)
    ? plain.rows
    : escaped.rows;
}

/** Text compared the way people read it: without accents, case, invisible characters or surrounding spaces. */
const normal = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f\u200b-\u200d\u2060\ufeff]/gu, '')
    .trim()
    .toLowerCase();

/** A header compared only by its letters and digits: `fl_ativo` and `FL ATIVO` are the same. */
const compact = (text: string) => normal(text).replace(/[^\p{L}\p{N}]/gu, '');

/** How many letters to add, remove or change to turn `a` into `b`. */
function distance(a: string, b: string): number {
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    const current = [i];
    for (let j = 1; j <= b.length; j += 1)
      current[j] = Math.min(
        (previous[j] ?? 0) + 1,
        (current[j - 1] ?? 0) + 1,
        (previous[j - 1] ?? 0) + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    previous = current;
  }
  return previous[b.length] ?? 0;
}

/** Whether a header that names no field was most likely meant for `field`: `Ativo` for `Ativa`, `fl_ativo` for `Ativo`. */
function looksLike(column: string, field: FieldView): boolean {
  const header = compact(column);
  if (header.length < 3) return false;
  return [field.title, field.name].some((text) => {
    const target = compact(text);
    if (target.length < 3) return false;
    return (
      header === target ||
      distance(header, target) <= Math.max(1, Math.floor(target.length / 5)) ||
      (target.length >= 4 && header.includes(target)) ||
      (header.length >= 4 && target.includes(header))
    );
  });
}

const YES = new Set(['sim', 's', 'yes', 'y', 'true', '1', 'x', 'verdadeiro']);
const NO = new Set(['nao', 'n', 'no', 'false', '0', 'falso']);

/** A whole number as written, with or without thousands dots: `1.234` is 1234. */
function integerOf(text: string): number | undefined {
  const plain = text.replace(/\s/gu, '');
  if (!/^-?\d{1,3}(\.\d{3})*$|^-?\d+$/u.test(plain)) return undefined;
  const number = Number(plain.replace(/\./gu, ''));
  return Number.isSafeInteger(number) ? number : undefined;
}

/** A number as written: the last of `,` and `.` separates the decimals, and the other groups thousands. */
function decimalOf(text: string): number | undefined {
  const plain = text.replace(/\s/gu, '');
  if (!/^-?[\d.,]+$/u.test(plain)) return undefined;
  const point = Math.max(plain.lastIndexOf(','), plain.lastIndexOf('.'));
  const whole = point < 0 ? plain : plain.slice(0, point);
  const fraction = point < 0 ? '' : plain.slice(point + 1);
  if (/[.,]/u.test(fraction)) return undefined;
  const number = Number(
    `${whole.replace(/[.,]/gu, '')}${fraction ? `.${fraction}` : ''}`,
  );
  return Number.isFinite(number) ? number : undefined;
}

/** A day as `dd/mm/yyyy` (or with `-` or `.`) or `yyyy-mm-dd`, as `yyyy-mm-dd`. */
function dayOf(text: string): string | undefined {
  const local = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/u.exec(text);
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/u.exec(text);
  const [year, month, day] = local
    ? [local[3], local[2], local[1]]
    : iso
      ? [iso[1], iso[2], iso[3]]
      : [];
  if (!year || !month || !day) return undefined;
  const value = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
    ? value
    : undefined;
}

/**
 * An instant: ISO 8601 with its zone, or a day and an optional `hh:mm[:ss]` in the importer's time zone (`offset`
 * minutes behind UTC).
 */
function instantOf(text: string, offset: number): Date | undefined {
  if (/^\d{4}-\d{2}-\d{2}T.*(Z|[+-]\d{2}:?\d{2})$/u.test(text)) {
    const date = new Date(text);
    return Number.isNaN(date.getTime()) ? undefined : date;
  }
  const match = /^(\S+)(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/u.exec(text);
  const day = match?.[1] ? dayOf(match[1]) : undefined;
  if (!match || !day) return undefined;
  const [hours, minutes, seconds] = [match[2], match[3], match[4]].map((part) =>
    Number(part ?? 0),
  ) as [number, number, number];
  if (hours > 23 || minutes > 59 || seconds > 59) return undefined;
  const utc = Date.parse(`${day}T00:00:00Z`);
  return new Date(
    utc + ((hours * 60 + minutes + offset) * 60 + seconds) * 1000,
  );
}

/** Finds the people of the application whose name, user name or e-mail contains a text. */
export interface PeopleSearch {
  search(
    text: string,
  ): Promise<readonly { id: string; title: string; detail?: string }[]>;
}

type Cell =
  { readonly value: unknown } | { readonly problem: ImportProblemCode };

/**
 * A cell as its writer meant it: the export writes a text that a spreadsheet would take for a formula after a `'`
 * (`'=SUM(A1)`), as spreadsheets do, and that mark is dropped again.
 */
function unescapedCell(text: string): string {
  return /^'[=+\-@\t\r]/u.test(text) ? text.slice(1) : text;
}

/** The records a link column may name, by label and by id. */
interface LinkTargets {
  readonly ids: ReadonlySet<number>;
  readonly labels: ReadonlyMap<string, number[]>;
}

/** A non-empty cell as the database takes it for `field`, or why it cannot be. */
function cellOf(
  field: FieldView,
  text: string,
  offset: number,
  links: ReadonlyMap<string, LinkTargets>,
  persons: ReadonlyMap<string, readonly string[]> = new Map(),
): Cell {
  const invalid = { problem: 'invalid' } as const;
  switch (field.kind) {
    case 'user': {
      const ids = persons.get(normal(text)) ?? [];
      return ids.length === 1
        ? { value: ids[0] }
        : { problem: ids.length ? 'userAmbiguous' : 'userNotFound' };
    }
    case 'text':
      return text.length <= 255 ? { value: text } : { problem: 'tooLong' };
    case 'longText':
      return text.length <= MAX_LONG_TEXT_LENGTH
        ? { value: text }
        : { problem: 'tooLong' };
    case 'integer': {
      const value = integerOf(text);
      return value === undefined ? invalid : { value };
    }
    case 'decimal': {
      const value = decimalOf(text);
      return value === undefined ||
        Math.abs(value) > MAX_DECIMAL ||
        Math.abs(Math.round(value * 100) - value * 100) > 1e-6
        ? invalid
        : { value };
    }
    case 'boolean': {
      const word = normal(text);
      return YES.has(word)
        ? { value: true }
        : NO.has(word)
          ? { value: false }
          : invalid;
    }
    case 'date': {
      const value = dayOf(text);
      return value === undefined ? invalid : { value };
    }
    case 'datetime': {
      const value = instantOf(text, offset);
      return value === undefined ? invalid : { value };
    }
    case 'choice': {
      const value =
        field.choices?.find((choice) => choice === text) ??
        field.choices?.find((choice) => normal(choice) === normal(text));
      return value === undefined ? { problem: 'unknownChoice' } : { value };
    }
    case 'link': {
      const targets = links.get(field.name);
      const id = /^#?(\d+)$/u.exec(text)?.[1];
      const byLabel = targets?.labels.get(normal(text)) ?? [];
      if (byLabel.length === 1) return { value: byLabel[0] };
      if (byLabel.length > 1) return { problem: 'linkAmbiguous' };
      if (id !== undefined && targets?.ids.has(Number(id)))
        return { value: Number(id) };
      return { problem: 'linkNotFound' };
    }
    default:
      return invalid;
  }
}

/** The field a header names, by title or by name, ignoring case and accents. */
function columnsOf(
  table: TableView,
  header: readonly string[],
): (FieldView | undefined)[] {
  const fields = table.fields.filter(
    (field) => field.kind !== 'system' && isValueField(field),
  );
  const taken = new Set<string>();
  return header.map((column) => {
    const name = normal(column);
    const field =
      fields.find((item) => normal(item.title) === name) ??
      fields.find((item) => normal(item.name) === name);
    if (!field || taken.has(field.name)) return undefined;
    taken.add(field.name);
    return field;
  });
}

export class VisualBuilderImport {
  public constructor(
    private readonly tables: VisualBuilderTables,
    private readonly connection: () => DatabaseConnection,
    /** Finds the people a user column names; without it, a user column cannot be imported. */
    private readonly people: () => PeopleSearch | undefined = () => undefined,
  ) {}

  /**
   * Imports `request` into the table `name` as `actor`, who becomes the creator of every record; the columns of fields
   * the caller may not change (`access.hidden` and `access.readOnly`) are ignored like columns that name no field.
   */
  public async run(
    name: string,
    request: ImportRequest,
    options: { readonly actor?: string; readonly access?: RecordAccess } = {},
  ): Promise<ImportResult> {
    const all = await this.tables.get(name);
    const closed = new Set([
      ...(options.access?.hidden ?? []),
      ...(options.access?.readOnly ?? []),
    ]);
    const table = closed.size
      ? {
          ...all,
          fields: all.fields.filter((field) => !closed.has(field.name)),
        }
      : all;
    await this.tables.ensureOwnerColumn(name);
    // Replacing empties the table first, which only the checks of emptying it allow; a dry run asks no confirmation.
    if (request.replace)
      await this.tables.checkEmpty(
        name,
        request.dryRun ? name : request.confirm,
      );
    const [header = [], ...rows] = parseCsv(request.csv).map((line) =>
      line.map(unescapedCell),
    );
    const columns = columnsOf(table, header);
    const offset = request.timeZoneOffset ?? 0;
    const problems: ImportProblem[] = [];
    let problemCount = 0;
    const flagged = new Set<string>();
    const problemAt = (row: number, field: string) =>
      flagged.has(`${row}:${field}`);
    const problem = (item: ImportProblem) => {
      problemCount += 1;
      flagged.add(`${item.row}:${item.field}`);
      if (problems.length < MAX_IMPORT_PROBLEMS) problems.push(item);
    };
    const result = (created: number, deleted = 0): ImportResult => ({
      rows: rows.length,
      created,
      ...(request.replace ? { deleted } : {}),
      columns: header.map((column, index) => ({
        column,
        field: columns[index]?.name ?? null,
      })),
      problems,
      problemCount,
    });
    if (rows.length > MAX_IMPORT_ROWS)
      throw new ApiError({
        status: 'INVALID_ARGUMENT',
        reason: 'INVALID_INPUT',
        domain: VISUAL_BUILDER_NAMESPACE,
        message: `A file may hold at most ${MAX_IMPORT_ROWS} rows.`,
        fieldViolations: [
          {
            field: 'csv',
            description: `A file may hold at most ${MAX_IMPORT_ROWS} rows.`,
          },
        ],
      });

    // A column that names no field is ignored, and its field would be left empty in every record without a word: when
    // its header is close to a field no other column fills, the header was most likely mistyped, so nothing is
    // imported until it is renamed or removed.
    const unfilled = table.fields.filter(
      (field) =>
        field.kind !== 'system' &&
        isValueField(field) &&
        !columns.includes(field),
    );
    const suggested = new Set<string>();
    header.forEach((column, index) => {
      if (columns[index] || column.trim() === '') return;
      if (
        columns.some((field) => field && normal(field.title) === normal(column))
      )
        return;
      const field = unfilled.find(
        (item) => !suggested.has(item.name) && looksLike(column, item),
      );
      if (!field) return;
      suggested.add(field.name);
      problem({
        row: 1,
        field: field.name,
        code: 'columnNameMismatch',
        value: column.slice(0, 100),
      });
    });
    for (const field of table.fields)
      if (
        field.required &&
        !field.defaultValue &&
        !field.sequence &&
        !columns.includes(field) &&
        !suggested.has(field.name)
      )
        problem({ row: 1, field: field.name, code: 'missingColumn' });

    // The records a replacing import deletes cannot be linked to.
    const links = await this.linkTargets(
      columns,
      request.replace ? name : undefined,
    );
    const persons = await this.personTargets(columns, rows);
    const records: Record<string, unknown>[] = [];
    const seen = new Map<string, Map<string, number>>();
    const startedAt = new Date();
    rows.forEach((cells, index) => {
      const line = index + 2;
      const record: Record<string, unknown> = {};
      columns.forEach((field, column) => {
        // A calculated field's column is read past: the builder works its value out.
        if (!field || field.formula) return;
        const text = (cells[column] ?? '').trim();
        if (text === '') {
          if (field.required && !field.defaultValue && !field.sequence)
            problem({ row: line, field: field.name, code: 'required' });
          return;
        }
        const cell = cellOf(field, text, offset, links, persons);
        if ('problem' in cell) {
          problem({
            row: line,
            field: field.name,
            code: cell.problem,
            value: text.slice(0, 100),
          });
          return;
        }
        if (
          field.format &&
          typeof cell.value === 'string' &&
          !meetsFormat(field.format, cell.value)
        ) {
          problem({
            row: line,
            field: field.name,
            code: 'format',
            value: text.slice(0, 100),
          });
          return;
        }
        if (
          field.limits &&
          limitProblem(field.kind, field.limits, cell.value, startedAt)
        ) {
          problem({
            row: line,
            field: field.name,
            code: 'limit',
            value: text.slice(0, 100),
          });
          return;
        }
        // A formatted value is stored the one way its format is written, so the file cannot repeat it in another way.
        const value =
          field.format && typeof cell.value === 'string'
            ? canonicalFormat(field.format, cell.value)
            : cell.value;
        if (field.unique) {
          const values = seen.get(field.name) ?? new Map<string, number>();
          seen.set(field.name, values);
          const key = String(value instanceof Date ? value.getTime() : value);
          if (values.has(key)) {
            problem({
              row: line,
              field: field.name,
              code: 'repeatedInFile',
              value: text.slice(0, 100),
            });
            return;
          }
          values.set(key, line);
        }
        record[field.kind === 'link' ? linkColumnOf(field.name) : field.name] =
          value;
      });
      // A field the row leaves empty, or the file has no column for, takes its default as a record created now.
      for (const field of table.fields)
        if (
          field.defaultValue &&
          record[field.name] === undefined &&
          !problemAt(line, field.name)
        ) {
          const value = defaultValueAt(field.defaultValue, startedAt);
          record[field.name] =
            field.kind === 'datetime' ? new Date(value as string) : value;
        }
      // A calculated field is worked out from the row, whatever the file holds for it.
      if (table.fields.some((field) => field.formula)) {
        const view: Record<string, RecordValue> = {};
        for (const [key, value] of Object.entries(record))
          view[key] =
            value instanceof Date
              ? value.toISOString()
              : ((value as RecordValue | undefined) ?? null);
        Object.assign(record, withFormulas(table.fields, view));
      }
      for (const field of table.fields) {
        const condition = field.requiredWhen;
        const key =
          field.kind === 'link' ? linkColumnOf(field.name) : field.name;
        if (
          condition &&
          record[condition.field] === condition.equals &&
          (record[key] === undefined || record[key] === '') &&
          !problemAt(line, field.name)
        )
          problem({ row: line, field: field.name, code: 'required' });
      }
      records.push(record);
    });

    // A replacing import empties the table first, so only the file can repeat a value.
    if (!request.replace)
      for (const [field, values] of seen)
        for (const [key, line] of await this.existing(table, field, values))
          problem({ row: line, field, code: 'alreadyExists', value: key });

    if (problemCount || request.dryRun || !records.length) return result(0);
    const now = new Date();
    const deleted = await this.connection().transaction(async (connection) => {
      const emptied = request.replace
        ? (await this.tables.clearRecords(connection, name)).deleted
        : 0;
      await this.number(connection, table, records, now);
      const repository = connection.repository(table.collection);
      for (let start = 0; start < records.length; start += BATCH) {
        const batch = records.slice(start, start + BATCH).map((record) => ({
          ...record,
          createdAt: now,
          updatedAt: now,
          [OWNER_COLUMN]: options.actor ?? null,
        }));
        await repository.createMany({ values: batch as never });
      }
      return emptied;
    });
    return result(records.length, deleted);
  }

  /**
   * Gives each record without a value in a numbered field the next number, in the order of the file, after the table
   * is emptied for a replacing import. A number the file itself holds, such as one from an earlier system, is kept and
   * skipped.
   */
  private async number(
    connection: DatabaseConnection,
    table: TableView,
    records: Record<string, unknown>[],
    at: Date,
  ): Promise<void> {
    for (const field of table.fields) {
      if (!field.sequence) continue;
      const empty = records.filter(
        (record) => record[field.name] === undefined,
      );
      const inFile = new Set(
        records.flatMap((record) =>
          typeof record[field.name] === 'string'
            ? [record[field.name] as string]
            : [],
        ),
      );
      const values: string[] = [];
      while (values.length < empty.length)
        values.push(
          ...(
            await takeSequenceValues(
              connection,
              table,
              field.name,
              field.sequence,
              empty.length - values.length,
              at,
            )
          ).filter((value) => !inFile.has(value)),
        );
      empty.forEach((record, index) => {
        record[field.name] = values[index];
      });
    }
  }

  /**
   * The people the cells of the user columns name, by the normalised text of the cell: those whose user name or e-mail
   * it is, or else those whose name it is.
   */
  private async personTargets(
    columns: readonly (FieldView | undefined)[],
    rows: readonly (readonly string[])[],
  ): Promise<Map<string, string[]>> {
    const found = new Map<string, string[]>();
    const people = this.people();
    if (!people) return found;
    const texts = new Set<string>();
    columns.forEach((field, column) => {
      if (field?.kind !== 'user') return;
      for (const cells of rows) {
        const text = (cells[column] ?? '').trim();
        if (text) texts.add(text);
      }
    });
    for (const text of texts) {
      const key = normal(text);
      if (found.has(key)) continue;
      const matches = await people.search(text);
      const exact = matches.filter(
        (person) =>
          person.detail !== undefined && normal(person.detail) === key,
      );
      found.set(
        key,
        (exact.length
          ? exact
          : matches.filter((person) => normal(person.title) === key)
        ).map(({ id }) => id),
      );
    }
    return found;
  }

  /** The records of each linked table a column names, by normalised label and by id. */
  private async linkTargets(
    columns: readonly (FieldView | undefined)[],
    emptied?: string,
  ): Promise<Map<string, LinkTargets>> {
    const targets = new Map<string, LinkTargets>();
    for (const field of columns) {
      if (field?.kind !== 'link' || !field.target) continue;
      if (field.target === emptied) {
        targets.set(field.name, { ids: new Set(), labels: new Map() });
        continue;
      }
      const target = await this.tables.get(field.target);
      const label = labelFieldOf(target);
      const rows = await this.connection()
        .repository(target.collection)
        .findMany({});
      const labels = new Map<string, number[]>();
      if (label)
        for (const row of rows) {
          const text = row[label];
          if (typeof text !== 'string' || text.trim() === '') continue;
          const key = normal(text);
          labels.set(key, [...(labels.get(key) ?? []), Number(row.id)]);
        }
      targets.set(field.name, {
        ids: new Set(rows.map((row) => Number(row.id))),
        labels,
      });
    }
    return targets;
  }

  /** The values of `values` the table already holds in the unique field, with the line that repeats each. */
  private async existing(
    table: TableView,
    name: string,
    values: ReadonlyMap<string, number>,
  ): Promise<[string, number][]> {
    const field = table.fields.find((item) => item.name === name);
    if (!field) return [];
    const keys = [...values.keys()];
    const found: [string, number][] = [];
    const match = (filter: FilterBuilder, key: string): FilterNode => {
      switch (field.kind) {
        case 'integer':
        case 'decimal':
          return filter.number(name).eq(Number(key));
        case 'date':
          return filter.date(name).on(key);
        case 'datetime': {
          const at = new Date(Number(key));
          return filter.and([
            filter.date(name).notBefore(at),
            filter.date(name).notAfter(at),
          ]);
        }
        default:
          return filter.string(name).eq(key);
      }
    };
    const keyOf = (value: unknown): string =>
      field.kind === 'date'
        ? value instanceof Date
          ? value.toISOString().slice(0, 10)
          : String(value).slice(0, 10)
        : field.kind === 'datetime'
          ? String(new Date(value as string | Date).getTime())
          : field.kind === 'integer' || field.kind === 'decimal'
            ? String(Number(value))
            : String(value);
    for (let start = 0; start < keys.length; start += BATCH) {
      const chunk = keys.slice(start, start + BATCH);
      const rows = await this.connection()
        .repository(table.collection)
        .findMany({
          filter: (filter) => filter.or(chunk.map((key) => match(filter, key))),
        });
      for (const row of rows) {
        const key = keyOf(row[name]);
        const line = values.get(key);
        if (line !== undefined)
          found.push([
            field.kind === 'datetime'
              ? new Date(Number(key)).toISOString()
              : key,
            line,
          ]);
      }
    }
    return found;
  }
}
