/** RFC 9651 Structured Field Values for HTTP (obsoletes RFC 8941): parsing
 * and strict serialization of Items, Lists and Dictionaries, including the
 * Date and Display String types. */

export type SfBareItem =
  | { type: "integer"; value: number }
  | { type: "decimal"; value: number }
  | { type: "string"; value: string }
  | { type: "token"; value: string }
  | { type: "binary"; value: Uint8Array }
  | { type: "boolean"; value: boolean }
  | { type: "date"; value: number }
  | { type: "displaystring"; value: string };
export type SfParameters = [string, SfBareItem][];
export type SfItem = { value: SfBareItem; params: SfParameters };
export type SfInnerList = { items: SfItem[]; params: SfParameters };
export type SfMember = SfItem | SfInnerList;
export type SfList = SfMember[];
export type SfDictionary = [string, SfMember][];
export type SfFieldType = "item" | "list" | "dictionary";

export class SfError extends Error {
  constructor(public position: number) {
    super("structured-field");
    this.name = "SfError";
  }
}

export const isInnerList = (member: SfMember): member is SfInnerList =>
  "items" in member;

const MAX_INTEGER = 999_999_999_999_999;
const KEY = /^[a-z*][a-z0-9_\-.*]*$/;
const TOKEN = /^[A-Za-z*][!#$%&'*+\-.^_`|~0-9A-Za-z:/]*$/;
const TCHAR = /[!#$%&'*+\-.^_`|~0-9A-Za-z:/]/;
const BASE64 =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

export function encodeBase64(bytes: Uint8Array): string {
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const n =
      (bytes[i] << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0);
    out +=
      BASE64[(n >> 18) & 63] +
      BASE64[(n >> 12) & 63] +
      (i + 1 < bytes.length ? BASE64[(n >> 6) & 63] : "=") +
      (i + 2 < bytes.length ? BASE64[n & 63] : "=");
  }
  return out;
}

/** Lenient as RFC 9651 recommends: padding and non-zero pad bits are
 * accepted. Returns null for characters outside the base64 alphabet. */
export function decodeBase64(text: string): Uint8Array | null {
  const clean = text.replace(/=+$/, "");
  if (!/^[A-Za-z0-9+/]*$/.test(clean) || clean.length % 4 === 1) return null;
  const out: number[] = [];
  let buffer = 0;
  let bits = 0;
  for (const c of clean) {
    buffer = (buffer << 6) | BASE64.indexOf(c);
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out.push((buffer >> bits) & 0xff);
    }
  }
  return new Uint8Array(out);
}

class SfParser {
  i = 0;
  /** Dictionary keys seen more than once (the last value still wins). */
  duplicateKeys: string[] = [];
  constructor(readonly s: string) {}
  fail(): never {
    throw new SfError(this.i);
  }
  peek() {
    return this.s[this.i];
  }
  spaces() {
    while (this.s[this.i] === " ") this.i++;
  }
  ows() {
    while (this.s[this.i] === " " || this.s[this.i] === "\t") this.i++;
  }
  done() {
    return this.i >= this.s.length;
  }

  list(): SfList {
    const members: SfList = [];
    while (!this.done()) {
      members.push(this.member());
      this.ows();
      if (this.done()) return members;
      if (this.s[this.i++] !== ",") this.fail();
      this.ows();
      if (this.done()) this.fail();
    }
    return members;
  }

  dictionary(): SfDictionary {
    const entries: SfDictionary = [];
    while (!this.done()) {
      const key = this.key();
      let member: SfMember;
      if (this.peek() === "=") {
        this.i++;
        member = this.member();
      } else
        member = {
          value: { type: "boolean", value: true },
          params: this.params(),
        };
      const existing = entries.findIndex(([name]) => name === key);
      if (existing >= 0) {
        entries[existing][1] = member;
        this.duplicateKeys.push(key);
      } else entries.push([key, member]);
      this.ows();
      if (this.done()) return entries;
      if (this.s[this.i++] !== ",") this.fail();
      this.ows();
      if (this.done()) this.fail();
    }
    return entries;
  }

  member(): SfMember {
    return this.peek() === "(" ? this.innerList() : this.item();
  }

  innerList(): SfInnerList {
    this.i++;
    const items: SfItem[] = [];
    while (!this.done()) {
      this.spaces();
      if (this.peek() === ")") {
        this.i++;
        return { items, params: this.params() };
      }
      items.push(this.item());
      const c = this.peek();
      if (c !== " " && c !== ")") this.fail();
    }
    this.fail();
  }

  item(): SfItem {
    return { value: this.bare(), params: this.params() };
  }

