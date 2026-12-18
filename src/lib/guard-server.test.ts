import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer, request as httpRequest } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import YAML from "yaml";
import { createGuardServerSource } from "./guard-export";
import { compileGuardPolicy } from "./guard-policy";

const document = YAML.parse(`
openapi: 3.0.3
info: { title: Orders, version: '1' }
servers: [{ url: 'https://api.test/v1' }]
components:
  securitySchemes:
    key: { type: apiKey, in: header, name: X-Key }
  schemas:
    Order:
      type: object
      required: [id, sku]
      additionalProperties: false
      properties:
        id: { type: integer, readOnly: true }
        sku: { type: string, pattern: '^[A-Z]+$' }
        note: { type: string, writeOnly: true }
security: [{ key: [] }]
paths:
  /orders:
    post:
      requestBody:
        required: true
        content:
          application/json: { schema: { $ref: '#/components/schemas/Order' } }
      responses:
        '201':
          description: Created
          content:
            application/json: { schema: { $ref: '#/components/schemas/Order' } }
  /orders/{id}:
    get:
      parameters:
        - { name: id, in: path, required: true, schema: { type: integer } }
        - { name: expand, in: query, schema: { type: array, items: { enum: [a, b] } } }
      responses: { '200': { description: OK } }
`);

let directory: string;
let upstream: string;
const seen: string[] = [];
let released: () => void;
const api = createServer((request, response) => {
  if (request.url === "/v1/live") {
    // A stream that only ends when the other side hangs up.
    response.writeHead(200, { "content-type": "text/event-stream" });
    response.write("data: 1\n\n");
    response.on("close", () => released());
    return;
  }
  if (request.headers["if-none-match"] || request.headers.range) {
    response.writeHead(request.headers.range ? 206 : 304);
    return void response.end(request.headers.range ? "pl" : undefined);
  }
  let body = "";
  request.on("data", (chunk) => (body += chunk));
  request.on("end", () => {
    seen.push(`${request.method} ${request.url} ${body}`);
    if (request.method === "POST") {
      response.writeHead(201, { "content-type": "application/json" });
      // Breaks the contract on purpose when asked for.
      response.end(body.includes("BAD") ? '{"id":"x"}' : '{"id":1,"sku":"A"}');
    } else {
      response.writeHead(200, { "content-type": "text/plain" });
      response.end("plain");
    }
  });
});

beforeAll(async () => {
  directory = mkdtempSync(path.join(tmpdir(), "guard-"));
  await new Promise<void>((done) => api.listen(0, "127.0.0.1", done));
  upstream = `http://127.0.0.1:${(api.address() as { port: number }).port}`;
});
afterAll(() => {
  api.close();
  rmSync(directory, { recursive: true, force: true });
});

async function startGuard(env: Record<string, string>) {
  const { policy } = compileGuardPolicy(document);
  const file = path.join(directory, "guard.mjs");
  writeFileSync(file, createGuardServerSource(policy, upstream));
  const child: ChildProcess = spawn(process.execPath, [file], {
    env: { ...process.env, GUARD_PORT: "0", ...env },
  });
  let log = "";
  child.stdout!.on("data", (chunk) => (log += chunk));
  const port = await new Promise<number>((done, reject) => {
    let errors = "";
    child.stderr!.on("data", (chunk) => {
      errors += chunk;
      const found = /on port (\d+)/.exec(errors);
      if (found) done(Number(found[1]));
    });
    child.on("exit", () => reject(new Error(errors)));
  });
  // node:http sends the path exactly as written, unlike fetch.
  const send = (
    method: string,
    target: string,
    headers: Record<string, string> = {},
    body?: string,
  ) =>
    new Promise<{ status: number; body: string }>((done, reject) => {
      const outgoing = httpRequest(
        { host: "127.0.0.1", port, method, path: target, headers },
        (response) => {
          let text = "";
          response.on("data", (chunk) => (text += chunk));
          response.on("end", () =>
            done({ status: response.statusCode!, body: text }),
          );
        },
      );
      outgoing.on("error", reject);
      outgoing.end(body);
    });
  return { child, send, port, log: () => log };
}

const json = { "content-type": "application/json", "x-key": "s3cret" };

