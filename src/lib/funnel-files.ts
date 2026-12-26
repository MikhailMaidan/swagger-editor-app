import {
  analyzeHarCapture,
  parseHarCapture,
  validHarPrefix,
} from "./har-inspector";
import { parseOpenApiSchema } from "./openapi";
import { getByteSize } from "./text-encoding";
import {
  createExplorerTable,
  exportExplorerCsv,
} from "./response-data-explorer";
import {
  funnelStatuses,
  funnelLimits,
  type FunnelEvent,
  type FunnelProject,
  type FunnelStep,
  type funnelReport,
} from "./funnel-engine";

export const maxFunnelBytes = 5 * 1024 * 1024;
const maxEventLines = 50000;
// Projects expand default labels and can combine several event files.
export const maxFunnelProjectBytes = 16 * 1024 * 1024;
export class FunnelError extends Error {
  constructor(
    readonly code:
      | "event"
      | "limit"
      | "project"
      | "har"
      | "source"
      | "prefix"
      | "file"
      | "download"
      | "noMatch",
    readonly row = 0,
  ) {
    super(code);
  }
}
function label(value: unknown, max = 160): value is string {
  return (
    typeof value === "string" &&
    !!value &&
    value.length <= max &&
    value.trim() === value &&
    !/[\p{Cc}\p{Cs}]/u.test(value)
  );
}
function object(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}
function ms(value: unknown, max = funnelLimits.ms): value is number {
  return (
    typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value >= 0 &&
    value <= max
  );
}
function checked(text: string, limit = maxFunnelBytes) {
  if (text.length > limit || getByteSize(text) > limit)
    throw new FunnelError("limit");
  return text.replace(/^\uFEFF/, "").trim();
}
function eventFrom(value: unknown, row: number, fallback: string): FunnelEvent {
  if (!object(value)) throw new FunnelError("event", row);
  const { session, atMs, operation, status, cohort = fallback } = value;
  if (
    !label(session) ||
    !label(operation, 256) ||
    !label(cohort, 64) ||
    !ms(atMs, Number.MAX_SAFE_INTEGER) ||
    !ms(status, 599) ||
    (status !== 0 && status < 100)
  )
    throw new FunnelError("event", row);
  return { session, atMs, operation, status, cohort };
}
function checkEvents(events: FunnelEvent[], catalog: string[] = []) {
  if (!events.length) throw new FunnelError("event");
  if (
    events.length > funnelLimits.events ||
    new Set([...catalog, ...events.map((e) => e.operation)]).size >
      funnelLimits.operations ||
    new Set(events.map((e) => e.cohort)).size > funnelLimits.cohorts
  )
    throw new FunnelError("limit");
}
export function parseFunnelEvents(text: string, cohort = "A") {
  const input = checked(text);
  let events: FunnelEvent[];
  try {
    if (input.startsWith("[")) {
      const rows: unknown = JSON.parse(input);
      if (!Array.isArray(rows)) throw new FunnelError("event");
      if (rows.length > funnelLimits.events) throw new FunnelError("limit");
      events = rows.map((row, i) => eventFrom(row, i + 1, cohort));
    } else {
      events = [];
      // Split the original text so blank lines keep their source positions.
      // Allow one extra line to detect overflow and one for a final newline.
      const lines = text.split(/\r\n?|\n/, maxEventLines + 2);
      if (lines.at(-1) === "") lines.pop();
      if (lines.length > maxEventLines) throw new FunnelError("limit");
      for (const [i, line] of lines.entries()) {
        const record = line.trim();
        if (!record) continue;
        try {
          events.push(eventFrom(JSON.parse(record), i + 1, cohort));
        } catch {
          throw new FunnelError("event", i + 1);
        }
        if (events.length > funnelLimits.events) throw new FunnelError("limit");
      }
    }
  } catch (e) {
    if (e instanceof FunnelError) throw e;
    throw new FunnelError("event");
  }
  checkEvents(events);
  return events;
}

