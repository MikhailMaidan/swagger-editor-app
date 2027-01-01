/** RFC 9535 JSONPath: parsing with the RFC's well-typedness rules, and
 * evaluation to nodelists with Normalized Paths (§2.7). The function
 * extensions are the five standard ones (§2.4); match() and search() use
 * RFC 9485 I-Regexp. Work and nesting are bounded so a query typed into the
 * browser cannot hang the tab. */

import {
  LinearRegExpLimitError,
  compileLinearRegExp,
  testLinearRegExp,
  type LinearRegExp,
} from "./linear-regexp";
import { countCodePoints } from "./text-encoding";

export type JsonPathValue =
  | null
  | boolean
  | number
  | string
  | JsonPathValue[]
  | { [key: string]: JsonPathValue };
/** Object member names are strings; array indexes are numbers. */
export type JsonPathLocation = (string | number)[];
export type JsonPathNode = { value: JsonPathValue; location: JsonPathLocation };
export type JsonPathErrorCode = "syntax" | "type" | "range" | "limit";

export class JsonPathError extends Error {
  constructor(
    public code: JsonPathErrorCode,
    public position: number,
  ) {
    super(code);
    this.name = "JsonPathError";
  }

  /** Convert the parser's UTF-16 offset to a one-based Unicode character number. */
  characterNumber(query: string) {
    return countCodePoints(query.slice(0, this.position)) + 1;
  }

  /** One-based line and Unicode column at the same offset as the editor caret. */
  lineAndColumn(query: string) {
    const lines = query.slice(0, this.position).split(/\r\n?|\n/);
    return {
      line: lines.length,
      column: countCodePoints(lines[lines.length - 1]) + 1,
    };
  }
}

export const MAX_JSONPATH_LENGTH = 4096;
const MAX_NESTING = 64;
const MAX_WORK = 2_000_000;
/** Scanning a character or comparing a value is far cheaper than a visit. */
const STEPS_PER_WORK = 20;
const MAX_SAFE = 2 ** 53 - 1;

type Selector =
  | { kind: "name"; name: string }
  | { kind: "wildcard" }
  | { kind: "index"; index: number }
  | {
      kind: "slice";
      start: number | null;
      end: number | null;
      step: number | null;
    }
  | { kind: "filter"; expr: Expr };
type Segment = { descendant: boolean; selectors: Selector[] };
type Query = { relative: boolean; segments: Segment[] };
type CompareOp = "==" | "!=" | "<=" | ">=" | "<" | ">";
type FunctionName = "length" | "count" | "match" | "search" | "value";
type ParameterType = "value" | "logical" | "nodes";
type Expr =
  | { kind: "literal"; value: JsonPathValue; position: number }
  | { kind: "query"; query: Query; singular: boolean }
  | { kind: "function"; name: FunctionName; args: Expr[]; position: number }
  | { kind: "not"; expr: Expr }
  | { kind: "and" | "or"; left: Expr; right: Expr }
  | { kind: "paren"; expr: Expr }
  | { kind: "compare"; op: CompareOp; left: Expr; right: Expr };

const FUNCTIONS: Record<
  FunctionName,
  { params: ParameterType[]; result: ParameterType }
> = {
  length: { params: ["value"], result: "value" },
  count: { params: ["nodes"], result: "value" },
  match: { params: ["value", "value"], result: "logical" },
  search: { params: ["value", "value"], result: "logical" },
  value: { params: ["nodes"], result: "value" },
};

const isBlank = (c: string | undefined) =>
  c === " " || c === "\t" || c === "\n" || c === "\r";
const isDigit = (c: string | undefined) =>
  c !== undefined && c >= "0" && c <= "9";
const nameFirst = (cp: number) =>
  (cp >= 0x41 && cp <= 0x5a) ||
  (cp >= 0x61 && cp <= 0x7a) ||
  cp === 0x5f ||
  (cp >= 0x80 && cp <= 0xd7ff) ||
  (cp >= 0xe000 && cp <= 0x10ffff);

class Parser {
  private i = 0;
  private depth = 0;
  constructor(private readonly s: string) {}

