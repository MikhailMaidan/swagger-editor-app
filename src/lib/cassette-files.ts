import { parseOpenApiSchema } from "./openapi";
import { isJsonMediaType } from "./request-body";
import { createSchemaMockResponse } from "./request-mock";
import { getByteSize } from "./text-encoding";
import {
  analyzeHarCapture,
  parseHarCapture,
  validHarPrefix,
  MAX_HAR_BYTES,
} from "./har-inspector";
import { emptyRedactionProject, redactData } from "./data-redaction";
import {
  CassetteError,
  bodyless,
  cassetteJson,
  cassetteLimits,
  cassetteMethods,
  checkCassetteSize,
  normalizeCassette,
  type Cassette,
  type Interaction,
  type ReplayProbe,
  type Receipt,
} from "./cassette-engine";

export function newInteraction(): Interaction {
  return {
    enabled: true,
    method: "GET",
    path: "/items",
    query: null,
    requestBody: null,
    status: 200,
    response: "[]",
    delayMs: 0,
    interpolate: false,
  };
}
export function newCassette(steps = [newInteraction()]): Cassette {
  return {
    format: "rsswag-cassette-v1",
    mode: "independent",
    repeatLast: false,
    steps,
  };
}
export function cassetteDemo() {
  const order = {
    ...newInteraction(),
    path: "/orders/{id}",
    interpolate: true,
  };
  return newCassette([
    {
      ...order,
      status: 503,
      response: '{"error":"temporarily unavailable"}',
      delayMs: 350,
    },
    {
      ...order,
      response: '{"id":"{{path.id}}","state":"processing"}',
      delayMs: 80,
    },
    { ...order, response: '{"id":"{{path.id}}","state":"ready"}', delayMs: 40 },
    {
      ...newInteraction(),
      method: "POST",
      path: "/orders",
      requestBody: '{"sku":"tea","quantity":2}',
      status: 201,
      response: '{"id":"42"}',
      delayMs: 100,
    },
    {
      ...newInteraction(),
      path: "/orders/latest",
      query: "view=short",
      response: '{"latest":"42"}',
    },
  ]);
}
export function readCassette(text: string) {
  checkCassetteSize(text, cassetteLimits.project);
  try {
    return normalizeCassette(JSON.parse(text.replace(/^\uFEFF/, "")));
  } catch (e) {
    if (e instanceof CassetteError) throw e;
    throw new CassetteError("project");
  }
}
export function exampleProbe(step: Interaction): ReplayProbe {
  let url = step.path.replace(/\{[A-Za-z_][A-Za-z0-9_.-]*\}/g, "42");
  if (step.query) {
    let query = new URLSearchParams(step.query).toString();
    if (url.length + 1 + query.length > cassetteLimits.url) {
      // Preserve legal punctuation and existing escapes when form encoding expands the URL.
      query = step.query.replace(/[\s\\\u0000-\u001f]/gu, (char) =>
        char === " " ? "+" : encodeURIComponent(char),
      );
    }
    url += "?" + query;
  }
  const probe: ReplayProbe = { method: step.method, url };
  if (step.requestBody !== null) probe.body = cassetteJson(step.requestBody);
  return probe;
}
export function recordScript(probes: ReplayProbe[], calls: Receipt[]) {
  if (!probes.length || calls.length !== probes.length)
    throw new CassetteError("batch");
  const rows = probes.map(({ method, url, body }, i) => ({
    method,
    url,
    body,
    expect: calls[i].status ?? calls[i].outcome,
    step: calls[i].step ?? undefined,
  }));
  // Stop indenting as soon as the formatted script would exceed the limit.
  const formatted: string[] = [];
  let bytes = 4; // Opening and closing brackets with their newlines.
  for (const row of rows) {
    const line = "  " + JSON.stringify(row, null, 2).replaceAll("\n", "\n  ");
    bytes += getByteSize(line) + (formatted.length ? 2 : 0);
    if (bytes > cassetteLimits.project) {
      const compact = JSON.stringify(rows);
      checkCassetteSize(compact, cassetteLimits.project);
      return compact;
    }
    formatted.push(line);
  }
  return "[\n" + formatted.join(",\n") + "\n]";
}

