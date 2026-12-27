// Also compiled into the offline Node checker. Keep this module dependency-free.
export class DriftError extends Error {
  constructor(
    readonly code:
      | "limit"
      | "empty"
      | "json"
      | "line"
      | "number"
      | "project"
      | "har"
      | "editor"
      | "prefix"
      | "file"
      | "download",
    readonly line = 0,
  ) {
    super(code);
  }
}
export const driftBytes = 5 * 1024 * 1024;
export type DriftFormat = "json" | "ndjson" | "grouped";
export type DriftSample = { group: string; body: unknown };
export const kinds = [
  "object",
  "array",
  "string",
  "number",
  "boolean",
  "null",
] as const;
export const measures = ["number", "string", "array"] as const;
type Kind = (typeof kinds)[number];
type Measure = (typeof measures)[number];
type Stats = { min: number; p50: number; p95: number; max: number };
type Path = (string | null)[];
export type DriftField = {
  group: string;
  path: Path;
  counts: Record<Kind, number>;
  truths: number;
  blanks: number;
  stats: Record<Measure, Stats | null>;
};
export type DriftProfile = {
  samples: number;
  skipped: number;
  fields: DriftField[];
};
export type DriftPolicy = {
  minimum: number;
  points: number;
  percent: number;
  failAdded: boolean;
  failRemoved: boolean;
  failNewType: boolean;
};
export const defaultDriftPolicy: DriftPolicy = {
  minimum: 5,
  points: 15,
  percent: 30,
  failAdded: false,
  failRemoved: true,
  failNewType: true,
};
export type DriftProject = {
  format: "rsswag-drift-v1";
  baseline: DriftProfile | null;
  candidate: DriftProfile | null;
  policy: DriftPolicy;
  ignored: string[];
};
export function emptyDrift(): DriftProject {
  return {
    format: "rsswag-drift-v1",
    baseline: null,
    candidate: null,
    policy: { ...defaultDriftPolicy },
    ignored: [],
  };
}
export function pathLabel(path: Path) {
  return (
    "$" +
    path
      .map((p) => (p === null ? "[*]" : "[" + JSON.stringify(p) + "]"))
      .join("")
  );
}
export function fieldKey({ group, path }: Pick<DriftField, "group" | "path">) {
  return JSON.stringify([group, ...path]);
}
function validGroup(group: unknown) {
  return (
    typeof group === "string" && group.length <= 200 && group.trim().length > 0
  );
}
export function checkSize(text: string, limit: number) {
  if (text.length > limit || new TextEncoder().encode(text).length > limit)
    throw new DriftError("limit");
}
export function batchProfile(text: string, format: DriftFormat) {
  checkSize(text, driftBytes);
  const input = text.replace(/^\uFEFF/, "");
  const samples: DriftSample[] = [];
  if (format === "json") {
    let rows: unknown;
    try {
      rows = JSON.parse(input);
    } catch {
      throw new DriftError("json");
    }
    if (!Array.isArray(rows)) throw new DriftError("json");
    if (rows.length > 10000) throw new DriftError("limit");
    for (const body of rows) samples.push({ group: "batch", body });
  } else {
    const lines = input.split(/\r\n?|\n/, 50001);
    if (lines.length > 50000) throw new DriftError("limit");
    lines.forEach((line, i) => {
      if (!line.trim()) return;
      if (samples.length >= 10000) throw new DriftError("limit");
      try {
        const row = JSON.parse(line);
        if (format === "grouped") {
          if (!validGroup(row?.group) || !Object.hasOwn(row, "body"))
            throw new DriftError("line", i + 1);
          samples.push({ group: row.group, body: row.body });
        } else samples.push({ group: "batch", body: row });
      } catch {
        throw new DriftError("line", i + 1);
      }
    });
  }
  return profileResponses(samples);
}