  private fail(position = this.i): never {
    throw new JsonPathError("syntax", position);
  }
  private typeFail(position: number): never {
    throw new JsonPathError("type", position);
  }
  private eat(text: string) {
    if (!this.s.startsWith(text, this.i)) return false;
    this.i += text.length;
    return true;
  }
  private expect(text: string) {
    if (!this.eat(text)) this.fail();
  }
  private blank() {
    while (isBlank(this.s[this.i])) this.i++;
  }
  private enter() {
    if (++this.depth > MAX_NESTING) throw new JsonPathError("limit", this.i);
  }

  parseRoot(): Query {
    const query = this.query("$");
    if (this.i !== this.s.length) this.fail();
    return query;
  }

  private query(identifier: "$" | "@"): Query {
    this.expect(identifier);
    const segments: Segment[] = [];
    for (;;) {
      const save = this.i;
      this.blank();
      const c = this.s[this.i];
      if (c !== "." && c !== "[") {
        this.i = save;
        break;
      }
      segments.push(this.segment());
    }
    return { relative: identifier === "@", segments };
  }

  private segment(): Segment {
    if (this.eat("..")) {
      if (this.s[this.i] === "[")
        return { descendant: true, selectors: this.bracketed() };
      if (this.eat("*"))
        return { descendant: true, selectors: [{ kind: "wildcard" }] };
      return {
        descendant: true,
        selectors: [{ kind: "name", name: this.memberName() }],
      };
    }
    if (this.eat(".")) {
      if (this.eat("*"))
        return { descendant: false, selectors: [{ kind: "wildcard" }] };
      return {
        descendant: false,
        selectors: [{ kind: "name", name: this.memberName() }],
      };
    }
    return { descendant: false, selectors: this.bracketed() };
  }

  private memberName(): string {
    const start = this.i;
    let first = true;
    while (this.i < this.s.length) {
      const cp = this.s.codePointAt(this.i)!;
      if (!(nameFirst(cp) || (!first && cp >= 0x30 && cp <= 0x39))) break;
      this.i += cp > 0xffff ? 2 : 1;
      first = false;
    }
    if (first) this.fail();
    return this.s.slice(start, this.i);
  }

  private bracketed(): Selector[] {
    this.expect("[");
    this.blank();
    const selectors = [this.selector()];
    for (;;) {
      this.blank();
      if (!this.eat(",")) break;
      this.blank();
      selectors.push(this.selector());
    }
    this.expect("]");
    return selectors;
  }

  private selector(): Selector {
    const c = this.s[this.i];
    if (c === '"' || c === "'") return { kind: "name", name: this.string() };
    if (this.eat("*")) return { kind: "wildcard" };
    if (this.eat("?")) {
      this.blank();
      this.enter();
      const expr = this.logical();
      this.depth--;
      this.checkLogical(expr);
      return { kind: "filter", expr };
    }
    const start = this.integer();
    const afterStart = this.i;
    this.blank();
    if (this.s[this.i] !== ":") {
      if (start === null) this.fail();
      this.i = afterStart;
      return { kind: "index", index: start };
    }
    this.i++;
    this.blank();
    const end = this.integer();
    this.blank();
    let step: number | null = null;
    if (this.eat(":")) {
      this.blank();
      step = this.integer();
    }
    return { kind: "slice", start, end, step };
  }

  /** int = "0" / ["-"] DIGIT1 *DIGIT, within the I-JSON range. */
  private integer(): number | null {
    const match = /-?(?:0|[1-9]\d*)/y;
    match.lastIndex = this.i;
    const found = match.exec(this.s);
    if (!found) {
      if (this.s[this.i] === "-") this.fail();
      return null;
    }
    if (found[0] === "-0" || isDigit(this.s[this.i + found[0].length]))
      this.fail();
    const value = Number(found[0]);
    if (Math.abs(value) > MAX_SAFE) this.fail();
    this.i += found[0].length;
    return value;
  }

