import { describe, it, expect } from "vitest";
import { DEFAULT_OPENAPI_SCHEMA } from "./openapi";
import {
  priceUsage,
  estimate,
  pricingDemo,
  newPricingProject,
  decimal,
  type UsageRecord,
  type PricePlan,
} from "./api-pricing";
import {
  mergeUsage,
  readUsage,
  readPricingHar,
  pricingFromEditor,
  readPricingProject,
  pricingCsv,
} from "./pricing-files";

const usage: UsageRecord = {
  id: "one",
  account: "Shop",
  month: "2026-01",
  operation: "GET /items/{id}",
  status: 200,
  count: 1000,
};
const make = () => newPricingProject("Shop", [usage.operation, "POST /orders"]);
const plan: PricePlan = {
  name: "Basic",
  fee: "1.50",
  minimum: "2",
  rates: [
    {
      included: 100,
      mode: "graduated",
      tiers: [
        { through: 1000, perThousand: "2" },
        { through: 3000, perThousand: "1.00" },
        { through: null, perThousand: "0.50" },
      ],
    },
  ],
};
describe("API pricing", () => {
  it("rounds a combined meter once at a half cent and honors included units and minimum spend", () => {
    expect(estimate(plan, [100])).toMatchObject({
      feeCents: 150,
      minimumCents: 50,
      totalCents: 200,
      lines: [{ billable: 0, slices: [] }],
    });
    expect(estimate(plan, [3110])).toMatchObject({
      totalCents: 551,
      lines: [
        {
          chargeCents: 401,
          slices: [{ quantity: 1000 }, { quantity: 2000 }, { quantity: 10 }],
        },
      ],
    });
    const tiny = make().plans[0];
    tiny.rates[0].tiers = [
      { through: 1, perThousand: "4.90" },
      { through: null, perThousand: "4.90" },
    ];
    expect(estimate(tiny, [2]).totalCents).toBe(1);
    expect(estimate(tiny, [1]).totalCents).toBe(0);
  });
  it("uses the inclusive cap in volume mode and scales before the allowance", () => {
    const volume: PricePlan = {
      ...plan,
      rates: [{ ...plan.rates[0], mode: "volume" }],
    };
    expect(estimate(volume, [1100]).totalCents).toBe(350);
    expect(estimate(volume, [1101])).toMatchObject({
      totalCents: 250,
      lines: [{ slices: [{ tier: 2, quantity: 1001 }] }],
    });
    expect(estimate(volume, [550], 200)).toEqual(estimate(volume, [1100]));
    expect(estimate(volume, [550], 0).totalCents).toBe(200);
    expect(() => estimate(volume, [550], 501)).toThrow("limit");
  });
  it("pools weighted units and resets fees and allowances per account and month", () => {
    const project = make();
    project.plans = [plan];
    project.rules[1].weight = 3;
    project.rules[1].policy = "redirects";
    project.usage = [
      usage,
      {
        ...usage,
        id: "two",
        operation: "POST /orders",
        status: 304,
        count: 100,
      },
      { ...usage, id: "three", status: 404 },
      { ...usage, id: "four", month: "2026-02", count: 0 },
      { ...usage, id: "five", account: "Other", count: 100 },
    ];
    const report = priceUsage(project);
    expect(report.statements).toHaveLength(3);
    expect(
      report.statements.find((s) => s.key === "2026-01 Shop"),
    ).toMatchObject({
      requests: 2100,
      excluded: 1000,
      units: [1300],
      quotes: [{ totalCents: 370 }],
    });
    expect(report.totals[0].totalCents).toBe(770);
    project.rules[0].policy = "all";
    project.rules[1].weight = 0;
    expect(
      priceUsage(project).statements.find((s) => s.key === "2026-01 Shop"),
    ).toMatchObject({ excluded: 100, units: [2000] });
  });
  it("reproduces the example across save and restore and compares two meters", () => {
    const project = pricingDemo();
    const report = priceUsage(readPricingProject(JSON.stringify(project)));
    expect(report).toEqual(priceUsage(project));
    expect(report.statements[0]).toMatchObject({
      account: "Atlas",
      month: "2026-06",
      excluded: 150,
      units: [182500, 8000],
      quotes: [{ totalCents: 22920 }, { totalCents: 12913 }],
    });
    expect(report.statements[1].quotes[0].totalCents).toBeLessThan(
      report.statements[1].quotes[1].totalCents,
    );
  });
  it("uses exact integer arithmetic and rejects unsafe totals", () => {
    const p = make();
    p.plans[0].rates[0].tiers[0].perThousand = "9999999.99";
    expect(decimal(estimate(p.plans[0], [1_000_000_501]).totalCents)).toBe(
      "10000004999999.99",
    );
    expect(() => estimate(p.plans[0], [100_000_000_000])).toThrow("overflow");
  });
  it("checks names, rate structure, bounds and uniqueness before calculating", () => {
    const p = make();
    const invalid = [
      { ...p, plans: [plan, plan] },
      { ...p, meters: [] },
      { ...p, plans: [{ ...plan, fee: "1.005" }] },
      {
        ...p,
        plans: [
          {
            ...plan,
            rates: [
              { ...plan.rates[0], tiers: [...plan.rates[0].tiers].reverse() },
            ],
          },
        ],
      },
      { ...p, rules: [{ ...p.rules[0], meter: 10 }] },
      { ...p, rules: [{ ...p.rules[0], weight: 1.5 }] },
      { ...p, usage: [usage, usage] },
      { ...p, version: 2 },
      null,
    ];
    for (const data of invalid)
      expect(() => readPricingProject(JSON.stringify(data))).toThrow();
  });
  it("reads editor operations from OpenAPI and Swagger without keeping the document", () => {
    const project = pricingFromEditor(DEFAULT_OPENAPI_SCHEMA);
    expect(project.rules.map((r) => r.operation)).toEqual([
      "GET /users/{id}",
      "POST /users/{id}",
    ]);
    expect(JSON.stringify(project)).not.toContain("jsonplaceholder");
    const legacy = pricingFromEditor(
      "swagger: '2.0'\ninfo: {title: Demo, version: '1'}\npaths: {/ping: {get: {responses: {}}}}",
    );
    expect(legacy.rules[0].operation).toBe("GET /ping");
    expect(() => pricingFromEditor("bad: [")).toThrow("source");
  });
  it("accepts NDJSON and JSON batches, safely retries imports and rejects conflicts atomically", () => {
    const project = make();
    const raw = JSON.stringify({ ...usage, secret: "omitted" });
    const first = mergeUsage(project, readUsage(`\uFEFF${raw}\r\n${raw}\n`));
    expect(first).toMatchObject({ added: 1, duplicates: 1 });
    expect(first.next.usage).toEqual([usage]);
    expect(mergeUsage(first.next, readUsage(`[${raw}]`)).added).toBe(0);
    expect(() =>
      mergeUsage(first.next, [
        { ...usage, id: "new" },
        { ...usage, count: 90 },
      ]),
    ).toThrow("conflict");
    expect(first.next.usage).toEqual([usage]);
    expect(project.usage).toEqual([]);
  });
  it.each([
    { month: "2026-13" },
    { account: " " },
    { status: 0 },
    { id: null },
    { count: -1 },
    { count: 0.5 },
    { operation: "GET /items/10" },
  ])("rejects invalid rows %j", (patch) => {
    expect(() =>
      mergeUsage(make(), readUsage(JSON.stringify([{ ...usage, ...patch }]))),
    ).toThrow("usage");
  });
  it("filters origins, strips prefixes, skips ambiguous paths and removes capture details", () => {
    const capture = JSON.stringify({
      log: {
        entries: [
          ["https://api.test/api/items/private?q=token", 200],
          ["https://api.test/api/items/other", 0],
          ["https://api.test/api/unknown", 404],
          ["https://other.test/api/items/1", 200],
        ].map(([url, status]) => ({
          request: {
            method: "get",
            url,
            headers: [{ name: "token", value: "hidden" }],
          },
          response: { status },
        })),
      },
    });
    const options = {
      account: "Shop",
      month: "2026-01",
      batch: "a",
      origin: "",
      prefix: "/api",
    };
    const project = make();
    const result = readPricingHar(capture, project, options);
    expect(result.origins).toHaveLength(2);
    expect(result.skipped).toBe(3);
    expect(result.rows).toEqual([{ ...usage, count: 1, id: "har:a:1" }]);
    expect(JSON.stringify(result.rows)).not.toMatch(
      /private|hidden|token|api\.test/,
    );
    project.rules.push({
      ...project.rules[0],
      operation: "GET /items/{other}",
    });
    const ambiguous = readPricingHar(capture, project, options);
    expect(ambiguous.rows).toHaveLength(0);
    expect(ambiguous.ambiguous).toBe(2);
    expect(() =>
      readPricingHar(capture, project, { ...options, prefix: "bad" }),
    ).toThrow("prefix");
  });
  it("exports one row per plan per customer-month and protects spreadsheet cells", () => {
    const project = make();
    project.usage = [{ ...usage, account: '=SUM(1,2)"' }];
    const csv = pricingCsv(project, priceUsage(project));
    expect(csv.split("\r\n")).toHaveLength(3);
    expect(csv).toContain("'=SUM(1,2)");
    expect(csv).toContain('"1.00"');
    expect(csv).toContain('"25.00"');
  });
});