function summarize(values: number[]): Stats | null {
  if (!values.length) return null;
  values.sort((a, b) => a - b);
  return {
    min: values[0],
    p50: values[Math.ceil(values.length * 0.5) - 1],
    p95: values[Math.ceil(values.length * 0.95) - 1],
    max: values[values.length - 1],
  };
}
export function profileResponses(
  samples: DriftSample[],
  skipped = 0,
): DriftProfile {
  if (!samples.length) throw new DriftError("empty");
  if (samples.length > 10000) throw new DriftError("limit");
  const fields = new Map<
    string,
    Omit<DriftField, "stats"> & { values: Record<Measure, number[]> }
  >();
  let visits = 0;
  function visit(group: string, path: Path, value: unknown) {
    if (++visits > 200000 || path.length > 24) throw new DriftError("limit");
    const key = fieldKey({ group, path });
    let f = fields.get(key);
    if (!f) {
      if (fields.size >= 1000 || pathLabel(path).length > 512)
        throw new DriftError("limit");
      f = {
        group,
        path,
        counts: {
          object: 0,
          array: 0,
          string: 0,
          number: 0,
          boolean: 0,
          null: 0,
        },
        truths: 0,
        blanks: 0,
        values: { number: [], string: [], array: [] },
      };
      fields.set(key, f);
    }
    if (value === null) f.counts.null++;
    else if (Array.isArray(value)) {
      f.counts.array++;
      f.values.array.push(value.length);
      const item = [...path, null];
      for (const entry of value) visit(group, item, entry);
    } else if (typeof value === "object") {
      f.counts.object++;
      for (const name of Object.keys(value))
        visit(group, [...path, name], (value as Record<string, unknown>)[name]);
    } else if (typeof value === "string") {
      f.counts.string++;
      if (!value.trim()) f.blanks++;
      let length = 0;
      for (let i = 0; i < value.length; length++)
        i += value.codePointAt(i)! > 0xffff ? 2 : 1;
      f.values.string.push(length);
    } else if (typeof value === "boolean") {
      f.counts.boolean++;
      if (value) f.truths++;
    } else if (
      typeof value === "number" &&
      Number.isFinite(value) &&
      (!Number.isInteger(value) || Number.isSafeInteger(value))
    ) {
      f.counts.number++;
      f.values.number.push(value);
    } else throw new DriftError("number");
  }
  for (const { group, body } of samples) {
    if (!validGroup(group)) throw new DriftError("limit");
    visit(group, [], body);
  }
  return {
    samples: samples.length,
    skipped,
    fields: Array.from(fields.values(), ({ values, ...f }) => ({
      ...f,
      stats: {
        number: summarize(values.number),
        string: summarize(values.string),
        array: summarize(values.array),
      },
    })),
  };
}
export function total(f: DriftField) {
  return kinds.reduce((sum, k) => sum + f.counts[k], 0);
}
function indexProfile(profile: DriftProfile) {
  const index = new Map(profile.fields.map((f) => [fieldKey(f), f]));
  return new Map(
    profile.fields.map((f) => {
      const n = total(f);
      const parent = index.get(
        fieldKey({ group: f.group, path: f.path.slice(0, -1) }),
      );
      // Only objects can supply a property. Array items are observations in their own right.
      const eligible =
        typeof f.path.at(-1) === "string" ? parent!.counts.object : n;
      return [fieldKey(f), { ...f, n, eligible }];
    }),
  );
}
export type Observation = DriftField & { n: number; eligible: number };
export const rates = ["presence", "nulls", "trueShare", "blankShare"] as const;
type Rate = (typeof rates)[number];
export function ratio(f: Observation, rate: Rate): [number, number] {
  switch (rate) {
    case "presence":
      return [f.n, f.eligible];
    case "nulls":
      return [f.counts.null, f.n];
    case "trueShare":
      return [f.truths, f.counts.boolean];
    case "blankShare":
      return [f.blanks, f.counts.string];
  }
}
export type DriftSignal =
  | { kind: "added" | "removed" | "newType" | "mix" | Rate }
  | { kind: "shift"; measure: Measure; quantile: "p50" | "p95" };
