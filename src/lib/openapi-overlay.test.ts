import { describe, expect, it } from "vitest";
import YAML from "yaml";
import {
  readTransformSource,
  serializeTransformation,
  type JsonValue,
} from "./api-transform";
import { parseOpenApiSchema } from "./openapi";
import {
  EXAMPLE_OVERLAY,
  OverlayError,
  applyOverlay,
  generateOverlay,
  parseOverlay,
  runOverlayQuery,
  serializeOverlay,
  validateOverlay,
} from "./openapi-overlay";

const base = {
  openapi: "3.1.0",
  info: { title: "Items", version: "1.0.0" },
  paths: {
    "/items": {
      get: {
        summary: "List items",
        tags: ["items", "dummy"],
        parameters: [
          { name: "dummy", in: "query" },
          { name: "limit", in: "query" },
        ],
        responses: { "200": { description: "OK" } },
      },
    },
    "/foo": {
      get: {
        description: "old",
        deprecated: true,
        responses: { "200": { description: "OK" } },
      },
    },
  },
};
const source = (document: unknown = base) =>
  readTransformSource(JSON.stringify(document));
const overlay = (actions: unknown[], version = "1.1.0") =>
  JSON.stringify({
    overlay: version,
    info: { title: "T", version: "1" },
    actions,
  });
const apply = (actions: unknown[], version?: string, document?: unknown) =>
  applyOverlay(source(document), parseOverlay(overlay(actions, version)));
const at = (document: JsonValue, ...keys: string[]) =>
  keys.reduce<JsonValue>(
    (value, key) => (value as Record<string, JsonValue>)[key],
    document,
  );
const fails = (run: () => unknown, code: string, action?: number) =>
  expect(run).toThrow(
    expect.objectContaining({
      code,
      ...(action === undefined ? {} : { action }),
    }) as OverlayError,
  );

