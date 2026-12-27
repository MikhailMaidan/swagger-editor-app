import {
  analyzeHarCapture,
  harTime,
  parseHarCapture,
  validHarPrefix,
  MAX_HAR_BYTES,
} from "./har-inspector";
import { parseOpenApiSchema } from "./openapi";
import { getByteSize } from "./text-encoding";
import {
  createExplorerTable,
  exportExplorerCsv,
} from "./response-data-explorer";
import {
  CapacityError,
  capacityLimits,
  prepareTraffic,
  validArrival,
  validOperation,
  type Arrival,
  type CapacityProject,
  type CapacityPolicy,
} from "./capacity-model";
import type { CapacityRun } from "./capacity-engine";

export const fileLimits = {
  har: MAX_HAR_BYTES,
  trace: 18 * 1024 * 1024,
  project: 18 * 1024 * 1024,
};
function checked(text: string, kind: keyof typeof fileLimits) {
  if (text.length > fileLimits[kind] || getByteSize(text) > fileLimits[kind])
    throw new CapacityError("limit");
  return text.replace(/^\uFEFF/, "");
}
function cleanArrival({ atMs, operation, serviceMs }: Arrival) {
  return { atMs, operation, serviceMs };
}
function cleanPolicy({
  mode,
  replicas,
  ceiling,
  targetPercent,
  intervalSec,
  warmupSec,
  holdSec,
}: CapacityPolicy) {
  return {
    mode,
    replicas,
    ceiling,
    targetPercent,
    intervalSec,
    warmupSec,
    holdSec,
  };
}
export function readCapacityProject(text: string): CapacityProject {
  try {
    const project: CapacityProject = JSON.parse(checked(text, "project"));
    prepareTraffic(project);
    const {
      version,
      slots,
      queueLimit,
      maxWaitMs,
      centsPerHour,
      multiplier,
      p95GoalMs,
      lossGoalPercent,
      phases,
      trace,
      policies,
    } = project;
    return {
      version,
      slots,
      queueLimit,
      maxWaitMs,
      centsPerHour,
      multiplier,
      p95GoalMs,
      lossGoalPercent,
      phases: phases.map(
        ({ operation, startSec, seconds, fromRps, toRps, serviceMs }) => ({
          operation,
          startSec,
          seconds,
          fromRps,
          toRps,
          serviceMs,
        }),
      ),
      trace: trace.map(cleanArrival),
      policies: [cleanPolicy(policies[0]), cleanPolicy(policies[1])],
    };
  } catch (e) {
    if (e instanceof CapacityError) throw e;
    throw new CapacityError("project");
  }
}

export function capacityTrace(text: string): Arrival[] {
  const input = checked(text, "trace");
  const calls: Arrival[] = [];
  function append(row: Arrival, index: number) {
    if (calls.length >= capacityLimits.calls) throw new CapacityError("limit");
    if (!validArrival(row)) throw new CapacityError("trace", index);
    calls.push(cleanArrival(row));
  }
  if (input.trimStart().startsWith("[")) {
    let rows: Arrival[];
    try {
      rows = JSON.parse(input);
    } catch {
      throw new CapacityError("json");
    }
    rows.forEach((row, i) => append(row, i + 1));
  } else {
    const lines = input.split(/\r\n?|\n/, 50002);
    if (lines.at(-1) === "") lines.pop();
    if (lines.length > 50000) throw new CapacityError("limit");
    lines.forEach((line, i) => {
      if (!line.trim()) return;
      let row: Arrival;
      try {
        row = JSON.parse(line);
      } catch {
        throw new CapacityError("trace", i + 1);
      }
      append(row, i + 1);
    });
  }
  if (!calls.length) throw new CapacityError("empty");
  return calls;
}

function editorEndpoints(text: string) {
  const parsed = parseOpenApiSchema(text);
  if (!parsed.ok || !parsed.value.endpoints.length)
    throw new CapacityError("source");
  if (parsed.value.endpoints.length > 1000) throw new CapacityError("limit");
  return parsed.value.endpoints;
}
export function capacityOperations(text: string) {
  const names = editorEndpoints(text).map(
    (e) => e.method.toUpperCase() + " " + e.path,
  );
  if (names.some((name) => !validOperation(name)))
    throw new CapacityError("operation");
  return [...new Set(names)].sort();
}

export function capacityHar(text: string, schema: string, prefix: string) {
  const input = checked(text, "har");
  if (!validHarPrefix(prefix)) throw new CapacityError("prefix");
  const har = parseHarCapture(input);
  if (!har.ok)
    throw new CapacityError(har.issue === "too-many" ? "limit" : "har");
  const { matches } = analyzeHarCapture(har.capture, editorEndpoints(schema), {
    pathPrefix: prefix,
  });
  const entries = JSON.parse(input).log.entries;
  const trace: Arrival[] = [];
  for (const { request, endpoint } of matches) {
    const atMs = harTime(entries[request.index - 1].startedDateTime);
    if (
      !endpoint ||
      !validOperation(endpoint) ||
      !(atMs >= 0) ||
      request.durationMs === null ||
      request.durationMs > 60000
    )
      continue;
    trace.push({
      atMs,
      operation: endpoint,
      serviceMs: Math.max(1, Math.ceil(request.durationMs)),
    });
  }
  if (!trace.length) throw new CapacityError("har");
  const first = Math.min(...trace.map((a) => a.atMs));
  for (const a of trace) {
    a.atMs -= first;
    if (!validArrival(a)) throw new CapacityError("limit");
  }
  return { trace, skipped: har.capture.total - trace.length };
}

export function capacityReport(project: CapacityProject, runs: CapacityRun[]) {
  const {
    slots,
    queueLimit,
    maxWaitMs,
    centsPerHour,
    multiplier,
    p95GoalMs,
    lossGoalPercent,
  } = project;
  return JSON.stringify(
    {
      version: 1,
      slots,
      queueLimit,
      maxWaitMs,
      centsPerHour,
      multiplier,
      p95GoalMs,
      lossGoalPercent,
      plans: runs.map(({ timeline, changes, operations, summary }, i) => ({
        policy: project.policies[i],
        seconds: timeline.length,
        summary,
        operations,
        changes,
      })),
    },
    null,
    2,
  );
}
export function capacityCsv(runs: CapacityRun[]) {
  const table = createExplorerTable(
    runs.flatMap((run, i) =>
      run.timeline.map((row) => ({ plan: i === 0 ? "A" : "B", ...row })),
    ),
  );
  if (!table.ok) throw new CapacityError("limit");
  return exportExplorerCsv(table, table.columns, "");
}
