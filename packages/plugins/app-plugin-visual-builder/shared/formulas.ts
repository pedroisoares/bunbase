/**
 * Calculated fields: a field whose value the builder works out from the record's other fields each time the record is
 * created or changed, such as `{quantity} * {unitPrice}` or `DAYS({closedOn}, {openedOn})`. The value is stored like
 * any other, so it can be shown, searched, filtered and ordered by, and nobody writes it.
 *
 * The expression language is small and safe: it is parsed here, never run as code, and the same parser checks an
 * expression when it is saved (`checkFormula`) and works it out for a record (`evaluateFormula`), on the server and in
 * the browser alike.
 *
 * | Writing                      | Means                                                                        |
 * | ---------------------------- | ---------------------------------------------------------------------------- |
 * | `{field}`                    | The value of a field of the record, by name                                  |
 * | `12`, `1.5`, `"text"`        | A number, a text                                                             |
 * | `TRUE`, `FALSE`              | Yes, no                                                                      |
 * | `+ - * /`                    | Arithmetic on numbers; a division by zero gives no value                     |
 * | `&`                          | Joins texts; an empty value joins as nothing                                 |
 * | `= <> < <= > >=`             | Compares two values of the same type                                         |
 * | `IF(c, a, b)`                | `a` when `c` is yes, otherwise `b`                                           |
 * | `AND`, `OR`, `NOT`           | Yes or no logic                                                              |
 * | `ROUND(x, n)`, `ABS`, `MIN`, `MAX`, `SUM` | Numbers                                                         |
 * | `CONCAT`, `UPPER`, `LOWER`, `TRIM`, `LEN` | Texts                                                           |
 * | `DAYS(end, start)`, `ADD_DAYS(d, n)`, `YEAR`, `MONTH`, `DAY` | Dates; a date and time counts as its day (UTC)  |
 * | `ISBLANK(x)`, `COALESCE(a, b, …)` | Empty values                                                            |
 *
 * A value missing in the record is empty: arithmetic and comparisons with it are empty too, and `IF` takes an empty
 * condition as no. There is no `TODAY()`: a stored value would go stale the next day.
 */
import type { RecordValue } from './data.js';
import type { FieldKind, FieldView } from './tables.js';

/** A calculated field's expression, kept with the field's other behaviours. */
export interface FieldFormula {
  readonly expression: string;
}

/** The longest expression, and how deeply it may nest. */
export const MAX_FORMULA_LENGTH = 1000;
const MAX_DEPTH = 40;

/** The field kinds a formula may fill, by the type of its result. */
export const FORMULA_KINDS: readonly FieldKind[] = [
  'text',
  'integer',
  'decimal',
  'boolean',
  'date',
];

/** The type of a value in a formula. */
export type FormulaType = 'number' | 'text' | 'boolean' | 'date';

type Node =
  | { readonly type: 'number'; readonly value: number }
  | { readonly type: 'text'; readonly value: string }
  | { readonly type: 'boolean'; readonly value: boolean }
  | { readonly type: 'field'; readonly name: string }
  | { readonly type: 'negate'; readonly operand: Node }
  | {
      readonly type: 'binary';
      readonly op: string;
      readonly left: Node;
      readonly right: Node;
    }
  | { readonly type: 'call'; readonly name: string; readonly args: Node[] };

/** Why an expression cannot be used, with where in it. */
export class FormulaError extends Error {
  public constructor(
    message: string,
    public readonly at: number,
  ) {
    super(message);
  }
}

interface Token {
  readonly kind: 'number' | 'text' | 'field' | 'name' | 'op' | 'end';
  readonly value: string;
  readonly at: number;
}

const OPERATORS = [
  '<=',
  '>=',
  '<>',
  '!=',
  '+',
  '-',
  '*',
  '/',
  '&',
  '=',
  '<',
  '>',
  '(',
  ')',
  ',',
];