describe("OpenAPI Overlay application", () => {
  it("updates selected objects and primitives (targeted overlay)", () => {
    const result = apply([
      { target: "$.info", update: { description: "Docs", "x-a": 1 } },
      { target: "$.paths['/foo'].get.description", update: "new" },
    ]);
    expect(at(result.document, "info")).toEqual({
      title: "Items",
      version: "1.0.0",
      description: "Docs",
      "x-a": 1,
    });
    expect(at(result.document, "paths", "/foo", "get", "description")).toBe(
      "new",
    );
    expect(result.actions.map((a) => [a.kind, a.matched])).toEqual([
      ["update", 1],
      ["update", 1],
    ]);
    expect(result.actions[1].paths).toEqual([
      "$['paths']['/foo']['get']['description']",
    ]);
    expect(result.changes.map((c) => c.path)).toEqual([
      "/info/description",
      "/info/x-a",
      "/paths/~1foo/get/description",
    ]);
  });

  it("merges recursively and concatenates arrays (wildcard overlay)", () => {
    const result = apply([
      {
        target: "$.paths.*.get",
        update: {
          parameters: [{ name: "filter", in: "query" }],
          responses: { "404": { description: "Missing" } },
        },
      },
    ]);
    const items = at(result.document, "paths", "/items", "get");
    expect(at(items, "parameters")).toEqual([
      { name: "dummy", in: "query" },
      { name: "limit", in: "query" },
      { name: "filter", in: "query" },
    ]);
    expect(Object.keys(at(items, "responses") as object)).toEqual([
      "200",
      "404",
    ]);
    expect(at(result.document, "paths", "/foo", "get", "parameters")).toEqual([
      { name: "filter", in: "query" },
    ]);
  });

  it("appends to and removes from arrays, including primitives", () => {
    const result = apply([
      {
        target: "$.paths.*.get.parameters",
        update: { name: "offset", in: "query" },
      },
      {
        target: "$.paths.*.get.parameters[?@.name == 'dummy']",
        remove: true,
      },
      { target: "$.paths.*.get.tags[?@ == 'dummy']", remove: true },
      { target: "$.paths.*.get.tags", update: ["a", "b"] },
    ]);
    const get = at(result.document, "paths", "/items", "get");
    expect(at(get, "parameters")).toEqual([
      { name: "limit", in: "query" },
      { name: "offset", in: "query" },
    ]);
    expect(at(get, "tags")).toEqual(["items", "a", "b"]);
  });

  it("applies actions sequentially, enabling copy-then-remove moves", () => {
    const result = apply([
      { target: "$.paths", update: { "/other-items": {} } },
      { target: "$.paths['/other-items']", copy: "$.paths['/items']" },
      { target: "$.paths['/items']", remove: true },
    ]);
    expect(Object.keys(at(result.document, "paths") as object)).toEqual([
      "/foo",
      "/other-items",
    ]);
    expect(at(result.document, "paths", "/other-items")).toEqual(
      base.paths["/items"],
    );
  });

  it("removes several items of one array without index drift", () => {
    const result = apply([
      { target: "$.paths['/items'].get.parameters[*]", remove: true },
    ]);
    expect(at(result.document, "paths", "/items", "get", "parameters")).toEqual(
      [],
    );
  });

  it("preserves array order when reverse slices overlap other selectors", () => {
    const result = apply(
      [
        { target: "$.groups[*][::-2,0,-1]", remove: true },
        { target: "$.groups[0][1]", update: "updated" },
      ],
      "1.1.0",
      {
        ...base,
        groups: [["a", "b", "c", "d", "e", "f", "g"], [1, 2, 3, 4], [5]],
      },
    );
    expect(result.actions[0].matched).toBe(8);
    expect(at(result.document, "groups")).toEqual([
      ["b", "updated", "f"],
      [3],
      [],
    ]);
  });

  it("reports empty matches and actions without an effect as warnings", () => {
    const result = apply([
      { target: "$.paths['/missing']", update: { x: 1 } },
      { target: "$.info", description: "nothing to do" },
    ]);
    expect(result.actions.map((a) => a.warning)).toEqual(["noMatch", "noOp"]);
    expect(result.changes).toEqual([]);
  });

  it("keeps Overlay 1.0 restrictions on primitive targets", () => {
    fails(
      () => apply([{ target: "$.info.title", update: "x" }], "1.0.0"),
      "primitiveTarget",
      0,
    );
    const removed = apply(
      [{ target: "$.paths['/foo'].get.description", remove: true }],
      "1.0.0",
    );
    expect(removed.actions[0].warning).toBe("legacyPrimitive");
    fails(
      () => parseOverlay(overlay([{ target: "$", copy: "$.info" }], "1.0.0")),
      "copyVersion",
      0,
    );
  });

  it("keeps unquoted versions exactly as written", () => {
    for (const version of ["1.10", "2.0", "1.2.3", '"1.10"']) {
      const text = `openapi: 3.1.0\ninfo:\n  title: Shop\n  version: ${version}\npaths: {}\n`;
      const written = version.replaceAll('"', "");
      const parsed = parseOpenApiSchema(text);
      expect(parsed.ok && parsed.value.version).toBe(written);
      // The overlay changes something else; its own version is unquoted too.
      const patch = parseOverlay(
        "overlay: 1.1.0\ninfo: {title: T, version: 3.0}\nactions: [{target: $.info, update: {x-a: 1}}]",
      );
      expect(patch.infoVersion).toBe("3.0");
      const result = serializeTransformation(
        applyOverlay(readTransformSource(text), patch),
        "yaml",
      );
      const reread = parseOpenApiSchema(result);
      expect(reread.ok && reread.value.version).toBe(written);
    }
  });

  it("reads flow-style YAML overlays that look like JSON", () => {
    const flow =
      "{overlay: 1.1.0, info: {title: Flow, version: '1'}, actions: [{target: $.info, update: {x-flow: true}}]}";
    expect(parseOverlay(flow).title).toBe("Flow");
    expect(
      at(applyOverlay(source(), parseOverlay(flow)).document, "info", "x-flow"),
    ).toBe(true);
    // JSON (with or without a byte order mark) is read exactly as before.
    expect(
      parseOverlay(`\uFEFF${overlay([{ target: "$" }])}`).actions,
    ).toHaveLength(1);
    fails(() => parseOverlay("{overlay: [unclosed"), "parse");
    // Invalid as both JSON and YAML: the flow mapping is never closed.
    fails(() => parseOverlay('{"overlay": "1.1.0", "info": {}'), "parse");
  });

  it("rejects invalid documents and incompatible operations with the action index", () => {
    fails(() => parseOverlay("overlay: [unclosed"), "parse");
    fails(() => parseOverlay(overlay([{ target: "$" }], "2.0.0")), "version");
    fails(
      () =>
        parseOverlay(
          JSON.stringify({
            overlay: "1.1.0",
            info: { title: "T" },
            actions: [],
          }),
        ),
      "info",
    );
    fails(() => parseOverlay(overlay([])), "actions");
    fails(
      () => parseOverlay(overlay([{ target: "$", replace: 1 }])),
      "field",
      0,
    );
    fails(
      () =>
        parseOverlay(
          overlay([{ target: "$" }, { $ref: "#/components/a" }], "1.2.0"),
        ),
      "reusable",
      1,
    );
    fails(() => parseOverlay(overlay([{ target: "$[" }])), "target", 0);
    fails(
      () =>
        parseOverlay(overlay([{ target: "$", update: {}, copy: "$.info" }])),
      "both",
      0,
    );
    fails(() => apply([{ target: "$.info", update: "x" }]), "updateType", 0);
    fails(
      () => apply([{ target: "$.paths.*.get.*", update: { a: 1 } }]),
      "mixed",
      0,
    );
    fails(
      () => apply([{ target: "$.info", update: { title: { nested: 1 } } }]),
      "incompatible",
      0,
    );
    fails(
      () => apply([{ target: "$.info", copy: "$.paths.*" }]),
      "copySource",
      0,
    );
    fails(() => apply([{ target: "$", remove: true }]), "root", 0);
    fails(() => apply([{ target: "$.openapi", remove: true }]), "result");
  });

  it("identifies empty and malformed copy queries separately from the action target", () => {
    expect(() => parseOverlay(overlay([{ target: "$", copy: "" }]))).toThrow(
      expect.objectContaining({ code: "structure", detail: "copy", action: 0 }),
    );
    const copy = "$[\r\n  ?@.🚀 == flase\r\n]";
    expect(() =>
      parseOverlay(overlay([{ target: "$" }, { target: "$", copy }])),
    ).toThrow(
      expect.objectContaining({
        code: "copyQuery",
        action: 1,
        queryLocation: { line: 2, column: 11 },
      }),
    );
  });

  it("treats __proto__ members as data", () => {
    const result = apply([
      {
        target: "$.info",
        update: JSON.parse('{"__proto__": {"polluted": 1}}'),
      },
    ]);
    const info = at(result.document, "info") as Record<string, unknown>;
    expect(Object.hasOwn(info, "__proto__")).toBe(true);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    expect(Object.getPrototypeOf(info)).toBe(Object.prototype);
  });

  it("ships an example overlay that applies to a typical description", () => {
    const result = applyOverlay(source(), parseOverlay(EXAMPLE_OVERLAY));
    expect(result.actions.map((a) => a.matched)).toEqual([1, 1, 0]);
    expect(at(result.document, "info", "x-audience")).toBe("public");
    expect(Object.keys(at(result.document, "paths", "/foo") as object)).toEqual(
      [],
    );
  });

  it("keeps whole emoji at the playground summary boundary", () => {
    const prefix = "a".repeat(118);
    const values = [prefix + "🚀end", prefix.slice(1) + "🚀end"];
    const result = runOverlayQuery(values, "$[*]");
    expect(result.items.map((item) => item.summary)).toEqual([
      '"' + prefix + "…",
      '"' + prefix.slice(1) + "🚀…",
    ]);
  });

  it("distinguishes the root pointer from empty keys and escapes each segment once", () => {
    const doc = { "": { "/a~1b": 42 } };
    expect(runOverlayQuery(doc, "$").items[0].pointer).toBe("");
    expect(runOverlayQuery(doc, "$.*").items[0].pointer).toBe("/");
    expect(runOverlayQuery(doc, "$.*.*").items[0].pointer).toBe("//~1a~01b");
  });

  it("evaluates playground queries with normalized paths and JSON Pointers", () => {
    expect(runOverlayQuery(base as JsonValue, "$.paths.*.get.tags[*]")).toEqual(
      {
        count: 2,
        items: [
          {
            path: "$['paths']['/items']['get']['tags'][0]",
            pointer: "/paths/~1items/get/tags/0",
            summary: '"items"',
          },
          {
            path: "$['paths']['/items']['get']['tags'][1]",
            pointer: "/paths/~1items/get/tags/1",
            summary: '"dummy"',
          },
        ],
      },
    );
  });
});