export const statuses = [
  "alert",
  "review",
  "low",
  "stable",
  "ignored",
] as const;
export type DriftStatus = (typeof statuses)[number];
export type DriftRow = {
  key: string;
  group: string;
  label: string;
  before?: Observation;
  after?: Observation;
  status: DriftStatus;
  signals: DriftSignal[];
};
function inspect(
  before: Observation | undefined,
  after: Observation | undefined,
  policy: DriftPolicy,
  minimumAvailable: number,
) {
  const signals: DriftSignal[] = [];
  let failure = false;
  function signal(s: DriftSignal, block = true) {
    signals.push(s);
    failure ||= block;
  }
  if (!before) signal({ kind: "added" }, policy.failAdded);
  else if (!after) signal({ kind: "removed" }, policy.failRemoved);
  else {
    const a = before,
      b = after;
    if (kinds.some((k) => k !== "null" && b.counts[k] && !a.counts[k]))
      signal({ kind: "newType" }, policy.failNewType);
    // Total variation distance for the non-null JSON types.
    const left = a.n - a.counts.null,
      right = b.n - b.counts.null;
    if (Math.min(left, right) >= policy.minimum) {
      const difference = kinds.reduce(
        (d, k) =>
          k === "null"
            ? d
            : d + Math.abs(a.counts[k] * right - b.counts[k] * left),
        0,
      );
      if (50 * difference > policy.points * left * right)
        signal({ kind: "mix" });
    }
    for (const kind of rates) {
      const [x, n] = ratio(a, kind),
        [y, m] = ratio(b, kind);
      if (
        Math.min(n, m) >= policy.minimum &&
        100 * Math.abs(x * m - y * n) > policy.points * n * m
      )
        signal({ kind });
    }
    for (const measure of measures) {
      const x = a.stats[measure],
        y = b.stats[measure];
      if (
        !x ||
        !y ||
        Math.min(a.counts[measure], b.counts[measure]) < policy.minimum
      )
        continue;
      for (const quantile of ["p50", "p95"] as const) {
        const base = x[quantile],
          next = y[quantile];
        if (
          Math.abs(next - base) * 100 >
          policy.percent * Math.abs(base) +
            Number.EPSILON * 200 * Math.max(Math.abs(base), Math.abs(next))
        )
          signal({ kind: "shift", measure, quantile });
      }
    }
  }
  const low = minimumAvailable < policy.minimum;
  const status: DriftStatus = low
    ? "low"
    : failure
      ? "alert"
      : signals.length
        ? "review"
        : "stable";
  return { signals, status };
}

// A missing field may be absent from just one response. Count opportunities
// on that side too, including when an entire nested branch disappeared.
function opportunities(index: Map<string, Observation>, field: Observation) {
  const { group, path } = field;
  for (let i = path.length - 1; i >= 0; i--) {
    const parent = index.get(fieldKey({ group, path: path.slice(0, i) }));
    if (parent) {
      const count =
        path[i] === null ? parent.counts.array : parent.counts.object;
      return count || parent.n;
    }
  }
  // The whole group is new or gone. Only the observed side has samples.
  return Infinity;
}

export function compareDrift(
  baseline: DriftProfile,
  candidate: DriftProfile,
  policy: DriftPolicy,
  ignored: string[],
) {
  const a = indexProfile(baseline),
    b = indexProfile(candidate),
    excluded = new Set(ignored);
  const rows: DriftRow[] = [];
  const counts = { alert: 0, review: 0, low: 0, stable: 0, ignored: 0 };
  for (const key of new Set([...a.keys(), ...b.keys()])) {
    const before = a.get(key),
      after = b.get(key),
      f = (before ?? after)!;
    const result = inspect(
      before,
      after,
      policy,
      Math.min(
        before?.eligible ?? opportunities(a, f),
        after?.eligible ?? opportunities(b, f),
      ),
    );
    const status = excluded.has(key) ? "ignored" : result.status;
    counts[status]++;
    rows.push({
      key,
      group: f.group,
      label: pathLabel(f.path),
      before,
      after,
      status,
      signals: result.signals,
    });
  }
  rows.sort(
    (x, y) =>
      statuses.indexOf(x.status) - statuses.indexOf(y.status) ||
      x.group.localeCompare(y.group) ||
      x.label.localeCompare(y.label),
  );
  const verdict: "pass" | "fail" | "insufficient" = counts.alert
    ? "fail"
    : rows.some(
          (r) =>
            r.before &&
            r.after &&
            (r.status === "stable" || r.status === "review"),
        )
      ? "pass"
      : "insufficient";
  return {
    verdict,
    counts,
    rows,
    baseline: { samples: baseline.samples, skipped: baseline.skipped },
    candidate: { samples: candidate.samples, skipped: candidate.skipped },
  };
}