function tokens(source: string): Token[] {
  const list: Token[] = [];
  let at = 0;
  while (at < source.length) {
    const char = source[at];
    if (/\s/u.test(char)) {
      at += 1;
      continue;
    }
    if (/[0-9.]/u.test(char)) {
      const match = /^(?:\d+(?:\.\d*)?|\.\d+)/u.exec(source.slice(at));
      if (!match)
        throw new FormulaError('A number is written as 12 or 1.5.', at);
      list.push({ kind: 'number', value: match[0], at });
      at += match[0].length;
      continue;
    }
    if (char === '"') {
      let text = '';
      let end = at + 1;
      for (; end < source.length; end += 1) {
        const next = source[end];
        if (next === '\\' && end + 1 < source.length) {
          text += source[end + 1];
          end += 1;
        } else if (next === '"') break;
        else text += next;
      }
      if (end >= source.length)
        throw new FormulaError('A text is not closed with ".', at);
      list.push({ kind: 'text', value: text, at });
      at = end + 1;
      continue;
    }
    if (char === '{') {
      const end = source.indexOf('}', at);
      const name = end < 0 ? '' : source.slice(at + 1, end).trim();
      if (end < 0 || !name)
        throw new FormulaError('A field is written as {name}.', at);
      list.push({ kind: 'field', value: name, at });
      at = end + 1;
      continue;
    }
    if (/[A-Za-z_]/u.test(char)) {
      const match = /^[A-Za-z_][A-Za-z0-9_]*/u.exec(source.slice(at))!;
      list.push({ kind: 'name', value: match[0].toUpperCase(), at });
      at += match[0].length;
      continue;
    }
    const op = OPERATORS.find((item) => source.startsWith(item, at));
    if (!op) throw new FormulaError(`"${char}" is not understood here.`, at);
    list.push({ kind: 'op', value: op === '!=' ? '<>' : op, at });
    at += op.length;
  }
  list.push({ kind: 'end', value: '', at: source.length });
  return list;
}

/** Parses `source` into its tree, or throws a `FormulaError`. */
function parse(source: string): Node {
  if (source.length > MAX_FORMULA_LENGTH)
    throw new FormulaError(
      `A formula holds at most ${MAX_FORMULA_LENGTH} characters.`,
      MAX_FORMULA_LENGTH,
    );
  const list = tokens(source);
  let index = 0;
  let depth = 0;
  const peek = () => list[index];
  const take = () => list[index++];
  const expect = (value: string) => {
    const token = take();
    if (token.kind !== 'op' || token.value !== value)
      throw new FormulaError(`Expected "${value}" here.`, token.at);
  };
  const deeper = (at: number) => {
    depth += 1;
    if (depth > MAX_DEPTH)
      throw new FormulaError('The formula nests too deeply.', at);
  };
  const binary = (next: () => Node, ops: readonly string[]): (() => Node) => {
    return () => {
      let left = next();
      while (peek().kind === 'op' && ops.includes(peek().value)) {
        const op = take().value;
        left = { type: 'binary', op, left, right: next() };
      }
      return left;
    };
  };
  const primary = (): Node => {
    const token = take();
    deeper(token.at);
    try {
      switch (token.kind) {
        case 'number':
          return { type: 'number', value: Number(token.value) };
        case 'text':
          return { type: 'text', value: token.value };
        case 'field':
          return { type: 'field', name: token.value };
        case 'name': {
          if (token.value === 'TRUE' || token.value === 'FALSE')
            return { type: 'boolean', value: token.value === 'TRUE' };
          expect('(');
          const args: Node[] = [];
          if (!(peek().kind === 'op' && peek().value === ')')) {
            args.push(comparison());
            while (peek().kind === 'op' && peek().value === ',') {
              take();
              args.push(comparison());
            }
          }
          expect(')');
          return { type: 'call', name: token.value, args };
        }
        case 'op':
          if (token.value === '(') {
            const inner = comparison();
            expect(')');
            return inner;
          }
          if (token.value === '-')
            return { type: 'negate', operand: primary() };
          throw new FormulaError(
            `"${token.value}" is not expected here.`,
            token.at,
          );
        case 'end':
          throw new FormulaError('The formula ends too early.', token.at);
      }
    } finally {
      depth -= 1;
    }
  };
  const product = binary(primary, ['*', '/']);
  const sum = binary(product, ['+', '-']);
  const joined = binary(sum, ['&']);
  const comparison = binary(joined, ['=', '<>', '<', '<=', '>', '>=']);
  const tree = comparison();
  const rest = peek();
  if (rest.kind !== 'end')
    throw new FormulaError(`"${rest.value}" is not expected here.`, rest.at);
  return tree;
}

