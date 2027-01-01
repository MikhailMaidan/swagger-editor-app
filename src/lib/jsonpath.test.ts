import { describe, expect, it } from "vitest";
import {
  JsonPathError,
  formatNormalizedPath,
  parseJsonPath,
  queryJsonPath,
  translateIRegexp,
  type JsonPathValue,
} from "./jsonpath";

// RFC 9535 §1.5, Figure 1.
const store: JsonPathValue = {
  store: {
    book: [
      {
        category: "reference",
        author: "Nigel Rees",
        title: "Sayings of the Century",
        price: 8.95,
      },
      {
        category: "fiction",
        author: "Evelyn Waugh",
        title: "Sword of Honour",
        price: 12.99,
      },
      {
        category: "fiction",
        author: "Herman Melville",
        title: "Moby Dick",
        isbn: "0-553-21311-3",
        price: 8.99,
      },
      {
        category: "fiction",
        author: "J. R. R. Tolkien",
        title: "The Lord of the Rings",
        isbn: "0-395-19395-8",
        price: 22.99,
      },
    ],
    bicycle: { color: "red", price: 399 },
  },
};
const values = (query: string, document: JsonPathValue = store) =>
  queryJsonPath(query, document).map((node) => node.value);
const paths = (query: string, document: JsonPathValue = store) =>
  queryJsonPath(query, document).map((node) =>
    formatNormalizedPath(node.location),
  );
const titles = (query: string) =>
  values(query).map((book) => (book as { title: string }).title);

