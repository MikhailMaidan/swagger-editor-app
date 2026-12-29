import { describe, expect, it } from "vitest";
import { DEFAULT_OPENAPI_SCHEMA } from "./openapi";
import { createReplay, readReplayScript } from "./cassette-engine";
import {
  cassetteDemo,
  cassetteFromHar,
  cassetteFromEditor,
  exampleProbe,
  readCassette,
  recordScript,
} from "./cassette-files";

const options = { personal: true, prefix: "/api", origin: "" };
const entry = (
  text: string,
  url = "https://service.test/api/users/73?token=hidden",
) => ({
  request: {
    url,
    method: "GET",
    headers: [{ name: "X-API-Key", value: "hidden" }],
    postData: { text: "hidden" },
  },
  response: { status: 200, content: { text }, cookies: [{ value: "hidden" }] },
  time: 34000,
});
const har = (...entries: unknown[]) => JSON.stringify({ log: { entries } });

describe("recording imports", () => {
  it("drops request data, caps delays and masks nested response fields", () => {
    const data = har(
      null,
      entry('{"account":{"token":"hidden","email":"sam@example.org"}}'),
      entry("<html>"),
      entry("1e999"),
    );
    const result = cassetteFromHar(data, options);
    expect(result).toMatchObject({ skipped: 3, masked: 2 });
    expect(result.project.steps[0]).toMatchObject({
      path: "/users/73",
      query: null,
      requestBody: null,
      delayMs: 30000,
    });
    expect(JSON.stringify(result)).not.toMatch(
      /service\.test|hidden|sam@example/,
    );
    const unmasked = cassetteFromHar(data, { ...options, personal: false });
    expect(unmasked.project.steps[0].response).toContain("sam@example.org");
    expect(unmasked.project.steps[0].response).not.toContain("hidden");
  });

  it("requires an origin for mixed captures and decodes only matched template responses in file order", () => {
    const text = Buffer.from('{"label":"☕"}').toString("base64");
    const data = har(
      entry("null", "https://other.test/api/users/6"),
      entry("123", "https://service.test/api/unknown"),
      {
        ...entry(text),
        response: { status: 200, content: { text, encoding: "base64" } },
      },
      { ...entry(""), response: { status: 204 } },
      entry("null", "https://service.test/apix/users/7"),
    );
    expect(() => cassetteFromHar(data, options)).toThrow("origin");
    const result = cassetteFromHar(data, {
      ...options,
      origin: "https://service.test",
      schema: DEFAULT_OPENAPI_SCHEMA,
    });
    expect(result.skipped).toBe(3);
    expect(
      result.project.steps.map((s) => [s.path, s.status, s.response]),
    ).toEqual([
      ["/users/{id}", 200, '{"label":"☕"}'],
      ["/users/{id}", 204, ""],
    ]);
  });

  it("imports editor responses and fails explicitly when nothing can be played", () => {
    const result = cassetteFromEditor(DEFAULT_OPENAPI_SCHEMA, false);
    expect(result.project.steps[0]).toMatchObject({
      method: "GET",
      path: "/users/{id}",
      status: 200,
    });
    expect(JSON.parse(result.project.steps[0].response)).toHaveProperty("id");
    expect(() => cassetteFromEditor("openapi: [", false)).toThrow("source");
    expect(() => cassetteFromHar(har(entry("bad")), options)).toThrow("empty");
    expect(() =>
      cassetteFromHar(har(entry("null")), { ...options, prefix: "bad" }),
    ).toThrow("prefix");
  });

  it("preserves empty and quoted OpenAPI strings separately from generated and absent bodies", () => {
    const schema = `openapi: 3.0.3
info: { title: Strings, version: "1" }
paths:
  /label:
    get:
      responses:
        "200":
          description: Empty string
          content:
            application/json:
              schema: { type: string }
              example: ""
        "201":
          description: Literal quotes
          content:
            application/json:
              schema: { type: string, example: '"hello"' }
        "202":
          description: Generated
          content:
            application/json:
              schema: { type: string }
        "204":
          description: No content`;
    const { project } = cassetteFromEditor(schema, false);
    expect(project.steps.map((step) => step.response)).toEqual([
      '""',
      JSON.stringify('"hello"'),
      '"string"',
      "",
    ]);
  });

  it("replays a long field list even when percent-encoding the commas would exceed the URL limit", () => {
    const project = cassetteDemo();
    const step = project.steps[4];
    const fields = Array.from({ length: 400 }, (_, i) => "field" + i).join(",");
    step.query = "fields=" + fields + "&tag=ice tea&tag=a%2Bb";
    const player = createReplay(project);
    const probe = exampleProbe(step);
    expect(player.play(probe)).toMatchObject({ passed: true, step: 5 });
  });

  it("keeps large scripts replayable when indentation alone exceeds the UTF-8 size limit", () => {
    const project = cassetteDemo();
    project.repeatLast = true;
    project.steps[3].requestBody = null;
    const probe = {
      method: "POST" as const,
      url: "/orders",
      body: Array(350).fill("界".repeat(14)),
    };
    const probes = Array(140).fill(probe);
    const player = createReplay(project);
    probes.forEach(player.play);
    const { calls } = player.report();
    const script = recordScript(probes.slice(0, 120), calls.slice(0, 120));
    const restored = readReplayScript(script);
    expect(restored).toHaveLength(120);
    expect(restored[119]).toEqual({ ...probe, expect: 201, step: 4 });
    expect(() => recordScript(probes, calls)).toThrow("limit");
  });

  it("round trips a recording without unknown metadata and generates a reusable assertion script", () => {
    const original = cassetteDemo();
    const restored = readCassette(
      JSON.stringify({
        ...original,
        token: "private",
        steps: original.steps.map((s) => ({ ...s, extra: 12 })),
      }),
    );
    expect(restored).toEqual(original);
    const player = createReplay(restored);
    const probes = [
      ...restored.steps.map(exampleProbe),
      { method: "GET" as const, url: "/missing" },
    ];
    probes.forEach(player.play);
    const script = recordScript(probes, player.report().calls);
    expect(script).toBe(JSON.stringify(JSON.parse(script), null, 2));
    expect(script).not.toContain("processing");
    expect(player.report().passed).toBe(false);
    player.reset();
    readReplayScript(script).forEach(player.play);
    expect(player.report().complete).toBe(true);
  });
});