  private string(): string {
    const quote = this.s[this.i++];
    let out = "";
    for (;;) {
      const c = this.s[this.i];
      if (c === undefined) this.fail();
      if (c === quote) {
        this.i++;
        return out;
      }
      const code = c.charCodeAt(0);
      if (c === "\\") {
        this.i++;
        const e = this.s[this.i];
        const simple: Record<string, string> = {
          b: "\b",
          f: "\f",
          n: "\n",
          r: "\r",
          t: "\t",
          "/": "/",
          "\\": "\\",
        };
        if (this.eat("u")) {
          const high = this.hex4();
          if (high >= 0xd800 && high <= 0xdbff) {
            this.expect("\\");
            this.expect("u");
            const low = this.hex4(true);
            out += String.fromCharCode(high, low);
          } else out += String.fromCharCode(high);
        } else {
          if (e === quote) out += quote;
          else if (e !== undefined && Object.hasOwn(simple, e))
            out += simple[e];
          else this.fail();
          this.i++;
        }
        continue;
      }
      if (code < 0x20) this.fail();
      if (code >= 0xd800 && code <= 0xdbff) {
        const next = this.s.charCodeAt(this.i + 1);
        if (!(next >= 0xdc00 && next <= 0xdfff)) this.fail();
        out += this.s.slice(this.i, this.i + 2);
        this.i += 2;
        continue;
      }
      if (code >= 0xdc00 && code <= 0xdfff) this.fail();
      out += c;
      this.i++;
    }
  }

  private hex4(expectLowSurrogate = false): number {
    const text = this.s.slice(this.i, this.i + 4);
    for (let digit = 0; digit < 4; digit++) {
      if (!/[0-9a-fA-F]/.test(text[digit] ?? "")) {
        this.i += digit;
        this.fail();
      }
    }
    const code = parseInt(text, 16);
    const isLowSurrogate = code >= 0xdc00 && code <= 0xdfff;
    if (isLowSurrogate !== expectLowSurrogate) this.fail();
    this.i += 4;
    return code;
  }

  private logical(): Expr {
    let left = this.and();
    for (;;) {
      const save = this.i;
      this.blank();
      if (!this.eat("||")) {
        this.i = save;
        return left;
      }
      this.blank();
      left = { kind: "or", left, right: this.and() };
    }
  }

  private and(): Expr {
    let left = this.basic();
    for (;;) {
      const save = this.i;
      this.blank();
      if (!this.eat("&&")) {
        this.i = save;
        return left;
      }
      this.blank();
      left = { kind: "and", left, right: this.basic() };
    }
  }

  private basic(): Expr {
    if (this.eat("!")) {
      this.blank();
      if (this.s[this.i] === "(") return { kind: "not", expr: this.paren() };
      const c = this.s[this.i];
      if (c !== "$" && c !== "@" && !/[a-z]/.test(c ?? "")) this.fail();
      const start = this.i;
      const operand = this.primary();
      if (operand.kind === "literal") this.typeFail(start);
      return { kind: "not", expr: operand };
    }
    if (this.s[this.i] === "(") return this.paren();
    const leftStart = this.i;
    const left = this.primary();
    const save = this.i;
    this.blank();
    const op = (["==", "!=", "<=", ">=", "<", ">"] as const).find((o) =>
      this.s.startsWith(o, this.i),
    );
    if (!op) {
      this.i = save;
      return left;
    }
    this.i += op.length;
    this.blank();
    const rightStart = this.i;
    const right = this.primary();
    this.checkComparable(left, leftStart);
    this.checkComparable(right, rightStart);
    return { kind: "compare", op, left, right };
  }

  private paren(): Expr {
    this.expect("(");
    this.enter();
    this.blank();
    const expr = this.logical();
    this.blank();
    this.expect(")");
    this.depth--;
    return { kind: "paren", expr };
  }