describe("RFC 9535 JSONPath", () => {
  it("evaluates the RFC's bookstore examples in document order", () => {
    expect(values("$.store.book[*].author")).toEqual([
      "Nigel Rees",
      "Evelyn Waugh",
      "Herman Melville",
      "J. R. R. Tolkien",
    ]);
    expect(values("$..author")).toHaveLength(4);
    expect(values("$.store..price")).toEqual([8.95, 12.99, 8.99, 22.99, 399]);
    expect(titles("$..book[2]")).toEqual(["Moby Dick"]);
    expect(titles("$..book[-1]")).toEqual(["The Lord of the Rings"]);
    expect(titles("$..book[0,1]")).toEqual(titles("$..book[:2]"));
    expect(titles("$..book[?@.isbn]")).toEqual([
      "Moby Dick",
      "The Lord of the Rings",
    ]);
    expect(titles("$..book[?@.price<10]")).toEqual([
      "Sayings of the Century",
      "Moby Dick",
    ]);
    expect(paths("$.store.bicycle.color")).toEqual([
      "$['store']['bicycle']['color']",
    ]);
  });

  it("keeps descendant matches in depth-first order with independent paths", () => {
    const doc: JsonPathValue = {
      branches: [{ target: 1, child: { target: 2 } }, { target: 3 }],
      target: 0,
    };
    expect(queryJsonPath("$..target", doc)).toEqual([
      { value: 0, location: ["target"] },
      { value: 1, location: ["branches", 0, "target"] },
      { value: 2, location: ["branches", 0, "child", "target"] },
      { value: 3, location: ["branches", 1, "target"] },
    ]);
    expect(values("$..['target','target']", doc)).toEqual([
      0, 0, 1, 1, 2, 2, 3, 3,
    ]);
  });

  it("finds a single descendant at the end of a deep path", () => {
    let doc: JsonPathValue = { target: 42 };
    for (let i = 0; i < 3500; i++) doc = { child: doc };
    const matches = queryJsonPath("$..target", doc);
    expect(matches).toHaveLength(1);
    expect(matches[0].value).toBe(42);
    expect(matches[0].location).toEqual([
      ...Array(3500).fill("child"),
      "target",
    ]);
  });

  it("implements slices with negative steps and clamped bounds", () => {
    const letters = ["a", "b", "c", "d", "e", "f", "g"];
    expect(values("$[1:3]", letters)).toEqual(["b", "c"]);
    expect(values("$[5:]", letters)).toEqual(["f", "g"]);
    expect(values("$[1:5:2]", letters)).toEqual(["b", "d"]);
    expect(values("$[5:1:-2]", letters)).toEqual(["f", "d"]);
    expect(values("$[::-1]", letters)).toEqual([...letters].reverse());
    expect(values("$[-100:100:0]", letters)).toEqual([]);
  });

  it("supports the standard functions with I-Regexp matching", () => {
    const doc: JsonPathValue = [
      { name: "alpha", tags: ["x", "y"] },
      { name: "Beta", tags: [] },
      { name: "gamma", tags: ["x"] },
    ];
    expect(values("$[?length(@.tags) >= 1].name", doc)).toEqual([
      "alpha",
      "gamma",
    ]);
    expect(values("$[?count(@.tags[*]) == 0].name", doc)).toEqual(["Beta"]);
    expect(values("$[?match(@.name, '[a-z]+a')].name", doc)).toEqual([
      "alpha",
      "gamma",
    ]);
    expect(values("$[?search(@.name, 'et')].name", doc)).toEqual(["Beta"]);
    expect(values("$[?value(@.tags[0]) == 'x'].name", doc)).toEqual([
      "alpha",
      "gamma",
    ]);
    // I-Regexp "." excludes only \n and \r, and matches whole code points.
    expect(values("$[?match(@, 'a.b')]", ["a b", "a\nb", "a😀b"])).toEqual([
      "a b",
      "a😀b",
    ]);
    expect(translateIRegexp("\\p{Lu}[^a-c\\-]{2,}")).toBe(
      "\\p{Lu}[^a-c\\-]{2,}",
    );
    expect(translateIRegexp("(?=a)")).toBeNull();
    expect(translateIRegexp("\\d")).toBeNull();
  });

  it("counts code points in string length filters and error positions", () => {
    const strings = ["", "😀", "a🚀", "e\u0301", "abc"];
    expect(values("$[?length(@) == 2]", strings)).toEqual(["a🚀", "e\u0301"]);
    const query = "$.😀🚀[";
    expect(
      new JsonPathError("syntax", query.length).characterNumber(query),
    ).toBe(6);
  });

  it.each(["\n", "\r\n", "\r"])(
    "counts blank lines and Unicode columns with %j line breaks",
    (newline) => {
      const prefix = ["$", "", ".🚀"].join(newline);
      expect(
        new JsonPathError("syntax", prefix.length).lineAndColumn(prefix + "["),
      ).toEqual({
        line: 3,
        column: 3,
      });
      const incomplete = "$[" + newline;
      expect(
        new JsonPathError("syntax", incomplete.length).lineAndColumn(
          incomplete,
        ),
      ).toEqual({
        line: 2,
        column: 1,
      });
    },
  );

  it("compares strings by Unicode scalar value and treats missing as Nothing", () => {
    // U+FF61 sorts after U+1F600 in UTF-16 units but before it by code point.
    expect(values("$[?@ < '😀']", ["｡", "\u{1f601}"])).toEqual(["｡"]);
    expect(values("$[?@.a == @.b]", [{}, { a: 1 }, { a: 1, b: 1 }])).toEqual([
      {},
      { a: 1, b: 1 },
    ]);
    expect(values("$[?@.a != 1]", [{}, { a: 1 }, { a: 2 }])).toEqual([
      {},
      { a: 2 },
    ]);
  });

  it.each(["1e-400", "-0.5E-999", "1e309", "-2E+400"])(
    "rejects out-of-range filter literal %s at its start",
    (literal) => {
      const query = `$[?@ == ${literal}]`;
      expect(() => values(query, [0])).toThrow(
        expect.objectContaining({
          code: "range",
          position: query.indexOf(literal),
        }),
      );
    },
  );

  it("preserves zero and representable numbers at the limits of filter precision", () => {
    const numbers = [0, Number.MIN_VALUE, Number.MAX_VALUE];
    expect(values("$[?@ == -0.00E-999]", numbers)).toEqual([0]);
    expect(values("$[?@ == 5e-324]", numbers)).toEqual([Number.MIN_VALUE]);
    expect(values("$[?@ == 1.7976931348623157e308]", numbers)).toEqual([
      Number.MAX_VALUE,
    ]);
  });

  it("writes Normalized Paths with the RFC's escapes", () => {
    expect(formatNormalizedPath(["it's", "a\\b", "\u000b", "\n", 3])).toBe(
      "$['it\\'s']['a\\\\b']['\\u000b']['\\n'][3]",
    );
    // Normalized paths are themselves queries that select the same node.
    const doc = { "it's": { "a\\b": ["x"] } };
    const [node] = queryJsonPath("$..*[0]", doc);
    expect(values(formatNormalizedPath(node.location), doc)).toEqual(["x"]);
  });

  it.each([
    "$",
    "$.a.b",
    "$['a', 'b']",
    "$[?@.a == 'x' && (@.b || !@.c)]",
    "$[?length(@) > 1]",
    "$ .a",
  ])("accepts %s", (query) => {
    expect(() => parseJsonPath(query)).not.toThrow();
  });

  it.each([
    [" $", "syntax"],
    ["$ ", "syntax"],
    ["$. a", "syntax"],
    ["$[01]", "syntax"],
    ["$[-0]", "syntax"],
    ["$[9007199254740992]", "syntax"],
    ["$['\\'']".replace("\\'", "\\x"), "syntax"],
    ["$[?@.a == $..b]", "type"],
    ["$[?length(@)]", "type"],
    ["$[?count(1) == 1]", "type"],
    ["$[?match(@.a)]", "type"],
    ["$[?1]", "type"],
    ["$[?unknown(@)]", "syntax"],
  ])("rejects %s as a %s error", (query, code) => {
    expect(() => parseJsonPath(query)).toThrow(
      expect.objectContaining({ code }) as JsonPathError,
    );
  });

  it.each([
    ["$['\\x']", 4],
    ["$['a\\", 5],
    ['$["\\u12Z4"]', 7],
    ["$['\\u12", 7],
    ["$['\\uDC00']", 5],
    ["$['\\uD83D\\x']", 10],
    ["$['\\uD83D\\u0041']", 11],
  ])(
    "reports the faulty escape or missing character in %s",
    (query, position) => {
      expect(() => parseJsonPath(query)).toThrow(
        expect.objectContaining({ code: "syntax", position }) as JsonPathError,
      );
    },
  );

  it.each([
    ["$[?@.active == flase]", "flase"],
    ["$[?missing_key || @.id]", "missing_key"],
    ["$[?match(@, pattern)]", "pattern"],
    ["$[?unknown(@)]", "unknown"],
  ])(
    "points to the start of the invalid filter identifier in %s",
    (query, name) => {
      expect(() => parseJsonPath(query)).toThrow(
        expect.objectContaining({
          code: "syntax",
          position: query.indexOf(name),
        }),
      );
    },
  );

  it("decodes adjacent Unicode and simple escapes in member names", () => {
    expect(values("$['\\uD83D\\uDE00\\n\\u0041']", { "😀\nA": 42 })).toEqual([
      42,
    ]);
  });

  it.each([
    ["$[?@.active && length(@.tags)]", "length"],
    ["$[?@.id || (@.name && false)]", "false"],
    ["$[?!(  count(@.*) || @.id)]", "count"],
    ["$[?@.id && !value(@.tags[*])]", "value"],
    ["$[?@.id || 'missing']", "'missing'"],
    ["$[?@.id && 42]", "42"],
  ])("points to the invalid logical operand in %s", (query, operand) => {
    expect(() => parseJsonPath(query)).toThrow(
      expect.objectContaining({
        code: "type",
        position: query.indexOf(operand),
      }) as JsonPathError,
    );
  });

  it("matches patterns that make backtracking engines hang", () => {
    const text = "a".repeat(5000);
    for (const pattern of ["(a+)+b", "(a|a)*b", "(a*)*b"]) {
      expect(values(`$[?match(@, '${pattern}')]`, [text])).toEqual([]);
      expect(values(`$[?search(@, '${pattern}')]`, [text])).toEqual([]);
      expect(values(`$[?match(@, '${pattern}')]`, [`${text}b`])).toHaveLength(
        1,
      );
    }
    // Counted repetition that would expand without end is refused.
    expect(() =>
      values("$[?match(@, '((a{999}){999}){999}')]", [text]),
    ).toThrow(expect.objectContaining({ code: "limit" }) as JsonPathError);
  });

  it("agrees with ECMAScript on generated patterns", () => {
    let seed = 11;
    const pick = <T>(items: T[]) =>
      items[(seed = (seed * 48271) % 2147483647) % items.length];
    const atoms = ["a", "b", ".", "[ab]", "[^a]", "\\p{L}", "\\.", "^", "$"];
    const build = (depth: number): string =>
      Array.from({ length: pick([1, 2, 3]) }, () => {
        const atom = pick(atoms);
        if (atom === "^" || atom === "$") return atom;
        return (
          (depth && pick([true, false])
            ? `(${build(depth - 1)}|${build(depth - 1)})`
            : atom) + pick(["", "", "*", "+", "?", "{2}", "{0,2}", "{1,}"])
        );
      }).join("");
    const texts = [
      "",
      "a",
      "b",
      "ab",
      "ba",
      "aab",
      "a.b",
      "abab",
      "\n",
      "é😀b",
    ];
    let matched = 0;
    for (let round = 0; round < 1500; round++) {
      const pattern = build(2);
      const source = translateIRegexp(pattern)!;
      for (const [name, regex] of [
        ["match", new RegExp(`^(?:${source})$`, "u")],
        ["search", new RegExp(source, "u")],
      ] as const) {
        const expected = texts.filter((text) => regex.test(text));
        matched += expected.length;
        expect(
          values(`$[?${name}(@, ${JSON.stringify(pattern)})]`, texts),
          `${name} ${pattern}`,
        ).toEqual(expected);
      }
    }
    expect(matched).toBeGreaterThan(1000);
  });

  it("counts re-reading a large value for every node as work", () => {
    const text = "a".repeat(100_000);
    const numbers = Array.from({ length: 5_000 }, (_, i) => i);
    const map = () => Object.fromEntries(numbers.map((i) => [`k${i}`, i]));
    const document = (count: number): JsonPathValue => ({
      items: numbers.slice(0, count),
      text,
      longer: `${text}b`,
      map: map(),
      same: map(),
    });
    for (const [filter, matches] of [
      ["length($.text) == 100000", true],
      ["length($.map) == 5000", true],
      ["$.text < $.longer", true],
      ["$.map == $.same", true],
      ["search($.text, 'a')", true],
      ["match($.text, 'a')", false],
    ] as const) {
      const query = `$.items[?${filter}]`;
      expect(values(query, document(2)), query).toHaveLength(matches ? 2 : 0);
      expect(() => values(query, document(5_000)), query).toThrow(
        expect.objectContaining({ code: "limit" }) as JsonPathError,
      );
    }
  });

  it("compares deeply nested arrays and objects without exhausting the call stack", () => {
    function nested(leaf: number): JsonPathValue {
      let value: JsonPathValue = leaf;
      for (let i = 0; i < 5000; i++) value = { items: [value] };
      return value;
    }
    const doc: JsonPathValue = [
      { id: 1, a: { x: nested(1), y: 2 }, b: { y: 2, x: nested(1) } },
      { id: 2, a: nested(1), b: nested(2) },
      { id: 3, a: [[{}], 1], b: [[{}], 2] },
      { id: 4, a: { x: [], y: 1 }, b: { x: [], z: 1 } },
    ];
    expect(values("$[?@.a == @.b].id", doc)).toEqual([1]);
    expect(values("$[?@.a != @.b].id", doc)).toEqual([2, 3, 4]);
  });

  it("charges string equality for long shared prefixes, including nested values", () => {
    const text = "a".repeat(100_000);
    const other = text.slice(0, -1) + "b";
    const doc = {
      items: Array.from({ length: 500 }, (_, i) => i),
      text,
      other,
      left: [text],
      right: [other],
      early: "b" + text.slice(1),
    };
    for (const filter of ["$.text == $.other", "$.left != $.right"]) {
      expect(() => values(`$.items[?${filter}]`, doc)).toThrow(
        expect.objectContaining({ code: "limit" }) as JsonPathError,
      );
    }
    expect(values("$.items[?$.text != $.early]", doc)).toHaveLength(500);
    const smaller = { ...doc, items: doc.items.slice(0, 250) };
    expect(values("$.items[?$.text >= $.text]", smaller)).toHaveLength(250);
  });

  it("counts selector attempts even when every lookup misses", () => {
    const indexes = Array.from({ length: 1000 }, (_, i) => i).join(",");
    const query = `$[*][${indexes}]`;
    expect(values(query, [[], [42], []])).toEqual([42]);
    const emptyArrays = Array.from({ length: 2100 }, () => []);
    expect(() => queryJsonPath(query, emptyArrays)).toThrow(
      expect.objectContaining({ code: "limit" }) as JsonPathError,
    );
  });

  it("bounds query length, nesting and evaluation work", () => {
    expect(() => parseJsonPath(`$${".a".repeat(3000)}`)).toThrow(
      expect.objectContaining({ code: "limit" }) as JsonPathError,
    );
    expect(() =>
      parseJsonPath(`$[?${"(".repeat(80)}@${")".repeat(80)}]`),
    ).toThrow(expect.objectContaining({ code: "limit" }) as JsonPathError);
    // Each ..* re-walks every descendant, so this is cubic in the depth.
    let chain: JsonPathValue = 0;
    for (let i = 0; i < 300; i++) chain = [chain];
    expect(queryJsonPath("$..*", chain)).toHaveLength(300);
    expect(() => queryJsonPath("$..*..*..*", chain)).toThrow(
      expect.objectContaining({ code: "limit" }) as JsonPathError,
    );
  });
});
