import { describe, expect, it } from "vitest";
import { capacityDefaults, capacityDemo } from "./capacity-model";
import {
  capacityCsv,
  capacityHar,
  capacityOperations,
  capacityReport,
  capacityTrace,
  readCapacityProject,
} from "./capacity-files";
import { compareCapacity } from "./capacity-engine";

const arrival = { atMs: 5, operation: "GET /items", serviceMs: 10 };
const schema = JSON.stringify({
  openapi: "3.0.3",
  info: { title: "Sample", version: "1" },
  paths: Object.fromEntries(
    ["/items/{id}", "/other/{a}", "/other/{b}"].map((name) => [
      name,
      { get: { responses: { "200": { description: "ok" } } } },
    ]),
  ),
});
const entry = (path: string, ms: number) => ({
  startedDateTime: new Date(ms).toISOString(),
  time: 21.7,
  request: {
    method: "GET",
    url: "https://example.org/v1/" + path + "?token=private",
    headers: [{ name: "demo", value: "private" }],
  },
  response: { status: 200, content: { text: "private" } },
});

describe("capacity files", () => {
  it("imports arrays and NDJSON with source positions and whitelisted fields", () => {
    const raw = JSON.stringify({ ...arrival, secret: true });
    expect(capacityTrace("[" + raw + "]")).toEqual([arrival]);
    expect(capacityTrace("\uFEFF" + raw + "\r\n\n" + raw)).toEqual([
      arrival,
      arrival,
    ]);
    expect(() => capacityTrace("\n" + raw + "\n{")).toThrow(
      expect.objectContaining({ code: "trace", row: 3 }),
    );
    expect(() => capacityTrace("[bad]")).toThrow("json");
    expect(() => capacityTrace("[]")).toThrow("empty");
  });
  it.each([
    { atMs: 900000 },
    { atMs: -1 },
    { serviceMs: 0 },
    { serviceMs: 1.3 },
    { operation: " " },
    { operation: "\n" },
    { serviceMs: 60001 },
    { operation: null },
  ])("rejects bad arrival %j", (patch) => {
    expect(() =>
      capacityTrace(JSON.stringify({ ...arrival, ...patch })),
    ).toThrow("trace");
  });
  it("preserves the millisecond spacing of matched templates without capture identifiers", () => {
    const har = JSON.stringify({
      log: {
        entries: [
          entry("items/77", 2000),
          entry("items/44", 1000),
          entry("other/23", 0),
          entry("unknown", 0),
          {},
          { ...entry("items/33", 1), time: -1 },
          { ...entry("items/22", 1), startedDateTime: "bad" },
        ],
      },
    });
    expect(capacityOperations(schema)).toContain("GET /items/{id}");
    expect(capacityHar(har, schema, "/v1")).toEqual({
      trace: [
        { atMs: 1000, operation: "GET /items/{id}", serviceMs: 22 },
        { atMs: 0, operation: "GET /items/{id}", serviceMs: 22 },
      ],
      skipped: 5,
    });
    expect(() => capacityHar(har, schema, "")).toThrow("har");
    expect(() => capacityHar(har, schema, "bad")).toThrow("prefix");
    expect(() => capacityHar(har, "{}", "/v1")).toThrow("source");
  });
  it("rejects overlong capture spans instead of silently truncating them", () => {
    expect(() =>
      capacityHar(
        JSON.stringify({
          log: { entries: [entry("items/1", 0), entry("items/2", 900000)] },
        }),
        schema,
        "/v1",
      ),
    ).toThrow("limit");
  });
  it("round trips a mixed project but drops injected results and unrelated fields", () => {
    const p = { ...capacityDemo(), trace: [arrival] };
    const raw = JSON.stringify({
      ...p,
      results: [1],
      trace: [{ ...arrival, private: true }],
      policies: p.policies.map((x) => ({ ...x, unknown: 10 })),
    });
    expect(readCapacityProject(raw)).toEqual(p);
    for (const patch of [
      { version: 3 },
      { policies: [] },
      { slots: 0 },
      { phases: [null] },
      { trace: [{}] },
      { trace: [{ ...arrival, serviceMs: "2" }] },
    ]) {
      expect(() =>
        readCapacityProject(JSON.stringify({ ...p, ...patch })),
      ).toThrow();
    }
  });
  it("exports aggregate results and one CSV row for every plan second", () => {
    const p = { ...capacityDefaults(), trace: [arrival] };
    const runs = compareCapacity(p);
    const report = JSON.parse(capacityReport(p, runs));
    expect(report.plans).toHaveLength(2);
    expect(report.plans[0].summary).toEqual(runs[0].summary);
    expect(report.plans[0].operations[0].operation).toBe(arrival.operation);
    expect(report.plans[0].calls).toBeUndefined();
    expect(report.trace).toBeUndefined();
    const csv = capacityCsv(runs);
    expect(csv.startsWith('\uFEFF"#","plan","second"')).toBe(true);
    expect(csv.split("\r\n")).toHaveLength(2 + 2 * runs[0].timeline.length);
    expect(csv).not.toContain("GET /items");
  });
});