  private primary(): Expr {
    const position = this.i;
    const c = this.s[this.i];
    if (c === "$" || c === "@") {
      this.enter();
      const query = this.query(c);
      this.depth--;
      return { kind: "query", query, singular: isSingular(query) };
    }
    if (c === '"' || c === "'")
      return { kind: "literal", value: this.string(), position };
    if (c === "-" || isDigit(c))
      return { kind: "literal", value: this.number(), position };
    const ident = /[a-z][a-z0-9_]*/y;
    ident.lastIndex = this.i;
    const found = ident.exec(this.s);
    if (!found) this.fail();
    const name = found[0];
    this.i += name.length;
    if (this.s[this.i] !== "(") {
      if (name === "true") return { kind: "literal", value: true, position };
      if (name === "false") return { kind: "literal", value: false, position };
      if (name === "null") return { kind: "literal", value: null, position };
      this.fail(position);
    }
    if (!Object.hasOwn(FUNCTIONS, name)) this.fail(position);
    this.i++;
    this.enter();
    this.blank();
    const args: Expr[] = [];
    const starts: number[] = [];
    if (this.s[this.i] !== ")") {
      for (;;) {
        starts.push(this.i);
        args.push(this.logical());
        this.blank();
        if (!this.eat(",")) break;
        this.blank();
      }
    }
    this.expect(")");
    this.depth--;
    const signature = FUNCTIONS[name as FunctionName];
    if (args.length !== signature.params.length) this.typeFail(position);
    signature.params.forEach((type, index) => {
      const arg = args[index];
      if (type === "value") this.checkComparable(arg, starts[index]);
      else if (type === "logical") this.checkLogical(arg);
      else if (!(
        arg.kind === "query" ||
        (arg.kind === "function" && FUNCTIONS[arg.name].result === "nodes")
      ))
        this.typeFail(starts[index]);
    });
    return { kind: "function", name: name as FunctionName, args, position };
  }

  private number(): number {
    const match = /-?((?:0|[1-9]\d*)(?:\.\d+)?)(?:[eE][-+]?\d+)?/y;
    match.lastIndex = this.i;
    const found = match.exec(this.s);
    if (!found) this.fail();
    this.i += found[0].length;
    const next = this.s[this.i];
    if (isDigit(next) || next === "." || next === "e" || next === "E")
      this.fail();
    const value = Number(found[0]);
    // Check only the significand for underflow: 0e-400 is genuinely zero.
    if (!Number.isFinite(value) || (value === 0 && /[1-9]/.test(found[1])))
      throw new JsonPathError("range", found.index);
    return value;
  }

  /** Logical positions accept tests and logical expressions, not values. */
  private checkLogical(expr: Expr) {
    switch (expr.kind) {
      case "and":
      case "or":
        this.checkLogical(expr.left);
        this.checkLogical(expr.right);
        return;
      case "not":
      case "paren":
        this.checkLogical(expr.expr);
        return;
      case "compare":
      case "query":
        return;
      case "function":
        if (FUNCTIONS[expr.name].result === "value")
          this.typeFail(expr.position);
        return;
      case "literal":
        this.typeFail(expr.position);
    }
  }

  /** Comparables are literals, singular queries and ValueType functions. */
  private checkComparable(expr: Expr, position: number) {
    if (expr.kind === "literal") return;
    if (expr.kind === "query" && expr.singular) return;
    if (expr.kind === "function" && FUNCTIONS[expr.name].result === "value")
      return;
    this.typeFail(position);
  }
}

function isSingular(query: Query) {
  return query.segments.every(
    (segment) =>
      !segment.descendant &&
      segment.selectors.length === 1 &&
      (segment.selectors[0].kind === "name" ||
        segment.selectors[0].kind === "index"),
  );
}

export type ParsedJsonPath = { readonly source: string; readonly query: Query };

export function parseJsonPath(text: string): ParsedJsonPath {
  if (typeof text !== "string" || text.length > MAX_JSONPATH_LENGTH)
    throw new JsonPathError("limit", 0);
  return { source: text, query: new Parser(text).parseRoot() };
}

/* ------------------------------------------------------------------ */
/* Evaluation                                                          */

const NOTHING = Symbol("nothing");
type Maybe = JsonPathValue | typeof NOTHING;
type Budget = { work: number };

