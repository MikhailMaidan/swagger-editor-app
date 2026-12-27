import { parseOpenApiSchema } from "./openapi";
import {
  analyzeHarCapture,
  parseHarCapture,
  validHarPrefix,
} from "./har-inspector";
import {
  createExplorerTable,
  exportExplorerCsv,
} from "./response-data-explorer";
import {
  checkSize,
  driftBytes,
  profileResponses,
  fieldKey,
  total,
  pathLabel,
  kinds,
  emptyDrift,
  DriftError,
  type DriftSample,
  type DriftProject,
  type DriftProfile,
  type DriftField,
  type DriftPolicy,
  type DriftRow,
} from "./drift-engine";

export function harProfile(text: string, schema: string, prefix: string) {
  checkSize(text, driftBytes);
  const har = parseHarCapture(text);
  if (!har.ok) throw new DriftError("har");
  if (!validHarPrefix(prefix)) throw new DriftError("prefix");
  const api = parseOpenApiSchema(schema);
  if (!api.ok || !api.value.endpoints.length) throw new DriftError("editor");
  if (api.value.endpoints.length > 1000) throw new DriftError("limit");
  const { matches } = analyzeHarCapture(har.capture, api.value.endpoints, {
    pathPrefix: prefix,
  });
  const entries = JSON.parse(text.replace(/^\uFEFF/, "")).log.entries;
  const samples: DriftSample[] = [];
  const decoder = new TextDecoder("utf-8", { fatal: true });
  for (const { request, endpoint } of matches) {
    if (!endpoint || !request.status) continue;
    const content = entries[request.index - 1].response.content;
    if (typeof content?.text !== "string") continue;
    try {
      let raw: string = content.text;
      if (content.encoding === "base64") {
        raw = decoder.decode(
          Uint8Array.from(atob(raw), (c) => c.charCodeAt(0)),
        );
      } else if (content.encoding) continue;
      samples.push({
        group: endpoint + " · " + request.status,
        body: JSON.parse(raw.replace(/^\uFEFF/, "")),
      });
    } catch {
      // Incomplete bodies and non-JSON responses are counted as skipped.
    }
  }
  if (!samples.length) throw new DriftError("har");
  return profileResponses(samples, har.capture.total - samples.length);
}

export const limits = {
  minimum: [1, 10000],
  points: [0, 100],
  percent: [0, 10000],
} as const;
function valid(condition: unknown): asserts condition {
  if (!condition) throw new DriftError("project");
}
function count(n: number, max = 200000, min = 0) {
  valid(Number.isInteger(n) && n >= min && n <= max);
  return n;
}
function readPolicy(p: DriftPolicy) {
  const { minimum, points, percent, failAdded, failRemoved, failNewType } = p;
  for (const key of ["minimum", "points", "percent"] as const)
    count(p[key], limits[key][1], limits[key][0]);
  valid(
    [failAdded, failRemoved, failNewType].every((x) => typeof x === "boolean"),
  );
  return { minimum, points, percent, failAdded, failRemoved, failNewType };
}
function cleanField(f: DriftField): DriftField {
  const { path, group } = f;
  valid(typeof group === "string" && group.trim() && group.length <= 200);
  valid(
    Array.isArray(path) &&
      path.length <= 24 &&
      path.every((p) => p === null || typeof p === "string") &&
      pathLabel(path).length <= 512,
  );
  const counts = Object.fromEntries(
    kinds.map((k) => [k, count(f.counts[k])]),
  ) as DriftField["counts"];
  const truths = count(f.truths, counts.boolean),
    blanks = count(f.blanks, counts.string);
  function statsFor(k: keyof DriftField["stats"]) {
    const s = f.stats[k];
    if (!counts[k]) {
      valid(s === null);
      return null;
    }
    valid(s);
    const { min, p50, p95, max } = s;
    valid(
      [min, p50, p95, max].every((x) =>
        k === "number"
          ? Number.isFinite(x) && Math.abs(x) <= Number.MAX_SAFE_INTEGER
          : Number.isInteger(x) && x >= 0 && x <= driftBytes,
      ),
    );
    valid(min <= p50 && p50 <= p95 && p95 <= max);
    valid(counts[k] > 1 || min === max);
    return { min, p50, p95, max };
  }
  return {
    path,
    group,
    counts,
    truths,
    blanks,
    stats: {
      number: statsFor("number"),
      string: statsFor("string"),
      array: statsFor("array"),
    },
  };
}
function readProfile(p: DriftProfile | null): DriftProfile | null {
  if (p === null) return null;
  const samples = count(p.samples, 10000, 1),
    skipped = count(p.skipped, 5000);
  valid(Array.isArray(p.fields) && p.fields.length <= 1000);
  const fields = p.fields.map(cleanField);
  const index = new Map(fields.map((f) => [fieldKey(f), f]));
  valid(index.size === fields.length);
  let roots = 0,
    visits = 0;
  for (const f of fields) {
    const n = total(f);
    visits += n;
    valid(n > 0 && visits <= 200000);
    if (!f.path.length) roots += n;
    else {
      const parent = index.get(
        fieldKey({ group: f.group, path: f.path.slice(0, -1) }),
      );
      valid(parent);
      if (f.path.at(-1) === null) valid(parent.stats.array?.max);
      else valid(parent.counts.object >= n);
    }
    if (f.stats.array) {
      const items = index.get(
        fieldKey({ group: f.group, path: [...f.path, null] }),
      );
      const size = items ? total(items) : 0;
      valid(
        size >=
          Math.max(f.stats.array.max, f.stats.array.min * f.counts.array) &&
          size <= f.stats.array.max * f.counts.array,
      );
    }
  }
  valid(roots === samples);
  return { samples, skipped, fields };
}
export const projectBytes = 16 * 1024 * 1024;
export function readDriftProject(text: string): DriftProject {
  checkSize(text, projectBytes);
  try {
    const p: DriftProject = JSON.parse(text.replace(/^\uFEFF/, ""));
    valid(p.format === "rsswag-drift-v1");
    const baseline = readProfile(p.baseline),
      candidate = readProfile(p.candidate);
    valid(baseline || candidate);
    const keys = new Set(
      [...(baseline?.fields ?? []), ...(candidate?.fields ?? [])].map(fieldKey),
    );
    valid(
      Array.isArray(p.ignored) &&
        p.ignored.length <= keys.size &&
        p.ignored.every((k) => keys.has(k)),
    );
    return {
      format: p.format,
      baseline,
      candidate,
      policy: readPolicy(p.policy),
      ignored: [...new Set(p.ignored)],
    };
  } catch {
    throw new DriftError("project");
  }
}

