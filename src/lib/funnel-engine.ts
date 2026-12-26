export const funnelStatuses = [
  "any",
  "1xx",
  "2xx",
  "3xx",
  "4xx",
  "5xx",
  "failure",
  "offline",
] as const;
export type FunnelStep = {
  operation: string;
  status: (typeof funnelStatuses)[number];
};
export type FunnelEvent = {
  session: string;
  cohort: string;
  atMs: number;
  operation: string;
  status: number;
};
export type FunnelProject = {
  version: 1;
  events: FunnelEvent[];
  steps: FunnelStep[];
  catalog: string[];
  mode: "ordered" | "adjacent";
  idleMs: number;
  windowMs: number;
};
export const funnelLimits = {
  steps: 12,
  events: 10000,
  operations: 250,
  cohorts: 32,
  ms: 2592000000,
};
export type Outcome =
  "complete" | "missing" | "status" | "expired" | "interrupted";
export type FunnelSession = {
  session: string;
  cohort: string;
  part: number;
  events: FunnelEvent[];
  matched: number[];
  outcome: Outcome;
};

function accepts(step: FunnelStep, event: FunnelEvent) {
  if (event.operation !== step.operation) return false;
  switch (step.status) {
    case "any":
      return true;
    case "failure":
      return event.status === 0 || event.status >= 400;
    case "offline":
      return event.status === 0;
    default:
      return Math.floor(event.status / 100) === Number(step.status[0]);
  }
}

// For ordered matching a later start dominates an earlier one at equal depth:
// it can still consume the same future calls, with at least as much time left.
function match(
  events: FunnelEvent[],
  { steps, mode, windowMs }: FunnelProject,
) {
  const active: (number[] | undefined)[] = [];
  let best: number[] = [];
  const expired = (start: number, end: number) =>
    windowMs > 0 && events[end].atMs - events[start].atMs > windowMs;
  for (let i = 0; i < events.length; i++) {
    // Descending order prevents a single call from satisfying repeated steps.
    for (let j = steps.length - 1; j >= 0; j--) {
      const prefix = j === 0 ? [] : active[j - 1];
      if (mode === "adjacent") active[j] = undefined;
      if (
        !prefix ||
        !accepts(steps[j], events[i]) ||
        (j > 0 && expired(prefix[0], i))
      )
        continue;
      const candidate = [...prefix, i];
      active[j] = candidate;
      if (candidate.length > best.length) best = candidate;
    }
    if (best.length === steps.length) break;
  }
  const next = steps[best.length];
  if (!next) return { matched: best, outcome: "complete" as const };
  // Diagnose the next step after the highlighted prefix, not a causal failure.
  const start = (best.at(-1) ?? -1) + 1;
  let outcome: Outcome = "missing";
  for (let i = start; i < events.length; i++) {
    if (mode === "adjacent" && best.length && i > start) break;
    if (events[i].operation !== next.operation) {
      if (mode === "adjacent" && best.length) outcome = "interrupted";
      continue;
    }
    if (accepts(next, events[i]) && best.length && expired(best[0], i)) {
      outcome = "expired";
      break;
    }
    outcome = "status";
  }
  return { matched: best, outcome };
}

export function matchFunnel(project: FunnelProject): FunnelSession[] {
  const groups = new Map<string, FunnelEvent[]>();
  for (const event of project.events) {
    const key = JSON.stringify([event.cohort, event.session]);
    const group = groups.get(key);
    if (group) group.push(event);
    else groups.set(key, [event]);
  }
  const sessions: FunnelSession[] = [];
  for (const rows of groups.values()) {
    rows.sort((a, b) => a.atMs - b.atMs);
    let first = 0,
      part = 1;
    for (let i = 1; i <= rows.length; i++) {
      if (
        i < rows.length &&
        (!project.idleMs || rows[i].atMs - rows[i - 1].atMs <= project.idleMs)
      )
        continue;
      const events = rows.slice(first, i);
      const { session, cohort } = events[0];
      sessions.push({
        session,
        cohort,
        part: part++,
        events,
        ...match(events, project),
      });
      first = i;
    }
  }
  return sessions;
}