describe("Overlay generation", () => {
  it("captures removals, replacements, insertions and appends", () => {
    const after = structuredClone(base) as Record<string, unknown> &
      typeof base;
    after.info.version = "2.0.0";
    delete (
      after.paths["/foo"].get as Partial<(typeof after.paths)["/foo"]["get"]>
    ).deprecated;
    after.paths["/items"].get.tags.push("new");
    after.paths["/items"].get.parameters = [{ name: "limit", in: "query" }];
    (after as Record<string, unknown>)["x-tier"] = { level: 1 };
    const generated = generateOverlay(
      base as JsonValue,
      after as JsonValue,
      "Changes",
    );
    expect(generated.overlay).toBe("1.1.0");
    expect(generated.actions).toEqual([
      { target: "$['paths']['/items']['get']['parameters']", remove: true },
      { target: "$['paths']['/foo']['get']['deprecated']", remove: true },
      // Update groups follow document order of their first change.
      { target: "$['info']", update: { version: "2.0.0" } },
      {
        target: "$['paths']['/items']['get']",
        update: { parameters: [{ name: "limit", in: "query" }] },
      },
      { target: "$", update: { "x-tier": { level: 1 } } },
      { target: "$['paths']['/items']['get']['tags']", update: ["new"] },
    ]);
    fails(
      () => generateOverlay(base as JsonValue, base as JsonValue, "T"),
      "noChanges",
    );
  });

  it("round-trips random edits through YAML and JSON serializations", () => {
    let seed = 7;
    const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    const pick = <T>(items: T[]) => items[Math.floor(random() * items.length)];
    const leaf = (): JsonValue =>
      pick<JsonValue>([
        null,
        true,
        0,
        1.5,
        "a",
        "it's",
        [],
        [1, "x"],
        {},
        { k: "v" },
      ]);
    let verified = 0;
    for (let round = 0; round < 600; round++) {
      const before = structuredClone(base) as JsonValue;
      const after = structuredClone(base) as JsonValue;
      for (let edit = 0; edit < 6; edit++) {
        let node = after as Record<string, JsonValue>;
        for (let depth = 0; depth < 4; depth++) {
          const keys = Object.keys(node).filter((key) => {
            const child = node[key];
            return (
              child !== null &&
              typeof child === "object" &&
              !Array.isArray(child)
            );
          });
          if (!keys.length || random() < 0.3) break;
          node = node[pick(keys)] as Record<string, JsonValue>;
        }
        const keys = Object.keys(node);
        const action = random();
        if (action < 0.3 && keys.length > 1 && node !== after)
          delete node[pick(keys)];
        else if (action < 0.6 && keys.length) node[pick(keys)] = leaf();
        else if (action < 0.8) node[`k${Math.floor(random() * 5)}`] = leaf();
        else {
          const arrays = keys.filter((key) => Array.isArray(node[key]));
          if (arrays.length) (node[pick(arrays)] as JsonValue[]).push(leaf());
        }
      }
      // Edits that make the description invalid OpenAPI can't be applied by
      // design; skip those up front so any later error is a real failure.
      try {
        readTransformSource(JSON.stringify(after));
      } catch {
        continue;
      }
      if (JSON.stringify(before) === JSON.stringify(after)) continue;
      const generated = generateOverlay(before, after, "Random");
      for (const format of ["yaml", "json"] as const) {
        const text = serializeOverlay(generated, format);
        const reparsed =
          format === "yaml" ? YAML.parse(text) : (JSON.parse(text) as unknown);
        const result = applyOverlay(
          { text: "", document: before, format: "json", title: "" },
          validateOverlay(reparsed),
        );
        expect(result.document).toEqual(after);
      }
      verified++;
    }
    expect(verified).toBeGreaterThan(100);
  });
});