export function createFunnel(
  events: FunnelEvent[],
  appendTo?: FunnelProject,
): FunnelProject {
  if (appendTo) {
    const combined = [...appendTo.events, ...events];
    checkEvents(combined, appendTo.catalog);
    return { ...appendTo, events: combined };
  }
  checkEvents(events);
  const first = events[0];
  const idleMs = 1800000;
  const initial = events
    .filter((e) => e.session === first.session && e.cohort === first.cohort)
    .sort((a, b) => a.atMs - b.atMs)
    .slice(0, 5);
  const steps: FunnelStep[] = [];
  for (const [i, event] of initial.entries()) {
    if (i && event.atMs - initial[i - 1].atMs > idleMs) break;
    steps.push({ operation: event.operation, status: "2xx" });
  }
  return {
    version: 1,
    catalog: [],
    events,
    steps,
    mode: "ordered",
    idleMs,
    windowMs: 0,
  };
}

export function readFunnelProject(text: string): FunnelProject {
  const input = checked(text, maxFunnelProjectBytes);
  let data: unknown;
  try {
    data = JSON.parse(input);
  } catch {
    throw new FunnelError("project");
  }
  if (
    !object(data) ||
    data.version !== 1 ||
    !Array.isArray(data.events) ||
    !Array.isArray(data.steps) ||
    data.steps.length < 1 ||
    data.steps.length > funnelLimits.steps ||
    !ms(data.idleMs) ||
    !ms(data.windowMs) ||
    (data.mode !== "ordered" && data.mode !== "adjacent")
  )
    throw new FunnelError("project");
  const { catalog } = data;
  if (
    !Array.isArray(catalog) ||
    catalog.length > funnelLimits.operations ||
    catalog.some((op) => !label(op, 256))
  )
    throw new FunnelError("project");
  if (data.events.length > funnelLimits.events) throw new FunnelError("limit");
  const events = data.events.map((row, i) => eventFrom(row, i + 1, ""));
  checkEvents(events, catalog);
  const operations = new Set([...catalog, ...events.map((e) => e.operation)]);
  const steps = data.steps.map((step): FunnelStep => {
    if (
      !object(step) ||
      !label(step.operation, 256) ||
      !operations.has(step.operation) ||
      !funnelStatuses.some((status) => status === step.status)
    )
      throw new FunnelError("project");
    return {
      operation: step.operation,
      status: step.status as FunnelStep["status"],
    };
  });
  return {
    version: 1,
    catalog,
    steps,
    events,
    mode: data.mode,
    idleMs: data.idleMs,
    windowMs: data.windowMs,
  };
}

export function writeFunnelProject(project: FunnelProject) {
  return checked(JSON.stringify(project), maxFunnelProjectBytes);
}

function editorEndpoints(schema: string) {
  const parsed = parseOpenApiSchema(schema);
  if (!parsed.ok || !parsed.value.endpoints.length)
    throw new FunnelError("source");
  return parsed.value.endpoints;
}

export function addEditorOperations(
  project: FunnelProject,
  schema: string,
): FunnelProject {
  const names = editorEndpoints(schema).map(
    (e) => e.method.toUpperCase() + " " + e.path,
  );
  if (names.some((name) => !label(name, 256))) throw new FunnelError("limit");
  const catalog = [...new Set([...project.catalog, ...names])];
  checkEvents(project.events, catalog);
  return { ...project, catalog };
}

function harTime(value: unknown) {
  if (typeof value !== "string" || value.length > 64) return NaN;
  const stamp =
    /^(\d{4})-(\d\d)-(\d\d)T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/i.exec(
      value,
    );
  if (!stamp) return NaN;
  // Date.parse normalizes dates like February 30 to a day in March.
  const days = new Date(
    Date.UTC(Number(stamp[1]), Number(stamp[2]), 0),
  ).getUTCDate();
  return Number(stamp[3]) > days ? NaN : Date.parse(value);
}