function timing(samples: number[]) {
  samples.sort((a, b) => a - b);
  const percentile = (p: number) =>
    samples[Math.ceil(samples.length * p) - 1] ?? null;
  return { p50Ms: percentile(0.5), p95Ms: percentile(0.95) };
}
function percent(n: number, total: number) {
  return total ? Math.round((n * 10000) / total) / 100 : null;
}

export function summarizeFunnel(
  sessions: FunnelSession[],
  steps: FunnelStep[],
) {
  let previous = sessions.length;
  const stages = steps.map((step, index) => {
    const delays: number[] = [];
    const losses = { missing: 0, status: 0, expired: 0, interrupted: 0 };
    for (const { events, matched, outcome } of sessions) {
      if (matched.length > index) {
        const current = events[matched[index]];
        delays.push(
          current.atMs - events[matched[Math.max(0, index - 1)]].atMs,
        );
      } else if (matched.length === index && outcome !== "complete")
        losses[outcome]++;
    }
    const reached = delays.length;
    const row = {
      ...step,
      reached,
      lost: previous - reached,
      losses,
      passPercent: percent(reached, previous),
      ...timing(index ? delays : []),
    };
    previous = reached;
    return row;
  });
  const elapsed = sessions
    .filter((s) => s.outcome === "complete")
    .map(
      ({ events, matched }) =>
        events[matched[matched.length - 1]].atMs - events[matched[0]].atMs,
    );
  const entrants = stages[0].reached;
  return {
    sessions: sessions.length,
    entrants,
    completed: elapsed.length,
    conversionPercent: percent(elapsed.length, entrants),
    ...timing(elapsed),
    stages,
  };
}

export function funnelReport(
  sessions: FunnelSession[],
  project: FunnelProject,
) {
  const { mode, windowMs, idleMs, steps } = project;
  const cohorts = [...new Set(sessions.map((s) => s.cohort))].map((cohort) => ({
    cohort,
    ...summarizeFunnel(
      sessions.filter((s) => s.cohort === cohort),
      steps,
    ),
  }));
  return {
    version: 1,
    mode,
    windowMs,
    idleMs,
    overall: summarizeFunnel(sessions, steps),
    cohorts,
  };
}

export function discoverPaths(sessions: FunnelSession[]) {
  const paths = new Map<
    string,
    { operations: string[]; sessions: number; completed: number }
  >();
  const edges = new Map<
    string,
    {
      from: string;
      to: string;
      delays: number[];
      failures: number;
      sessions: number;
    }
  >();
  for (const { events, outcome } of sessions) {
    const operations = events.map((e) => e.operation);
    const key = JSON.stringify(operations);
    const path = paths.get(key) ?? { operations, sessions: 0, completed: 0 };
    path.sessions++;
    if (outcome === "complete") path.completed++;
    paths.set(key, path);
    const seen = new Set<string>();
    for (let i = 1; i < events.length; i++) {
      const from = operations[i - 1],
        to = operations[i];
      const id = JSON.stringify([from, to]);
      const edge = edges.get(id) ?? {
        from,
        to,
        delays: [],
        failures: 0,
        sessions: 0,
      };
      edge.delays.push(events[i].atMs - events[i - 1].atMs);
      if (!seen.has(id)) edge.sessions++;
      seen.add(id);
      if (events[i].status === 0 || events[i].status >= 400) edge.failures++;
      edges.set(id, edge);
    }
  }
  return {
    paths: Array.from(paths.values()).sort((a, b) => b.sessions - a.sessions),
    edges: Array.from(edges.values(), ({ delays, ...edge }) => ({
      ...edge,
      count: delays.length,
      ...timing(delays),
    })).sort((a, b) => b.count - a.count),
  };
}
