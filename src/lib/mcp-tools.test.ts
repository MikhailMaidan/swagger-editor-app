import { describe, expect, it } from "vitest";
import { createMcpClientConfig } from "./mcp-export";
import {
  buildHttpRequest,
  createMcpHandler,
  validateArguments,
} from "./mcp-runtime";
import { compileMcpTools } from "./mcp-tools";

const compileOne = (operation: object, extra: object = {}) =>
  compileMcpTools({
    openapi: "3.0.3",
    info: { title: "T", version: "1" },
    paths: { "/items": { post: operation } },
    ...extra,
  }).candidates[0];

describe("MCP tool compiler", () => {
  it("moves referenced and recursive schemas into $defs", () => {
    const { tool, usable } = compileOne(
      {
        operationId: "create item!",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/Node" },
            },
          },
        },
      },
      {
        components: {
          schemas: {
            Node: {
              type: "object",
              required: ["id", "name"],
              properties: {
                id: { type: "string", readOnly: true },
                name: { type: "string", nullable: true, "x-internal": true },
                children: {
                  type: "array",
                  items: { $ref: "#/components/schemas/Node" },
                },
              },
            },
          },
        },
      },
    );
    expect(usable).toBe(true);
    expect(tool.name).toBe("create_item");
    expect(tool.inputSchema).toMatchObject({
      required: ["body"],
      properties: { body: { $ref: "#/$defs/Node" } },
      $defs: {
        Node: {
          required: ["name"],
          properties: {
            name: { type: ["string", "null"] },
            children: { items: { $ref: "#/$defs/Node" } },
          },
        },
      },
    });
    expect(JSON.stringify(tool.inputSchema)).not.toMatch(/x-internal|"id"/);
    const args = { body: { name: "a", children: [{ name: 5 }] } };
    expect(validateArguments(tool.inputSchema, args)).toEqual([
      "body.children[0].name must be string or null, not integer",
    ]);
  });

  it("keeps names unique and within MCP limits", () => {
    const long = "a".repeat(80);
    const { candidates } = compileMcpTools({
      paths: {
        "/a": {
          get: {
            operationId: long,
            parameters: [
              { name: "id", in: "query", schema: {} },
              { name: "id", in: "header", schema: {} },
              { name: "body", in: "query", schema: {} },
              { name: "Authorization", in: "header", schema: {} },
              { name: "page[size]", in: "query", schema: {} },
            ],
          },
          post: { operationId: long },
        },
      },
    });
    expect(candidates.map((item) => item.tool.name)).toEqual([
      "a".repeat(64),
      `${"a".repeat(62)}_2`,
    ]);
    expect(
      candidates[0].tool.parameters.map(({ arg, name }) => [arg, name]),
    ).toEqual([
      ["id", "id"],
      ["header_id", "id"],
      ["query_body", "body"],
      ["page_size_", "page[size]"],
    ]);
  });

  it("flags bodies it cannot send", () => {
    const required = compileOne({
      requestBody: {
        required: true,
        content: { "multipart/form-data": { schema: {} } },
      },
    });
    expect(required.usable).toBe(false);
    expect(required.issues).toContain("unsupported-body");
  });

  it("reads Swagger 2.0 servers, bodies, collections and security", () => {
    const { baseUrl, candidates } = compileMcpTools({
      swagger: "2.0",
      host: "api.test",
      basePath: "/v2",
      securityDefinitions: {
        key: { type: "apiKey", in: "query", name: "api_key" },
        login: { type: "basic" },
      },
      security: [{ key: [], login: [] }],
      paths: {
        "/find": {
          post: {
            parameters: [
              {
                name: "ids",
                in: "query",
                type: "array",
                items: { type: "integer" },
                collectionFormat: "pipes",
              },
              { name: "q", in: "formData", type: "string", required: true },
            ],
          },
        },
      },
    });
    expect(baseUrl).toBe("https://api.test/v2");
    const request = buildHttpRequest(
      candidates[0].tool,
      { ids: [1, 2], body: { q: "a b" } },
      baseUrl,
      {
        MCP_AUTH_KEY_KEY: "k&1",
        MCP_AUTH_LOGIN_USERNAME: "u",
        MCP_AUTH_LOGIN_PASSWORD: "pässword",
      },
    );
    expect(request.url).toBe(
      "https://api.test/v2/find?ids=1%7C2&api_key=k%261",
    );
    expect(request.body).toBe("q=a+b");
    expect(request.headers.Authorization).toBe(
      `Basic ${Buffer.from("u:pässword").toString("base64")}`,
    );
  });

  it("serializes deepObject, cookie and label values and blocks injection", () => {
    const { tool } = compileOne({
      parameters: [
        { name: "f", in: "query", style: "deepObject", schema: {} },
        { name: "s", in: "cookie", schema: {} },
        { name: "X-Note", in: "header", schema: {} },
      ],
    });
    const send = (args: Record<string, unknown>) =>
      buildHttpRequest(tool, args, "https://api.test/", {});
    expect(send({ f: { a: 1 }, s: "x;y" })).toMatchObject({
      url: "https://api.test/items?f%5Ba%5D=1",
      headers: { Cookie: "s=x%3By" },
    });
    expect(() => send({ X_Note: "ok", "X-Note": "a\r\nb" })).toThrow(
      "line breaks",
    );
    expect(() => buildHttpRequest(tool, {}, "file:///etc", {})).toThrow("HTTP");
  });

  it("does not follow redirects and reports failures as tool errors", async () => {
    const { tool } = compileOne({ operationId: "go" });
    const seen: RequestInit[] = [];
    const handle = createMcpHandler(
      { title: "T", version: "1", baseUrl: "https://api.test", tools: [tool] },
      {
        env: { MCP_ALLOW_WRITES: "true" },
        fetch: async (_url, init) => {
          seen.push(init);
          return new Response("moved", {
            status: 302,
            headers: { location: "https://evil.test/" },
          });
        },
      },
    );
    const reply = await handle({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name: "go" },
    });
    expect(seen).toHaveLength(1);
    expect(seen[0].redirect).toBe("manual");
    expect(reply).toMatchObject({
      result: {
        isError: true,
        content: [{ text: expect.stringContaining("evil.test") }],
      },
    });
    expect(await handle({ jsonrpc: "2.0", id: 2, method: "x" })).toMatchObject({
      error: { code: -32601 },
    });
  });

  it("writes a client config naming each credential", () => {
    const config = JSON.parse(
      createMcpClientConfig({
        title: "My API!",
        version: "1",
        baseUrl: "https://api.test",
        tools: [
          compileOne(
            { security: [{ token: [] }] },
            {
              components: {
                securitySchemes: {
                  token: { type: "http", scheme: "bearer" },
                },
              },
            },
          ).tool,
        ],
      }),
    );
    expect(config.mcpServers["my-api"].env).toEqual({
      MCP_BASE_URL: "https://api.test",
      MCP_AUTH_TOKEN_TOKEN: "",
    });
  });
});
