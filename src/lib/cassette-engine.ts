// Shared by the studio and the exported, dependency-free replay module.
export const cassetteMethods = [
  "GET",
  "POST",
  "PUT",
  "PATCH",
  "DELETE",
  "HEAD",
  "OPTIONS",
] as const;
export type CassetteMethod = (typeof cassetteMethods)[number];
export type Interaction = {
  enabled: boolean;
  method: CassetteMethod;
  path: string;
  query: string | null;
  requestBody: string | null;
  status: number;
  response: string;
  delayMs: number;
  interpolate: boolean;
};
export type Cassette = {
  format: "rsswag-cassette-v1";
  mode: "ordered" | "independent";
  repeatLast: boolean;
  steps: Interaction[];
};
export const cassetteLimits = {
  steps: 100,
  calls: 200,
  project: 2097152,
  body: 65536,
  url: 4096,
  delay: 30000,
};
export class CassetteError extends Error {
  constructor(
    readonly code:
      | "project"
      | "limit"
      | "step"
      | "path"
      | "query"
      | "json"
      | "emptyBody"
      | "binding"
      | "probe"
      | "batch"
      | "empty"
      | "source"
      | "har"
      | "file"
      | "download"
      | "prefix"
      | "origin"
      | "redaction",
    readonly row = 0,
  ) {
    super(code);
    this.name = "CassetteError";
  }
}
const encoder = new TextEncoder();
export function checkCassetteSize(text: string, limit: number) {
  if (
    typeof text !== "string" ||
    text.length > limit ||
    encoder.encode(text).length > limit
  )
    throw new CassetteError("limit");
}
function record(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}
const int = (value: unknown, low: number, high: number): value is number =>
  typeof value === "number" &&
  Number.isInteger(value) &&
  value >= low &&
  value <= high;