  params(): SfParameters {
    const params: SfParameters = [];
    while (this.peek() === ";") {
      this.i++;
      this.spaces();
      const key = this.key();
      let value: SfBareItem = { type: "boolean", value: true };
      if (this.peek() === "=") {
        this.i++;
        value = this.bare();
      }
      const existing = params.findIndex(([name]) => name === key);
      if (existing >= 0) params[existing][1] = value;
      else params.push([key, value]);
    }
    return params;
  }

  key(): string {
    const start = this.i;
    if (!/[a-z*]/.test(this.peek() ?? "")) this.fail();
    this.i++;
    while (/[a-z0-9_\-.*]/.test(this.peek() ?? "")) this.i++;
    return this.s.slice(start, this.i);
  }

  bare(): SfBareItem {
    const c = this.peek();
    if (c === "-" || (c !== undefined && c >= "0" && c <= "9"))
      return this.number();
    if (c === '"') return { type: "string", value: this.string() };
    if (c !== undefined && /[A-Za-z*]/.test(c))
      return { type: "token", value: this.token() };
    if (c === ":") return { type: "binary", value: this.binary() };
    if (c === "?") return { type: "boolean", value: this.boolean() };
    if (c === "@") {
      this.i++;
      const number = this.number();
      if (number.type !== "integer") this.fail();
      return { type: "date", value: number.value };
    }
    if (c === "%") return { type: "displaystring", value: this.display() };
    this.fail();
  }

  number(): SfBareItem {
    let type: "integer" | "decimal" = "integer";
    let sign = 1;
    let text = "";
    if (this.peek() === "-") {
      this.i++;
      sign = -1;
    }
    const first = this.peek();
    if (first === undefined || first < "0" || first > "9") this.fail();
    while (!this.done()) {
      const c = this.s[this.i];
      if (c >= "0" && c <= "9") text += c;
      else if (type === "integer" && c === ".") {
        if (text.length > 12) this.fail();
        text += c;
        type = "decimal";
      } else break;
      this.i++;
      if (type === "integer" && text.length > 15) this.fail();
      if (type === "decimal" && text.length > 16) this.fail();
    }
    if (type === "integer") return { type, value: sign * Number(text) || 0 };
    if (text.endsWith(".") || text.split(".")[1].length > 3) this.fail();
    return { type, value: sign * Number(text) || 0 };
  }

  string(): string {
    this.i++;
    let out = "";
    while (!this.done()) {
      const c = this.s[this.i++];
      if (c === "\\") {
        const next = this.s[this.i++];
        if (next !== '"' && next !== "\\") this.fail();
        out += next;
      } else if (c === '"') return out;
      else {
        const code = c.charCodeAt(0);
        if (code < 0x20 || code > 0x7e) this.fail();
        out += c;
      }
    }
    this.fail();
  }

  token(): string {
    const start = this.i++;
    while (!this.done() && TCHAR.test(this.s[this.i])) this.i++;
    return this.s.slice(start, this.i);
  }

  binary(): Uint8Array {
    this.i++;
    const end = this.s.indexOf(":", this.i);
    if (end < 0) this.fail();
    const bytes = decodeBase64(this.s.slice(this.i, end));
    if (!bytes) this.fail();
    this.i = end + 1;
    return bytes;
  }

  boolean(): boolean {
    this.i++;
    const c = this.s[this.i++];
    if (c === "1") return true;
    if (c === "0") return false;
    this.fail();
  }

  display(): string {
    this.i++;
    if (this.s[this.i++] !== '"') this.fail();
    const bytes: number[] = [];
    while (!this.done()) {
      const c = this.s[this.i++];
      const code = c.charCodeAt(0);
      if (code < 0x20 || code > 0x7e) this.fail();
      if (c === "%") {
        const hex = this.s.slice(this.i, this.i + 2);
        if (!/^[0-9a-f]{2}$/.test(hex)) this.fail();
        bytes.push(parseInt(hex, 16));
        this.i += 2;
      } else if (c === '"') {
        try {
          return new TextDecoder("utf-8", { fatal: true }).decode(
            new Uint8Array(bytes),
          );
        } catch {
          this.fail();
        }
      } else bytes.push(code);
    }
    this.fail();
  }
}

function parseField<T>(text: string, run: (parser: SfParser) => T): T {
  const parser = new SfParser(text);
  parser.spaces();
  const value = run(parser);
  parser.spaces();
  if (!parser.done()) parser.fail();
  return value;
}

export const parseSfItem = (text: string) =>
  parseField(text, (parser) => parser.item());
export const parseSfList = (text: string) =>
  parseField(text, (parser) => parser.list());
export const parseSfDictionary = (text: string) =>
  parseField(text, (parser) => parser.dictionary());

/** Keys that occur more than once in a Dictionary. Parsing keeps the last
 * value, as RFC 9651 requires, but some protocols forbid repeats; for
 * example RFC 9421 signature labels must be unique across field values. */
