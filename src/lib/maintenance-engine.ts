export const hourMs = 3600000;
const dayMs = 24 * hourMs;
const weekMs = 7 * dayMs;
export const maxHistory = 26 * 168;
export const maxOperations = 50;
export const weekdays = [
  "Mon",
  "Tue",
  "Wed",
  "Thu",
  "Fri",
  "Sat",
  "Sun",
] as const;
export const metrics = ["mean", "p90", "worst"] as const;
export type Metric = (typeof metrics)[number];
export type Hour = { at: number; counts: number[] };
export type History = {
  operations: { name: string; weight: number }[];
  hours: Hour[];
  skipped: number;
};
export type MaintenancePlan = {
  version: 1;
  history: History;
  start: string;
  days: number;
  duration: number;
  zone: string;
  allowed: boolean[];
  from: number;
  until: number;
  freezes: { start: string; end: string }[];
  minimum: number;
  metric: Metric;
  budget: number | null;
};
export class MaintenanceError extends Error {
  constructor(
    readonly code:
      | "history"
      | "settings"
      | "start"
      | "overlap"
      | "zone"
      | "freeze"
      | "weights"
      | "hours"
      | "source"
      | "prefix"
      | "empty"
      | "file"
      | "limit"
      | "project"
      | "download",
    readonly row = 0,
  ) {
    super(code);
  }
}
export const stamp = (time: number) =>
  new Date(time).toISOString().slice(0, 16);
export const dateOnly = (time: number) => stamp(time).slice(0, 10);
export const integer = (x: number, min: number, max: number) =>
  Number.isInteger(x) && x >= min && x <= max;
export function validTime(time: number) {
  return integer(time, Date.UTC(2000, 0, 1), Date.UTC(2100, 0, 1) - 1);
}
export function timeOf(text: string, date = false) {
  if (typeof text !== "string" || text.length !== (date ? 10 : 16)) return NaN;
  const time = Date.parse(text + (date ? "T00:00Z" : "Z"));
  return validTime(time) && (date ? dateOnly(time) : stamp(time)) === text
    ? time
    : NaN;
}
export function validLabel(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.trim().length > 0 &&
    value.length <= 200 &&
    !/[\u0000-\u001f\u007f]/u.test(value)
  );
}
export function checkHistory(history: History) {
  const { operations, hours, skipped } = history;
  if (
    !Array.isArray(operations) ||
    !integer(operations.length, 1, maxOperations) ||
    !Array.isArray(hours) ||
    !integer(hours.length, 1, maxHistory) ||
    !integer(skipped, 0, 200000)
  )
    throw new MaintenanceError("history");
  if (
    !operations.every((o) => validLabel(o?.name)) ||
    new Set(operations.map((o) => o.name)).size !== operations.length
  )
    throw new MaintenanceError("history");
  if (
    !operations.every((o) => integer(o.weight, 0, 100)) ||
    !operations.some((o) => o.weight > 0)
  )
    throw new MaintenanceError("weights");
  let previous = 0;
  for (const bucket of hours) {
    if (
      !validTime(bucket?.at) ||
      bucket.at % hourMs ||
      bucket.at <= previous ||
      bucket.at - hours[0].at >= maxHistory * hourMs ||
      !Array.isArray(bucket.counts) ||
      bucket.counts.length !== operations.length ||
      !bucket.counts.every((n) => integer(n, 0, 100000000))
    )
      throw new MaintenanceError("history");
    previous = bucket.at;
  }
}
export function initialPlan(
  history: History,
  now = Date.now(),
): MaintenancePlan {
  checkHistory(history);
  const last = history.hours.at(-1)!.at;
  const start = Math.floor(Math.max(now, last) / dayMs) * dayMs + dayMs;
  const days = Math.min(7, (Date.UTC(2100, 0, 1) - start) / dayMs);
  if (days < 1) throw new MaintenanceError("start");
  return {
    version: 1,
    history,
    start: dateOnly(start),
    days,
    duration: 1,
    zone: "UTC",
    allowed: weekdays.map(() => true),
    from: 0,
    until: 0,
    freezes: [],
    minimum: 1,
    metric: "mean",
    budget: null,
  };
}

