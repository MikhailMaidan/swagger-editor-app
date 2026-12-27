import {
  capacityLimits,
  CapacityError,
  prepareTraffic,
  type Arrival,
  type CapacityPolicy,
  type CapacityProject,
} from "./capacity-model";

type Result = "served" | "rejected" | "timeout";
export type CapacityCall = Arrival & {
  result: Result;
  waitMs: number;
  latencyMs: number | null;
};
export type CapacitySecond = {
  second: number;
  arrivals: number;
  ready: number;
  starting: number;
  target: number;
  peakQueue: number;
  queued: number;
  rejected: number;
  timeouts: number;
  utilization: number;
};
export type ScalingEvent = {
  second: number;
  kind: "launch" | "ready" | "retire";
  count: number;
};

// Only completion times are needed: all slots share one FIFO waiting line.
class Completions {
  private times: number[] = [];
  get size() {
    return this.times.length;
  }
  get next() {
    return this.times[0] ?? Infinity;
  }
  add(time: number) {
    const heap = this.times;
    let i = heap.length;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (heap[parent] <= time) break;
      heap[i] = heap[parent];
      i = parent;
    }
    heap[i] = time;
  }
  remove() {
    const heap = this.times;
    const last = heap.pop()!;
    if (!heap.length) return;
    let i = 0;
    while (i * 2 + 1 < heap.length) {
      let child = i * 2 + 1;
      if (child + 1 < heap.length && heap[child + 1] < heap[child]) child++;
      if (heap[child] >= last) break;
      heap[i] = heap[child];
      i = child;
    }
    heap[i] = last;
  }
}

function metrics(calls: CapacityCall[], project: CapacityProject) {
  const latency: number[] = [];
  let rejected = 0,
    timeouts = 0;
  for (const call of calls) {
    if (call.result === "rejected") rejected++;
    else if (call.result === "timeout") timeouts++;
    else latency.push(call.latencyMs!);
  }
  latency.sort((a, b) => a - b);
  const p95Ms = latency[Math.ceil(0.95 * latency.length) - 1] ?? null;
  const losses = rejected + timeouts;
  const lossOk = losses * 100 <= project.lossGoalPercent * calls.length;
  const latencyOk = p95Ms !== null && p95Ms <= project.p95GoalMs;
  return {
    requests: calls.length,
    served: latency.length,
    rejected,
    timeouts,
    lossPercent: (losses * 100) / calls.length,
    p95Ms,
    lossOk,
    latencyOk,
    passes: lossOk && latencyOk,
  };
}

