import { describe, it, expect } from "vitest";
import {
  matchFunnel,
  discoverPaths,
  funnelReport,
  type FunnelEvent,
  type FunnelProject,
} from "./funnel-engine";
import { createFunnel } from "./funnel-files";

function event(operation: string, atMs: number, status = 200): FunnelEvent {
  return { session: "visit", cohort: "web", operation, status, atMs };
}
function project(events: FunnelEvent[], ops = "ABC"): FunnelProject {
  return {
    ...createFunnel(events),
    steps: [...ops].map((operation) => ({ operation, status: "2xx" })),
  };
}

describe("API conversion funnel", () => {
  it("isolates cohorts, sorts stably and splits only gaps over the idle limit", () => {
    const events = [
      event("B", 10),
      event("A", 0),
      event("C", 21),
      { ...event("A", 0), cohort: "ios" },
      event("B", 21),
    ];
    const p = { ...project(events), idleMs: 10 };
    const before = JSON.stringify(p);
    const rows = matchFunnel(p);
    expect(
      rows.map((s) => [
        s.cohort,
        s.part,
        s.events.map((e) => e.operation),
        s.matched,
      ]),
    ).toEqual([
      ["web", 1, ["A", "B"], [0, 1]],
      ["web", 2, ["C", "B"], []],
      ["ios", 1, ["A"], [0]],
    ]);
    expect(matchFunnel({ ...p, idleMs: 0 })[0].matched).toEqual([0, 1, 2]);
    expect(JSON.stringify(p)).toEqual(before);
  });
  it("finds later retries within an inclusive deadline without double counting", () => {
    const p = {
      ...project([
        event("A", 0),
        event("B", 1),
        event("A", 10),
        event("B", 11, 401),
        event("B", 12),
        event("C", 15),
        event("C", 16),
      ]),
      windowMs: 5,
    };
    expect(matchFunnel(p)[0]).toMatchObject({
      matched: [2, 4, 5],
      outcome: "complete",
    });
    expect(matchFunnel({ ...p, windowMs: 4 })[0]).toMatchObject({
      matched: [0, 1],
      outcome: "expired",
    });
    expect(matchFunnel({ ...p, mode: "adjacent" })[0].outcome).toBe(
      "interrupted",
    );
  });
  it("allows overlapping starts but uses separate calls for repeated steps", () => {
    const p = project(
      [event("A", 0), event("A", 0), event("A", 0), event("B", 0)],
      "AAB",
    );
    expect(matchFunnel({ ...p, mode: "adjacent" })[0].matched).toEqual([
      1, 2, 3,
    ]);
    expect(matchFunnel(project([event("A", 0)], "AA"))[0].matched).toEqual([0]);
  });
  it("matches the deepest prefix found by exhaustive subsequence enumeration", () => {
    for (const mode of ["ordered", "adjacent"] as const) {
      for (let mask = 0; mask < 128; mask++) {
        const events = Array.from({ length: 7 }, (_, i) =>
          event(mask & (1 << i) ? "A" : "B", i),
        );
        for (const windowMs of [0, 3]) {
          const p = { ...project(events, "ABBA"), mode, windowMs };
          let depth = 0;
          for (let bits = 1; bits < 128; bits++) {
            const selected = events.filter((_, i) => bits & (1 << i));
            const span = selected[selected.length - 1].atMs - selected[0].atMs;
            if (mode === "adjacent" && span !== selected.length - 1) continue;
            if (windowMs && span > windowMs) continue;
            if ("ABBA".startsWith(selected.map((e) => e.operation).join("")))
              depth = Math.max(depth, selected.length);
          }
          expect(matchFunnel(p)[0].matched.length).toBe(depth);
        }
      }
    }
  });
  it("distinguishes status failures from missing calls and counts offline events", () => {
    const p = project([
      event("A", 0, 0),
      event("B", 1, 503),
      event("C", 2, 302),
    ]);
    expect(matchFunnel(p)[0].outcome).toBe("status");
    p.steps[0].status = "offline";
    p.steps[1].status = "failure";
    p.steps[2].status = "3xx";
    expect(matchFunnel(p)[0].outcome).toBe("complete");
    p.steps[2].operation = "D";
    expect(matchFunnel(p)[0].outcome).toBe("missing");
  });
  it("computes conditional conversion, non-entrants, nearest ranks and null denominators", () => {
    const p = project([
      event("A", 0),
      event("B", 10),
      event("C", 40),
      ...[event("A", 0), event("B", 3), event("C", 15)].map((e) => ({
        ...e,
        session: "second",
      })),
      { ...event("A", 1), session: "lost" },
      { ...event("B", 2), cohort: "ios" },
    ]);
    const { overall, cohorts } = funnelReport(matchFunnel(p), p);
    expect(overall).toMatchObject({
      sessions: 4,
      entrants: 3,
      completed: 2,
      conversionPercent: 66.67,
      p50Ms: 15,
      p95Ms: 40,
    });
    expect(overall.stages[0]).toMatchObject({
      passPercent: 75,
      lost: 1,
      losses: { missing: 1 },
      p50Ms: null,
    });
    expect(overall.stages[1]).toMatchObject({
      passPercent: 66.67,
      p50Ms: 3,
      p95Ms: 10,
    });
    expect(overall.stages[2]).toMatchObject({ passPercent: 100, p95Ms: 30 });
    expect(cohorts[1]).toMatchObject({ conversionPercent: null, p95Ms: null });
    expect(cohorts[1].stages[1].passPercent).toBeNull();
  });
  it("counts repeated transitions once per session and groups paths independently of status", () => {
    const p = project(
      [
        event("A", 0),
        event("A", 1, 500),
        event("A", 4),
        ...[event("A", 0), event("A", 1), event("A", 5, 0)].map((e) => ({
          ...e,
          session: "two",
        })),
      ],
      "AA",
    );
    const discovered = discoverPaths(matchFunnel(p));
    expect(discovered.edges).toEqual([
      {
        from: "A",
        to: "A",
        count: 4,
        sessions: 2,
        failures: 2,
        p50Ms: 1,
        p95Ms: 4,
      },
    ]);
    expect(discovered.paths).toEqual([
      { operations: ["A", "A", "A"], sessions: 2, completed: 2 },
    ]);
  });
});