/** The type a field of `kind` has in a formula, or undefined when a formula cannot read it. */
function typeOfField(field: FieldView): FormulaType | undefined {
  switch (field.kind) {
    case 'integer':
    case 'decimal':
      return 'number';
    case 'text':
    case 'longText':
    case 'choice':
      return 'text';
    case 'boolean':
      return 'boolean';
    case 'date':
    case 'datetime':
      return 'date';
    case 'system':
      return field.name === 'id' ? 'number' : 'date';
    default:
      return undefined;
  }
}

/** The type of result a field of `kind` holds. */
export function formulaTypeOf(
  kind: FieldKind | 'system',
): FormulaType | undefined {
  switch (kind) {
    case 'integer':
    case 'decimal':
      return 'number';
    case 'text':
      return 'text';
    case 'boolean':
      return 'boolean';
    case 'date':
      return 'date';
    default:
      return undefined;
  }
}

/** The arguments each function takes, and the type of its result. */
const FUNCTIONS: Readonly<
  Record<
    string,
    {
      readonly args: readonly (FormulaType | 'any')[];
      /** Whether its last argument may repeat. */
      readonly more?: boolean;
      /** The fewest arguments, when fewer than `args`. */
      readonly min?: number;
      /** Its result, or `same` for the type its value arguments share. */
      readonly result: FormulaType | 'same';
    }
  >
> = {
  IF: { args: ['boolean', 'any', 'any'], result: 'same' },
  AND: { args: ['boolean'], more: true, result: 'boolean' },
  OR: { args: ['boolean'], more: true, result: 'boolean' },
  NOT: { args: ['boolean'], result: 'boolean' },
  ROUND: { args: ['number', 'number'], min: 1, result: 'number' },
  ABS: { args: ['number'], result: 'number' },
  MIN: { args: ['number'], more: true, result: 'number' },
  MAX: { args: ['number'], more: true, result: 'number' },
  SUM: { args: ['number'], more: true, result: 'number' },
  CONCAT: { args: ['any'], more: true, result: 'text' },
  UPPER: { args: ['text'], result: 'text' },
  LOWER: { args: ['text'], result: 'text' },
  TRIM: { args: ['text'], result: 'text' },
  LEN: { args: ['text'], result: 'number' },
  DAYS: { args: ['date', 'date'], result: 'number' },
  ADD_DAYS: { args: ['date', 'number'], result: 'date' },
  YEAR: { args: ['date'], result: 'number' },
  MONTH: { args: ['date'], result: 'number' },
  DAY: { args: ['date'], result: 'number' },
  ISBLANK: { args: ['any'], result: 'boolean' },
  COALESCE: { args: ['any'], more: true, result: 'same' },
};

/** The functions a formula may call, for the editor's help. */
export const FORMULA_FUNCTIONS: readonly string[] = Object.keys(FUNCTIONS);

/** The result of checking an expression against a table. */
export type FormulaCheck =
  | {
      readonly ok: true;
      readonly type: FormulaType;
      /** The fields it reads, by name. */
      readonly fields: readonly string[];
    }
  | { readonly ok: false; readonly message: string; readonly at: number };

/**
 * Checks `expression` as the formula of a field holding `result` on a table with `fields`: it must parse, read only
 * fields a formula can read, call known functions with arguments of the right types, and give `result`.
 */
