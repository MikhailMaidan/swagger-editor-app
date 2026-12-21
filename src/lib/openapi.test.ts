import YAML from "yaml";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";
import {
  DEFAULT_OPENAPI_SCHEMA,
  createEndpointStats,
  createCurlPreview,
  createFetchPreview,
  createHttpPreview,
  detectSchemaFormat,
  extractEndpoints,
  extractSecuritySchemes,
  formatOpenApiSchema,
  parseOpenApiSchema,
  selectDefaultResponse,
  validateOpenApiSchema,
} from "./openapi";

describe("openapi helpers", () => {
  it("detects schema format from text", () => {
    expect(detectSchemaFormat('{"openapi":"3.0.0"}')).toBe("json");
    expect(detectSchemaFormat("openapi: 3.0.0")).toBe("yaml");
  });

  it("resolves the server url for legacy Swagger 2.0 documents", () => {
    const result = parseOpenApiSchema(
      JSON.stringify({
        basePath: "/v2",
        host: "legacy.example.com",
        info: { title: "Legacy API", version: "1.0.0" },
        paths: {},
        schemes: ["https"],
        swagger: "2.0",
      }),
    );

    expect(result.ok).toBe(true);

    if (!result.ok) {
      return;
    }

    expect(result.value.serverUrl).toBe("https://legacy.example.com/v2");
  });

  it("defaults to http when Swagger 2.0 only advertises http", () => {
    const result = parseOpenApiSchema(
      JSON.stringify({
        host: "legacy.example.com",
        info: { title: "Legacy API", version: "1.0.0" },
        paths: {},
        schemes: ["http"],
        swagger: "2.0",
      }),
    );

    expect(result.ok).toBe(true);

    if (!result.ok) {
      return;
    }

    expect(result.value.serverUrl).toBe("http://legacy.example.com");
  });

  it("normalizes OpenAPI security schemes including local references", () => {
    const schema = {
      components: {
        securitySchemes: {
          bearerAuth: {
            bearerFormat: "JWT",
            description: "Short-lived access token",
            scheme: "bearer",
            type: "http",
          },
          queryKey: { $ref: "#/x-security/queryKey" },
          signIn: { flows: {}, type: "oauth2" },
        },
      },
      "x-security": {
        queryKey: { in: "query", name: "api_key", type: "apiKey" },
      },
    };

    expect(extractSecuritySchemes(schema)).toEqual([
      {
        bearerFormat: "JWT",
        description: "Short-lived access token",
        location: "",
        name: "bearerAuth",
        parameterName: "",
        scheme: "bearer",
        type: "http",
      },
      {
        bearerFormat: "",
        description: "",
        location: "query",
        name: "queryKey",
        parameterName: "api_key",
        scheme: "",
        type: "apiKey",
      },
      expect.objectContaining({ name: "signIn", type: "oauth2" }),
    ]);
  });

  it("normalizes Swagger 2 basic and API key security definitions", () => {
    expect(
      extractSecuritySchemes({
        securityDefinitions: {
          basicAuth: { type: "basic" },
          headerKey: { in: "header", name: "X-API-Key", type: "apiKey" },
        },
        swagger: "2.0",
      }),
    ).toEqual([
      expect.objectContaining({
        name: "basicAuth",
        scheme: "basic",
        type: "http",
      }),
      expect.objectContaining({
        location: "header",
        name: "headerKey",
        parameterName: "X-API-Key",
        type: "apiKey",
      }),
    ]);
  });

  it("resolves OpenAPI server variables from their default values", () => {
    const result = parseOpenApiSchema(
      JSON.stringify({
        info: { title: "Variable Server API", version: "1.0.0" },
        openapi: "3.0.0",
        paths: {
          "/users": {
            get: { responses: { "200": { description: "OK" } } },
          },
        },
        servers: [
          {
            url: "https://{environment}.example.com/{version}/{region}",
            variables: {
              environment: { default: "api" },
              region: { description: "No default in this invalid schema" },
              version: { default: "v2" },
            },
          },
          { url: "https://staging.example.com/v2" },
          { url: "https://staging.example.com/v2" },
        ],
      }),
    );

    expect(result.ok).toBe(true);

    if (!result.ok) {
      return;
    }

    expect(result.value.serverUrl).toBe("https://api.example.com/v2/{region}");
    expect(result.value.serverUrls).toEqual([
      "https://api.example.com/v2/{region}",
      "https://staging.example.com/v2",
    ]);
    expect(result.value.endpoints[0].serverUrl).toBe(
      "https://api.example.com/v2/{region}",
    );
  });

  it("lets an operation-level parameter override a shared path-level parameter of the same name and location", () => {
    const endpoints = extractEndpoints({
      paths: {
        "/items/{id}": {
          get: {
            parameters: [
              {
                description: "Overridden: item id must be numeric",
                in: "path",
                name: "id",
                required: true,
                schema: { pattern: "^[0-9]+$", type: "string" },
              },
            ],
            responses: {
              "200": { description: "OK" },
            },
          },
          parameters: [
            {
              description: "Shared: any item id",
              in: "path",
              name: "id",
              required: true,
              schema: { type: "string" },
            },
          ],
        },
      },
    });

    expect(endpoints[0].parameters).toEqual([
      expect.objectContaining({
        description: "Overridden: item id must be numeric",
        location: "path",
        name: "id",
        pattern: "^[0-9]+$",
        type: "string",
      }),
    ]);
  });

  it("resolves reusable parameters and extracts their input constraints", () => {
    const endpoints = extractEndpoints({
      components: {
        parameters: {
          StatusFilter: {
            description: "Filter by status",
            in: "query",
            name: "status",
            schema: {
              enum: ["active", "paused"],
              minLength: 3,
              pattern: "^[a-z]+$",
              type: "string",
            },
          },
        },
      },
      paths: {
        "/items": {
          get: {
            parameters: [{ $ref: "#/components/parameters/StatusFilter" }],
            responses: { "200": { description: "OK" } },
          },
        },
      },
    });

    expect(endpoints[0].parameters).toEqual([
      expect.objectContaining({
        description: "Filter by status",
        enumValues: ["active", "paused"],
        location: "query",
        minLength: 3,
        name: "status",
        pattern: "^[a-z]+$",
        type: "string",
      }),
    ]);
  });

  it("extracts Swagger 2 parameter constraints without a schema wrapper", () => {
    const endpoints = extractEndpoints({
      paths: {
        "/items": {
          get: {
            parameters: [
              {
                default: 20,
                enum: [10, 20, 50],
                in: "query",
                maximum: 100,
                minimum: 1,
                name: "limit",
                type: "integer",
              },
            ],
            responses: { "200": { description: "OK" } },
          },
        },
      },
      swagger: "2.0",
    });

    expect(endpoints[0].parameters).toEqual([
      expect.objectContaining({
        enumValues: ["10", "20", "50"],
        example: "20",
        maximum: 100,
        minimum: 1,
        name: "limit",
        type: "integer",
      }),
    ]);
  });

  it("extracts required flags and example values from parameters", () => {
    const endpoints = extractEndpoints({
      paths: {
        "/items/{id}": {
          get: {
            parameters: [
              {
                description: "Filter by item status",
                example: "active",
                in: "query",
                name: "status",
                schema: { type: "string" },
              },
              {
                in: "header",
                name: "X-Trace-Id",
                required: true,
                schema: { default: "trace-1", type: "string" },
              },
            ],
            responses: {
              "200": { description: "OK" },
            },
          },
          parameters: [
            {
              in: "path",
              name: "id",
              schema: { example: 42, type: "integer" },
            },
          ],
        },
      },
    });

    expect(endpoints[0].parameters).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          example: "42",
          location: "path",
          name: "id",
          required: true,
        }),
        expect.objectContaining({
          description: "Filter by item status",
          example: "active",
          location: "query",
          name: "status",
          required: false,
        }),
        expect.objectContaining({
          example: "trace-1",
          location: "header",
          name: "X-Trace-Id",
          required: true,
        }),
      ]),
    );
  });

  it("extracts named media type examples for request and response bodies", () => {
    const endpoints = extractEndpoints({
      paths: {
        "/users": {
          post: {
            requestBody: {
              description: "User payload",
              required: true,
              content: {
                "application/json": {
                  examples: {
                    createUser: {
                      value: { name: "Ada" },
                    },
                  },
                  schema: { type: "object" },
                },
                "application/xml": {
                  example: "<user><name>Ada</name></user>",
                  schema: { type: "string" },
                },
              },
            },
            responses: {
              "201": {
                content: {
                  "application/json": {
                    examples: {
                      externalExample: {
                        externalValue: "https://example.com/user.json",
                      },
                      createdUser: {
                        value: { id: 7, name: "Ada" },
                      },
                    },
                    schema: { type: "object" },
                  },
                },
                description: "Created",
              },
            },
          },
        },
      },
    });

    expect(endpoints[0].requestBodies[0].schema).toMatchObject({
      example: '{\n  "name": "Ada"\n}',
      exampleName: "createUser",
    });
    expect(endpoints[0].requestBodies[0]).toMatchObject({
      description: "User payload",
      required: true,
    });
    expect(endpoints[0].requestBodies[1]).toMatchObject({
      contentType: "application/xml",
      description: "User payload",
      required: true,
      schema: {
        example: "<user><name>Ada</name></user>",
      },
    });
    expect(endpoints[0].responses[0].schema).toMatchObject({
      example: '{\n  "id": 7,\n  "name": "Ada"\n}',
      exampleName: "createdUser",
    });
    expect(
      endpoints[0].responses[0].schemasByContentType?.["application/json"],
    ).toMatchObject({
      exampleName: "createdUser",
      type: "object",
    });
  });

  it("resolves referenced response schemas and required properties", () => {
    const endpoints = extractEndpoints({
      components: {
        headers: {
          RequestId: {
            description: "Correlates the request",
            schema: { example: "request-42", type: "string" },
          },
        },
        responses: {
          UserResponse: {
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/User" },
              },
            },
            description: "User",
            headers: {
              "Bad\nName": { schema: { type: "string" } },
              "Retry-After": { schema: { type: "integer" } },
              "X-RateLimit-Remaining": {
                schema: { default: 99, type: "integer" },
              },
              "X-Request-Id": { $ref: "#/components/headers/RequestId" },
              "X-Safe-Value": {
                example: "request-42\r\nInjected: yes",
                schema: { type: "string" },
              },
            },
          },
        },
        schemas: {
          User: {
            properties: { id: { type: "integer" }, name: { type: "string" } },
            required: ["id"],
            type: "object",
          },
        },
      },
      paths: {
        "/users/7": {
          get: {
            responses: {
              "200": { $ref: "#/components/responses/UserResponse" },
            },
          },
        },
      },
    });

    expect(endpoints[0].responses[0]).toMatchObject({
      contentTypes: ["application/json"],
      headers: [
        { name: "Retry-After", value: "0" },
        { name: "X-RateLimit-Remaining", value: "99" },
        {
          description: "Correlates the request",
          name: "X-Request-Id",
          value: "request-42",
        },
        { name: "X-Safe-Value", value: "request-42 Injected: yes" },
      ],
      schema: {
        hasExplicitExample: false,
        properties: ["id", "name"],
        propertyTypes: { id: "integer", name: "string" },
        requiredProperties: ["id"],
        type: "object",
      },
    });
  });

  it("preserves explicit empty response examples", () => {
    const endpoints = extractEndpoints({
      openapi: "3.0.0",
      paths: {
        "/empty": {
          get: {
            responses: {
              "200": {
                content: {
                  "text/plain": {
                    example: "",
                    schema: { type: "string" },
                  },
                },
                description: "Empty response",
              },
            },
          },
        },
      },
    });

    expect(endpoints[0].responses[0].schema).toMatchObject({
      example: "",
      hasExplicitExample: true,
      type: "string",
    });
  });

  it("uses Swagger 2 produces, schemas, and response examples", () => {
    const endpoints = extractEndpoints({
      definitions: {
        User: {
          properties: { id: { type: "integer" } },
          required: ["id"],
          type: "object",
        },
      },
      paths: {
        "/users/7": {
          get: {
            responses: {
              "200": {
                description: "User",
                examples: { "application/json": { id: 7 } },
                headers: {
                  "X-Legacy-Request-Id": {
                    default: "legacy-42",
                    type: "string",
                  },
                },
                schema: { $ref: "#/definitions/User" },
              },
            },
          },
        },
      },
      produces: ["application/json"],
      swagger: "2.0",
    });

    expect(endpoints[0].responses[0]).toMatchObject({
      contentTypes: ["application/json"],
      headers: [{ name: "X-Legacy-Request-Id", value: "legacy-42" }],
      schema: {
        example: '{\n  "id": 7\n}',
        properties: ["id"],
        requiredProperties: ["id"],
        type: "object",
      },
    });
  });

  it("parses the default YAML schema and extracts endpoints", () => {
    const result = parseOpenApiSchema(DEFAULT_OPENAPI_SCHEMA);

    expect(result.ok).toBe(true);

    if (!result.ok) {
      return;
    }

    expect(result.value.title).toBe("RSSwag Demo API");
    expect(result.value.format).toBe("yaml");
    expect(result.value.serverUrl).toBe("https://jsonplaceholder.typicode.com");
    expect(result.value.endpoints).toHaveLength(2);
    expect(result.value.endpoints[0]).toMatchObject({
      deprecated: false,
      method: "GET",
      operationId: "",
      path: "/users/{id}",
      secured: false,
      securityRequirements: [],
      serverUrl: "https://jsonplaceholder.typicode.com",
      tags: [],
    });
    expect(
      result.value.endpoints[0].responses.map((response) => response.status),
    ).toEqual(["200", "404"]);
    expect(result.value.endpoints[0].responses[0]).toMatchObject({
      contentTypes: ["application/json"],
      description: "Successful response",
      status: "200",
    });
    expect(result.value.endpoints[0].responses[0].schema?.properties).toEqual([
      "id",
      "name",
    ]);
    expect(result.value.endpoints[1].requestBodies[0]).toMatchObject({
      contentType: "application/json",
      schema: {
        properties: ["name"],
        type: "object",
      },
    });
    expect(result.value.endpoints[0].parameters).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ location: "path", name: "id" }),
        expect.objectContaining({ location: "query", name: "search" }),
        expect.objectContaining({ location: "header", name: "X-Trace-Id" }),
        expect.objectContaining({ location: "cookie", name: "sessionId" }),
      ]),
    );
  });

  it("extracts endpoint tags and deprecated flags", () => {
    const endpoints = extractEndpoints({
      paths: {
        "/reports": {
          get: {
            deprecated: true,
            operationId: "listReports",
            responses: {
              "200": { description: "OK" },
            },
            summary: "List reports",
            tags: ["reports", "admin"],
          },
        },
      },
    });

    expect(endpoints[0]).toMatchObject({
      deprecated: true,
      method: "GET",
      operationId: "listReports",
      path: "/reports",
      tags: ["reports", "admin"],
    });
  });

  it("extracts inherited and operation-level security requirements", () => {
    const endpoints = extractEndpoints({
      paths: {
        "/admin": {
          get: {
            responses: { "200": { description: "OK" } },
          },
        },
        "/login": {
          post: {
            responses: { "200": { description: "OK" } },
            security: [],
          },
        },
        "/reports": {
          get: {
            responses: { "200": { description: "OK" } },
            security: [{ oauth2: ["reports:read"] }],
          },
        },
      },
      security: [{ apiKeyAuth: [] }],
    });

    expect(endpoints).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          path: "/admin",
          secured: true,
          securityRequirements: ["apiKeyAuth"],
        }),
        expect.objectContaining({
          path: "/login",
          secured: false,
          securityRequirements: [],
        }),
        expect.objectContaining({
          path: "/reports",
          secured: true,
          securityRequirementGroups: [["oauth2"]],
          securityRequirements: ["oauth2"],
        }),
      ]),
    );
  });

  it("creates endpoint statistics for viewer filters and summary cards", () => {
    const endpoints = extractEndpoints({
      paths: {
        "/reports": {
          get: {
            deprecated: true,
            responses: { "200": { description: "OK" } },
            tags: ["reports", "admin"],
          },
          post: {
            requestBody: {
              content: {
                "application/json": {
                  schema: { type: "object" },
                },
              },
            },
            responses: { "201": { description: "Created" } },
            tags: ["reports"],
          },
        },
        "/users": {
          get: {
            responses: { "200": { description: "OK" } },
          },
        },
      },
    });

    expect(createEndpointStats(endpoints)).toEqual({
      deprecatedCount: 1,
      endpointCount: 3,
      methodCounts: {
        GET: 2,
        POST: 1,
      },
      methods: ["GET", "POST"],
      requestBodyCount: 1,
      securedCount: 0,
      tagCounts: {
        admin: 1,
        reports: 2,
      },
      tags: ["admin", "reports"],
    });
  });

  it("counts tags named after object properties without omitting or duplicating them", () => {
    const tags = [
      "__proto__",
      "constructor",
      "toString",
      "hasOwnProperty",
      "valueOf",
    ];
    const endpoints = extractEndpoints({
      paths: {
        "/users": {
          get: {
            tags: [...tags, "__proto__"],
            responses: { "200": { description: "OK" } },
          },
          post: {
            tags,
            responses: { "201": { description: "Created" } },
          },
        },
      },
    });
    const stats = createEndpointStats(endpoints);
    expect(stats.tags).toHaveLength(tags.length);
    expect(stats.tags).toEqual(expect.arrayContaining(tags));
    for (const tag of tags) {
      expect(Object.hasOwn(stats.tagCounts, tag)).toBe(true);
      expect(stats.tagCounts[tag]).toBe(2);
    }
    expect(Object.getPrototypeOf(stats.tagCounts)).toBe(Object.prototype);
    expect(stats.methodCounts).toEqual({ GET: 1, POST: 1 });
  });

  it("selects an exact 200 response before other successful responses", () => {
    const endpoints = extractEndpoints({
      paths: {
        "/created": {
          post: {
            responses: {
              "400": { description: "Bad request" },
              "201": { description: "Created" },
            },
          },
        },
        "/ok": {
          get: {
            responses: {
              "201": { description: "Created" },
              "200": { description: "OK" },
            },
          },
        },
      },
    });

    expect(selectDefaultResponse(endpoints[0].responses)?.status).toBe("201");
    expect(selectDefaultResponse(endpoints[1].responses)?.status).toBe("200");
  });

  it.each([
    { statuses: ["400", " 201 "], expected: " 201 " },
    { statuses: ["400", "\t2XX\r\n"], expected: "\t2XX\r\n" },
    { statuses: ["201", " 200 "], expected: " 200 " },
  ])(
    "selects successful defaults with padded status labels $statuses",
    ({ statuses, expected }) => {
      const [endpoint] = extractEndpoints({
        paths: {
          "/users": {
            get: {
              responses: Object.fromEntries(
                statuses.map((status) => [status, { description: "Response" }]),
              ),
            },
          },
        },
      });
      const originalStatuses = endpoint.responses.map(({ status }) => status);
      expect(selectDefaultResponse(endpoint.responses)).toBe(
        endpoint.responses.find(({ status }) => status === expected),
      );
      expect(endpoint.responses.map(({ status }) => status)).toEqual(
        originalStatuses,
      );
    },
  );

  it("creates cURL previews with optional request bodies", () => {
    expect(createCurlPreview("GET", "/users", false)).toBe(
      'curl -X GET \\\n  "https://api.example.com/users"',
    );
    expect(createCurlPreview("POST", "/users", true)).toContain(
      '-H "Content-Type: application/json"',
    );
  });

  it("keeps exclamation marks away from the shell's history expansion", () => {
    expect(
      createCurlPreview("GET", "/users", false, "https://api.example.com", [
        { location: "query", name: "q", value: "hi!" },
        { location: "header", name: "X-Key", value: 'a!!b"c' },
      ]),
    ).toBe(
      [
        "curl -X GET",
        `  "https://api.example.com/users?q=hi"'!'""`,
        String.raw`  -H "X-Key: a"'!!'"b\"c"`,
      ].join(" \\\n"),
    );
  });

  it("uses curl -I for HEAD, since -X HEAD waits for a body that never arrives", () => {
    expect(
      createCurlPreview("HEAD", "/users", false, "https://api.example.com", [
        { location: "header", name: "X-Trace-Id", value: "t-1" },
      ]),
    ).toBe(
      'curl -I \\\n  "https://api.example.com/users" \\\n  -H "X-Trace-Id: t-1"',
    );
    expect(createCurlPreview("head", "/users", false)).toMatch(/^curl -I /);
    expect(createCurlPreview("HEAD", "/users", false)).not.toContain("-X");
  });

  it("preserves leading, trailing, and line-ending whitespace in request preview bodies", () => {
    const body = " \tfirst line\r\nsecond line\n ";
    const args: Parameters<typeof createCurlPreview> = [
      "POST",
      "/echo",
      true,
      "https://api.example.com",
      [],
      body,
      "text/plain",
    ];
    expect(createCurlPreview(...args)).toContain(`-d '${body}'`);
    expect(createFetchPreview(...args)).toContain(
      `"body": ${JSON.stringify(body)}`,
    );
    expect(createHttpPreview(...args).endsWith(`\n\n${body}`)).toBe(true);
  });

  it.each(["", " \t\r\n"])(
    "retains request-body placeholders for blank preview input %j",
    (body) => {
      const args: Parameters<typeof createCurlPreview> = [
        "POST",
        "/echo",
        true,
        "https://api.example.com",
        [],
        body,
      ];
      expect(createCurlPreview(...args)).toContain("-d '{...}'");
      expect(createFetchPreview(...args)).toContain('"body": "{...}"');
      expect(createHttpPreview(...args).endsWith("\n\n{...}")).toBe(true);
    },
  );

  it("creates cURL previews from current request values", () => {
    expect(
      createCurlPreview(
        "POST",
        "/users/{id}",
        true,
        "https://api.example.com/",
        [
          { location: "path", name: "id", value: "42" },
          { location: "query", name: "search", value: "Alex Smith" },
          { location: "header", name: "X-Trace-Id", value: "trace-1" },
        ],
        '{"name":"Mikhail"}',
      ),
    ).toBe(
      'curl -X POST \\\n  "https://api.example.com/users/42?search=Alex%20Smith" \\\n  -H "X-Trace-Id: trace-1" \\\n  -H "Content-Type: application/json" \\\n  -d \'{"name":"Mikhail"}\'',
    );
  });

  it.each(["@payload.txt", "@-"])(
    "sends a cURL body of %s literally instead of reading a file or stdin",
    (body) => {
      const preview = createCurlPreview(
        "POST",
        "/echo",
        true,
        "https://api.example.com",
        [],
        body,
        "text/plain",
      );
      expect(preview).toContain(`--data-raw '${body}'`);
      expect(preview).not.toContain("\n  -d ");
      expect(preview).toContain('-H "Content-Type: text/plain"');
    },
  );

  it("uses the endpoint's declared content type instead of always assuming JSON", () => {
    expect(
      createCurlPreview(
        "POST",
        "/users",
        true,
        "https://api.example.com",
        [],
        "<user><name>Mikhail</name></user>",
        "application/xml",
      ),
    ).toBe(
      'curl -X POST \\\n  "https://api.example.com/users" \\\n  -H "Content-Type: application/xml" \\\n  -d \'<user><name>Mikhail</name></user>\'',
    );
  });

  it("escapes double quotes and shell metacharacters in header values", () => {
    expect(
      createCurlPreview("GET", "/users", false, "https://api.example.com", [
        {
          location: "header",
          name: "X-Note",
          value: 'say "hi" `whoami` $HOME',
        },
      ]),
    ).toBe(
      'curl -X GET \\\n  "https://api.example.com/users" \\\n  -H "X-Note: say \\"hi\\" \\`whoami\\` \\$HOME"',
    );
  });

  it("keeps dollar-prefixed endpoint paths literal in cURL previews", () => {
    expect(createCurlPreview("GET", "/odata/$metadata", false)).toBe(
      'curl -X GET \\\n  "https://api.example.com/odata/\\$metadata"',
    );
  });

  it("keeps dollar-prefixed cookie names literal in cURL previews", () => {
    expect(
      createCurlPreview("GET", "/users", false, "https://api.example.com", [
        { location: "cookie", name: "$session", value: "abc 123" },
      ]),
    ).toContain('-H "Cookie: \\$session=abc%20123"');
  });

  it("includes cookie parameters in cURL previews, matching the server-side request", () => {
    expect(
      createCurlPreview(
        "GET",
        "/users/{id}",
        false,
        "https://api.example.com",
        [
          { location: "path", name: "id", value: "42" },
          { location: "cookie", name: "sessionId", value: "abc 123" },
          { location: "cookie", name: "theme", value: "dark" },
        ],
      ),
    ).toBe(
      'curl -X GET \\\n  "https://api.example.com/users/42" \\\n  -H "Cookie: sessionId=abc%20123; theme=dark"',
    );
  });

  it("creates executable fetch previews from current request values", () => {
    expect(
      createFetchPreview(
        "post",
        "/users/{id}",
        true,
        "https://api.example.com/",
        [
          { location: "path", name: "id", value: "42" },
          { location: "query", name: "search", value: "Alex Smith" },
          { location: "header", name: "X-Trace-Id", value: 'trace-"1"' },
          { location: "cookie", name: "sessionId", value: "abc 123" },
        ],
        '{"name":"Mikhail"}',
      ),
    ).toBe(`fetch("https://api.example.com/users/42?search=Alex%20Smith", {
  "method": "POST",
  "headers": {
    "X-Trace-Id": "trace-\\"1\\"",
    "Cookie": "sessionId=abc%20123",
    "Content-Type": "application/json"
  },
  "body": "{\\"name\\":\\"Mikhail\\"}"
});`);
  });

  it("preserves prototype-named headers when generated Fetch code executes", () => {
    const body = " \trequest text\n ";
    const code = createFetchPreview(
      "POST",
      "/echo",
      true,
      "https://api.example.com",
      [
        { location: "header", name: "__proto__", value: "literal-header" },
        { location: "header", name: "constructor", value: "another-header" },
      ],
      body,
      "text/plain",
    );
    const calls: { url: string; options: RequestInit }[] = [];
    runInNewContext(
      code,
      {
        fetch: (url: string, options: RequestInit) => {
          calls.push({ url, options });
        },
      },
      { timeout: 1000 },
    );
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe("https://api.example.com/echo");
    expect(calls[0].options.body).toBe(body);
    const headers = new Headers(calls[0].options.headers);
    expect(headers.get("__proto__")).toBe("literal-header");
    expect(headers.get("constructor")).toBe("another-header");
    expect(headers.get("content-type")).toBe("text/plain");
  });

  it("includes prototype-named headers in raw HTTP previews", () => {
    const preview = createHttpPreview(
      "GET",
      "/users",
      false,
      "https://api.example.com",
      [
        { location: "header", name: "__proto__", value: "literal-header" },
        { location: "header", name: "toString", value: "another-header" },
      ],
    );
    expect(preview).toContain("\n__proto__: literal-header");
    expect(preview).toContain("\ntoString: another-header");
  });

  it("omits fetch headers and body when they are not needed", () => {
    expect(createFetchPreview("GET", "/users", false)).toBe(
      'fetch("https://api.example.com/users", {\n  "method": "GET"\n});',
    );
  });

  it("creates raw HTTP previews from the current request values", () => {
    expect(
      createHttpPreview(
        "post",
        "/users/{id}",
        true,
        "https://api.example.com/",
        [
          { location: "path", name: "id", value: "42" },
          { location: "query", name: "search", value: "Alex Smith" },
          { location: "header", name: "X-Trace-Id", value: "trace-1" },
          { location: "cookie", name: "sessionId", value: "abc 123" },
        ],
        '{"name":"Mikhail"}',
      ),
    ).toBe(`POST https://api.example.com/users/42?search=Alex%20Smith HTTP/1.1
X-Trace-Id: trace-1
Cookie: sessionId=abc%20123
Content-Type: application/json

{"name":"Mikhail"}`);
  });

  it("omits HTTP preview headers and body when they are not needed", () => {
    expect(createHttpPreview("GET", "/users", false)).toBe(
      "GET https://api.example.com/users HTTP/1.1",
    );
  });

  it("keeps raw HTTP header values on a single line", () => {
    const preview = createHttpPreview(
      "GET",
      "/users",
      false,
      "https://api.example.com",
      [
        {
          location: "header",
          name: "X-Trace-Id",
          value: "trace-1\r\nX-Injected: true",
        },
      ],
    );

    expect(preview.split("\n")).toEqual([
      "GET https://api.example.com/users HTTP/1.1",
      "X-Trace-Id: trace-1 X-Injected: true",
    ]);
  });

  it("parses JSON schemas and supports format conversion", () => {
    const jsonSchema = {
      info: {
        title: "Pets API",
        version: "1.0.0",
      },
      openapi: "3.0.0",
      paths: {
        "/pets": {
          get: {
            responses: {
              "200": {
                description: "OK",
              },
            },
            summary: "List pets",
          },
        },
      },
    };
    const result = parseOpenApiSchema(JSON.stringify(jsonSchema));

    expect(result.ok).toBe(true);

    if (!result.ok) {
      return;
    }

    expect(result.value.format).toBe("json");
    expect(formatOpenApiSchema(result.value.schema, "yaml")).toContain(
      "title: Pets API",
    );
    expect(formatOpenApiSchema(result.value.schema, "json")).toContain(
      '"title": "Pets API"',
    );
  });

  it("accepts a leading byte order mark in JSON and preserves it inside strings", () => {
    const schema = {
      openapi: "3.1.0",
      info: { title: "Pets\uFEFF API", version: "1" },
      paths: {},
    };
    expect(parseOpenApiSchema("\uFEFF" + JSON.stringify(schema))).toMatchObject(
      {
        ok: true,
        value: { format: "json", schema },
      },
    );
  });

  it("keeps JSON error positions aligned after a byte order mark", () => {
    const text = '\uFEFF{"openapi":"3.1.0",}';
    expect(parseOpenApiSchema(text)).toMatchObject({
      ok: false,
      format: "json",
      errorPosition: { line: 1, column: text.length, offset: text.length - 1 },
    });
  });

  it("returns validation errors for invalid schemas", () => {
    expect(validateOpenApiSchema([])).toBe("Schema must be an object.");
    expect(validateOpenApiSchema({ info: {}, paths: {} })).toBe(
      "Schema must include an openapi or swagger version.",
    );
    expect(
      validateOpenApiSchema({ info: {}, openapi: "3.0.0", paths: {} }),
    ).toBe("Schema info.title is required.");
    expect(
      validateOpenApiSchema({
        info: { title: "No paths" },
        openapi: "3.0.0",
      }),
    ).toBe("Schema paths object is required.");
    expect(parseOpenApiSchema("openapi: [")).toMatchObject({
      format: "yaml",
      ok: false,
    });
  });

  it("reports the location of malformed YAML and JSON", () => {
    expect(parseOpenApiSchema("openapi: [")).toMatchObject({
      errorPosition: { column: 11, line: 1, offset: 10 },
      format: "yaml",
      ok: false,
    });

    const invalidJson = `{
  "openapi": "3.0.0",
}`;

    expect(parseOpenApiSchema(invalidJson)).toMatchObject({
      errorPosition: { column: 1, line: 3, offset: 24 },
      format: "json",
      ok: false,
    });
  });

  it("ignores malformed path items while extracting endpoints", () => {
    expect(
      extractEndpoints({
        paths: {
          "/broken": null,
        },
      }),
    ).toEqual([]);
  });

  describe("formatting YAML", () => {
    it("keeps comments, quoting and anchors while laying the document out", () => {
      const text = [
        "# Owned by the pets team.",
        "openapi: 3.0.3",
        "info:   {title: Pets, version: '1.0'}   # inline",
        "paths:",
        "    /pets:",
        "        get: &list",
        "            summary: 'List pets'   # quoted on purpose",
        "            responses: {'200': {description: OK}}",
        "    /animals: {get: *list}",
        "",
      ].join("\n");
      const result = parseOpenApiSchema(text);
      if (!result.ok) throw new Error("fixture");

      expect(formatOpenApiSchema(result.value.schema, "yaml", text)).toBe(
        [
          "# Owned by the pets team.",
          "openapi: 3.0.3",
          // A comment after a one-line collection moves below its block.
          "info:",
          "  title: Pets",
          "  version: '1.0'",
          "  # inline",
          "paths:",
          "  /pets:",
          "    get: &list",
          "      summary: 'List pets' # quoted on purpose",
          "      responses:",
          "        '200':",
          "          description: OK",
          "  /animals:",
          "    get: *list",
          "",
        ].join("\n"),
      );
      // Switching to JSON, or formatting JSON, works as before.
      const json = formatOpenApiSchema(result.value.schema, "json", text);
      expect(JSON.parse(json)).toEqual(result.value.schema);
      // JSON has no anchors, so converting back writes repeated parts out.
      const back = formatOpenApiSchema(result.value.schema, "yaml", json);
      expect(back).not.toContain("*");
      expect(YAML.parse(back)).toEqual(result.value.schema);
    });
  });

  describe("formatting JSON", () => {
    it("re-indents without changing any number or string", () => {
      const text =
        '{"openapi":"3.0.3","info":{"title":"Caf\\u00e9","version":"1"},"paths":{"/orders":{"get":{"responses":{"200":{"description":"OK","content":{"application/json":{"example":{"id":9007199254740993,"price":19.90,"note":"a, b: {c}","tags":[ ],"meta":{}}}}}}}}}}';
      const result = parseOpenApiSchema(text);
      if (!result.ok) throw new Error("fixture");
      const formatted = formatOpenApiSchema(result.value.schema, "json", text);

      expect(formatted).toContain('"id": 9007199254740993,');
      expect(formatted).toContain('"price": 19.90,');
      expect(formatted).toContain('"title": "Caf\\u00e9"');
      expect(formatted).toContain('"note": "a, b: {c}"');
      // Otherwise the layout is exactly JSON.stringify's.
      const plain = text
        .replace("9007199254740993", "1")
        .replace("19.90", "2")
        .replace("\\u00e9", "e");
      const parsed = parseOpenApiSchema(plain);
      if (!parsed.ok) throw new Error("fixture");
      expect(formatOpenApiSchema(parsed.value.schema, "json", plain)).toBe(
        JSON.stringify(parsed.value.schema, null, 2),
      );
    });
  });

  describe("switching between YAML and JSON", () => {
    it("preserves number spelling when YAML has unquoted response status codes", () => {
      const yaml = [
        "openapi: 3.1.0",
        "info: { title: Shop, version: '1' }",
        "paths:",
        "  /orders:",
        "    get:",
        "      responses:",
        "        200: { description: OK }",
        "x-example: { id: 9007199254740993, price: 19.90 }",
      ].join("\n");
      const parsed = parseOpenApiSchema(yaml);
      if (!parsed.ok) throw new Error("fixture");

      const json = formatOpenApiSchema(parsed.value.schema, "json", yaml);

      expect(JSON.parse(json)).toEqual(parsed.value.schema);
      expect(json).toContain('"200": {');
      expect(json).toContain('"id": 9007199254740993,');
      expect(json).toContain('"price": 19.90');
    });

    it("keeps large integers and decimals exactly", () => {
      const yaml = [
        "openapi: 3.0.3",
        "info: { title: Shop, version: 1.10 }",
        "paths: {}",
        "x-example: { id: 9007199254740993, price: 19.90, count: 3, code: '007' }",
        "",
      ].join("\n");
      const fromYaml = parseOpenApiSchema(yaml);
      if (!fromYaml.ok) throw new Error("fixture");
      const json = formatOpenApiSchema(fromYaml.value.schema, "json", yaml);
      expect(json).toContain('"id": 9007199254740993,');
      expect(json).toContain('"price": 19.90,');
      expect(json).toContain('"code": "007"');
      expect(json).toContain('"version": "1.10"');

      const fromJson = parseOpenApiSchema(json);
      if (!fromJson.ok) throw new Error("fixture");
      const back = formatOpenApiSchema(fromJson.value.schema, "yaml", json);
      expect(back).toContain("  id: 9007199254740993\n");
      expect(back).toContain("  price: 19.90\n");
      expect(back).toContain('  code: "007"\n');
    });

    it("matches the previous output for ordinary documents", () => {
      let seed = 5;
      const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
      const value = (depth: number): unknown => {
        const kind = random();
        if (depth > 3 || kind < 0.4)
          return [1, -2.5, "200", "a: b", true, null, "é", "", "yes"][
            Math.floor(random() * 9)
          ];
        if (kind < 0.7)
          return Array.from({ length: Math.floor(random() * 4) }, () =>
            value(depth + 1),
          );
        return Object.fromEntries(
          Array.from({ length: Math.floor(random() * 4) }, (_, i) => [
            `k${i}`,
            value(depth + 1),
          ]),
        );
      };
      for (let round = 0; round < 300; round++) {
        const doc = {
          openapi: "3.1.0",
          info: { title: "T", version: "1" },
          paths: {},
          "x-data": value(0),
        };
        const json = JSON.stringify(doc, null, 2);
        const yaml = YAML.stringify(doc);
        expect(formatOpenApiSchema(doc, "yaml", json)).toBe(yaml);
        expect(formatOpenApiSchema(doc, "json", yaml)).toBe(json);
      }
    });
  });
});
