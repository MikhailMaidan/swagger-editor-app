import { describe, expect, it } from "vitest";
import {
  batchProfile,
  compareDrift,
  defaultDriftPolicy,
  fieldKey,
  pathLabel,
  profileResponses,
  ratio,
  type DriftPolicy,
} from "./drift-engine";

function profile(values: unknown[]) {
  return batchProfile(JSON.stringify(values), "json");
}
function compare(
  left: unknown[],
  right: unknown[],
  policy: Partial<DriftPolicy> = {},
) {
  return compareDrift(
    profile(left),
    profile(right),
    { ...defaultDriftPolicy, minimum: 1, ...policy },
    [],
  );
}
describe("response drift", () => {
  it("pools array items, counts missing properties among object parents and separates literal paths", () => {
    const data = [
      { a: [{ x: 1 }, { x: null }, null, 3, {}], "a[*]": 2 },
      { a: [] },
      { a: null },
      {},
    ];
    const { rows, verdict } = compare(data, data);
    expect(verdict).toBe("pass");
    const nested = rows.find((r) => r.label === '$["a"][*]["x"]')!.before!;
    expect(ratio(nested, "presence")).toEqual([2, 3]);
    expect(ratio(nested, "nulls")).toEqual([1, 2]);
    expect(rows.find((r) => r.label === '$["a"]')?.before?.eligible).toBe(4);
    expect(
      rows.find((r) => r.label === '$["a[*]"]')?.before?.counts.number,
    ).toBe(1);
    expect(pathLabel(["", null, "a.b"])).toBe('$[""][*]["a.b"]');
  });
  it("keeps typed aggregate statistics without storing string contents", () => {
    const result = batchProfile(
      '\uFEFF"😀"\n"  "\n"private"\n[1,2]\nfalse\ntrue\nnull\n',
      "ndjson",
    );
    const root = result.fields[0];
    expect(root.stats.string).toEqual({ min: 1, p50: 2, p95: 7, max: 7 });
    expect(root.stats.array?.max).toBe(2);
    expect(root.blanks).toBe(1);
    expect(root.truths).toBe(1);
    expect(JSON.stringify(result)).not.toContain("private");
  });
  it("compares percentage point changes strictly above the boundary", () => {
    const before = [true, true, false, false],
      after = [true, false, false, false];
    expect(compare(before, after, { points: 25 }).verdict).toBe("pass");
    expect(compare(before, after, { points: 24 }).rows[0].signals).toEqual([
      { kind: "trueShare" },
    ]);
    expect(compare(["", "a"], ["b", "a"]).rows[0].signals).toContainEqual({
      kind: "blankShare",
    });
    expect(compare([1, 1, null], [1, null, null]).rows[0].signals).toEqual([
      { kind: "nulls" },
    ]);
    expect(
      compare([{ x: 1 }, {}], [{ x: 1 }, { x: 1 }]).rows[0].signals,
    ).toEqual([{ kind: "presence" }]);
  });
  it("uses non-null type distance and treats optional structural checks as reviews", () => {
    const r = compare([1, 1, 1, "a"], [1, "a", "a", "a"], { points: 49 });
    expect(r.rows[0].signals).toEqual([{ kind: "mix" }]);
    expect(
      compare([1], ["1"], { points: 100, failNewType: false }).counts.review,
    ).toBe(1);
    const changed = compare([{ a: 1 }], [{ b: 1 }], { failRemoved: false });
    expect(changed.counts.review).toBe(2);
    expect(changed.verdict).toBe("pass");
    expect(compare([{}], [{ b: 1 }], { failAdded: true }).verdict).toBe("fail");
  });
  it("detects quantile shifts from zero and negative values and tolerates rounding at the limit", () => {
    expect(compare([0], [1]).rows[0].signals).toHaveLength(2);
    expect(compare([-10], [-13]).verdict).toBe("pass");
    expect(compare([0.1], [0.13]).verdict).toBe("pass");
    const r = compare(Array(20).fill(1), [...Array(18).fill(1), 2, 3]);
    expect(r.rows[0].signals).toEqual([
      { kind: "shift", measure: "number", quantile: "p95" },
    ]);
  });
  it("does not pass with too few samples or only exclusions and preserves excluded signals", () => {
    const a = profile([1]),
      b = profile([2]);
    expect(compareDrift(a, b, defaultDriftPolicy, []).verdict).toBe(
      "insufficient",
    );
    const checked = compareDrift(a, b, { ...defaultDriftPolicy, minimum: 1 }, [
      fieldKey(a.fields[0]),
    ]);
    expect(checked.verdict).toBe("insufficient");
    expect(checked.rows[0].status).toBe("ignored");
    expect(checked.rows[0].signals).toHaveLength(2);
  });
  it("does not declare a whole nested branch removed from a tiny candidate batch", () => {
    const full = Array(10).fill({ order: { price: 10 } });
    const few = compare(full, [{}], { minimum: 5 });
    expect(few.verdict).toBe("insufficient");
    expect(few.counts.low).toBe(3);
    expect(compare(full, Array(5).fill({}), { minimum: 5 }).counts.alert).toBe(
      2,
    );
    expect(compare([{}], full, { minimum: 5, failAdded: true }).verdict).toBe(
      "insufficient",
    );
  });
  it("groups independently and cannot confuse object prototype keys with field identities", () => {
    const p = batchProfile(
      '{"group":"__proto__","body":{"constructor":1}}\n{"group":"b","body":{"__proto__":true}}',
      "grouped",
    );
    expect(p.fields).toHaveLength(4);
    expect(new Set(p.fields.map(fieldKey)).size).toBe(4);
  });
  it.each([
    ["[]", "json", "empty"],
    ["{}", "json", "json"],
    ["[", "json", "json"],
    ["[1e400]", "json", "number"],
    ["[9007199254740992]", "json", "number"],
    ["\n\n?", "ndjson", "line"],
    ['{"group":"hello"}', "grouped", "line"],
    ["1\n".repeat(10001), "ndjson", "limit"],
  ] as const)("rejects invalid batch %#", (text, format, code) => {
    expect(() => batchProfile(text, format)).toThrow(code);
  });
  it("bounds depth, path width and unique fields", () => {
    expect(() =>
      batchProfile("[".repeat(27) + "0" + "]".repeat(27), "json"),
    ).toThrow("limit");
    expect(() => profile([{ ["a".repeat(513)]: 1 }])).toThrow("limit");
    expect(() =>
      profile([
        Object.fromEntries(Array.from({ length: 1000 }, (_, i) => [i, true])),
      ]),
    ).toThrow("limit");
    expect(() => profileResponses([{ group: "", body: 0 }])).toThrow("limit");
  });
});
