import { describe, expect, it } from "vitest";
import { parseAccessLog } from "./access-log";
import {
  applyOverlay,
  parseOverlay,
  serializeOverlay,
} from "./openapi-overlay";
import { readTransformSource, serializeTransformation } from "./api-transform";
import {
  brownouts,
  clientsCsv,
  sunsetHeaders,
  sunsetNotice,
  sunsetOverlay,
} from "./sunset-plan";
import { analyzeUsage, readiness } from "./usage-analysis";

const document = {
  openapi: "3.0.3",
  info: { title: "T", version: "1" },
  servers: [{ url: "https://api.test/v1" }],
  paths: {
    "/users/{id}": {
      get: { description: "Reads a user.", responses: {} },
      delete: { deprecated: true, responses: {} },
    },
    "/health": { get: { responses: {} } },
  },
};

const combined = (
  day: number,
  request: string,
  status = 200,
  agent = "app/1",
  seconds = "0.010",
) =>
  `203.0.113.7 - - [${String(day).padStart(2, "0")}/Jan/2027:10:00:00 +0200] "${request} HTTP/1.1" ${status} 12 "-" "${agent}" ${seconds}`;

describe("access logs", () => {
  it("reads text and JSON lines without keeping queries or full addresses", () => {
    const parsed = parseAccessLog(
      [
        combined(2, "GET /v1/users/7?token=secret"),
        '198.51.100.4 - - [02/Jan/2027:08:00:00 +0000] "GET /v1/health HTTP/1.1" 200 2',
        '{"timestamp":"2027-01-03T00:00:00Z","request":"POST https://api.test/x?k=1 HTTP/2","status":201,"request_time":0.5,"client_id":"billing"}',
        '{"ts":1798934400,"method":"get","path":"/v1/health","status":"200","duration_ms":3,"remote_addr":"2001:db8:1:2::9"}',
        "not a log line",
        "{}",
      ].join("\n"),
    );
    expect(parsed.unreadable).toBe(2);
    expect(parsed.entries.map((entry) => [entry.path, entry.client])).toEqual([
      ["/v1/users/7", "app/1"],
      ["/v1/health", "198.51.100.x"],
      ["/x", "billing"],
      ["/v1/health", "2001:db8:1:…"],
    ]);
    expect(parsed.entries[0]).toMatchObject({
      time: Date.UTC(2027, 0, 2, 8),
      latencyMs: 10,
    });
    expect(parsed.entries[2].latencyMs).toBe(500);
    expect(JSON.stringify(parsed)).not.toMatch(/secret|203\.0\.113\.7/);
  });
});

describe("usage analysis", () => {
  const report = analyzeUsage(
    document,
    parseAccessLog(
      [
        combined(1, "GET /v1/users/1", 200, "web", "0.100"),
        combined(20, "GET /v1/users/2", 404, "web", "0.300"),
        combined(20, "GET /users/3", 500, "ios", "0.200"),
        combined(2, "DELETE /v1/users/1"),
        combined(20, "GET /v1/admin/42/export"),
        combined(20, "GET /v1/admin/43/export"),
        combined(20, "GET /wp-login.php", 404),
        combined(20, "OPTIONS /v1/nothing", 204),
      ].join("\n"),
    ).entries,
  );
  const byId = Object.fromEntries(
    report.operations.map((item) => [item.id, item]),
  );

  it("counts per operation, with or without the base path", () => {
    expect(byId["GET /users/{id}"]).toMatchObject({
      count: 3,
      clientErrors: 1,
      serverErrors: 1,
      p50: 200,
      p95: 300,
      trend: 100,
    });
    expect(byId["GET /users/{id}"].clients[0]).toMatchObject({
      client: "web",
      count: 2,
    });
    expect(report.shadow).toEqual([
      { route: "GET /v1/admin/{id}/export", count: 2 },
    ]);
    expect(report.noise).toBe(1);
  });

  it("says whether removal would break a caller", () => {
    expect(readiness(byId["GET /users/{id}"], report)).toBe("in-use");
    expect(readiness(byId["DELETE /users/{id}"], report)).toBe("quiet");
    expect(readiness(byId["GET /health"], report)).toBe("unused");
    expect(byId["DELETE /users/{id}"].deprecated).toBe(true);
  });
});

describe("sunset planning", () => {
  const input = {
    method: "GET",
    path: "/users/{id}",
    deprecation: "2027-02-01",
    sunset: "2027-06-01",
    successor: "/v2/users/{id}".replace(/[{}]/g, ""),
    docs: "https://docs.test/move",
  };

  it("writes the RFC 9745 and RFC 8594 headers", () => {
    expect(sunsetHeaders(input)).toEqual([
      "Deprecation: @1801440000",
      "Sunset: Tue, 01 Jun 2027 00:00:00 GMT",
      'Link: <https://docs.test/move>; rel="deprecation"; type="text/html", </v2/users/id>; rel="successor-version"',
    ]);
    expect(brownouts(input).map((window) => window.date)).toEqual([
      "2027-05-02",
      "2027-05-18",
      "2027-05-25",
    ]);
    for (const bad of [
      { sunset: "2027-01-01" },
      { sunset: "2027-02-30" },
      { docs: "https://a.test/>\r\nX: 1" },
      { successor: "javascript:alert(1)" },
    ])
      expect(() => sunsetHeaders({ ...input, ...bad })).toThrow();
  });

  it("patches the document through an overlay, replacing an earlier note", () => {
    let text = JSON.stringify(document);
    for (const sunset of ["2027-06-01", "2027-07-01"]) {
      const source = readTransformSource(text);
      const overlay = sunsetOverlay(source.document, { ...input, sunset });
      text = serializeTransformation(
        applyOverlay(source, parseOverlay(serializeOverlay(overlay, "json"))),
        source.format,
      );
    }
    const operation = JSON.parse(text).paths["/users/{id}"].get;
    expect(operation).toMatchObject({
      deprecated: true,
      "x-sunset": "2027-07-01",
    });
    expect(operation.description).toBe(
      "Reads a user.\n\nDeprecated on 2027-02-01; it will be removed on 2027-07-01. Use /v2/users/id instead.",
    );
    expect(() => sunsetOverlay(document, { ...input, path: "/nope" })).toThrow(
      "reference",
    );
  });

  it("keeps client names from acting as markup or formulas", () => {
    const usage = {
      id: "GET /users/{id}",
      clients: [{ client: '=cmd|"x"', count: 1, lastSeen: 0 }],
    } as Parameters<typeof clientsCsv>[0];
    expect(clientsCsv(usage).split("\r\n")[1]).toBe(
      `"'=cmd|""x""",1,1970-01-01T00:00:00.000Z`,
    );
    expect(sunsetNotice(input, usage)).toContain('| =cmd\\|"x" | 1 |');
  });
});
