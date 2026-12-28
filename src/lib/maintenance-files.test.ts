import { expect, it } from "vitest";
import { DEFAULT_OPENAPI_SCHEMA } from "./openapi";
import {
  importMaintenance,
  maintenanceCalendar,
  maintenanceCsv,
  maintenanceReport,
} from "./maintenance-files";
import { hourMs, maintenanceDemo, planMaintenance } from "./maintenance-engine";
const noon = Date.UTC(2026, 0, 5, 12);
const jsonLine = JSON.stringify({
  time: "2026-01-05T12:49:01Z",
  method: "GET",
  path: "/api/users/4262?token=secret",
  status: 200,
  client_id: "private",
});
it("matches access logs against editor operations and drops raw identities", () => {
  const log = [
    jsonLine,
    '203.0.113.9 - - [05/Jan/2026:13:37:12 +0100] "GET /api/users/8 HTTP/1.1" 503 0',
    "bad line",
    jsonLine.replace("users", "orders"),
  ].join("\n");
  const p = importMaintenance(log, "log", DEFAULT_OPENAPI_SCHEMA, "/api");
  expect(p.history).toEqual({
    skipped: 2,
    operations: [{ name: "GET /users/{id}", weight: 1 }],
    hours: [{ at: noon, counts: [2] }],
  });
  expect(JSON.stringify(p)).not.toMatch(/private|secret|4262|203\.0/);
  expect(() =>
    importMaintenance(log, "log", DEFAULT_OPENAPI_SCHEMA, "bad"),
  ).toThrow("prefix");
  expect(() => importMaintenance(log, "log", "openapi: [")).toThrow("source");
  expect(() => importMaintenance(log, "log", DEFAULT_OPENAPI_SCHEMA)).toThrow(
    "empty",
  );
});
it("keeps HAR indices aligned and skips malformed, untimed and unmatched entries", () => {
  const entry = {
    startedDateTime: "2026-01-05T08:35:00-04:00",
    request: { method: "POST", url: "https://example.com/users/42" },
    response: { status: 201, content: { text: "secret" } },
  };
  const har = JSON.stringify({
    log: {
      entries: [
        null,
        entry,
        { ...entry, startedDateTime: "bad" },
        {
          ...entry,
          request: { method: "GET", url: "https://example.com/orders" },
        },
      ],
    },
  });
  const p = importMaintenance(har, "har", DEFAULT_OPENAPI_SCHEMA);
  expect(p.history.hours).toEqual([{ at: noon, counts: [1] }]);
  expect(p.history.operations[0].name).toBe("POST /users/{id}");
  expect(p.history.skipped).toBe(3);
  expect(JSON.stringify(p)).not.toMatch(/secret|example.com/);
});
it("normalizes hourly rows and preserves explicit empty hours and literal labels", () => {
  const p = importMaintenance(
    '\uFEFF{"at":"2026-01-05T13:00:00Z","counts":{}}\n{"at":"2026-01-05T14:00:00+02:00","counts":{"__proto__":2}}',
    "hours",
  );
  expect(p.history.hours).toEqual([
    { at: noon, counts: [2] },
    { at: noon + hourMs, counts: [0] },
  ]);
  expect(p.history.operations[0].name).toBe("__proto__");
});
it("rejects malformed or duplicate hours with line numbers and bounds the capture", () => {
  const text = '{"at":"2026-01-05T12:00:00Z","counts":{"a":3}}';
  for (const invalid of [
    text,
    "null",
    text.replace("12:00", "12:30"),
    text.replace(":3}", ":-1}"),
    text.replace("01-05", "02-30"),
  ]) {
    expect(() => importMaintenance(text + "\n\n" + invalid, "hours")).toThrow(
      expect.objectContaining({ code: "hours", row: 3 }),
    );
  }
  expect(() =>
    importMaintenance(text + "\n" + text.replace("2026", "2027"), "hours"),
  ).toThrow("history");
  expect(() => importMaintenance("", "hours")).toThrow("empty");
  expect(() => importMaintenance("\n".repeat(10001), "hours")).toThrow("limit");
});
it("round trips projects, strips unknown fields and rejects corrupt matrices", () => {
  const p = maintenanceDemo(noon);
  expect(
    importMaintenance(JSON.stringify({ ...p, payload: "secret" }), "project"),
  ).toEqual(p);
  for (const invalid of [
    { ...p, version: 2 },
    { ...p, metric: "bad" },
    { ...p, zone: 12 },
    { ...p, days: 0 },
    null,
  ]) {
    expect(() => importMaintenance(JSON.stringify(invalid), "project")).toThrow(
      "project",
    );
  }
  p.history.hours[0].counts.pop();
  expect(() => importMaintenance(JSON.stringify(p), "project")).toThrow(
    "project",
  );
});
it("exports all starts, the pinned comparison and only eligible tentative events", () => {
  const p = maintenanceDemo(noon);
  const result = planMaintenance(p);
  const [best, pin] = result.alternatives;
  const blocked = result.windows.find((w) => w.issues.includes("blocked"))!;
  expect(() => maintenanceCalendar(blocked, noon)).toThrow("download");
  const ics = maintenanceCalendar(best, noon);
  expect(ics).toContain("STATUS:TENTATIVE\r\n");
  expect(ics).toContain("DTSTAMP:20260105T120000Z");
  expect(ics).toContain(
    "DTSTART:" +
      new Date(best.start)
        .toISOString()
        .replace(/[-:]/g, "")
        .replace(".000", ""),
  );
  expect(ics).toMatch(/END:VEVENT\r\nEND:VCALENDAR\r\n$/);
  expect(ics).not.toContain("/orders");
  const report = JSON.parse(maintenanceReport(p, result, best, pin));
  expect(report.selected.score).toBe(best.score);
  expect(report.pinned.startUtc).toBe(new Date(pin.start).toISOString());
  expect(report.windows).toHaveLength(result.windows.length);
  expect(report.history.hours).toBeUndefined();
  const csv = maintenanceCsv(result);
  expect(csv.trim().split("\r\n")).toHaveLength(result.windows.length + 1);
  expect(csv).toContain("blocked");
});
