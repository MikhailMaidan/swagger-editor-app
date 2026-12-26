import { describe, expect, it } from "vitest";
import {
  addEditorOperations,
  createFunnel,
  funnelCsv,
  funnelDemo,
  importFunnelHar,
  parseFunnelEvents,
  readFunnelProject,
  writeFunnelProject,
} from "./funnel-files";
import { funnelReport, matchFunnel } from "./funnel-engine";

const row = {
  session: "private id",
  atMs: 5,
  operation: "GET /users/{id}",
  status: 200,
};
const schema = JSON.stringify({
  openapi: "3.0.3",
  info: { title: "App", version: "1" },
  paths: Object.fromEntries(
    ["/users/{id}", "/posts/{id}", "/posts/{key}"].map((path) => [
      path,
      { get: { responses: { "200": { description: "ok" } } } },
    ]),
  ),
});
function entry(path: string, time = 0, page = "secret-page") {
  return {
    startedDateTime: new Date(time).toISOString(),
    pageref: page,
    request: {
      method: "GET",
      url: "https://example.org/v1/" + path + "?token=secret",
      headers: [{ name: "Secret", value: "hidden" }],
    },
    response: { status: 200, content: { text: "sensitive" } },
  };
}
describe("funnel imports and exports", () => {
  it("reads JSON and line records, retains only event fields and respects cohort overrides", () => {
    const a = JSON.stringify({ ...row, secret: 99 });
    const b = JSON.stringify({ ...row, cohort: "web", status: 0 });
    const events = parseFunnelEvents("\uFEFF" + a + "\r\n\n" + b, "app");
    expect(events).toEqual([
      { ...row, cohort: "app" },
      { ...row, status: 0, cohort: "web" },
    ]);
    expect(parseFunnelEvents("[" + a + "," + b + "]", "app")).toEqual(events);
    expect(() => parseFunnelEvents(a + "\n{")).toThrow(
      expect.objectContaining({ code: "event", row: 2 }),
    );
  });
  it("reports original NDJSON line numbers across leading blanks and mixed line endings", () => {
    const input = "\uFEFF\r\n  \n" + JSON.stringify(row) + "\r\n\r";
    for (const invalid of ["{", "{}"]) {
      expect(() => parseFunnelEvents(input + invalid)).toThrow(
        expect.objectContaining({ code: "event", row: 5 }),
      );
    }
    expect(() =>
      parseFunnelEvents("\n\n[" + JSON.stringify(row) + ",{}]"),
    ).toThrow(expect.objectContaining({ code: "event", row: 2 }));
  });
  it("counts leading blank lines toward the NDJSON limit and allows a final newline", () => {
    const input = "\n".repeat(49999) + JSON.stringify(row) + "\r\n";
    expect(parseFunnelEvents(input)).toHaveLength(1);
    expect(() => parseFunnelEvents("\n" + input)).toThrow("limit");
  });
  it.each([
    { atMs: -1 },
    { atMs: 0.2 },
    { atMs: 1e19 },
    { status: 600 },
    { status: 99 },
    { status: "201" },
    { session: " " },
    { operation: "\n" },
    { cohort: null },
  ])("rejects invalid fields %o", (patch) => {
    expect(() =>
      parseFunnelEvents(JSON.stringify([row, { ...row, ...patch }])),
    ).toThrow("event");
  });
  it("combines files atomically and enforces the overall limits", () => {
    const [event] = parseFunnelEvents(JSON.stringify(row));
    const p = createFunnel([event]);
    expect(createFunnel([event], p).steps).toEqual(p.steps);
    expect(() => createFunnel(Array(10000).fill(event), p)).toThrow("limit");
    expect(() =>
      createFunnel(
        Array.from({ length: 251 }, (_, i) => ({
          ...event,
          operation: "op" + i,
        })),
        p,
      ),
    ).toThrow("limit");
    expect(p.events).toHaveLength(1);
  });
  it("uses unique templates, groups by opaque page IDs and strips capture data", () => {
    const text = JSON.stringify({
      log: {
        entries: [
          entry("users/123", 250),
          entry("users/987", 100),
          entry("users/876", 400, "secret-other"),
          entry("posts/555"),
          entry("other"),
          {},
          { ...entry("users/123"), startedDateTime: "bad" },
          { ...entry("users/123"), startedDateTime: "2025-02-30T00:00:00Z" },
        ],
      },
    });
    const result = importFunnelHar(text, schema, "canary", "/v1", [
      { ...row, session: "HAR-1", cohort: "canary" },
    ]);
    expect(result).toEqual({
      events: [
        { ...row, session: "HAR-2", cohort: "canary", atMs: 150 },
        { ...row, session: "HAR-2", cohort: "canary", atMs: 0 },
        { ...row, session: "HAR-3", cohort: "canary", atMs: 300 },
      ],
      ambiguous: 1,
      unmatched: 1,
      invalid: 3,
    });
    expect(() => importFunnelHar(text, schema, "A", "")).toThrow("noMatch");
    expect(() => importFunnelHar(text, "{}", "A", "")).toThrow("source");
    expect(() => importFunnelHar(text, schema, "A", "api")).toThrow("prefix");
  });
  it("keeps suggested steps in the initial visit and restores unseen editor operations", () => {
    const first = { ...row, cohort: "A" };
    const project = addEditorOperations(
      createFunnel([first, { ...first, atMs: 2000000, operation: "next" }]),
      schema,
    );
    expect(project.steps).toHaveLength(1);
    expect(project.catalog).toContain("GET /posts/{id}");
    project.steps.push({ operation: "GET /posts/{id}", status: "any" });
    const restored = readFunnelProject(writeFunnelProject(project));
    expect(restored).toEqual(project);
    expect(matchFunnel(restored)[0].outcome).toBe("missing");
  });
  it("handles the maximum session count without dropping events or merging cohorts", () => {
    const project = createFunnel(
      Array.from({ length: 10000 }, (_, i) => ({
        ...row,
        session: String(i),
        cohort: "group" + (i % 32),
      })),
    );
    const report = funnelReport(matchFunnel(project), project);
    expect(report.overall.completed).toBe(10000);
    expect(report.cohorts).toHaveLength(32);
    expect(report.cohorts.reduce((sum, c) => sum + c.completed, 0)).toBe(10000);
  });
  it("round trips inputs, ignores injected results and validates restored steps", () => {
    const demo = funnelDemo();
    const restored = readFunnelProject(writeFunnelProject(demo));
    expect(restored).toEqual(demo);
    expect(
      readFunnelProject(JSON.stringify({ ...demo, report: { sessions: 1 } })),
    ).toEqual(demo);
    for (const invalid of [
      { steps: [] },
      { mode: "random" },
      { steps: [{ operation: "unknown", status: "2xx" }] },
      { windowMs: -1 },
      { version: 2 },
      { steps: Array(13).fill(demo.steps[0]) },
    ]) {
      expect(() =>
        readFunnelProject(JSON.stringify({ ...demo, ...invalid })),
      ).toThrow("project");
    }
  });
  it("exports cohort totals and safe CSV without session identifiers", () => {
    const p = createFunnel([
      { ...row, cohort: "=SUM(1)", operation: '@op,"thing"' },
    ]);
    const report = funnelReport(matchFunnel(p), p);
    const csv = funnelCsv(report);
    expect(csv).toContain('"\'=SUM(1)"');
    expect(csv).toContain('"\'@op,""thing"""');
    expect(csv.split("\r\n")).toHaveLength(4);
    expect(JSON.stringify(report) + csv).not.toContain(row.session);
  });
});