function endpoints(schema: string) {
  const parsed = parseOpenApiSchema(schema);
  if (!parsed.ok || !parsed.value.endpoints.length)
    throw new CassetteError("source");
  if (parsed.value.endpoints.length > 500) throw new CassetteError("limit");
  return parsed.value.endpoints;
}
class Collection {
  steps: Interaction[] = [];
  masked = 0;
  constructor(private personal: boolean) {}
  add(
    verb: string,
    path: string,
    status: number,
    raw: string | undefined,
    delay = 0,
  ) {
    const method = cassetteMethods.find((m) => m === verb.toUpperCase());
    if (!method || status < 200 || status > 599) return;
    let response = "";
    let masked = 0;
    if (!bodyless(method, status)) {
      if (raw === undefined) return;
      if (raw !== "") {
        // Validate before masking. Never fall back to an unmasked value.
        try {
          cassetteJson(raw);
        } catch {
          return;
        }
        try {
          const project = emptyRedactionProject();
          project.options.personal = this.personal;
          project.sources = [
            { key: "body", name: "Body", kind: "json", text: raw },
          ];
          const result = redactData(project);
          masked = result.changeCount;
          response = JSON.stringify(JSON.parse(result.files[0].text));
        } catch {
          throw new CassetteError("redaction");
        }
      }
    }
    const step = {
      ...newInteraction(),
      method,
      path,
      status,
      response,
      delayMs: Math.min(cassetteLimits.delay, Math.round(delay)),
    };
    try {
      normalizeCassette(newCassette([step]));
    } catch {
      return;
    }
    if (this.steps.length >= cassetteLimits.steps)
      throw new CassetteError("limit");
    this.steps.push(step);
    this.masked += masked;
  }
  finish(total: number) {
    if (!this.steps.length) throw new CassetteError("empty");
    return {
      project: normalizeCassette(newCassette(this.steps)),
      skipped: total - this.steps.length,
      masked: this.masked,
    };
  }
}
export function cassetteFromEditor(schema: string, personal: boolean) {
  const collection = new Collection(personal);
  let total = 0;
  for (const endpoint of endpoints(schema)) {
    for (const response of endpoint.responses) {
      total++;
      const mock = createSchemaMockResponse(response, "");
      const contentType = response.contentTypes[0];
      if (
        contentType &&
        !isJsonMediaType(contentType) &&
        !bodyless(endpoint.method.toUpperCase(), Number(mock.status))
      )
        continue;
      // Explicit string examples are literal values, even when they look like JSON.
      const generatedJson =
        mock.generated && isJsonMediaType(contentType ?? "");
      const raw =
        response.schema?.type === "string" && !generatedJson
          ? JSON.stringify(mock.body)
          : mock.body;
      collection.add(endpoint.method, endpoint.path, Number(mock.status), raw);
    }
  }
  return collection.finish(total);
}
export type CaptureOptions = {
  schema?: string;
  prefix: string;
  origin: string;
  personal: boolean;
};
export function cassetteFromHar(
  text: string,
  { schema, prefix, origin, personal }: CaptureOptions,
) {
  checkCassetteSize(text, MAX_HAR_BYTES);
  const parsed = parseHarCapture(text);
  if (!parsed.ok)
    throw new CassetteError(parsed.issue === "too-many" ? "limit" : "har");
  if (!validHarPrefix(prefix)) throw new CassetteError("prefix");
  const { capture } = parsed;
  const hosts = new Set(capture.requests.map((r) => r.origin));
  if (origin ? !hosts.has(origin) : hosts.size !== 1)
    throw new CassetteError("origin");
  const analysis =
    schema === undefined
      ? null
      : analyzeHarCapture(capture, endpoints(schema), {
          origin: origin || undefined,
          pathPrefix: prefix,
        });
  const paths = new Map(analysis?.operations.map((op) => [op.key, op.path]));
  const templates = new Map(
    analysis?.matches.map((m) => [
      m.request.index,
      m.endpoint && paths.get(m.endpoint),
    ]),
  );
  const entries = JSON.parse(text.replace(/^\uFEFF/, "")).log.entries;
  const collection = new Collection(personal);
  const strip = prefix.replace(/\/+$/, "");
  const decoder = new TextDecoder("utf-8", { fatal: true });
  for (const req of capture.requests) {
    if (origin && req.origin !== origin) continue;
    if (strip && req.path !== strip && !req.path.startsWith(strip + "/"))
      continue;
    const path = analysis
      ? templates.get(req.index)
      : (req.path.slice(strip.length) || "/")
          .replaceAll("{", "%7B")
          .replaceAll("}", "%7D");
    if (!path) continue;
    const response = entries[req.index - 1].response;
    const content = response.content;
    let raw: string | undefined;
    if (!bodyless(req.method, req.status)) {
      if (typeof content?.text === "string") {
        if (content.encoding === "base64") {
          try {
            raw = decoder.decode(
              Uint8Array.from(atob(content.text), (c) => c.charCodeAt(0)),
            );
          } catch {
            continue;
          }
        } else if (!content.encoding) raw = content.text;
      } else if (content?.size === 0) raw = "";
      if (raw === "" && content?.size > 0) continue;
    }
    collection.add(
      req.method,
      path,
      req.status,
      raw?.replace(/^\uFEFF/, ""),
      req.durationMs ?? 0,
    );
  }
  return collection.finish(capture.total);
}