export function checkFormula(
  expression: string,
  fields: readonly FieldView[],
  result?: FormulaType,
): FormulaCheck {
  try {
    const tree = parse(expression);
    const read = new Set<string>();
    const byName = new Map(fields.map((field) => [field.name, field]));
    const typeOf = (node: Node): FormulaType | 'empty' => {
      switch (node.type) {
        case 'number':
        case 'text':
        case 'boolean':
          return node.type;
        case 'field': {
          const field = byName.get(node.name);
          const type = field && typeOfField(field);
          if (!type)
            throw new FormulaError(
              field
                ? `A formula cannot read "${node.name}": links, people and attachments have no value it can use.`
                : `The table has no field "${node.name}".`,
              0,
            );
          read.add(node.name);
          return type;
        }
        case 'negate':
          if (!fits(typeOf(node.operand), 'number'))
            throw new FormulaError('Only a number can be negative.', 0);
          return 'number';
        case 'binary': {
          const left = typeOf(node.left);
          const right = typeOf(node.right);
          if (node.op === '&') return 'text';
          if (['+', '-', '*', '/'].includes(node.op)) {
            if (!fits(left, 'number') || !fits(right, 'number'))
              throw new FormulaError(
                `"${node.op}" works on numbers; join texts with &.`,
                0,
              );
            return 'number';
          }
          if (left !== 'empty' && right !== 'empty' && left !== right)
            throw new FormulaError(
              `"${node.op}" compares two values of the same type, not a ${left} and a ${right}.`,
              0,
            );
          if (
            ['<', '<=', '>', '>='].includes(node.op) &&
            (left === 'boolean' || right === 'boolean')
          )
            throw new FormulaError(`"${node.op}" does not order yes or no.`, 0);
          return 'boolean';
        }
        case 'call': {
          const spec = FUNCTIONS[node.name];
          if (!spec)
            throw new FormulaError(`There is no function ${node.name}.`, 0);
          const min = spec.min ?? spec.args.length;
          if (
            node.args.length < min ||
            (!spec.more && node.args.length > spec.args.length)
          )
            throw new FormulaError(
              `${node.name} takes ${spec.more ? `at least ${min}` : spec.min ? `${min} or ${spec.args.length}` : String(spec.args.length)} argument(s).`,
              0,
            );
          const types = node.args.map(typeOf);
          types.forEach((type, index) => {
            const wanted =
              spec.args[Math.min(index, spec.args.length - 1)] ?? 'any';
            if (wanted !== 'any' && !fits(type, wanted))
              throw new FormulaError(
                `Argument ${index + 1} of ${node.name} must be a ${wanted}.`,
                0,
              );
          });
          if (spec.result !== 'same') return spec.result;
          const values = node.name === 'IF' ? types.slice(1) : types;
          const known = values.filter(
            (type): type is FormulaType => type !== 'empty',
          );
          if (new Set(known).size > 1)
            throw new FormulaError(
              `The values ${node.name} chooses between must have the same type.`,
              0,
            );
          return known[0] ?? 'empty';
        }
      }
    };
    const type = typeOf(tree);
    const final: FormulaType = type === 'empty' ? (result ?? 'text') : type;
    if (result && final !== result)
      throw new FormulaError(
        `The formula gives a ${final}, but the field holds a ${result}.`,
        0,
      );
    return { ok: true, type: final, fields: [...read] };
  } catch (error) {
    if (error instanceof FormulaError)
      return { ok: false, message: error.message, at: error.at };
    throw error;
  }
}

function fits(type: FormulaType | 'empty', wanted: FormulaType): boolean {
  return type === 'empty' || type === wanted;
}

type Value = number | string | boolean | null;

const DAY_MS = 86_400_000;

/** The UTC day of `value`, as a date (`YYYY-MM-DD`) or the date part of an instant. */
function dayOf(value: Value): number | null {
  if (typeof value !== 'string' || value.length < 10) return null;
  const time = Date.parse(`${value.slice(0, 10)}T00:00:00Z`);
  return Number.isNaN(time) ? null : time;
}

