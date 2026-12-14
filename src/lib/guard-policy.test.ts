import { describe, expect, it } from "vitest";
import { compileGuardPolicy } from "./guard-policy";
import { ReplayError, replayTraffic } from "./guard-replay";
import { checkRequest, checkResponse } from "./guard-runtime";

const node = {
  type: "object",
  required: ["name"],
  properties: {
    name: { type: "string" },
    children: { type: "array", items: { $ref: "#/components/schemas/Node" } },
    secret: { type: "string", writeOnly: true },
    id: { type: "integer", readOnly: true },
  },
  additionalProperties: false,
};
const { policy } = compileGuardPolicy({
  openapi: "3.1.0",
  components: {
    schemas: { Node: node },
    securitySchemes: { q: { type: "apiKey", in: "query", name: "key" } },
  },
  paths: {
    "/trees": {
      post: {
        requestBody: {
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/Node" },
            },
          },
        },
        responses: {
          "2XX": {
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Node" },
              },
            },
          },
        },
      },
      get: {
        security: [{ q: [] }],
        parameters: [
          {
            name: "f",
            in: "query",
            style: "deepObject",
            schema: { type: "object", properties: { n: { type: "integer" } } },
          },
          {
            name: "tags",
            in: "query",
            explode: false,
            schema: { type: "array", items: { type: "integer" }, maxItems: 2 },
          },
          {
            name: "on",
            in: "query",
            required: true,
            schema: { type: "string", format: "date" },
          },
        ],
        responses: {},
      },
    },
    "/trees/latest": { get: { responses: {} } },
    "/trees/{id}": {
      get: {
        parameters: [{ name: "id", in: "path", schema: { type: "integer" } }],
        responses: {},
      },
    },
  },
});

const check = (url: string, method = "GET", body?: string) =>
  checkRequest(policy, {
    method,
    url,
    headers: body ? { "Content-Type": "application/json" } : {},
    body,
  }).violations.map((item) => `${item.code} ${item.at}`);

describe("Contract Guard rules", () => {
  it("prefers literal paths and reads query styles", () => {
    expect(check("/trees/latest")).toEqual([]);
    expect(check("/trees/x")).toEqual(["invalid-parameter path.id"]);
    // An upstream may decode these into another route.
    for (const path of [
      "/trees/1%2F..%2Fadmin",
      "/trees/a%5cb",
      "/trees/%2e%2e",
    ])
      expect(check(path)).toEqual(["ambiguous-path path"]);
    expect(check("/trees?on=2024-02-29&tags=1,2&f[n]=3&key=k")).toEqual([]);
    expect(check("/trees?on=2023-02-29&tags=1,x,3&f[n]=a&extra=1")).toEqual([
      "invalid-parameter query.f.n",
      "invalid-parameter query.tags",
      "invalid-parameter query.tags[1]",
      "invalid-parameter query.on",
      "unknown-parameter query.extra",
      "missing-credentials security",
    ]);
  });

  it("treats readOnly and writeOnly by direction, through recursion", () => {
    const body = '{"name":"a","children":[{"name":"b","id":1,"secret":"s"}]}';
    expect(check("/trees", "POST", body)).toEqual([
      "invalid-body body.children[0].id",
    ]);
    const post = policy.operations.find((item) => item.method === "POST")!;
    expect(
      checkResponse(policy, post, {
        status: 201,
        headers: { "Content-Type": "application/json; charset=utf-8" },
        body,
      }).map((item) => item.at),
    ).toEqual(["body.children[0].secret"]);
    expect(
      checkResponse(policy, post, { status: 500, headers: {} })[0].code,
    ).toBe("unknown-status");
  });

  it("replays a recording, grouping findings without values", () => {
    const entry = (url: string, status = 200) => ({
      request: {
        method: "GET",
        url,
        headers: [{ name: ":authority", value: "a.test" }],
      },
      response: { status, content: {} },
    });
    const report = replayTraffic(
      policy,
      JSON.stringify({
        log: {
          entries: [
            entry("https://a.test/trees/private-value"),
            entry("https://a.test/trees/other-value"),
            entry("https://a.test/trees/latest/../latest"),
            entry("https://other.test/trees/latest"),
          ],
        },
      }),
      "a.test",
    );
    expect(report).toMatchObject({ checked: 3, skipped: 1, blocked: 3 });
    expect(report.findings[0]).toMatchObject({
      operation: "GET /trees/{id}",
      at: "path.id",
      count: 2,
    });
    expect(report.findings.map((item) => item.code)).toContain(
      "ambiguous-path",
    );
    expect(JSON.stringify(report)).not.toContain("private-value");
    expect(report.unused).toContain("POST /trees");
    expect(() => replayTraffic(policy, "{}", "")).toThrow(ReplayError);
  });

  it("reads Swagger 2.0 base paths, bodies and collection formats", () => {
    const swagger = compileGuardPolicy({
      swagger: "2.0",
      host: "api.test",
      basePath: "/v2",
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
              { name: "q", in: "formData", type: "integer", required: true },
            ],
            responses: {},
          },
        },
      },
    });
    expect(swagger.upstream).toBe("https://api.test");
    const run = (body: string) =>
      checkRequest(swagger.policy, {
        method: "POST",
        url: "/v2/find?ids=1|2",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body,
      }).violations.map((item) => item.at);
    expect(run("q=5")).toEqual([]);
    expect(run("q=five")).toEqual(["body.q"]);
  });
});
