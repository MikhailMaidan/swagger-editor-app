export type Arrival = { atMs: number; operation: string; serviceMs: number };
export type TrafficPhase = {
  operation: string;
  startSec: number;
  seconds: number;
  fromRps: number;
  toRps: number;
  serviceMs: number;
};
export type CapacityPolicy = {
  mode: "fixed" | "adaptive";
  replicas: number;
  ceiling: number;
  targetPercent: number;
  intervalSec: number;
  warmupSec: number;
  holdSec: number;
};
export type CapacityProject = {
  version: 1;
  phases: TrafficPhase[];
  trace: Arrival[];
  multiplier: number;
  slots: number;
  queueLimit: number;
  maxWaitMs: number;
  centsPerHour: number;
  p95GoalMs: number;
  lossGoalPercent: number;
  policies: [CapacityPolicy, CapacityPolicy];
};
export const capacityLimits = {
  seconds: 900,
  calls: 20000,
  phases: 24,
  replicas: 32,
  operations: 100,
};
export const phaseBounds = {
  startSec: [0, 899],
  seconds: [1, 900],
  fromRps: [0, 2000],
  toRps: [0, 2000],
  serviceMs: [1, 60000],
} as const;
export const policyBounds = {
  replicas: [1, 32],
  ceiling: [1, 32],
  targetPercent: [1, 100],
  intervalSec: [1, 60],
  warmupSec: [0, 120],
  holdSec: [0, 300],
} as const;
export const sharedBounds = {
  multiplier: [1, 20],
  slots: [1, 64],
  queueLimit: [0, 20000],
  maxWaitMs: [0, 60000],
  centsPerHour: [0, 1000000],
  p95GoalMs: [1, 120000],
  lossGoalPercent: [0, 100],
} as const;

export class CapacityError extends Error {
  constructor(
    readonly code:
      | "project"
      | "range"
      | "ceiling"
      | "operation"
      | "limit"
      | "empty"
      | "trace"
      | "json"
      | "source"
      | "prefix"
      | "har"
      | "file"
      | "download",
    readonly row = 0,
  ) {
    super(code);
  }
}

export function validOperation(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.trim() === value &&
    value.length > 0 &&
    value.length <= 256 &&
    !/[\p{Cc}\p{Cs}]/u.test(value)
  );
}
export function validArrival(a: Arrival) {
  return (
    a &&
    validOperation(a.operation) &&
    Number.isSafeInteger(a.atMs) &&
    a.atMs >= 0 &&
    a.atMs < capacityLimits.seconds * 1000 &&
    Number.isInteger(a.serviceMs) &&
    a.serviceMs >= 1 &&
    a.serviceMs <= 60000
  );
}
function checkNumbers<K extends string>(
  data: Record<NoInfer<K>, number>,
  bounds: Record<K, readonly [number, number]>,
) {
  for (const key of Object.keys(bounds) as K[]) {
    const [min, max] = bounds[key];
    if (!Number.isInteger(data[key]) || data[key] < min || data[key] > max)
      throw new CapacityError("range");
  }
}

export function prepareTraffic(project: CapacityProject) {
  if (
    project.version !== 1 ||
    !Array.isArray(project.trace) ||
    !Array.isArray(project.phases) ||
    !Array.isArray(project.policies) ||
    project.policies.length !== 2
  )
    throw new CapacityError("project");
  checkNumbers(project, sharedBounds);
  for (const policy of project.policies) {
    if (!policy || (policy.mode !== "fixed" && policy.mode !== "adaptive"))
      throw new CapacityError("project");
    checkNumbers(policy, policyBounds);
    if (policy.mode === "adaptive" && policy.replicas > policy.ceiling)
      throw new CapacityError("ceiling");
  }
  const { phases, trace, multiplier } = project;
  if (
    phases.length > capacityLimits.phases ||
    trace.length * multiplier > capacityLimits.calls
  )
    throw new CapacityError("limit");
  const arrivals: Arrival[] = [];
  let seconds = 0;
  let maxService = 0;
  const names = new Set<string>();
  function add(a: Arrival) {
    if (arrivals.length >= capacityLimits.calls)
      throw new CapacityError("limit");
    names.add(a.operation);
    if (names.size > capacityLimits.operations)
      throw new CapacityError("limit");
    maxService = Math.max(maxService, a.serviceMs);
    arrivals.push(a);
  }
  trace.forEach((a, i) => {
    if (!validArrival(a)) throw new CapacityError("trace", i + 1);
    seconds = Math.max(seconds, Math.floor(a.atMs / 1000) + 1);
    for (let j = 0; j < multiplier; j++) add(a);
  });
  for (const phase of phases) {
    if (!phase || !validOperation(phase.operation))
      throw new CapacityError("operation");
    checkNumbers(phase, phaseBounds);
    const {
      operation,
      startSec,
      seconds: duration,
      serviceMs,
      fromRps,
      toRps,
    } = phase;
    seconds = Math.max(seconds, startSec + duration);
    if (seconds > capacityLimits.seconds) throw new CapacityError("limit");
    for (let i = 0; i < duration; i++) {
      const rps =
        Math.round(
          fromRps + ((toRps - fromRps) * i) / Math.max(1, duration - 1),
        ) * multiplier;
      if (arrivals.length + rps > capacityLimits.calls)
        throw new CapacityError("limit");
      for (let j = 0; j < rps; j++)
        add({
          operation,
          serviceMs,
          atMs: (startSec + i) * 1000 + Math.floor((j * 1000) / rps),
        });
    }
  }
  if (!arrivals.length) throw new CapacityError("empty");
  arrivals.sort((a, b) => a.atMs - b.atMs);
  // Include the same drain period for every policy, even if some shed load.
  const horizon = seconds + Math.ceil((project.maxWaitMs + maxService) / 1000);
  return { arrivals, horizon };
}

export function capacityDefaults(): CapacityProject {
  const policy: CapacityPolicy = {
    mode: "fixed",
    replicas: 2,
    ceiling: 12,
    targetPercent: 70,
    intervalSec: 3,
    warmupSec: 4,
    holdSec: 12,
  };
  return {
    version: 1,
    phases: [],
    trace: [],
    multiplier: 1,
    slots: 4,
    queueLimit: 120,
    maxWaitMs: 1500,
    centsPerHour: 120,
    p95GoalMs: 800,
    lossGoalPercent: 5,
    policies: [policy, { ...policy, mode: "adaptive" }],
  };
}
export function capacityDemo(): CapacityProject {
  const defaults = capacityDefaults();
  return {
    ...defaults,
    policies: [
      defaults.policies[0],
      { ...defaults.policies[1], warmupSec: 2, holdSec: 24 },
    ],
    phases: [
      {
        operation: "GET /catalog",
        startSec: 0,
        seconds: 90,
        fromRps: 20,
        toRps: 20,
        serviceMs: 120,
      },
      {
        operation: "POST /orders",
        startSec: 15,
        seconds: 25,
        fromRps: 5,
        toRps: 85,
        serviceMs: 300,
      },
      {
        operation: "POST /orders",
        startSec: 40,
        seconds: 15,
        fromRps: 85,
        toRps: 10,
        serviceMs: 300,
      },
      {
        operation: "GET /catalog",
        startSec: 65,
        seconds: 5,
        fromRps: 180,
        toRps: 180,
        serviceMs: 120,
      },
    ],
  };
}