export function createDriftParentLookup(rows: DriftRow[]) {
  const byKey = new Map(rows.map((row) => [row.key, row]));
  return function parentCount(row: DriftRow, side: "before" | "after") {
    const observation = row[side];
    if (observation) return observation.eligible;
    // A missing property can still have eligible objects on this side.
    const path = (row.before ?? row.after)?.path;
    if (!path || typeof path.at(-1) !== "string") return 0;
    const parent = fieldKey({ group: row.group, path: path.slice(0, -1) });
    return byKey.get(parent)?.[side]?.counts.object ?? 0;
  };
}

export function driftCsv(rows: DriftRow[]) {
  const parentCount = createDriftParentLookup(rows);
  const table = createExplorerTable(
    rows.map((r) => ({
      group: r.group,
      path: r.label,
      status: r.status,
      signals: r.signals
        .map((s) =>
          s.kind === "shift" ? s.measure + "." + s.quantile : s.kind,
        )
        .join(", "),
      baselineCount: r.before?.n ?? 0,
      candidateCount: r.after?.n ?? 0,
      baselineParents: parentCount(r, "before"),
      candidateParents: parentCount(r, "after"),
      baselineNulls: r.before?.counts.null ?? 0,
      candidateNulls: r.after?.counts.null ?? 0,
    })),
  );
  if (!table.ok) throw new DriftError("limit");
  return exportExplorerCsv(table, table.columns, "");
}

export function driftDemo(): DriftProject {
  function release(next: boolean) {
    const samples = Array.from({ length: 100 }, (_, i) => ({
      group: "GET /orders/{id} · 200",
      body: {
        id: next ? String(i) : i,
        total: next ? 120 + i : 40 + i,
        currency: "USD",
        discount: i < (next ? 60 : 10) ? null : 10,
        ...(next ? { region: "US" } : { trackingId: "abc" }),
        paid: i < (next ? 55 : 90),
        items: Array.from({ length: next ? 1 : 3 }, () => ({
          sku: "ABC",
          ...(next && i % 2 ? {} : { quantity: 1 }),
        })),
      },
    }));
    return profileResponses([
      ...samples,
      ...samples
        .slice(0, 25)
        .map(() => ({ group: "GET /health · 200", body: { ok: true } })),
    ]);
  }
  return {
    ...emptyDrift(),
    baseline: release(false),
    candidate: release(true),
  };
}
