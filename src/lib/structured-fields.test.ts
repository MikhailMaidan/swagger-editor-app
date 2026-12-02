import { describe, expect, it } from "vitest";
import {
  canonicalizeSfField,
  decodeBase64,
  findSfDictionaryDuplicateKeys,
  encodeBase64,
  parseSfDictionary,
  parseSfItem,
  parseSfList,
  serializeSfBareItem,
  serializeSfDictionary,
  serializeSfItem,
} from "./structured-fields";

// jsdom and Node use different Uint8Array realms; compare plain bytes.
const bytes = (text: string) => [...new TextEncoder().encode(text)];
const plain = (value: unknown) =>
  JSON.parse(
    JSON.stringify(value, (_, v) =>
      ArrayBuffer.isView(v) ? [...(v as Uint8Array)] : v,
    ),
  );

describe("RFC 9651 Structured Field Values", () => {
  it("parses every bare item type with parameters", () => {
    expect(
      plain(
        parseSfList(
          '1, -2.5, "s\\"q", tok/en:x, :aGk=:, ?0, @1659578233, %"f%c3%bc"',
        ),
      ),
    ).toEqual(
      plain([
        { value: { type: "integer", value: 1 }, params: [] },
        { value: { type: "decimal", value: -2.5 }, params: [] },
        { value: { type: "string", value: 's"q' }, params: [] },
        { value: { type: "token", value: "tok/en:x" }, params: [] },
        { value: { type: "binary", value: bytes("hi") }, params: [] },
        { value: { type: "boolean", value: false }, params: [] },
        { value: { type: "date", value: 1659578233 }, params: [] },
        { value: { type: "displaystring", value: "fü" }, params: [] },
      ]),
    );
    expect(parseSfItem("abc;a=1;b;a=2")).toEqual({
      value: { type: "token", value: "abc" },
      params: [
        ["a", { type: "integer", value: 2 }],
        ["b", { type: "boolean", value: true }],
      ],
    });
  });

  it("re-serializes strictly, as RFC 9421's sf parameter needs", () => {
    expect(
      canonicalizeSfField(
        "a=1,    b=2;x=1;y=2,   c=(a   b   c), d",
        "dictionary",
      ),
    ).toBe("a=1, b=2;x=1;y=2, c=(a b c), d");
    expect(canonicalizeSfField('  ("a"  b);q=?1 ,  ?1;x  ', "list")).toBe(
      '("a" b);q, ?1;x',
    );
    const dictionary = parseSfDictionary("a=1, b, a=3");
    expect(serializeSfDictionary(dictionary)).toBe("a=3, b");
  });

  it("rounds decimals half to even on their written digits", () => {
    const decimal = (value: number) =>
      serializeSfBareItem({ type: "decimal", value });
    expect(decimal(2)).toBe("2.0");
    expect(decimal(1.25)).toBe("1.25");
    expect(decimal(0.0005)).toBe("0.0");
    expect(decimal(0.0015)).toBe("0.002");
    expect(decimal(0.5015)).toBe("0.502");
    expect(decimal(-0.0001)).toBe("0.0");
    expect(() => decimal(1e12)).toThrow();
    expect(() =>
      serializeSfBareItem({ type: "integer", value: 1_000_000_000_000_000 }),
    ).toThrow();
  });

  it("serializes display strings and rejects non-ASCII plain strings", () => {
    expect(serializeSfBareItem({ type: "displaystring", value: 'ü "%' })).toBe(
      '%"%c3%bc %22%25"',
    );
    expect(() => serializeSfBareItem({ type: "string", value: "ü" })).toThrow();
    expect(serializeSfItem(parseSfItem("@-1"))).toBe("@-1");
  });

  it.each([
    "a =1",
    "a=1,",
    '"unterminated',
    "1.",
    "1.1234",
    "1234567890123456",
    "?2",
    "@1.5",
    '%"%C3%BC"',
    "(a,b)",
    "A=1",
  ])("rejects %s", (text) => {
    expect(() =>
      text.includes("=") && !text.startsWith('"')
        ? parseSfDictionary(text)
        : parseSfList(text),
    ).toThrow();
  });

  it("reports repeated dictionary keys while parsing keeps the last value", () => {
    expect(findSfDictionaryDuplicateKeys("a=1, b, a=2, b=3, c")).toEqual([
      "a",
      "b",
    ]);
    expect(findSfDictionaryDuplicateKeys("a=1, b=2")).toEqual([]);
    expect(serializeSfDictionary(parseSfDictionary("a=1, b, a=2"))).toBe(
      "a=2, b",
    );
    expect(() => findSfDictionaryDuplicateKeys("a=1,")).toThrow();
  });

  it("decodes base64 leniently and encodes with padding", () => {
    expect([...decodeBase64("aGk")!]).toEqual([104, 105]);
    expect([...decodeBase64("aGl=")!]).toEqual([104, 105]);
    expect(decodeBase64("a*b")).toBeNull();
    expect(encodeBase64(new Uint8Array([255, 0]))).toBe("/wA=");
  });
});