type JsonPathObject = { [key: string]: JsonPathValue };
const isObject = (value: JsonPathValue): value is JsonPathObject =>
  value !== null && typeof value === "object" && !Array.isArray(value);

function spend(budget: Budget, amount = 1) {
  budget.work += amount;
  if (budget.work > MAX_WORK) throw new JsonPathError("limit", 0);
}

function children(node: JsonPathNode): JsonPathNode[] {
  const { value, location } = node;
  if (Array.isArray(value))
    return value.map((child, index) => ({
      value: child,
      location: [...location, index],
    }));
  if (isObject(value))
    return Object.keys(value).map((key) => ({
      value: value[key],
      location: [...location, key],
    }));
  return [];
}

// Apply selectors as we visit each node so unmatched paths can be released.
function* descendants(
  node: JsonPathNode,
  budget: Budget,
): Generator<JsonPathNode> {
  const stack = [node];
  while (stack.length) {
    const next = stack.pop()!;
    spend(budget);
    yield next;
    const kids = children(next);
    for (let i = kids.length - 1; i >= 0; i--) stack.push(kids[i]);
  }
}

function sliceIndexes(
  length: number,
  selector: Extract<Selector, { kind: "slice" }>,
): number[] {
  const step = selector.step ?? 1;
  if (step === 0) return [];
  const normalize = (i: number) => (i >= 0 ? i : length + i);
  const start = selector.start ?? (step >= 0 ? 0 : length - 1);
  const end = selector.end ?? (step >= 0 ? length : -length - 1);
  const indexes: number[] = [];
  if (step > 0) {
    const lower = Math.min(Math.max(normalize(start), 0), length);
    const upper = Math.min(Math.max(normalize(end), 0), length);
    for (let i = lower; i < upper; i += step) indexes.push(i);
  } else {
    const upper = Math.min(Math.max(normalize(start), -1), length - 1);
    const lower = Math.min(Math.max(normalize(end), -1), length - 1);
    for (let i = upper; lower < i; i += step) indexes.push(i);
  }
  return indexes;
}

function select(
  node: JsonPathNode,
  selector: Selector,
  root: JsonPathValue,
  budget: Budget,
): JsonPathNode[] {
  const { value, location } = node;
  switch (selector.kind) {
    case "name":
      return isObject(value) && Object.hasOwn(value, selector.name)
        ? [
            {
              value: value[selector.name],
              location: [...location, selector.name],
            },
          ]
        : [];
    case "wildcard":
      return children(node);
    case "index": {
      if (!Array.isArray(value)) return [];
      const index =
        selector.index >= 0 ? selector.index : value.length + selector.index;
      return index >= 0 && index < value.length
        ? [{ value: value[index], location: [...location, index] }]
        : [];
    }
    case "slice":
      if (!Array.isArray(value)) return [];
      return sliceIndexes(value.length, selector).map((index) => ({
        value: value[index],
        location: [...location, index],
      }));
    case "filter":
      return children(node).filter((child) => {
        spend(budget);
        return logical(selector.expr, child.value, root, budget);
      });
  }
}

function run(
  query: Query,
  current: JsonPathValue,
  root: JsonPathValue,
  budget: Budget,
): JsonPathNode[] {
  let nodes: JsonPathNode[] = [
    { value: query.relative ? current : root, location: [] },
  ];
  for (const segment of query.segments) {
    const next: JsonPathNode[] = [];
    for (const node of nodes) {
      const inputs = segment.descendant ? descendants(node, budget) : [node];
      for (const input of inputs)
        for (const selector of segment.selectors) {
          const selected = select(input, selector, root, budget);
          // A selector still costs a lookup when it matches nothing.
          spend(budget, Math.max(1, selected.length));
          for (const item of selected) next.push(item);
        }
    }
    if (next.length === 0) return next;
    nodes = next;
  }
  return nodes;
}

