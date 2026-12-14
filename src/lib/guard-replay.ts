import {
  checkRequest,
  checkResponse,
  type GuardOperation,
  type GuardPolicy,
  type GuardViolation,
} from "./guard-runtime";

export const MAX_REPLAY_BYTES = 10 * 1024 * 1024;
export const MAX_REPLAY_ENTRIES = 5_000;

export type ReplayFinding = {
  phase: "request" | "response";
  /** "GET /items/{id}", or the recorded path when nothing matched. */
  operation: string;
  code: string;
  severity: GuardViolation["severity"];
  at: string;
  message: string;
  count: number;
};

export type ReplayReport = {
  /** Entries checked against the policy. */
  checked: number;
  /** Entries skipped because they belong to another host or are unreadable. */
  skipped: number;
  /** Requests enforce mode would have rejected. */
  blocked: number;
  findings: ReplayFinding[];
  unused: string[];
  truncated: boolean;
};

export class ReplayError extends Error {}

type Json = Record<string, unknown>;
const object = (value: unknown): Json =>
  typeof value === "object" && value !== null ? (value as Json) : {};
const list = (value: unknown) => (Array.isArray(value) ? value : []);
const text = (value: unknown) => (typeof value === "string" ? value : "");

function readHeaders(value: unknown) {
  const headers: Record<string, string> = {};
  for (const item of list(value)) {
    const name = text(object(item).name).toLowerCase();
    // HTTP/2 captures list pseudo-headers such as :path.
    if (!name || name.startsWith(":")) continue;
    const next = text(object(item).value);
    headers[name] = Object.hasOwn(headers, name)
      ? `${headers[name]}${name === "cookie" ? "; " : ", "}${next}`
      : next;
  }
  return headers;
}

function readContent(content: Json) {
  const raw = text(content.text);
  if (!raw) return undefined;
  if (content.encoding !== "base64") return raw;
  try {
    return new TextDecoder().decode(
      Uint8Array.from(atob(raw), (character) => character.charCodeAt(0)),
    );
  } catch {
    return undefined;
  }
}

/**
 * Runs the guard's checks over recorded traffic. `host` limits the entries to
 * one host, so a browser capture's other requests are not reported.
 */
export function replayTraffic(
  policy: GuardPolicy,
  source: string,
  host: string,
): ReplayReport {
  if (source.length > MAX_REPLAY_BYTES) throw new ReplayError("limit");
  let entries: unknown[];
  try {
    const log = object(object(JSON.parse(source.replace(/^\uFEFF/, ""))).log);
    if (!Array.isArray(log.entries)) throw new Error();
    entries = log.entries;
  } catch {
    throw new ReplayError("format");
  }

  const findings = new Map<string, ReplayFinding>();
  const used = new Set<GuardOperation>();
  const wanted = host.trim().toLowerCase();
  let checked = 0;
  let skipped = 0;
  let blocked = 0;

  for (const entry of entries.slice(0, MAX_REPLAY_ENTRIES)) {
    const request = object(object(entry).request);
    let url: URL;
    try {
      url = new URL(text(request.url));
    } catch {
      skipped++;
      continue;
    }
    if (wanted && url.host !== wanted) {
      skipped++;
      continue;
    }
    checked++;
    // The URL parser rewrites dot segments, so the path is cut from the text.
    const recorded = text(request.url)
      .replace(/^[a-z][a-z0-9+.-]*:\/\/[^/?#]*/i, "")
      .split("#")[0];
    const method = text(request.method).toUpperCase();
    const post = object(request.postData);
    const body =
      text(post.text) ||
      new URLSearchParams(
        list(post.params).map((item): [string, string] => [
          text(object(item).name),
          text(object(item).value),
        ]),
      ).toString();
    const result = checkRequest(policy, {
      method,
      url: recorded.startsWith("/") ? recorded : `/${recorded}`,
      headers: readHeaders(request.headers),
      body: body || undefined,
    });
    const operation = result.operation;
    const label = operation
      ? `${operation.method} ${operation.path}`
      : `${method} ${url.pathname.slice(0, 120)}`;
    const add = (phase: ReplayFinding["phase"], item: GuardViolation) => {
      const at = item.at.replace(/\[\d+\]/g, "[]");
      const key = JSON.stringify([phase, label, item.code, at, item.message]);
      const found = findings.get(key);
      if (found) found.count++;
      else
        findings.set(key, {
          ...item,
          at,
          phase,
          operation: label,
          count: 1,
        });
    };
    result.violations.forEach((item) => add("request", item));
    if (result.violations.some((item) => item.severity === "error")) blocked++;

    const response = object(object(entry).response);
    if (operation) {
      used.add(operation);
      // Status 0 marks a request that never got an answer.
      if (typeof response.status === "number" && response.status > 0) {
        const content = object(response.content);
        const headers = readHeaders(response.headers);
        headers["content-type"] ||= text(content.mimeType);
        checkResponse(policy, operation, {
          status: response.status,
          headers,
          body: readContent(content),
        }).forEach((item) => add("response", item));
      }
    }
  }

  return {
    checked,
    skipped,
    blocked,
    findings: [...findings.values()].sort((a, b) => b.count - a.count),
    unused: policy.operations
      .filter((operation) => !used.has(operation))
      .map((operation) => `${operation.method} ${operation.path}`),
    truncated: entries.length > MAX_REPLAY_ENTRIES,
  };
}
