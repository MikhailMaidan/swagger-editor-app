import { spawn, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import YAML from "yaml";
import { createMcpServerSource } from "./mcp-export";
import { compileMcpTools } from "./mcp-tools";

const document = YAML.parse(`
openapi: 3.0.3
info: { title: Pets, version: '2' }
components:
  securitySchemes:
    token: { type: http, scheme: bearer }
security: [{ token: [] }]
paths:
  /pets/{petId}:
    parameters:
      - { name: petId, in: path, required: true, schema: { type: string } }
    get:
      operationId: getPet
      summary: Read a pet
      parameters:
        - { name: tag, in: query, schema: { type: array, items: { type: string } } }
        - { name: X-Trace, in: header, schema: { type: string } }
      responses: { '200': { description: OK } }
    put:
      operationId: replacePet
      requestBody:
        required: true
        content:
          application/json:
            schema: { type: object, required: [name], properties: { name: { type: string } } }
      responses: { '200': { description: OK } }
`);

let directory: string;
let base: string;
const api = createServer((request, response) => {
  let body = "";
  request.on("data", (chunk) => (body += chunk));
  request.on("end", () => {
    response.writeHead(200, { "content-type": "application/json" });
    response.end(
      JSON.stringify({
        method: request.method,
        url: request.url,
        auth: request.headers.authorization,
        trace: request.headers["x-trace"],
        body,
      }),
    );
  });
});

beforeAll(async () => {
  directory = mkdtempSync(path.join(tmpdir(), "mcp-"));
  await new Promise<void>((done) => api.listen(0, "127.0.0.1", done));
  const address = api.address() as { port: number };
  base = `http://127.0.0.1:${address.port}`;
});
afterAll(() => {
  api.close();
  rmSync(directory, { recursive: true, force: true });
});

/** Runs the exported server and returns its replies by request id. */
async function exchange(env: Record<string, string>, messages: unknown[]) {
  const compiled = compileMcpTools(document);
  const file = path.join(directory, "server.mjs");
  writeFileSync(
    file,
    createMcpServerSource({
      title: compiled.title,
      version: compiled.version,
      baseUrl: base,
      tools: compiled.candidates.map((candidate) => candidate.tool),
    }),
  );
  expect(spawnSync(process.execPath, ["--check", file]).status).toBe(0);
  const child = spawn(process.execPath, [file], {
    env: { ...process.env, ...env },
  });
  const replies = new Map<unknown, Record<string, any>>(); // eslint-disable-line @typescript-eslint/no-explicit-any
  let output = "";
  const expected = messages.filter(
    (message) => typeof message === "string" || "id" in (message as object),
  ).length;
  await new Promise<void>((done, reject) => {
    let count = 0;
    child.on("error", reject);
    child.stdout.on("data", (chunk) => {
      output += chunk;
      const lines = output.split("\n");
      output = lines.pop()!;
      for (const line of lines) {
        const reply = JSON.parse(line);
        replies.set(reply.id, reply);
        if (++count === expected) done();
      }
    });
    for (const message of messages)
      child.stdin.write(
        `${typeof message === "string" ? message : JSON.stringify(message)}\n`,
      );
  });
  child.kill();
  return replies;
}

const call = (id: number, name: string, args: unknown) => ({
  jsonrpc: "2.0",
  id,
  method: "tools/call",
  params: { name, arguments: args },
});

describe("exported MCP server", () => {
  it("speaks MCP over stdio and calls the API with credentials", async () => {
    const replies = await exchange({ MCP_AUTH_TOKEN_TOKEN: "s3cret" }, [
      {
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: { protocolVersion: "2025-03-26" },
      },
      { jsonrpc: "2.0", method: "notifications/initialized" },
      { jsonrpc: "2.0", id: 2, method: "tools/list" },
      call(3, "getPet", { petId: "a/b", tag: ["x y", "z"], "X-Trace": "t1" }),
      call(4, "getPet", {}),
      call(5, "replacePet", { petId: "1", body: { name: "Rex" } }),
      call(6, "getPet", { petId: ".." }),
      "{not json",
    ]);
    expect(replies.get(1)!.result).toMatchObject({
      protocolVersion: "2025-03-26",
      serverInfo: { name: "Pets", version: "2" },
    });
    // Writes are hidden and refused until they are allowed.
    expect(
      replies.get(2)!.result.tools.map((tool: { name: string }) => tool.name),
    ).toEqual(["getPet"]);
    expect(replies.get(5)!.error.code).toBe(-32602);
    const sent = JSON.parse(
      replies.get(3)!.result.content[0].text.split("\n\n")[1],
    );
    expect(sent).toMatchObject({
      method: "GET",
      url: "/pets/a%2Fb?tag=x%20y&tag=z",
      auth: "Bearer s3cret",
      trace: "t1",
    });
    expect(replies.get(4)!.result).toMatchObject({ isError: true });
    expect(replies.get(4)!.result.content[0].text).toContain(
      "petId is required",
    );
    expect(replies.get(6)!.result.content[0].text).toContain(
      "not a usable path value",
    );
    expect(replies.get(null)!.error.code).toBe(-32700);
  }, 30_000);

  it("runs writes only when MCP_ALLOW_WRITES is true", async () => {
    const replies = await exchange({ MCP_ALLOW_WRITES: "true" }, [
      call(1, "replacePet", { petId: "1", body: { name: "Rex" } }),
      call(2, "replacePet", { petId: "1", body: {} }),
    ]);
    const sent = JSON.parse(
      replies.get(1)!.result.content[0].text.split("\n\n")[1],
    );
    expect(sent).toMatchObject({
      method: "PUT",
      url: "/pets/1",
      body: '{"name":"Rex"}',
    });
    expect(sent.auth).toBeUndefined();
    expect(replies.get(2)!.result.content[0].text).toContain(
      "body.name is required",
    );
  }, 30_000);

  it("ships the runtime that matches its source", () => {
    const check = spawnSync(
      process.execPath,
      ["scripts/build-mcp-runtime.mjs", "--check"],
      { encoding: "utf8" },
    );
    expect(check.stderr).toBe("");
    expect(check.status).toBe(0);
  }, 30_000);
});
