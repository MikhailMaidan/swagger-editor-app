import { describe, it, expect } from "vitest";
import {
  capacityDefaults,
  capacityDemo,
  prepareTraffic,
  type Arrival,
  type CapacityProject,
} from "./capacity-model";
import { compareCapacity, fixedSizing } from "./capacity-engine";

function call(
  atMs: number,
  serviceMs = 100,
  operation = "GET /items",
): Arrival {
  return { operation, atMs, serviceMs };
}
function project(trace: Arrival[]): CapacityProject {
  const p = capacityDefaults();
  p.slots = 1;
  p.queueLimit = 1;
  p.maxWaitMs = 100;
  p.centsPerHour = 3600;
  p.policies[0].replicas = 1;
  p.policies[1] = {
    mode: "adaptive",
    replicas: 1,
    ceiling: 3,
    intervalSec: 1,
    targetPercent: 100,
    warmupSec: 1,
    holdSec: 1,
  };
  p.trace = trace;
  return p;
}
describe("capacity replay", () => {
  it("orders arrivals stably, starts queued work on the inclusive deadline and serves it before new calls", () => {
    const p = project([call(100, 1), call(0), call(0, 75), call(0)]);
    const [a] = compareCapacity(p);
    expect(
      a.calls.map((c) => [c.atMs, c.result, c.waitMs, c.latencyMs]),
    ).toEqual([
      [0, "served", 0, 100],
      [0, "served", 100, 175],
      [0, "rejected", 0, null],
      [100, "served", 75, 76],
    ]);
    expect(a.summary).toMatchObject({
      requests: 4,
      served: 3,
      timeouts: 0,
      rejected: 1,
      lossPercent: 25,
      peakQueue: 1,
      passes: false,
      p95Ms: 175,
    });
    expect(a.timeline[0].utilization).toBeCloseTo(17.6);
    expect(a.summary.utilization).toBeCloseTo(8.8);
  });
  it("drops expired work, frees queue room, and records timeouts in the arrival bucket", () => {
    const p = project([call(950, 500), call(960), call(1100), call(1350, 10)]);
    const [a] = compareCapacity(p);
    expect(a.calls.map((c) => c.result)).toEqual([
      "served",
      "timeout",
      "timeout",
      "served",
    ]);
    expect(
      a.timeline.slice(0, 2).map((s) => [s.timeouts, s.utilization]),
    ).toEqual([
      [1, 5],
      [1, 46],
    ]);
    expect(a.calls[3].latencyMs).toBe(110);
    expect(a.calls[1]).toMatchObject({ waitMs: 100, latencyMs: null });
  });
  it("compares loss and nearest-rank latency to inclusive goals using unrounded values", () => {
    const p = project([call(0), call(0), call(0), call(0)]);
    p.maxWaitMs = 0;
    p.lossGoalPercent = 75;
    p.p95GoalMs = 100;
    expect(compareCapacity(p)[0].summary).toMatchObject({
      passes: true,
      lossOk: true,
      latencyOk: true,
      p95Ms: 100,
      rejected: 3,
      timeouts: 0,
    });
    p.p95GoalMs = 99;
    expect(compareCapacity(p)[0].summary.passes).toBe(false);
    p.trace = Array.from({ length: 20 }, (_, i) => call(i * 100, i + 1));
    expect(compareCapacity(p)[0].summary.p95Ms).toBe(19);
  });
  it("bills starting replicas and holds the pool before scaling back", () => {
    const p = project([
      call(0, 3000),
      call(1000),
      call(2000),
      call(2000),
      call(4000),
    ]);
    p.queueLimit = 0;
    const [a, b] = compareCapacity(p);
    expect(b.changes).toEqual([
      { second: 1, kind: "launch", count: 2 },
      { second: 2, kind: "ready", count: 2 },
      { second: 3, kind: "retire", count: 2 },
    ]);
    expect(b.timeline.map((s) => s.ready)).toEqual([1, 1, 3, 1, 1, 1, 1, 1, 1]);
    expect(b.timeline[1].starting).toBe(2);
    expect(b.calls[1].result).toBe("rejected");
    expect(b.calls[2].result).toBe("served");
    expect(b.summary.costCents).toBe(13);
    expect(a.summary.costCents).toBe(9);
    expect(a.summary.rejected).toBe(3);
  });
  it("never preempts active slots or starts duplicate pending replicas", () => {
    const p = project([
      call(0, 9000),
      call(1000, 6000),
      call(2000, 5000),
      call(2000, 5000),
    ]);
    p.queueLimit = 0;
    const b = compareCapacity(p)[1];
    expect(b.changes.filter((e) => e.kind === "launch")).toHaveLength(1);
    expect(b.timeline[5].ready).toBe(3);
    expect(b.timeline[7].ready).toBe(1);
    expect(b.calls.map((c) => c.latencyMs)).toEqual([9000, null, 5000, 5000]);
  });
  it("dispatches waiting calls immediately when capacity arrives at the deadline", () => {
    const p = project([call(0, 2500), call(900), call(1000)]);
    p.policies[1].warmupSec = 0;
    const [a, b] = compareCapacity(p);
    expect(a.calls[1].result).toBe("timeout");
    expect(b.calls[1]).toMatchObject({ result: "served", waitMs: 100 });
    expect(b.calls[2].waitMs).toBe(0);
  });
  it("combines independent ramps and measured calls with exact multipliers", () => {
    const p = project([call(1000, 1, "trace")]);
    p.phases = [
      {
        operation: "phase",
        startSec: 0,
        seconds: 3,
        fromRps: 0,
        toRps: 4,
        serviceMs: 1,
      },
    ];
    p.multiplier = 2;
    const { arrivals } = prepareTraffic(p);
    expect(arrivals).toHaveLength(14);
    expect(arrivals.slice(0, 6).map((a) => a.atMs)).toEqual([
      1000, 1000, 1000, 1250, 1500, 1750,
    ]);
    expect(arrivals[0].operation).toBe("trace");
    expect(compareCapacity(p)[0].operations.map((o) => o.requests)).toEqual([
      2, 12,
    ]);
  });
  it("produces independent reproducible comparisons and a passing fixed size for the demo", () => {
    const p = capacityDemo();
    const before = JSON.stringify(p);
    const result = compareCapacity(p);
    expect(compareCapacity(p)).toEqual(result);
    expect(JSON.stringify(p)).toBe(before);
    const estimate = fixedSizing(p);
    const sizes = Array.from({ length: 32 }, (_, i) => estimate(i + 1));
    const passing = sizes.find((s) => s.passes)!;
    expect(passing.replicas).toBe(7);
    expect(estimate(passing.replicas - 1).passes).toBe(false);
    expect(result[0].summary).toEqual(
      expect.objectContaining({ passes: false }),
    );
    expect(result[1].changes.length).toBeGreaterThan(2);
    expect(result[1].summary).toMatchObject({
      requests: 4538,
      served: 4538,
      p95Ms: 537,
      replicaSeconds: 529,
      passes: true,
    });
    expect(result[1].summary.costCents).toBeLessThan(passing.costCents);
    expect(() => estimate(0)).toThrow("range");
  });
  it("accounts for every request and busy millisecond at the workload limit", () => {
    const p = project(
      Array.from({ length: 20000 }, (_, i) => call(i * 10, 1 + (i % 250))),
    );
    p.slots = 4;
    p.queueLimit = 500;
    for (const { timeline, calls, summary } of compareCapacity(p)) {
      const work = calls.reduce(
        (sum, c) => sum + (c.result === "served" ? c.serviceMs : 0),
        0,
      );
      expect(summary.requests).toBe(20000);
      expect(summary.served + summary.rejected + summary.timeouts).toBe(20000);
      expect(
        timeline.reduce((sum, r) => sum + r.rejected + r.timeouts, 0),
      ).toBe(summary.rejected + summary.timeouts);
      expect(
        timeline.reduce(
          (sum, r) => sum + r.utilization * r.ready * p.slots * 10,
          0,
        ),
      ).toBeCloseTo(work);
      expect(
        timeline.every(
          (s) => s.utilization <= 100 && s.peakQueue <= p.queueLimit,
        ),
      ).toBe(true);
      expect(timeline.at(-1)?.queued).toBe(0);
    }
  });
  it("matches a separate millisecond-by-millisecond FIFO simulation across generated workloads", () => {
    let seed = 91;
    function random(n: number) {
      seed = (seed * 16807) % 2147483647;
      return seed % n;
    }
    for (let run = 0; run < 60; run++) {
      const p = project(
        Array.from({ length: 100 }, () =>
          call(random(200), 1 + random(55)),
        ).sort((a, b) => a.atMs - b.atMs),
      );
      p.slots = 1 + random(5);
      p.maxWaitMs = random(30);
      p.queueLimit = random(10);
      const ends: number[] = [],
        queue: number[] = [];
      const waits: (number | string)[] = [];
      let i = 0;
      for (let ms = 0; ms < 300; ms++) {
        while (ends.length && ends[0] <= ms) ends.shift();
        while (queue.length && ms - p.trace[queue[0]].atMs > p.maxWaitMs)
          waits[queue.shift()!] = "timeout";
        function start(idx: number) {
          waits[idx] = ms - p.trace[idx].atMs;
          ends.push(ms + p.trace[idx].serviceMs);
          ends.sort((a, b) => a - b);
        }
        while (queue.length && ends.length < p.slots) start(queue.shift()!);
        while (p.trace[i]?.atMs === ms) {
          if (ends.length < p.slots) start(i);
          else if (p.maxWaitMs && queue.length < p.queueLimit) queue.push(i);
          else waits[i] = "rejected";
          i++;
        }
      }
      const [a] = compareCapacity(p);
      expect(
        a.calls.map((c) => (c.result === "served" ? c.waitMs : c.result)),
      ).toEqual(waits);
    }
  });
  it("enforces workload bounds before expanding large phases", () => {
    const p = capacityDemo();
    expect(() => prepareTraffic({ ...p, multiplier: 20 })).toThrow("limit");
    expect(() => prepareTraffic({ ...p, slots: 0 })).toThrow("range");
    expect(() => prepareTraffic({ ...p, phases: [] })).toThrow("empty");
    p.policies[1].ceiling = 1;
    expect(() => prepareTraffic(p)).toThrow("ceiling");
  });
});