function method(v: unknown): v is CassetteMethod {
  return typeof v === "string" && cassetteMethods.some((m) => m === v);
}
function canonical(value: unknown, depth = 0): unknown {
  if (depth > 40) throw new CassetteError("limit");
  if (Array.isArray(value)) return value.map((v) => canonical(v, depth + 1));
  if (record(value))
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, canonical(value[key], depth + 1)]),
    );
  if (
    value === null ||
    typeof value === "boolean" ||
    typeof value === "string" ||
    (typeof value === "number" &&
      Number.isFinite(value) &&
      (!Number.isInteger(value) || Number.isSafeInteger(value)))
  )
    return value;
  throw new CassetteError("json");
}
export function cassetteJson(text: string): unknown {
  checkCassetteSize(text, cassetteLimits.body);
  try {
    const value: unknown = JSON.parse(text);
    canonical(value);
    return value;
  } catch (e) {
    if (e instanceof CassetteError) throw e;
    throw new CassetteError("json");
  }
}
function parts(path: string) {
  return path.split("/").map((s) => decodeURIComponent(s));
}
const placeholder = /^\{([A-Za-z_][A-Za-z0-9_.-]*)\}$/;
const binding = /^\{\{path\.([A-Za-z_][A-Za-z0-9_.-]*)\}\}$/;
function pathPattern(path: string) {
  if (
    typeof path !== "string" ||
    path.length > 2048 ||
    !path.startsWith("/") ||
    path.startsWith("//") ||
    /[\s\\?#\u0000-\u001f]/u.test(path)
  )
    throw new CassetteError("path");
  const parameters = new Set<string>();
  try {
    const segments = path.split("/").map((raw) => {
      const name = placeholder.exec(raw)?.[1];
      if (name) {
        if (parameters.has(name)) throw new CassetteError("path");
        parameters.add(name);
        return { name };
      }
      const literal = decodeURIComponent(raw);
      if (/[{}]/.test(raw) || literal === "." || literal === "..")
        throw new CassetteError("path");
      return { literal };
    });
    return { segments, parameters };
  } catch {
    throw new CassetteError("path");
  }
}
function queryKey(query: string) {
  if (
    typeof query !== "string" ||
    query.length > cassetteLimits.url ||
    query.includes("#") ||
    query.startsWith("?")
  )
    throw new CassetteError("query");
  try {
    decodeURIComponent(query);
  } catch {
    throw new CassetteError("query");
  }
  // A multiset keeps duplicate parameters while ignoring their order.
  return JSON.stringify(
    Array.from(new URLSearchParams(query), (pair) =>
      JSON.stringify(pair),
    ).sort(),
  );
}
export function bodyless(method: string, status: number) {
  return (
    method === "HEAD" || status === 204 || status === 205 || status === 304
  );
}
function prepare(s: Interaction, row: number) {
  try {
    if (
      !s ||
      typeof s.enabled !== "boolean" ||
      typeof s.interpolate !== "boolean" ||
      !method(s.method) ||
      !int(s.status, 200, 599) ||
      !int(s.delayMs, 0, cassetteLimits.delay) ||
      typeof s.response !== "string"
    )
      throw new CassetteError("step");
    const {
      enabled,
      method: verb,
      path,
      query,
      requestBody,
      status,
      response,
      delayMs,
      interpolate,
    } = s;
    const step = {
      enabled,
      method: verb,
      path,
      query,
      requestBody,
      status,
      response,
      delayMs,
      interpolate,
    };
    const { segments, parameters } = pathPattern(path);
    const search = query === null ? null : queryKey(query);
    if (requestBody !== null && (verb === "GET" || verb === "HEAD"))
      throw new CassetteError("emptyBody");
    const body =
      requestBody === null
        ? null
        : JSON.stringify(canonical(cassetteJson(requestBody)));
    if (response !== "" && bodyless(verb, status))
      throw new CassetteError("emptyBody");
    if (response !== "") {
      cassetteJson(response);
      if (interpolate) {
        let count = 0;
        JSON.parse(response, (_, v: unknown) => {
          const name = typeof v === "string" && binding.exec(v)?.[1];
          if (name && (!parameters.has(name) || ++count > 32))
            throw new CassetteError("binding");
          return v;
        });
      }
    }
    const score =
      3 * (segments.length - parameters.size) +
      Number(query !== null) +
      Number(requestBody !== null);
    return { step, segments, search, body, score };
  } catch (e) {
    throw new CassetteError(e instanceof CassetteError ? e.code : "step", row);
  }
}
function compile(input: Cassette) {
  if (
    !input ||
    input.format !== "rsswag-cassette-v1" ||
    (input.mode !== "ordered" && input.mode !== "independent") ||
    typeof input.repeatLast !== "boolean" ||
    !Array.isArray(input.steps) ||
    !input.steps.length
  )
    throw new CassetteError("project");
  if (input.steps.length > cassetteLimits.steps)
    throw new CassetteError("limit");
  const rules = input.steps.map((s, i) => prepare(s, i + 1));
  const project: Cassette = {
    format: input.format,
    mode: input.mode,
    repeatLast: input.repeatLast,
    steps: rules.map((r) => r.step),
  };
  checkCassetteSize(JSON.stringify(project), cassetteLimits.project);
  return { project, rules };
}
export function normalizeCassette(input: Cassette) {
  return compile(input).project;
}

export const failures = ["miss", "order", "exhausted"] as const;
type Failure = (typeof failures)[number];
export type ReplayProbe = {
  method: CassetteMethod;
  url: string;
  body?: unknown;
  expect?: number | Failure;
  expectBody?: unknown;
  step?: number;
};
export function parseProbe(input: ReplayProbe, row = 0) {
  try {
    if (
      !input ||
      !method(input.method) ||
      typeof input.url !== "string" ||
      input.url.length > cassetteLimits.url ||
      !/^(?:\/(?!\/)|https?:\/\/)/i.test(input.url) ||
      /[\s\\#\u0000-\u001f]/u.test(input.url)
    )
      throw new CassetteError("probe");
    const url = new URL(input.url, "https://cassette.invalid");
    if (url.username || url.password) throw new CassetteError("probe");
    if (
      input.expect !== undefined &&
      !int(input.expect, 200, 599) &&
      !failures.some((f) => f === input.expect)
    )
      throw new CassetteError("probe");
    if (input.step !== undefined && !int(input.step, 1, cassetteLimits.steps))
      throw new CassetteError("probe");
    const probe: ReplayProbe = { method: input.method, url: input.url };
    if (input.expect !== undefined) probe.expect = input.expect;
    if (input.step !== undefined) probe.step = input.step;
    if (Object.hasOwn(input, "expectBody")) {
      probe.expectBody = canonical(input.expectBody);
      checkCassetteSize(JSON.stringify(probe.expectBody), cassetteLimits.body);
    }
    let body: string | null = null;
    if (Object.hasOwn(input, "body")) {
      if (input.method === "GET" || input.method === "HEAD")
        throw new CassetteError("probe");
      probe.body = canonical(input.body);
      body = JSON.stringify(probe.body);
      checkCassetteSize(body, cassetteLimits.body);
    }
    return {
      probe,
      path: parts(url.pathname),
      query: queryKey(url.search.slice(1)),
      body,
    };
  } catch {
    throw new CassetteError("probe", row);
  }
}
export function readReplayScript(text: string) {
  checkCassetteSize(text, cassetteLimits.project);
  let rows: ReplayProbe[];
  try {
    rows = JSON.parse(text.replace(/^\uFEFF/, ""));
  } catch {
    throw new CassetteError("batch");
  }
  if (!Array.isArray(rows) || !rows.length) throw new CassetteError("batch");
  if (rows.length > cassetteLimits.calls) throw new CassetteError("limit");
  const fields = new Set([
    "method",
    "url",
    "body",
    "expect",
    "expectBody",
    "step",
  ]);
  return rows.map((r, i) => {
    // A misspelled assertion must not turn a failing test into a pass.
    if (r && Object.keys(r).some((key) => !fields.has(key)))
      throw new CassetteError("probe", i + 1);
    return parseProbe(r, i + 1).probe;
  });
}
export type MatchReason =
  | "disabled"
  | "method"
  | "path"
  | "query"
  | "body"
  | "waiting"
  | "used"
  | "weaker"
  | "ready"
  | "chosen";
export type Receipt = {
  outcome: "hit" | Failure;
  step: number | null;
  status: number | null;
  delayMs: number;
  repeated: boolean;
  passed: boolean;
  failedChecks: ("match" | "expect" | "step" | "expectBody")[];
};
export type ReplayDecision = Receipt & {
  response: string;
  reasons: MatchReason[];
};
type Rule = ReturnType<typeof prepare>;
function match(
  rule: Rule,
  request: ReturnType<typeof parseProbe>,
): MatchReason {
  if (!rule.step.enabled) return "disabled";
  if (rule.step.method !== request.probe.method) return "method";
  if (
    rule.segments.length !== request.path.length ||
    rule.segments.some(({ literal }, i) =>
      literal === undefined ? !request.path[i] : literal !== request.path[i],
    )
  )
    return "path";
  if (rule.search !== null && rule.search !== request.query) return "query";
  if (rule.body !== null && rule.body !== request.body) return "body";
  return "ready";
}
function responseFor(rule: Rule, path: string[]) {
  const { response, interpolate } = rule.step;
  if (!interpolate || !response) return response;
  const values = new Map<string, string>();
  rule.segments.forEach(({ name }, i) => {
    if (name) values.set(name, path[i]);
  });
  return JSON.stringify(
    JSON.parse(response, (_, v: unknown) => {
      const name = typeof v === "string" && binding.exec(v)?.[1];
      return name ? values.get(name) : v;
    }),
  );
}
export function createReplay(input: Cassette) {
  const { project, rules } = compile(input);
  const counts = rules.map(() => 0);
  const events: Receipt[] = [];
  function inspect(input: ReplayProbe): ReplayDecision {
    const request = parseProbe(input);
    const reasons = rules.map((r) => match(r, request));
    let chosen = -1;
    let outcome: Receipt["outcome"] = "miss";
    if (project.mode === "ordered") {
      const next = rules.findIndex((r, i) => r.step.enabled && !counts[i]);
      for (let i = 0; i < rules.length; i++) {
        if (counts[i]) reasons[i] = "used";
        else if (i !== next && reasons[i] === "ready") reasons[i] = "waiting";
      }
      if (next < 0) outcome = "exhausted";
      else if (reasons[next] === "ready") chosen = next;
      else if (reasons.includes("waiting")) outcome = "order";
    } else {
      // Determine specificity before checking consumption. Exhausted exact
      // fixtures must never fall through to a broader path.
      let best = -1;
      for (let i = 0; i < rules.length; i++)
        if (reasons[i] === "ready") best = Math.max(best, rules[i].score);
      let last = -1;
      for (let i = 0; i < rules.length; i++) {
        if (reasons[i] !== "ready") continue;
        if (rules[i].score < best) {
          reasons[i] = "weaker";
          continue;
        }
        if (counts[i]) {
          reasons[i] = "used";
          last = i;
        } else if (chosen < 0) chosen = i;
      }
      if (chosen < 0 && last >= 0) {
        if (project.repeatLast) chosen = last;
        else outcome = "exhausted";
      }
    }
    const rule = rules[chosen];
    if (rule) {
      reasons[chosen] = "chosen";
      outcome = "hit";
    }
    const status = rule?.step.status ?? null;
    const step = rule ? chosen + 1 : null;
    const { expect, step: expectedStep } = request.probe;
    const response = rule ? responseFor(rule, request.path) : "";
    const failedChecks: Receipt["failedChecks"] = [];
    if (expect === undefined) {
      if (!rule) failedChecks.push("match");
    } else if (expect !== (status ?? outcome)) failedChecks.push("expect");
    if (expectedStep !== undefined && expectedStep !== step)
      failedChecks.push("step");
    if (
      Object.hasOwn(request.probe, "expectBody") &&
      (!response ||
        JSON.stringify(request.probe.expectBody) !==
          JSON.stringify(canonical(JSON.parse(response))))
    )
      failedChecks.push("expectBody");
    return {
      outcome,
      step,
      status,
      passed: !failedChecks.length,
      failedChecks,
      delayMs: rule?.step.delayMs ?? 0,
      repeated: !!counts[chosen],
      response,
      reasons,
    };
  }
  function play(probe: ReplayProbe) {
    if (events.length >= cassetteLimits.calls) throw new CassetteError("limit");
    const decision = inspect(probe);
    const { step, status, outcome, passed, delayMs, repeated } = decision;
    if (step) counts[step - 1]++;
    events.push({
      step,
      status,
      outcome,
      passed,
      delayMs,
      repeated,
      failedChecks: [...decision.failedChecks],
    });
    return decision;
  }
  function report() {
    const unused: number[] = [];
    rules.forEach((r, i) => {
      if (r.step.enabled && !counts[i]) unused.push(i + 1);
    });
    const calls = events.map((item) => ({
      ...item,
      failedChecks: [...item.failedChecks],
    }));
    const passed = calls.length > 0 && calls.every((c) => c.passed);
    return {
      passed,
      complete: passed && !unused.length && counts.some(Boolean),
      calls,
      counts: [...counts],
      unused,
    };
  }
  function undo() {
    const event = events.pop();
    if (event?.step) counts[event.step - 1]--;
  }
  function reset() {
    events.length = 0;
    counts.fill(0);
  }
  return { inspect, play, report, undo, reset };
}