describe("exported Contract Guard proxy", () => {
  it("blocks requests outside the contract in enforce mode", async () => {
    const guard = await startGuard({
      GUARD_MODE: "enforce",
      GUARD_RESPONSES: "block",
    });
    try {
      seen.length = 0;
      const ok = await guard.send("POST", "/v1/orders", json, '{"sku":"A"}');
      expect(ok).toEqual({ status: 201, body: '{"id":1,"sku":"A"}' });
      expect(seen).toEqual(['POST /v1/orders {"sku":"A"}']);

      const cases: [string, string, number, string?][] = [
        ["GET", "/v1/unknown", 404],
        ["GET", "/orders/1", 404],
        ["DELETE", "/v1/orders/1", 405],
        ["GET", "/v1/orders/abc", 400],
        ["GET", "/v1/orders/1?expand=a,c", 400],
        ["GET", "/v1/orders/1?expand=a&expand=c", 400],
        ["GET", "/v1/orders/../admin", 400],
        ["GET", "//v1/orders/1", 400],
        ["POST", "/v1/orders", 400, '{"sku":"a","secret-value":1}'],
        ["POST", "/v1/orders", 400, "{nope"],
        ["POST", "/v1/orders", 400, ""],
      ];
      for (const [method, target, status, body] of cases)
        expect(
          (await guard.send(method, target, json, body)).status,
          `${method} ${target} ${body}`,
        ).toBe(status);
      expect((await guard.send("GET", "/v1/orders/1")).status).toBe(401);
      expect(
        (await guard.send("POST", "/v1/orders", { "x-key": "k" }, "sku=A"))
          .status,
      ).toBe(415);
      // Nothing that was blocked reached the API.
      expect(seen).toHaveLength(1);

      const drift = await guard.send(
        "POST",
        "/v1/orders",
        json,
        '{"sku":"BAD"}',
      );
      expect(drift.status).toBe(502);
      expect(drift.body).toContain("body.sku");
      // Logs name places, never values.
      expect(guard.log()).toContain("unknown-path");
      expect(guard.log()).not.toContain("s3cret");
      expect(guard.log()).not.toContain('"a"');
    } finally {
      guard.child.kill();
    }
  }, 30_000);

  it("only reports in report mode, and streams what it cannot inspect", async () => {
    const guard = await startGuard({ GUARD_BODY_LIMIT: "16" });
    try {
      seen.length = 0;
      expect((await guard.send("GET", "/v1/anything?x=1")).status).toBe(200);
      const large = JSON.stringify({ sku: "A".repeat(100_000) });
      expect((await guard.send("POST", "/v1/orders", json, large)).status).toBe(
        201,
      );
      expect(seen).toEqual([
        "GET /v1/anything?x=1 ",
        `POST /v1/orders ${large}`,
      ]);
      expect(guard.log()).toContain("body-too-large");
      expect(guard.log()).toContain('"blocked":false');
    } finally {
      guard.child.kill();
    }
  }, 30_000);

  it("does not block cached or partial answers", async () => {
    const guard = await startGuard({ GUARD_RESPONSES: "block" });
    try {
      const get = (headers: Record<string, string>) =>
        guard.send("GET", "/v1/orders/1", { "x-key": "k", ...headers });
      expect((await get({ "if-none-match": '"a"' })).status).toBe(304);
      expect((await get({ range: "bytes=0-1" })).status).toBe(206);
      expect(guard.log()).not.toContain("unknown-status");
    } finally {
      guard.child.kill();
    }
  }, 30_000);

  it("hangs up on the API when the client does", async () => {
    const guard = await startGuard({});
    try {
      const closed = new Promise<void>((done) => (released = done));
      const outgoing = httpRequest(
        { host: "127.0.0.1", port: guard.port, path: "/v1/live" },
        (response) => response.once("data", () => outgoing.destroy()),
      );
      outgoing.on("error", () => {});
      outgoing.end();
      await closed;
    } finally {
      guard.child.kill();
    }
  }, 10_000);

  it("ships the runtime that matches its source", () => {
    const check = spawnSync(
      process.execPath,
      ["scripts/build-guard-runtime.mjs", "--check"],
      { encoding: "utf8" },
    );
    expect(check.stderr).toBe("");
    expect(check.status).toBe(0);
  }, 30_000);
});
