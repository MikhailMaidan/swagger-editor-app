import { describe, expect, it } from "vitest";
import { buildRequestUrl } from "./request-url";
import {
  readParameterSerialization,
  serializeParameter,
} from "./parameter-serialization";
import type { EndpointParameter } from "./openapi";

type Parameter = Parameters<typeof serializeParameter>[0];

const query = (type: string, extra: Partial<Parameter> = {}): Parameter => ({
  location: "query",
  name: "color",
  type,
  ...extra,
});
const values = (parameter: Parameter, value: string) =>
  serializeParameter(parameter, value).map(
    (item) => `${item.name}=${item.value}`,
  );

const ARRAY = '["blue", "black", "brown"]';
const OBJECT = '{"R": 100, "G": 200, "B": 150}';

describe("parameter serialization", () => {
  // The examples of the OpenAPI style table, before percent-encoding.
  it.each<[Partial<Parameter>, string, string[]]>([
    [{}, ARRAY, ["color=blue", "color=black", "color=brown"]],
    [{ explode: false }, ARRAY, ["color=blue,black,brown"]],
    [{ type: "object" }, OBJECT, ["R=100", "G=200", "B=150"]],
    [{ type: "object", explode: false }, OBJECT, ["color=R,100,G,200,B,150"]],
    [
      { style: "spaceDelimited", explode: false },
      ARRAY,
      ["color=blue black brown"],
    ],
    [
      { style: "pipeDelimited", explode: false },
      ARRAY,
      ["color=blue|black|brown"],
    ],
    [
      { style: "pipeDelimited", explode: true },
      ARRAY,
      ["color=blue", "color=black", "color=brown"],
    ],
    [
      { type: "object", style: "deepObject", explode: true },
      OBJECT,
      ["color[R]=100", "color[G]=200", "color[B]=150"],
    ],
  ])("serializes query %j", (extra, value, expected) => {
    expect(values(query("array", extra), value)).toEqual(expected);
  });

  it.each<[Partial<Parameter>, string, string]>([
    [{ type: "array" }, ARRAY, "blue,black,brown"],
    [{ type: "object" }, OBJECT, "R,100,G,200,B,150"],
    [{ type: "object", explode: true }, OBJECT, "R=100,G=200,B=150"],
    [{ type: "array", style: "label" }, ARRAY, ".blue,black,brown"],
    [
      { type: "array", style: "label", explode: true },
      ARRAY,
      ".blue.black.brown",
    ],
    [
      { type: "object", style: "label", explode: true },
      OBJECT,
      ".R=100.G=200.B=150",
    ],
  ])("serializes path %j", (extra, value, expected) => {
    expect(
      serializeParameter({ location: "path", name: "color", ...extra }, value),
    ).toEqual([{ location: "path", name: "color", value: expected }]);
  });

  it("sends numbers as typed, including ones a double cannot hold", () => {
    expect(
      values(query("array"), '[12345678901234567890, 1.50, -0.0, 2e3, "7 8"]'),
    ).toEqual([
      "color=12345678901234567890",
      "color=1.50",
      "color=-0.0",
      "color=2e3",
      "color=7 8",
    ]);
    expect(
      values(query("object", { explode: false }), '{"id": 9007199254740993}'),
    ).toEqual(["color=id,9007199254740993"]);
  });

  it("joins header arrays and splits exploded cookies", () => {
    expect(
      values({ location: "header", name: "X-Ids", type: "array" }, "[1, 2]"),
    ).toEqual(["X-Ids=1,2"]);
    expect(
      values({ location: "cookie", name: "ids", type: "array" }, "[1, 2]"),
    ).toEqual(["ids=1", "ids=2"]);
  });

  it.each([
    ["not JSON", query("array"), "blue,black"],
    ["a string parameter", query("string"), ARRAY],
    ["an untyped parameter", query(""), ARRAY],
    ["nested values", query("array"), '[[1], {"a": 1}]'],
    ["an object where an array is declared", query("array"), OBJECT],
    [
      "a matrix path",
      {
        location: "path",
        name: "color",
        type: "array",
        style: "matrix",
      } as Parameter,
      ARRAY,
    ],
    ["deepObject on an array", query("array", { style: "deepObject" }), ARRAY],
  ])("leaves %s as typed", (_label, parameter, value) => {
    expect(serializeParameter(parameter, value)).toEqual([
      { location: parameter.location, name: parameter.name, value },
    ]);
  });

  it("omits an empty array and builds the request URL from the result", () => {
    expect(serializeParameter(query("array"), "[]")).toEqual([]);
    expect(
      buildRequestUrl("https://api.example.com", "/items/{ids}", [
        ...serializeParameter(
          { location: "path", name: "ids", type: "array" },
          "[1, 2]",
        ),
        ...serializeParameter(query("array"), '["a b", "c&d"]'),
      ]),
    ).toBe("https://api.example.com/items/1%2C2?color=a%20b&color=c%26d");
  });

  it("reads style and explode, and maps Swagger 2.0 collection formats", () => {
    const read = (parameter: Record<string, unknown>) =>
      readParameterSerialization(parameter);
    expect(
      read({ in: "query", schema: {}, style: "form", explode: false }),
    ).toEqual({ explode: false, style: "form" });
    expect(read({ in: "query", schema: {} })).toEqual({});
    expect(read({ in: "query", type: "array" })).toEqual({
      explode: false,
      style: "form",
    });
    expect(
      read({ in: "query", type: "array", collectionFormat: "multi" }),
    ).toEqual({ explode: true, style: "form" });
    expect(
      read({ in: "query", type: "array", collectionFormat: "pipes" }),
    ).toEqual({ explode: false, style: "pipeDelimited" });
    expect(read({ in: "path", type: "array" })).toEqual({
      explode: false,
      style: "simple",
    });
    expect(read({ in: "query", type: "string" })).toEqual({});
    expect(
      read({ in: "query", type: "array", collectionFormat: "tsv" }),
    ).toEqual({});
  });

  it("sends content parameters as their JSON text, not by style", async () => {
    const { parseOpenApiSchema } = await import("./openapi");
    const parsed = parseOpenApiSchema(`openapi: 3.0.3
info: { title: T, version: '1' }
paths:
  /a:
    get:
      parameters:
        - name: filter
          in: query
          content:
            application/json:
              schema: { type: object, properties: { a: { type: integer } } }
              example: { a: 1, b: [2, 3] }
      responses: { '200': { description: OK } }
`);
    if (!parsed.ok) throw new Error(parsed.error);
    const [filter] = parsed.value.endpoints[0].parameters;
    expect(filter).toMatchObject({
      example: '{"a":1,"b":[2,3]}',
      style: "content",
      type: "object",
    });
    expect(serializeParameter(filter, filter.example)).toEqual([
      { location: "query", name: "filter", value: '{"a":1,"b":[2,3]}' },
    ]);
  });

  it("reads parameter examples maps and schema examples", async () => {
    const { parseOpenApiSchema } = await import("./openapi");
    const parsed = parseOpenApiSchema(`openapi: 3.1.0
info: { title: T, version: '1' }
components:
  examples:
    Shared: { value: [4, 5] }
paths:
  /a:
    get:
      parameters:
        - name: ids
          in: query
          schema: { type: array }
          examples:
            file: { externalValue: 'https://example.com/x.json' }
            shared: { \$ref: '#/components/examples/Shared' }
        - { name: lang, in: query, schema: { type: string, examples: [en, de] } }
        - { name: page, in: query, example: 2, examples: { a: { value: 9 } }, schema: { type: integer } }
      responses: { '200': { description: OK } }
`);
    if (!parsed.ok) throw new Error(parsed.error);
    const examples = parsed.value.endpoints[0].parameters.map(
      (parameter) => parameter.example,
    );
    expect(examples).toEqual(["[4,5]", "en", "2"]);
  });

  it("reads nullable unions as their one concrete schema", async () => {
    const { parseOpenApiSchema } = await import("./openapi");
    const parsed = parseOpenApiSchema(`openapi: 3.1.0
info: { title: T, version: '1' }
components:
  schemas:
    Ids: { type: array, items: { type: integer }, example: [1, 2] }
paths:
  /a:
    get:
      parameters:
        - { name: limit, in: query, schema: { anyOf: [{ type: integer, minimum: 1 }, { type: 'null' }], default: null } }
        - { name: ids, in: query, schema: { oneOf: [{ type: 'null' }, { \$ref: '#/components/schemas/Ids' }] } }
        - { name: either, in: query, schema: { anyOf: [{ type: integer }, { type: string }] } }
      responses: { '200': { description: OK } }
`);
    if (!parsed.ok) throw new Error(parsed.error);
    const [limit, ids, either] = parsed.value.endpoints[0].parameters;
    expect(limit).toMatchObject({ example: "", minimum: 1, type: "integer" });
    expect(ids).toMatchObject({ example: "[1,2]", type: "array" });
    expect(either).toMatchObject({ type: "" });
  });

  it("writes object examples and enum options on one line", async () => {
    const { parseOpenApiSchema } = await import("./openapi");
    const parsed = parseOpenApiSchema(`openapi: 3.0.3
info: { title: T, version: '1' }
paths:
  /a:
    get:
      parameters:
        - { name: X-Filter, in: header, schema: { type: object }, example: { a: { b: 1 } } }
        - { name: range, in: query, schema: { enum: [[1, 2], [3, 4]] } }
      responses: { '200': { description: OK } }
`);
    if (!parsed.ok) throw new Error(parsed.error);
    const [filter, range] = parsed.value.endpoints[0].parameters;
    expect(filter.example).toBe('{"a":{"b":1}}');
    expect(range.enumValues).toEqual(["[1,2]", "[3,4]"]);
    // Nested values stay as typed, so the header must be valid as it is.
    const [sent] = serializeParameter(filter, filter.example);
    expect(() => new Headers([[sent.name, sent.value]])).not.toThrow();
  });

  it("keeps Swagger 2.0 delimiters in headers and paths", () => {
    for (const [location, collectionFormat, expected] of [
      ["header", "pipes", "a|b"],
      ["path", "ssv", "a b"],
      ["header", "csv", "a,b"],
      ["path", "multi", "a,b"],
    ] as const) {
      const parameter = {
        location,
        name: "ids",
        type: "array",
        ...readParameterSerialization({
          in: location,
          type: "array",
          collectionFormat,
        }),
      };
      expect(serializeParameter(parameter, '["a", "b"]')).toEqual([
        { location, name: "ids", value: expected },
      ]);
    }
  });

  it("prefills Swagger 2.0 parameters from x-example", async () => {
    const { parseOpenApiSchema } = await import("./openapi");
    const parsed = parseOpenApiSchema(`swagger: '2.0'
info: { title: T, version: '1' }
paths:
  /a:
    get:
      parameters:
        - { name: id, in: query, type: integer, x-example: 7, default: 1 }
        - { name: tags, in: query, type: array, items: { type: string }, x-example: [a, b] }
      responses: { '200': { description: OK } }
`);
    if (!parsed.ok) throw new Error(parsed.error);
    const [id, tags] = parsed.value.endpoints[0].parameters;
    expect(id.example).toBe("7");
    expect(serializeParameter(tags, tags.example)).toEqual([
      { location: "query", name: "tags", value: "a,b" },
    ]);
  });

  it("keeps the fields on parsed parameters", async () => {
    const { parseOpenApiSchema } = await import("./openapi");
    const parsed = parseOpenApiSchema(`openapi: 3.0.3
info: { title: T, version: '1' }
paths:
  /items:
    get:
      parameters:
        - { name: ids, in: query, style: pipeDelimited, explode: false, schema: { type: array, items: { type: integer } } }
        - { name: tag, in: query, schema: { type: string } }
      responses: { '200': { description: OK } }
`);
    if (!parsed.ok) throw new Error(parsed.error);
    const [ids, tag] = parsed.value.endpoints[0]
      .parameters as EndpointParameter[];
    expect(ids).toMatchObject({
      explode: false,
      style: "pipeDelimited",
      type: "array",
    });
    expect(tag).not.toHaveProperty("style");
  });
});