function deepEqual(
  a: JsonPathValue,
  b: JsonPathValue,
  budget: Budget,
): boolean {
  // Keep one cursor per open container so deep inputs don't consume the
  // call stack and wide arrays can still stop at the first mismatch.
  type Frame =
    | { left: JsonPathValue[]; right: JsonPathValue[]; keys: null; i: number }
    | {
        left: JsonPathObject;
        right: JsonPathObject;
        keys: string[];
        i: number;
      };
  const stack: Frame[] = [];
  function visit(left: JsonPathValue, right: JsonPathValue): boolean {
    spend(budget, 1 / STEPS_PER_WORK);
    if (typeof left === "string" && typeof right === "string")
      return (
        left.length === right.length &&
        compareCodePoints(left, right, budget) === 0
      );
    if (left === right) return true;
    if (Array.isArray(left) && Array.isArray(right)) {
      if (left.length !== right.length) return false;
      stack.push({ left, right, keys: null, i: 0 });
    } else if (isObject(left) && isObject(right)) {
      const keys = Object.keys(left);
      const size = Object.keys(right).length;
      spend(budget, keys.length + size);
      if (keys.length !== size) return false;
      stack.push({ left, right, keys, i: 0 });
    } else return false;
    return true;
  }
  if (!visit(a, b)) return false;
  while (stack.length) {
    const frame = stack[stack.length - 1];
    const i = frame.i++;
    if (frame.keys === null) {
      if (i === frame.left.length) stack.pop();
      else if (!visit(frame.left[i], frame.right[i])) return false;
    } else if (i === frame.keys.length) stack.pop();
    else {
      const key = frame.keys[i];
      if (
        !Object.hasOwn(frame.right, key) ||
        !visit(frame.left[key], frame.right[key])
      )
        return false;
    }
  }
  return true;
}

/** Strings order by Unicode scalar values, not UTF-16 code units. */
function compareCodePoints(a: string, b: string, budget: Budget) {
  let i = 0;
  let diff = 0;
  while (!diff && i < a.length && i < b.length) {
    const code = a.codePointAt(i)!;
    diff = code - b.codePointAt(i)!;
    i += code > 0xffff ? 2 : 1;
  }
  spend(budget, i / STEPS_PER_WORK);
  return diff || a.length - b.length;
}

function equal(a: Maybe, b: Maybe, budget: Budget) {
  if (a === NOTHING || b === NOTHING) return a === b;
  return deepEqual(a, b, budget);
}
function less(a: Maybe, b: Maybe, budget: Budget, inclusive = false) {
  if (typeof a === "string" && typeof b === "string") {
    const order = compareCodePoints(a, b, budget);
    return inclusive ? order <= 0 : order < 0;
  }
  if (typeof a === "number" && typeof b === "number")
    return inclusive ? a <= b : a < b;
  return inclusive && equal(a, b, budget);
}

function compare(op: CompareOp, a: Maybe, b: Maybe, budget: Budget) {
  switch (op) {
    case "==":
      return equal(a, b, budget);
    case "!=":
      return !equal(a, b, budget);
    case "<":
      return less(a, b, budget);
    case "<=":
      return less(a, b, budget, true);
    case ">":
      return less(b, a, budget);
    case ">=":
      return less(b, a, budget, true);
  }
}

function valueOf(
  expr: Expr,
  current: JsonPathValue,
  root: JsonPathValue,
  budget: Budget,
): Maybe {
  if (expr.kind === "literal") return expr.value;
  if (expr.kind === "query") {
    const nodes = run(expr.query, current, root, budget);
    return nodes.length === 1 ? nodes[0].value : NOTHING;
  }
  if (expr.kind === "function") {
    const result = callFunction(expr, current, root, budget);
    return typeof result === "boolean" &&
      FUNCTIONS[expr.name].result !== "value"
      ? NOTHING
      : (result as Maybe);
  }
  return NOTHING;
}

