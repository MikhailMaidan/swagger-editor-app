import { GUARD_RUNTIME_SOURCE } from "./guard-runtime-source";
import type { GuardPolicy } from "./guard-runtime";

export const GUARD_SERVER_FILE = "contract-guard.mjs";

const PROXY_MAIN = `
const env = process.env;
const MODE = env.GUARD_MODE === "enforce" ? "enforce" : "report";
const RESPONSES = ["off", "block"].includes(env.GUARD_RESPONSES) ? env.GUARD_RESPONSES : "report";
const LIMIT = Number(env.GUARD_BODY_LIMIT) || 1048576;
const TIMEOUT = Number(env.GUARD_TIMEOUT_MS) || 30000;
const upstream = new URL(env.GUARD_UPSTREAM || UPSTREAM || "http://localhost:3000");
const prefix = upstream.pathname.replace(/\\/+$/, "");
const HOP = ["connection", "keep-alive", "proxy-authenticate", "proxy-authorization", "proxy-connection", "te", "trailer", "transfer-encoding", "upgrade", "expect"];
const STATUS = { "unknown-path": 404, "unknown-method": 405, "missing-credentials": 401, "content-type": 415, "encoded-body": 415, "body-too-large": 413 };

function forwardable(headers) {
  const named = String(headers.connection || "").toLowerCase().split(",").map((name) => name.trim());
  return Object.fromEntries(Object.entries(headers).filter(([name]) => !HOP.includes(name) && !named.includes(name)));
}

function flat(headers) {
  return Object.fromEntries(Object.entries(headers).map(([name, value]) => [name, Array.isArray(value) ? value.join(", ") : String(value)]));
}

// Paths and rule messages only: values may be personal data or secrets.
function log(phase, request, operation, violations, blocked) {
  if (!violations.length) return;
  const path = operation ? operation.path : request.url.split("?")[0].slice(0, 200);
  console.log(JSON.stringify({ time: new Date().toISOString(), phase, method: request.method, path, blocked, violations }));
}

function problem(response, status, title, violations) {
  const body = JSON.stringify({ type: "about:blank", title, status, violations });
  response.writeHead(status, { "content-type": "application/problem+json", "content-length": Buffer.byteLength(body), connection: "close" });
  response.end(body);
}

/** Buffers up to LIMIT bytes; "rest" says more is still to come. */
function read(stream) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    const done = (rest) => {
      stream.off("data", onData).off("end", onEnd);
      resolve({ data: Buffer.concat(chunks), rest });
    };
    const onData = (chunk) => {
      chunks.push(chunk);
      size += chunk.length;
      if (size > LIMIT) {
        stream.pause();
        done(true);
      }
    };
    const onEnd = () => done(false);
    stream.on("data", onData).on("end", onEnd).on("error", reject);
  });
}

async function handle(request, response) {
  if (!request.url.startsWith("/")) return problem(response, 400, "Only origin-form requests are accepted.", []);
  const { data, rest } = await read(request);
  const encoded = Boolean(data.length && request.headers["content-encoding"]);
  const inspected = !rest && !encoded;
  const result = checkRequest(POLICY, {
    method: request.method,
    url: request.url,
    headers: flat(request.headers),
    body: inspected && data.length ? data.toString("utf8") : undefined,
  });
  let violations = result.violations;
  if (!inspected) {
    violations = violations.filter((item) => item.code !== "missing-body");
    violations.push({ code: rest ? "body-too-large" : "encoded-body", severity: "error", at: "body", message: "cannot be inspected" });
  }
  const errors = violations.filter((item) => item.severity === "error");
  const blocked = MODE === "enforce" && errors.length > 0;
  log("request", request, result.operation, violations, blocked);
  if (blocked) return problem(response, STATUS[errors[0].code] || 400, "The request does not match the API contract.", errors);

  const headers = forwardable(request.headers);
  headers.host = upstream.host;
  if (RESPONSES !== "off") headers["accept-encoding"] = "identity";
  // The body was read, so its framing is restated; an oversized one streams on.
  if (!rest && (data.length || request.headers["content-length"])) headers["content-length"] = String(data.length);

  const client = upstream.protocol === "https:" ? https : http;
  const outgoing = client.request(
    { protocol: upstream.protocol, hostname: upstream.hostname.replace(/^\\[|\\]$/g, ""), port: upstream.port || undefined, method: request.method, path: prefix + request.url, headers },
    (incoming) => void relay(request, response, incoming, result.operation).catch(() => response.destroy()),
  );
  outgoing.setTimeout(TIMEOUT, () => outgoing.destroy(new Error("timeout")));
  outgoing.on("error", () => {
    if (response.headersSent || response.destroyed) response.destroy();
    else problem(response, 502, "The upstream API did not answer.", []);
  });
  // A client that leaves must not keep a stream open at the API.
  response.on("close", () => {
    if (!response.writableFinished) outgoing.destroy();
  });
  if (rest) {
    outgoing.write(data);
    request.pipe(outgoing);
  } else outgoing.end(data);
}

async function relay(request, response, incoming, operation) {
  const headers = forwardable(incoming.headers);
  const status = incoming.statusCode;
  if (RESPONSES === "off" || !operation) {
    response.writeHead(status, headers);
    return void incoming.pipe(response);
  }
  const json = /^[^/]+\\/([\\w.-]+\\+)?json\\b/i.test(incoming.headers["content-type"] || "");
  const inspect = json && !incoming.headers["content-encoding"] && request.method !== "HEAD";
  const { data, rest } = inspect ? await read(incoming) : { data: Buffer.alloc(0), rest: true };
  const violations = checkResponse(POLICY, operation, {
    status,
    headers: flat(incoming.headers),
    body: inspect && !rest && data.length ? data.toString("utf8") : undefined,
  });
  const blocked = RESPONSES === "block" && violations.length > 0;
  log("response", request, operation, violations, blocked);
  if (blocked) {
    incoming.destroy();
    return problem(response, 502, "The API response does not match its contract.", violations);
  }
  response.writeHead(status, headers);
  if (!rest) return void response.end(data);
  response.write(data);
  incoming.pipe(response);
}

const server = http.createServer((request, response) => {
  handle(request, response).catch(() => {
    if (response.headersSent) response.destroy();
    else problem(response, 500, "The guard failed on this request.", []);
  });
});
server.listen(Number(env.GUARD_PORT ?? 8787), env.GUARD_HOST || "127.0.0.1", () => {
  console.error("Contract Guard (" + MODE + ") on port " + server.address().port + " -> " + upstream.origin + prefix);
});
`;

/** A dependency-free reverse proxy for Node 20 or newer. */
export function createGuardServerSource(policy: GuardPolicy, upstream: string) {
  // JSON.parse keeps keys such as __proto__ that an object literal drops.
  const literal = (value: unknown) =>
    `JSON.parse(${JSON.stringify(JSON.stringify(value))})`;
  return [
    "#!/usr/bin/env node",
    "// Contract Guard generated by RSSwag. Requires Node 20 or newer.",
    "// GUARD_UPSTREAM, GUARD_PORT (8787), GUARD_HOST (127.0.0.1),",
    "// GUARD_MODE=report|enforce, GUARD_RESPONSES=report|block|off,",
    "// GUARD_BODY_LIMIT (bytes), GUARD_TIMEOUT_MS.",
    'import http from "node:http";',
    'import https from "node:https";',
    GUARD_RUNTIME_SOURCE,
    `const POLICY = ${literal(policy)};`,
    `const UPSTREAM = ${literal(upstream)};`,
    PROXY_MAIN,
  ].join("\n");
}