export function maintenanceDemo(now = Date.now()): MaintenancePlan {
  const today = Math.floor(now / dayMs) * dayMs;
  const monday = today + ((8 - new Date(today).getUTCDay()) % 7 || 7) * dayMs;
  const end = monday - 7 * dayMs;
  const hours: Hour[] = [];
  for (let i = 0; i < 6 * 168; i++) {
    const at = end - 6 * weekMs + i * hourMs;
    const h = i % 24;
    const weekend = i % 168 >= 120;
    const factor = weekend ? 0.5 : 1;
    const daytime = h >= 8 && h < 20;
    const week = Math.floor(i / 168);
    // One week has a gap in coverage and another has an overnight spike.
    if (week === 2 && h === 2) continue;
    hours.push({
      at,
      counts: [
        Math.floor(factor * (daytime ? 850 : 54 + Math.abs(h - 3) * 9)) +
          week * 3,
        Math.floor(factor * (daytime ? 125 : 9 + Math.abs(h - 4) * 2)) + week,
        (week === 5 && h === 3 ? 180 : 0) + (h === 1 ? 90 : 2),
      ],
    });
  }
  const base = initialPlan(
    {
      hours,
      skipped: 0,
      operations: [
        { name: "GET /catalog", weight: 1 },
        { name: "POST /orders", weight: 8 },
        { name: "POST /settlements", weight: 4 },
      ],
    },
    today,
  );
  return {
    ...base,
    start: dateOnly(monday),
    duration: 2,
    minimum: 4,
    budget: 600,
    freezes: [
      {
        start: stamp(monday + 5 * dayMs),
        end: stamp(monday + 5 * dayMs + 6 * hourMs),
      },
    ],
  };
}