function callFunction(
  expr: Extract<Expr, { kind: "function" }>,
  current: JsonPathValue,
  root: JsonPathValue,
  budget: Budget,
): Maybe | boolean {
  const nodes = (arg: Expr) =>
    arg.kind === "query" ? run(arg.query, current, root, budget) : [];
  switch (expr.name) {
    case "length": {
      const v = valueOf(expr.args[0], current, root, budget);
      if (typeof v === "string") {
        spend(budget, v.length / STEPS_PER_WORK);
        return countCodePoints(v);
      }
      if (Array.isArray(v)) return v.length;
      if (v === NOTHING || !isObject(v)) return NOTHING;
      const size = Object.keys(v).length;
      spend(budget, size);
      return size;
    }
    case "count":
      return nodes(expr.args[0]).length;
    case "value": {
      const found = nodes(expr.args[0]);
      return found.length === 1 ? found[0].value : NOTHING;
    }
    case "match":
    case "search": {
      const text = valueOf(expr.args[0], current, root, budget);
      const pattern = valueOf(expr.args[1], current, root, budget);
      if (typeof text !== "string" || typeof pattern !== "string") return false;
      const regex = compileIRegexp(pattern);
      return (
        regex !== null &&
        testLinearRegExp(regex, text, expr.name === "match", (steps) =>
          spend(budget, steps / STEPS_PER_WORK),
        )
      );
    }
  }
}

function logical(
  expr: Expr,
  current: JsonPathValue,
  root: JsonPathValue,
  budget: Budget,
): boolean {
  switch (expr.kind) {
    case "or":
      return (
        logical(expr.left, current, root, budget) ||
        logical(expr.right, current, root, budget)
      );
    case "and":
      return (
        logical(expr.left, current, root, budget) &&
        logical(expr.right, current, root, budget)
      );
    case "not":
      return !logical(expr.expr, current, root, budget);
    case "paren":
      return logical(expr.expr, current, root, budget);
    case "compare":
      return compare(
        expr.op,
        valueOf(expr.left, current, root, budget),
        valueOf(expr.right, current, root, budget),
        budget,
      );
    case "query":
      return run(expr.query, current, root, budget).length > 0;
    case "function": {
      if (FUNCTIONS[expr.name].result === "nodes")
        return (
          expr.args[0]?.kind === "query" &&
          run(expr.args[0].query, current, root, budget).length > 0
        );
      return callFunction(expr, current, root, budget) === true;
    }
    default:
      return false;
  }
}

/** Evaluates a query against a JSON value, returning nodes in RFC order. */
export function queryJsonPath(
  query: string | ParsedJsonPath,
  document: JsonPathValue,
): JsonPathNode[] {
  const parsed = typeof query === "string" ? parseJsonPath(query) : query;
  return run(parsed.query, document, document, { work: 0 });
}

/** RFC 9535 §2.7 Normalized Path, e.g. $['paths']['/pets'][0]. */
export function formatNormalizedPath(location: JsonPathLocation): string {
  return (
    "$" +
    location
      .map((part) =>
        typeof part === "number"
          ? `[${part}]`
          : `['${part.replace(/[\u0000-\u001f'\\]/g, (c) => {
              const named: Record<string, string> = {
                "\b": "\\b",
                "\f": "\\f",
                "\n": "\\n",
                "\r": "\\r",
                "\t": "\\t",
                "'": "\\'",
                "\\": "\\\\",
              };
              return (
                named[c] ??
                `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`
              );
            })}']`,
      )
      .join("")
  );
}

/* ------------------------------------------------------------------ */
/* RFC 9485 I-Regexp → ECMAScript (u flag)                             */

const regexCache = new Map<string, LinearRegExp | null>();
const CATEGORY =
  /^(?:L[lmotu]?|M[cen]?|N[dlo]?|P[c-fios]?|Z[lps]?|S[ckmo]?|C[cfno]?)$/;
const SINGLE_ESCAPES = "()*+-.?[\\]^{|}nrt";