type Traffic = ReturnType<typeof prepareTraffic>;
function simulate(
  project: CapacityProject,
  traffic: Traffic,
  policy: CapacityPolicy,
) {
  const { slots, queueLimit, maxWaitMs } = project;
  const { arrivals, horizon } = traffic;
  const calls: CapacityCall[] = [];
  const timeline: CapacitySecond[] = [];
  const changes: ScalingEvent[] = [];
  const busy = new Completions();
  const queue: CapacityCall[] = [];
  let head = 0,
    queuedWork = 0;
  let ready = policy.replicas,
    starting = 0,
    target = ready;
  const releases = new Map<number, number>();
  let demand = 0,
    lowSince: number | null = null;
  let index = 0,
    clock = 0,
    area = 0,
    replicaSeconds = 0,
    readySeconds = 0,
    busyMs = 0;

  function serve(call: CapacityCall, now: number) {
    call.waitMs = now - call.atMs;
    call.latencyMs = call.waitMs + call.serviceMs;
    busy.add(now + call.serviceMs);
  }
  function dispatch(now: number) {
    while (head < queue.length) {
      const call = queue[head];
      const expired = call.atMs + maxWaitMs < now;
      if (!expired && busy.size >= ready * slots) break;
      head++;
      queuedWork -= call.serviceMs;
      if (expired) {
        call.result = "timeout";
        call.waitMs = maxWaitMs;
        timeline[Math.floor(call.atMs / 1000)].timeouts++;
      } else serve(call, now);
    }
  }
  function advance(to: number) {
    while (busy.next <= to) {
      const end = busy.next;
      area += (end - clock) * busy.size;
      clock = end;
      do {
        busy.remove();
      } while (busy.next === end);
      dispatch(end);
    }
    area += (to - clock) * busy.size;
    clock = to;
    dispatch(to);
  }
  function scale(second: number) {
    const released = releases.get(second) ?? 0;
    if (released) {
      ready += released;
      starting -= released;
      changes.push({ second, kind: "ready", count: released });
    }
    if (!second || second % policy.intervalSec !== 0) return;
    const workPerReplica =
      (policy.intervalSec * 1000 * slots * policy.targetPercent) / 100;
    target = Math.max(
      policy.replicas,
      Math.min(
        policy.ceiling,
        Math.ceil((demand + queuedWork) / workPerReplica),
      ),
    );
    demand = 0;
    if (target >= ready || starting) lowSince = null;
    const extra = target - ready - starting;
    if (extra > 0) {
      changes.push({ second, kind: "launch", count: extra });
      if (policy.warmupSec) {
        releases.set(second + policy.warmupSec, extra);
        starting += extra;
      } else ready += extra;
    } else if (!starting && target < ready) {
      lowSince ??= second;
      // Consolidate active calls without preempting them.
      const retire = ready - Math.max(target, Math.ceil(busy.size / slots));
      if (retire > 0 && second - lowSince >= policy.holdSec) {
        ready -= retire;
        changes.push({ second, kind: "retire", count: retire });
      }
    }
  }

  for (let second = 0; second < horizon; second++) {
    const start = second * 1000;
    if (policy.mode === "adaptive") scale(second);
    dispatch(start);
    const row: CapacitySecond = {
      second,
      arrivals: 0,
      ready,
      starting,
      target,
      peakQueue: queue.length - head,
      queued: 0,
      rejected: 0,
      timeouts: 0,
      utilization: 0,
    };
    timeline.push(row);
    const until = start + 1000;
    while (index < arrivals.length && arrivals[index].atMs < until) {
      const arrival = arrivals[index++];
      advance(arrival.atMs);
      demand += arrival.serviceMs;
      row.arrivals++;
      const call: CapacityCall = {
        ...arrival,
        result: "served",
        waitMs: 0,
        latencyMs: null,
      };
      calls.push(call);
      if (busy.size < ready * slots) serve(call, arrival.atMs);
      else if (maxWaitMs > 0 && queue.length - head < queueLimit) {
        queue.push(call);
        queuedWork += arrival.serviceMs;
        row.peakQueue = Math.max(row.peakQueue, queue.length - head);
      } else {
        call.result = "rejected";
        row.rejected++;
      }
    }
    // Boundary completions free slots before the next scaling decision.
    advance(until);
    row.queued = queue.length - head;
    row.utilization = (area * 100) / (1000 * ready * slots);
    busyMs += area;
    area = 0;
    readySeconds += ready;
    replicaSeconds += ready + starting;
  }
  const summary = {
    ...metrics(calls, project),
    replicaSeconds,
    costCents: (replicaSeconds * project.centsPerHour) / 3600,
    utilization: (busyMs * 100) / (readySeconds * slots * 1000),
    peakReplicas: Math.max(...timeline.map((s) => s.ready + s.starting)),
    peakQueue: Math.max(...timeline.map((s) => s.peakQueue)),
  };
  return { calls, changes, timeline, summary };
}

export function compareCapacity(project: CapacityProject) {
  const traffic = prepareTraffic(project);
  return project.policies.map((policy) => {
    const result = simulate(project, traffic, policy);
    const groups = new Map<string, CapacityCall[]>();
    for (const call of result.calls) {
      const rows = groups.get(call.operation);
      if (rows) rows.push(call);
      else groups.set(call.operation, [call]);
    }
    const operations = Array.from(groups, ([operation, rows]) => ({
      operation,
      ...metrics(rows, project),
    }));
    return { ...result, operations };
  });
}
export type CapacityRun = ReturnType<typeof compareCapacity>[number];

export function fixedSizing(project: CapacityProject) {
  const traffic = prepareTraffic(project);
  function evaluate(replicas: number) {
    if (
      !Number.isInteger(replicas) ||
      replicas < 1 ||
      replicas > capacityLimits.replicas
    )
      throw new CapacityError("range");
    const { summary } = simulate(project, traffic, {
      ...project.policies[0],
      mode: "fixed",
      replicas,
    });
    return { replicas, ...summary };
  }
  return evaluate;
}
export type CapacityEstimate = ReturnType<ReturnType<typeof fixedSizing>>;