function dateText(time: number): string {
  return new Date(time).toISOString().slice(0, 10);
}

function compare(op: string, left: Value, right: Value): boolean | null {
  if (left === null || right === null) return null;
  const left_ = dayOf(left);
  const right_ = dayOf(right);
  const dates = typeof left === 'string' && left_ !== null && right_ !== null;
  const a = dates ? left_ : left;
  const b = dates ? right_ : right;
  switch (op) {
    case '=':
      return a === b;
    case '<>':
      return a !== b;
    case '<':
      return a < b;
    case '<=':
      return a <= b;
    case '>':
      return a > b;
    default:
      return a >= b;
  }
}

function numbers(values: readonly Value[]): number[] | null {
  const list: number[] = [];
  for (const value of values) {
    if (value === null) continue;
    if (typeof value !== 'number') return null;
    list.push(value);
  }
  return list;
}

function run(
  node: Node,
  record: Readonly<Record<string, RecordValue | undefined>>,
): Value {
  switch (node.type) {
    case 'number':
    case 'text':
    case 'boolean':
      return node.value;
    case 'field': {
      const value = record[node.name];
      return value === undefined || value === '' ? null : value;
    }
    case 'negate': {
      const value = run(node.operand, record);
      return typeof value === 'number' ? -value : null;
    }
    case 'binary': {
      const left = run(node.left, record);
      const right = run(node.right, record);
      if (node.op === '&')
        return `${left === null ? '' : String(left)}${right === null ? '' : String(right)}`;
      if (['+', '-', '*', '/'].includes(node.op)) {
        if (typeof left !== 'number' || typeof right !== 'number') return null;
        switch (node.op) {
          case '+':
            return left + right;
          case '-':
            return left - right;
          case '*':
            return left * right;
          default:
            return right === 0 ? null : left / right;
        }
      }
      return compare(node.op, left, right);
    }
    case 'call': {
      if (node.name === 'IF') {
        const condition = run(node.args[0], record);
        return run(node.args[condition === true ? 1 : 2], record);
      }
      if (node.name === 'COALESCE') {
        for (const arg of node.args) {
          const value = run(arg, record);
          if (value !== null && value !== '') return value;
        }
        return null;
      }
      const args = node.args.map((arg) => run(arg, record));
      const [first, second] = args;
      switch (node.name) {
        case 'AND':
          return args.some((value) => value === null)
            ? args.some((value) => value === false)
              ? false
              : null
            : args.every((value) => value === true);
        case 'OR':
          return args.some((value) => value === true)
            ? true
            : args.some((value) => value === null)
              ? null
              : false;
        case 'NOT':
          return typeof first === 'boolean' ? !first : null;
        case 'ROUND': {
          if (typeof first !== 'number') return null;
          const digits =
            typeof second === 'number'
              ? Math.max(0, Math.min(10, Math.trunc(second)))
              : 0;
          const factor = 10 ** digits;
          return Math.round((first + Number.EPSILON) * factor) / factor;
        }
        case 'ABS':
          return typeof first === 'number' ? Math.abs(first) : null;
        case 'MIN':
        case 'MAX':
        case 'SUM': {
          const list = numbers(args);
          if (!list || !list.length) return node.name === 'SUM' ? 0 : null;
          return node.name === 'MIN'
            ? Math.min(...list)
            : node.name === 'MAX'
              ? Math.max(...list)
              : list.reduce((total, value) => total + value, 0);
        }
        case 'CONCAT':
          return args
            .map((value) => (value === null ? '' : String(value)))
            .join('');
        case 'UPPER':
          return typeof first === 'string' ? first.toUpperCase() : null;
        case 'LOWER':
          return typeof first === 'string' ? first.toLowerCase() : null;
        case 'TRIM':
          return typeof first === 'string' ? first.trim() : null;
        case 'LEN':
          return typeof first === 'string' ? [...first].length : 0;
        case 'DAYS': {
          const end = dayOf(first ?? null);
          const start = dayOf(second ?? null);
          return end === null || start === null
            ? null
            : Math.round((end - start) / DAY_MS);
        }
        case 'ADD_DAYS': {
          const day = dayOf(first ?? null);
          return day === null || typeof second !== 'number'
            ? null
            : dateText(day + Math.trunc(second) * DAY_MS);
        }
        case 'YEAR':
        case 'MONTH':
        case 'DAY': {
          const day = dayOf(first ?? null);
          if (day === null) return null;
          const date = new Date(day);
          return node.name === 'YEAR'
            ? date.getUTCFullYear()
            : node.name === 'MONTH'
              ? date.getUTCMonth() + 1
              : date.getUTCDate();
        }
        case 'ISBLANK':
          return first === null || first === '';
        default:
          return null;
      }
    }
  }
}