export function findSfDictionaryDuplicateKeys(text: string): string[] {
  const parser = new SfParser(text);
  parser.spaces();
  parser.dictionary();
  parser.spaces();
  if (!parser.done()) parser.fail();
  return [...new Set(parser.duplicateKeys)];
}

/* ------------------------------------------------------------------ */
/* Serialization (RFC 9651 §4.1)                                       */

function serializeInteger(value: number) {
  if (!Number.isInteger(value) || Math.abs(value) > MAX_INTEGER)
    throw new SfError(0);
  return String(value);
}

/** Exact decimal digits of a number's shortest round-trip representation. */
function decimalDigits(value: number): { integer: string; fraction: string } {
  const [mantissa, exponentText] = Math.abs(value).toString().split("e");
  const exponent = Number(exponentText ?? 0);
  const [whole, frac = ""] = mantissa.split(".");
  const digits = whole + frac;
  const point = whole.length + exponent;
  if (point <= 0)
    return { integer: "0", fraction: "0".repeat(-point) + digits };
  if (point >= digits.length)
    return {
      integer: digits + "0".repeat(point - digits.length),
      fraction: "",
    };
  return { integer: digits.slice(0, point), fraction: digits.slice(point) };
}

function serializeDecimal(value: number) {
  if (!Number.isFinite(value)) throw new SfError(0);
  // Round to three places, half to even, on the decimal digits the value is
  // written with (so 0.5015 is a tie even though its float is slightly less).
  const { integer, fraction } = decimalDigits(value);
  let kept = BigInt(integer + fraction.slice(0, 3).padEnd(3, "0"));
  const rest = fraction.slice(3);
  if (/[1-9]/.test(rest)) {
    const tie = /^50*$/.test(rest);
    const odd = kept % BigInt(2) === BigInt(1);
    if (rest[0] > "5" || (rest[0] === "5" && !tie) || (tie && odd))
      kept += BigInt(1);
  }
  const text = kept.toString().padStart(4, "0");
  const integerPart = text.slice(0, -3);
  if (integerPart.length > 12) throw new SfError(0);
  const fractionPart = text.slice(-3).replace(/0+$/, "") || "0";
  const negative = value < 0 && kept !== BigInt(0);
  return `${negative ? "-" : ""}${integerPart}.${fractionPart}`;
}

export function serializeSfBareItem(item: SfBareItem): string {
  switch (item.type) {
    case "integer":
      return serializeInteger(item.value);
    case "decimal":
      return serializeDecimal(item.value);
    case "string":
      if (!/^[\x20-\x7e]*$/.test(item.value)) throw new SfError(0);
      return `"${item.value.replace(/[\\"]/g, (c) => `\\${c}`)}"`;
    case "token":
      if (!TOKEN.test(item.value)) throw new SfError(0);
      return item.value;
    case "binary":
      return `:${encodeBase64(item.value)}:`;
    case "boolean":
      return item.value ? "?1" : "?0";
    case "date":
      return `@${serializeInteger(item.value)}`;
    case "displaystring": {
      let out = '%"';
      for (const byte of new TextEncoder().encode(item.value)) {
        out +=
          byte === 0x25 || byte === 0x22 || byte < 0x20 || byte > 0x7e
            ? `%${byte.toString(16).padStart(2, "0")}`
            : String.fromCharCode(byte);
      }
      return `${out}"`;
    }
  }
}

export function serializeSfParams(params: SfParameters): string {
  return params
    .map(([key, value]) => {
      if (!KEY.test(key)) throw new SfError(0);
      return value.type === "boolean" && value.value
        ? `;${key}`
        : `;${key}=${serializeSfBareItem(value)}`;
    })
    .join("");
}

export function serializeSfItem(item: SfItem): string {
  return serializeSfBareItem(item.value) + serializeSfParams(item.params);
}

export function serializeSfMember(member: SfMember): string {
  return isInnerList(member)
    ? `(${member.items.map(serializeSfItem).join(" ")})${serializeSfParams(member.params)}`
    : serializeSfItem(member);
}

export function serializeSfList(list: SfList): string {
  return list.map(serializeSfMember).join(", ");
}

export function serializeSfDictionary(dictionary: SfDictionary): string {
  return dictionary
    .map(([key, member]) => {
      if (!KEY.test(key)) throw new SfError(0);
      return !isInnerList(member) &&
        member.value.type === "boolean" &&
        member.value.value
        ? `${key}${serializeSfParams(member.params)}`
        : `${key}=${serializeSfMember(member)}`;
    })
    .join(", ");
}

/** Parses then strictly re-serializes a field value of a known type. */
export function canonicalizeSfField(text: string, type: SfFieldType): string {
  if (type === "item") return serializeSfItem(parseSfItem(text));
  if (type === "list") return serializeSfList(parseSfList(text));
  return serializeSfDictionary(parseSfDictionary(text));
}
