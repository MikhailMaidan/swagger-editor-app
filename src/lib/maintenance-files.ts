import { parseAccessLog } from "./access-log";
import {
  analyzeHarCapture,
  harTime,
  parseHarCapture,
  validHarPrefix,
  type HarCapture,
} from "./har-inspector";
import { parseOpenApiSchema } from "./openapi";
import { getByteSize } from "./text-encoding";
import {
  createExplorerTable,
  exportExplorerCsv,
} from "./response-data-explorer";
import { randomUuid } from "./random-id";
import {
  checkPlan,
  hourMs,
  initialPlan,
  integer,
  MaintenanceError,
  maxHistory,
  maxOperations,
  validLabel,
  validTime,
  type History,
  type MaintenancePlan,
  type MaintenanceResult,
  type WindowChoice,
} from "./maintenance-engine";

export const maintenanceLimits = {
  hours: 8 * 1024 * 1024,
  log: 8 * 1024 * 1024,
  har: 5 * 1024 * 1024,
  project: 8 * 1024 * 1024,
};
export type MaintenanceSource = keyof typeof maintenanceLimits;
function checked(text: string, kind: MaintenanceSource) {
  const limit = maintenanceLimits[kind];
  if (text.length > limit || getByteSize(text) > limit)
    throw new MaintenanceError("limit");
  return text.replace(/^\uFEFF/, "");
}

function restore(input: string): MaintenancePlan {
  try {
    const p: MaintenancePlan = JSON.parse(input);
    checkPlan(p);
    const {
      version,
      start,
      days,
      duration,
      zone,
      from,
      until,
      allowed,
      minimum,
      metric,
      budget,
    } = p;
    return {
      version,
      start,
      days,
      duration,
      zone,
      from,
      until,
      allowed,
      minimum,
      metric,
      budget,
      freezes: p.freezes.map(({ start, end }) => ({ start, end })),
      history: {
        skipped: p.history.skipped,
        operations: p.history.operations.map(({ name, weight }) => ({
          name,
          weight,
        })),
        hours: p.history.hours.map(({ at, counts }) => ({ at, counts })),
      },
    };
  } catch {
    throw new MaintenanceError("project");
  }
}
type Buckets = Map<number, Map<string, number>>;
function normalize(buckets: Buckets, skipped: number): History {
  if (!buckets.size) throw new MaintenanceError("empty");
  if (buckets.size > maxHistory) throw new MaintenanceError("limit");
  const labels = new Set<string>();
  for (const bucket of buckets.values()) {
    for (const label of bucket.keys()) {
      if (
        !validLabel(label) ||
        (labels.size >= maxOperations && !labels.has(label))
      )
        throw new MaintenanceError("limit");
      labels.add(label);
    }
  }
  if (!labels.size) throw new MaintenanceError("empty");
  const operations = [...labels].sort().map((name) => ({ name, weight: 1 }));
  const hours = Array.from(buckets, ([at, bucket]) => ({
    at,
    counts: operations.map((o) => bucket.get(o.name) ?? 0),
  })).sort((a, b) => a.at - b.at);
  return { operations, hours, skipped };
}
function hourly(input: string) {
  const buckets: Buckets = new Map();
  const lines = input.split(/\r\n?|\n/, 10001);
  if (lines.length > 10000) throw new MaintenanceError("limit");
  lines.forEach((line, i) => {
    if (!line.trim()) return;
    try {
      const { at, counts } = JSON.parse(line);
      const time = harTime(at);
      if (
        !validTime(time) ||
        time % hourMs ||
        buckets.has(time) ||
        !counts ||
        typeof counts !== "object" ||
        Array.isArray(counts)
      )
        throw new MaintenanceError("hours", i + 1);
      const bucket = new Map<string, number>();
      for (const [label, n] of Object.entries(counts)) {
        if (
          !validLabel(label) ||
          typeof n !== "number" ||
          !integer(n, 0, 100000000)
        )
          throw new MaintenanceError("hours", i + 1);
        bucket.set(label, n);
      }
      buckets.set(time, bucket);
    } catch {
      throw new MaintenanceError("hours", i + 1);
    }
  });
  return normalize(buckets, 0);
}