/** Translates an I-Regexp, or returns null when it is not one. */
export function translateIRegexp(pattern: string): string | null {
  const chars = Array.from(pattern);
  if (chars.some((c) => /^[\ud800-\udfff]$/.test(c))) return null;
  let i = 0;
  const fail = (): never => {
    throw new Error("i-regexp");
  };
  const singleEscape = (inClass: boolean): string => {
    const c = chars[i++];
    if (c === undefined || !SINGLE_ESCAPES.includes(c)) fail();
    if (c === "n") return "\\n";
    if (c === "r") return "\\r";
    if (c === "t") return "\\t";
    if (c === "-") return inClass ? "\\-" : "-";
    return `\\${c}`;
  };
  const property = (): string => {
    const kind = chars[i++];
    if (chars[i++] !== "{") fail();
    let name = "";
    while (chars[i] !== undefined && chars[i] !== "}") name += chars[i++];
    if (chars[i++] !== "}" || !CATEGORY.test(name)) fail();
    return `\\${kind}{${name}}`;
  };
  const classChar = (): string => {
    const c = chars[i];
    if (c === undefined || c === "-" || c === "[" || c === "]") fail();
    if (c === "\\") {
      i++;
      if (chars[i] === "p" || chars[i] === "P") fail();
      return singleEscape(true);
    }
    i++;
    return c;
  };
  const charClass = (): string => {
    i++;
    let out = "[";
    if (chars[i] === "^") {
      out += "^";
      i++;
    }
    let first = true;
    for (;;) {
      const c = chars[i];
      if (c === undefined) fail();
      if (c === "]") {
        if (first) fail();
        i++;
        return out + "]";
      }
      if (c === "-" && (first || chars[i + 1] === "]")) {
        out += "\\-";
        i++;
        first = false;
        continue;
      }
      if (c === "\\" && (chars[i + 1] === "p" || chars[i + 1] === "P")) {
        i++;
        out += property();
        first = false;
        continue;
      }
      const start = classChar();
      if (chars[i] === "-" && chars[i + 1] !== "]") {
        i++;
        out += `${start}-${classChar()}`;
      } else out += start;
      first = false;
    }
  };
  const atom = (): string | null => {
    const c = chars[i];
    if (c === undefined || c === "|" || c === ")") return null;
    if (c === "(") {
      i++;
      const inner = expression();
      if (chars[i++] !== ")") fail();
      return `(?:${inner})`;
    }
    if (c === ".") {
      i++;
      return "[^\\n\\r]";
    }
    if (c === "[") return charClass();
    if (c === "\\") {
      i++;
      if (chars[i] === "p" || chars[i] === "P") return property();
      return singleEscape(false);
    }
    if ("*+?{}]".includes(c)) fail();
    i++;
    // The JSONPath compliance suite treats ^ and $ as anchors, which are
    // no-ops at the ends of a match() pattern; ECMAScript does the same.
    return c;
  };
  const quantifier = (): string => {
    const c = chars[i];
    if (c === "*" || c === "+" || c === "?") {
      i++;
      return c;
    }
    if (c !== "{") return "";
    let text = "";
    i++;
    while (chars[i] !== undefined && chars[i] !== "}") text += chars[i++];
    if (chars[i++] !== "}" || !/^\d+(?:,\d*)?$/.test(text)) fail();
    return `{${text}}`;
  };
  const expression = (): string => {
    const branches: string[] = [];
    for (;;) {
      let branch = "";
      for (;;) {
        const piece = atom();
        if (piece === null) break;
        branch += piece + quantifier();
      }
      branches.push(branch);
      if (chars[i] !== "|") return branches.join("|");
      i++;
    }
  };
  try {
    const out = expression();
    return i === chars.length ? out : null;
  } catch {
    return null;
  }
}

function compileIRegexp(pattern: string): LinearRegExp | null {
  const cached = regexCache.get(pattern);
  if (cached !== undefined) return cached;
  const translated = translateIRegexp(pattern);
  let regex: LinearRegExp | null = null;
  if (translated !== null) {
    try {
      // ECMAScript rejects the remaining errors, such as reversed ranges. It
      // only validates: its backtracking could take exponential time.
      new RegExp(translated, "u");
      regex = compileLinearRegExp(translated);
    } catch (error) {
      if (error instanceof LinearRegExpLimitError)
        throw new JsonPathError("limit", 0);
    }
  }
  if (regexCache.size > 256) regexCache.clear();
  regexCache.set(pattern, regex);
  return regex;
}
