import { expect, it } from "vitest";
import {
  hourMs,
  initialPlan,
  maintenanceDemo,
  planMaintenance,
  timeOf,
  type Hour,
  type MaintenancePlan,
} from "./maintenance-engine";

const start = Date.UTC(2026, 0, 5);
function hour(i: number, reads: number, writes = 0) {
  return { at: start + i * hourMs, counts: [reads, writes] };
}
function plan(hours: Hour[]): MaintenancePlan {
  return {
    ...initialPlan(
      {
        operations: [
          { name: "GET /items", weight: 1 },
          { name: "POST /items", weight: 5 },
        ],
        hours,
        skipped: 0,
      },
      start,
    ),
    start: "2026-01-26",
    days: 1,
  };
}

it("keeps the default horizon within supported dates and rejects an impossible start", () => {
  const history = plan([hour(0, 1)]).history;
  const next = initialPlan(history, Date.UTC(2099, 11, 30));
  expect(next.days).toBe(1);
  expect(planMaintenance(next).windows).toHaveLength(24);
  expect(() => initialPlan(history, Date.UTC(2099, 11, 31))).toThrow("start");
});
it("sums each complete historical window before computing tails and rankings", () => {
  const p = plan([
    hour(0, 10),
    hour(1, 0, 1),
    hour(2, 6),
    hour(168, 0, 3),
    hour(169, 4),
    hour(170, 7),
  ]);
  p.duration = 2;
  const { ranked, windows, counts } = planMaintenance(p);
  expect(windows).toHaveLength(23);
  expect(windows[0].evidence).toMatchObject({
    mean: 17,
    p90: 19,
    worst: 19,
    requests: 9,
    byOperation: [7, 2],
    possible: 2,
  });
  expect(windows[0].evidence?.samples.map((s) => s.score)).toEqual([15, 19]);
  expect(ranked.map((w) => w.score)).toEqual([11, 17]);
  expect(counts.sparse).toBe(21);
  expect(windows.at(-1)!.end).toBe(Date.UTC(2026, 0, 27));
});
it("distinguishes missing history from recorded zeroes, including internal gaps", () => {
  const p = plan([
    hour(0, 0),
    hour(1, 0),
    hour(168, 2),
    hour(336, 1),
    hour(337, 1),
  ]);
  p.duration = 2;
  p.minimum = 3;
  const result = planMaintenance(p);
  expect(result.windows[0].score).toBe(1);
  expect(result.windows[0].evidence?.possible).toBe(3);
  expect(result.windows[0].evidence?.samples).toHaveLength(2);
  expect(result.windows[1].score).toBeNull();
  expect(result.ranked).toHaveLength(0);
  p.minimum = 2;
  expect(planMaintenance(p).ranked).toHaveLength(1);
});
it("supports exclusions without losing coverage and accepts a zero budget", () => {
  const p = plan([hour(0, 0, 200), hour(1, 1)]);
  p.history.operations[1].weight = 0;
  p.budget = 0;
  const r = planMaintenance(p);
  expect(r.ranked).toHaveLength(1);
  expect(r.ranked[0].evidence).toMatchObject({
    mean: 0,
    requests: 0,
    byOperation: [0, 200],
  });
  expect(r.windows[1].issues).toEqual(["budget"]);
  p.history.operations[0].weight = 0;
  expect(() => planMaintenance(p)).toThrow("weights");
});
it("uses nearest rank for p90 and breaks ties by worst case, then earliest start", () => {
  const hours = Array.from({ length: 10 }, (_, i) => [
    hour(i * 168, i === 9 ? 100 : 0),
    hour(i * 168 + 1, 10),
    hour(i * 168 + 2, 10),
  ]).flat();
  const p = { ...plan(hours), start: "2026-03-16" };
  const r = planMaintenance(p);
  expect(r.ranked.map((w) => r.windows.indexOf(w))).toEqual([1, 2, 0]);
  expect(planMaintenance({ ...p, metric: "p90" }).ranked[0].score).toBe(0);
  expect(planMaintenance({ ...p, metric: "worst" }).ranked.at(-1)?.score).toBe(
    100,
  );
});
it("checks the entire window, half-open minute-level freezes and overnight shifts", () => {
  const p = plan(Array.from({ length: 48 }, (_, i) => hour(i, 1)));
  p.days = 2;
  p.duration = 2;
  p.from = 22;
  p.until = 3;
  p.freezes = [{ start: "2026-01-26T02:00", end: "2026-01-26T22:15" }];
  const r = planMaintenance(p);
  expect(r.windows[0].issues).toEqual([]);
  expect(r.windows[1].issues).toEqual(["blocked"]);
  expect(r.windows[2].issues).toEqual(["staff", "blocked"]);
  expect(r.windows[22].issues).toEqual(["blocked"]);
  expect(r.windows[23].issues).toEqual([]);
  p.allowed[1] = false;
  expect(planMaintenance(p).windows[23].issues).toEqual(["staff"]);
});
it("checks fractional offsets and both sides of the daylight saving transition", () => {
  const p = plan([hour(0, 1)]);
  p.zone = "Asia/Kathmandu";
  p.from = 6;
  p.until = 8;
  expect(
    planMaintenance(p)
      .windows.filter((w) => !w.issues.includes("staff"))
      .map((w) => new Date(w.start).getUTCHours()),
  ).toEqual([1]);
  p.start = "2026-03-08";
  p.zone = "America/New_York";
  p.from = 1;
  p.until = 3;
  const spring = planMaintenance(p).windows;
  expect(spring[6].issues).not.toContain("staff");
  expect(spring[7].issues).toContain("staff");
  p.start = "2026-11-01";
  p.until = 2;
  const fall = planMaintenance(p).windows;
  expect(fall[5].issues).not.toContain("staff");
  expect(fall[6].issues).not.toContain("staff");
  expect(fall[7].issues).toContain("staff");
});
it("returns distinct eligible alternatives and never mutates the input", () => {
  const p = maintenanceDemo(start),
    copy = JSON.stringify(p);
  const { alternatives, ranked } = planMaintenance(p);
  expect(alternatives).toHaveLength(5);
  expect(alternatives[0]).toBe(ranked[0]);
  for (const a of alternatives) {
    expect(a.issues).toEqual([]);
    expect(
      alternatives.every(
        (b) => b === a || a.start >= b.end || b.start >= a.end,
      ),
    ).toBe(true);
  }
  expect(JSON.stringify(p)).toBe(copy);
});
it("rejects invalid dates, overlapping history, reversed freezes and malformed rules", () => {
  const p = plan([hour(0, 1)]);
  expect(timeOf("2026-02-29", true)).toBeNaN();
  expect(timeOf("2026-01-05T24:00")).toBeNaN();
  expect(() => planMaintenance({ ...p, start: "2026-01-05" })).toThrow(
    "overlap",
  );
  expect(() => planMaintenance({ ...p, start: "2026-02-30" })).toThrow("start");
  expect(() => planMaintenance({ ...p, zone: "Example/Unknown" })).toThrow(
    "zone",
  );
  expect(() =>
    planMaintenance({ ...p, allowed: p.allowed.map(() => false) }),
  ).toThrow("settings");
  expect(() =>
    planMaintenance({
      ...p,
      freezes: [{ start: "2026-01-26T03:00", end: "2026-01-26T02:00" }],
    }),
  ).toThrow("freeze");
  for (const patch of [
    { duration: 0 },
    { duration: 13 },
    { days: 29 },
    { minimum: 1.5 },
    { budget: -1 },
  ])
    expect(() => planMaintenance({ ...p, ...patch })).toThrow("settings");
});