/**
 * The value `expression` gives for `record`, as a field of `kind` holds it: a whole number rounded, a decimal to two
 * places, a text cut to 255 characters, a date as `YYYY-MM-DD`; null when it gives no value, or one of another type.
 */
export function evaluateFormula(
  expression: string,
  kind: FieldKind | 'system',
  record: Readonly<Record<string, RecordValue | undefined>>,
): RecordValue {
  let value: Value;
  try {
    value = run(parse(expression), record);
  } catch (error) {
    if (error instanceof FormulaError) return null;
    throw error;
  }
  switch (kind) {
    case 'integer':
      return typeof value === 'number' && Number.isFinite(value)
        ? Math.round(value)
        : null;
    case 'decimal':
      return typeof value === 'number' && Number.isFinite(value)
        ? Math.round((value + Number.EPSILON) * 100) / 100
        : null;
    case 'text':
      return value === null ? null : String(value).slice(0, 255) || null;
    case 'boolean':
      return typeof value === 'boolean' ? value : null;
    case 'date':
      return typeof value === 'string' && dayOf(value) !== null
        ? value.slice(0, 10)
        : null;
    default:
      return null;
  }
}

/** `expression` with every reference to the field `from` made a reference to `to`. */
export function renameInFormula(
  expression: string,
  from: string,
  to: string,
): string {
  return expression.replace(/\{\s*([^}]*?)\s*\}/gu, (whole, name: string) =>
    name === from ? `{${to}}` : whole,
  );
}

/**
 * The calculated fields of `fields` in the order they are worked out, each after the calculated fields it reads, or
 * undefined when some read each other in a circle.
 */
export function formulaOrder(
  fields: readonly FieldView[],
): FieldView[] | undefined {
  const calculated = fields.filter((field) => field.formula);
  const byName = new Map(calculated.map((field) => [field.name, field]));
  const done = new Set<string>();
  const visiting = new Set<string>();
  const order: FieldView[] = [];
  const visit = (field: FieldView): boolean => {
    if (done.has(field.name)) return true;
    if (visiting.has(field.name)) return false;
    visiting.add(field.name);
    const check = checkFormula(field.formula!.expression, fields);
    for (const name of check.ok ? check.fields : []) {
      const other = byName.get(name);
      if (other && !visit(other)) return false;
    }
    visiting.delete(field.name);
    done.add(field.name);
    order.push(field);
    return true;
  };
  for (const field of calculated) if (!visit(field)) return undefined;
  return order;
}

/** `record` with each calculated field of `fields` worked out, in order. */
export function withFormulas(
  fields: readonly FieldView[],
  record: Readonly<Record<string, RecordValue | undefined>>,
): Record<string, RecordValue> {
  const values: Record<string, RecordValue | undefined> = { ...record };
  const computed: Record<string, RecordValue> = {};
  for (const field of formulaOrder(fields) ?? []) {
    const value = evaluateFormula(
      field.formula!.expression,
      field.kind,
      values,
    );
    values[field.name] = value;
    computed[field.name] = value;
  }
  return computed;
}