function captureHistory(
  input: string,
  kind: "log" | "har",
  schema: string,
  prefix: string,
) {
  if (!validHarPrefix(prefix)) throw new MaintenanceError("prefix");
  const parsed = parseOpenApiSchema(schema);
  if (!parsed.ok || !parsed.value.endpoints.length)
    throw new MaintenanceError("source");
  const endpoints = parsed.value.endpoints;
  if (endpoints.length > 500) throw new MaintenanceError("limit");
  let capture: HarCapture;
  let times: number[];
  if (kind === "har") {
    const result = parseHarCapture(input);
    if (!result.ok)
      throw new MaintenanceError(
        result.issue === "too-many" ? "limit" : "file",
      );
    capture = result.capture;
    times = JSON.parse(input).log.entries.map(
      (entry: { startedDateTime?: unknown } | null) =>
        harTime(entry?.startedDateTime),
    );
  } else {
    if (input.split("\n", 20002).length > 20001)
      throw new MaintenanceError("limit");
    const { entries, unreadable, truncated } = parseAccessLog(input);
    if (truncated || entries.length + unreadable > 20000)
      throw new MaintenanceError("limit");
    times = entries.map((e) => e.time);
    capture = {
      total: entries.length + unreadable,
      skipped: unreadable,
      requests: entries.map(({ method, path, status }, i) => ({
        method,
        path,
        status,
        index: i + 1,
        origin: "",
        durationMs: null,
      })),
    };
  }
  const buckets: Buckets = new Map();
  let matched = 0;
  const { matches } = analyzeHarCapture(capture, endpoints, {
    pathPrefix: prefix,
  });
  for (const { endpoint, request } of matches) {
    const time = Math.floor(times[request.index - 1]);
    if (!endpoint || !validTime(time)) continue;
    const at = Math.floor(time / hourMs) * hourMs;
    const bucket = buckets.get(at) ?? new Map<string, number>();
    bucket.set(endpoint, (bucket.get(endpoint) ?? 0) + 1);
    buckets.set(at, bucket);
    matched++;
  }
  return normalize(buckets, capture.total - matched);
}
export function importMaintenance(
  text: string,
  kind: MaintenanceSource,
  schema = "",
  prefix = "",
) {
  const input = checked(text, kind);
  if (kind === "project") return restore(input);
  const history =
    kind === "hours"
      ? hourly(input)
      : captureHistory(input, kind, schema, prefix);
  return initialPlan(history);
}

function iso(time: number) {
  return new Date(time).toISOString();
}
function summary(w: WindowChoice) {
  const e = w.evidence;
  return {
    startUtc: iso(w.start),
    endUtc: iso(w.end),
    eligible: !w.issues.length,
    issues: w.issues.join(", "),
    samples: e?.samples.length ?? 0,
    averageRequests: e?.requests ?? null,
    mean: e?.mean ?? null,
    p90: e?.p90 ?? null,
    worst: e?.worst ?? null,
    score: w.score,
  };
}
export function maintenanceCsv(result: MaintenanceResult) {
  const table = createExplorerTable(result.windows.map(summary));
  if (!table.ok) throw new MaintenanceError("limit");
  return exportExplorerCsv(table, table.columns, "");
}
export function maintenanceReport(
  plan: MaintenancePlan,
  result: MaintenanceResult,
  selected: WindowChoice,
  pinned?: WindowChoice,
) {
  const { history, ...rules } = plan;
  function describe(w: WindowChoice) {
    return {
      ...summary(w),
      operations: history.operations.map(({ name, weight }, i) => ({
        name,
        weight,
        meanRequests: w.evidence?.byOperation[i] ?? null,
      })),
    };
  }
  return JSON.stringify(
    {
      format: "rsswag-maintenance-report-v1",
      rules,
      history: {
        startUtc: iso(history.hours[0].at),
        lastHourUtc: iso(history.hours.at(-1)!.at),
        observedHours: history.hours.length,
        skipped: history.skipped,
      },
      selected: describe(selected),
      pinned: pinned ? describe(pinned) : null,
      alternatives: result.alternatives.map(summary),
      windows: result.windows.map(summary),
    },
    null,
    2,
  );
}
export function maintenanceCalendar(w: WindowChoice, now = Date.now()) {
  if (w.issues.length || !w.evidence) throw new MaintenanceError("download");
  const date = (ms: number) =>
    iso(ms)
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}/, "");
  // No user-supplied text, attendee addresses, alarms or invitations.
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//RSSwag//Maintenance planner//EN",
    "BEGIN:VEVENT",
    "UID:" + randomUuid() + "@rsswag.local",
    "DTSTAMP:" + date(now),
    "DTSTART:" + date(w.start),
    "DTEND:" + date(w.end),
    "STATUS:TENTATIVE",
    "SUMMARY:API maintenance window",
    "DESCRIPTION:Estimated requests in scope " +
      Math.round(w.evidence.requests),
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