export function importFunnelHar(
  text: string,
  schema: string,
  cohort: string,
  prefix: string,
  existing: FunnelEvent[] = [],
) {
  const input = checked(text);
  if (!label(cohort, 64)) throw new FunnelError("event");
  if (!validHarPrefix(prefix)) throw new FunnelError("prefix");
  const endpoints = editorEndpoints(schema);
  const har = parseHarCapture(input);
  if (!har.ok)
    throw new FunnelError(har.issue === "too-many" ? "limit" : "har");
  if (endpoints.length > 1000) throw new FunnelError("limit");
  const matches = analyzeHarCapture(har.capture, endpoints, {
    pathPrefix: prefix,
  }).matches;
  const entries = JSON.parse(input).log.entries;
  const ids = new Map<string, string>();
  const taken = new Set(existing.map((e) => e.session));
  let serial = 0;
  const events: FunnelEvent[] = [];
  let unmatched = 0,
    ambiguous = 0,
    invalid = har.capture.skipped;
  for (const match of matches) {
    if (!match.endpoint) {
      if (match.state === "ambiguous") ambiguous++;
      else unmatched++;
      continue;
    }
    const { startedDateTime, pageref } = entries[match.request.index - 1];
    const atMs = harTime(startedDateTime);
    if (
      !ms(atMs, Number.MAX_SAFE_INTEGER) ||
      (pageref !== undefined && typeof pageref !== "string")
    ) {
      invalid++;
      continue;
    }
    const page = pageref ?? "";
    let session = ids.get(page);
    if (!session) {
      do {
        session = "HAR-" + ++serial;
      } while (taken.has(session));
      ids.set(page, session);
    }
    events.push(
      eventFrom(
        {
          atMs,
          session,
          operation: match.endpoint,
          status: match.request.status,
        },
        match.request.index,
        cohort,
      ),
    );
  }
  if (!events.length) throw new FunnelError("noMatch");
  const start = Math.min(...events.map((e) => e.atMs));
  for (const event of events) event.atMs -= start;
  checkEvents(events);
  return { events, unmatched, ambiguous, invalid };
}

export function funnelCsv(report: ReturnType<typeof funnelReport>) {
  const rows = [{ cohort: "", ...report.overall }, ...report.cohorts].flatMap(
    (group) =>
      group.stages.map(({ losses, ...stage }, i) => ({
        cohort: group.cohort,
        step: i + 1,
        ...stage,
        ...losses,
      })),
  );
  const table = createExplorerTable(rows);
  if (!table.ok) throw new FunnelError("limit");
  return exportExplorerCsv(table, table.columns, "");
}

export function funnelDemo(): FunnelProject {
  const operations = [
    "GET /products",
    "POST /cart",
    "POST /orders",
    "POST /payments",
  ];
  const events: FunnelEvent[] = [];
  for (const cohort of ["Web", "Mobile"]) {
    for (let i = 0; i < 24; i++) {
      let atMs = i * 120000;
      function add(operation: string, status = 200) {
        events.push({
          session: "visit-" + (i + 1),
          cohort,
          atMs,
          operation,
          status,
        });
        atMs += 900 + (i % 5) * 350;
      }
      if (i === 23) {
        add("GET /profile");
        continue;
      }
      add(operations[0]);
      if (i % 7 === 0) continue;
      if (i % 4 === 0) add("GET /profile");
      add(operations[1], 201);
      if (i % 6 === 0 || (cohort === "Mobile" && i % 3 === 0)) {
        add(operations[2], 409);
        continue;
      }
      add(operations[2], 201);
      if (i % 5 === 0) add(operations[3], 503);
      if (cohort === "Mobile" && i % 4 === 0) atMs += 30000;
      add(operations[3], i % 8 === 1 ? 402 : 200);
    }
  }
  return {
    ...createFunnel(events),
    steps: operations.map((operation) => ({ operation, status: "2xx" })),
    windowMs: 20000,
  };
}