export function staffClock(zone: string) {
  if (!validLabel(zone)) throw new MaintenanceError("zone");
  try {
    return new Intl.DateTimeFormat("en-GB", {
      timeZone: zone,
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
  } catch {
    throw new MaintenanceError("zone");
  }
}
export function checkPlan(p: MaintenancePlan) {
  if (p.version !== 1) throw new MaintenanceError("project");
  checkHistory(p.history);
  if (
    !integer(p.duration, 1, 12) ||
    !integer(p.days, 1, 28) ||
    !integer(p.minimum, 1, 26) ||
    !metrics.includes(p.metric) ||
    (p.budget !== null && !integer(p.budget, 0, 6000000000000)) ||
    !integer(p.from, 0, 23) ||
    !integer(p.until, 0, 23) ||
    !Array.isArray(p.allowed) ||
    p.allowed.length !== 7 ||
    !p.allowed.every((x) => typeof x === "boolean") ||
    !p.allowed.some(Boolean)
  )
    throw new MaintenanceError("settings");
  const start = timeOf(p.start, true);
  if (!Number.isFinite(start) || !validTime(start + p.days * dayMs - 1))
    throw new MaintenanceError("start");
  if (start <= p.history.hours.at(-1)!.at)
    throw new MaintenanceError("overlap");
  const clock = staffClock(p.zone);
  if (!Array.isArray(p.freezes) || p.freezes.length > 20)
    throw new MaintenanceError("freeze");
  const freezes = p.freezes.map((f, i) => {
    const start = timeOf(f?.start),
      end = timeOf(f?.end);
    if (!(end > start)) throw new MaintenanceError("freeze", i + 1);
    return { start, end };
  });
  return { start, clock, freezes };
}

type Sample = {
  at: number;
  requests: number;
  score: number;
  byOperation: number[];
};
export type Evidence = {
  samples: Sample[];
  possible: number;
  requests: number;
  byOperation: number[];
  mean: number;
  p90: number;
  worst: number;
};
export const reasons = ["staff", "blocked", "sparse", "budget"] as const;
export type Reason = (typeof reasons)[number];
export type WindowChoice = {
  start: number;
  end: number;
  evidence: Evidence | null;
  score: number | null;
  issues: Reason[];
};
function historical(p: MaintenancePlan) {
  const { operations, hours } = p.history;
  const index = new Map(hours.map((h) => [h.at, h.counts]));
  const periods = new Map<number, { samples: Sample[]; possible: number }>();
  const last = hours.at(-1)!.at;
  // Count entire past windows as units. Never impute zeros for missing hours.
  for (
    let at = hours[0].at;
    at + (p.duration - 1) * hourMs <= last;
    at += hourMs
  ) {
    const slot = at % weekMs;
    const period = periods.get(slot) ?? { samples: [], possible: 0 };
    period.possible++;
    periods.set(slot, period);
    const byOperation = operations.map(() => 0);
    let complete = true;
    for (let h = 0; h < p.duration; h++) {
      const counts = index.get(at + h * hourMs);
      if (!counts) {
        complete = false;
        break;
      }
      for (let j = 0; j < counts.length; j++) byOperation[j] += counts[j];
    }
    if (complete) {
      const requests = byOperation.reduce(
        (n, v, j) => n + (operations[j].weight ? v : 0),
        0,
      );
      const score = byOperation.reduce(
        (n, v, j) => n + v * operations[j].weight,
        0,
      );
      period.samples.push({ at, requests, score, byOperation });
    }
  }
  const evidence = new Map<number, Evidence>();
  for (const [slot, { samples, possible }] of periods) {
    const n = samples.length;
    if (!n) continue;
    const scores = samples.map((s) => s.score).sort((a, b) => a - b);
    evidence.set(slot, {
      samples,
      possible,
      requests: samples.reduce((sum, s) => sum + s.requests, 0) / n,
      byOperation: operations.map(
        (_, i) => samples.reduce((sum, s) => sum + s.byOperation[i], 0) / n,
      ),
      mean: scores.reduce((sum, v) => sum + v, 0) / n,
      p90: scores[Math.ceil(n * 0.9) - 1],
      worst: scores[n - 1],
    });
  }
  return evidence;
}
function staffed(time: number, p: MaintenancePlan, clock: Intl.DateTimeFormat) {
  // UTC-aligned hours can straddle two different local hours or dates.
  for (let i = 0; i < 4; i++) {
    const parts = clock.formatToParts(time + (i * hourMs) / 4);
    const day = parts.find((x) => x.type === "weekday")!.value;
    const hour = Number(parts.find((x) => x.type === "hour")!.value);
    if (!p.allowed[weekdays.indexOf(day as (typeof weekdays)[number])])
      return false;
    if (p.from === p.until) continue;
    if (
      p.from < p.until
        ? hour < p.from || hour >= p.until
        : hour < p.from && hour >= p.until
    )
      return false;
  }
  return true;
}

export function planMaintenance(p: MaintenancePlan) {
  const { start, clock, freezes } = checkPlan(p);
  const evidence = historical(p);
  const alwaysStaffed = p.from === p.until && p.allowed.every(Boolean);
  const available = Array.from(
    { length: p.days * 24 },
    (_, i) => alwaysStaffed || staffed(start + i * hourMs, p, clock),
  );
  const windows: WindowChoice[] = [];
  const counts = { staff: 0, blocked: 0, sparse: 0, budget: 0 };
  for (let i = 0; i + p.duration <= available.length; i++) {
    const at = start + i * hourMs,
      end = at + p.duration * hourMs;
    const data = evidence.get(at % weekMs) ?? null;
    const score = data?.[p.metric] ?? null;
    const issues: Reason[] = [];
    if (!available.slice(i, i + p.duration).every(Boolean))
      issues.push("staff");
    if (freezes.some((f) => at < f.end && end > f.start))
      issues.push("blocked");
    if (!data || data.samples.length < p.minimum) issues.push("sparse");
    if (p.budget !== null && score !== null && score > p.budget)
      issues.push("budget");
    for (const reason of issues) counts[reason]++;
    windows.push({ start: at, end, evidence: data, score, issues });
  }
  const ranked = windows
    .filter((w) => !w.issues.length)
    .sort(
      (a, b) =>
        a.score! - b.score! ||
        a.evidence!.worst - b.evidence!.worst ||
        a.start - b.start,
    );
  const alternatives: WindowChoice[] = [];
  for (const w of ranked) {
    if (
      alternatives.every(
        (other) => other.end <= w.start || w.end <= other.start,
      )
    )
      alternatives.push(w);
    if (alternatives.length === 5) break;
  }
  return { windows, ranked, alternatives, counts };
}
export type MaintenanceResult = ReturnType<typeof planMaintenance>;
