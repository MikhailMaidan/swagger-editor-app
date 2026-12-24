import { getByteSize } from "./text-encoding";

export const MAX_PRICING_BYTES = 4 * 1024 * 1024;
export const currencies = ["USD", "EUR", "GBP", "RUB"] as const;
export type OperationRule = {
  operation: string;
  meter: number;
  weight: number;
  policy: "success" | "redirects" | "all";
};
export type UsageRecord = {
  id: string;
  account: string;
  month: string;
  operation: string;
  status: number;
  count: number;
};
export type PriceTier = { through: number | null; perThousand: string };
export type MeterRate = {
  included: number;
  mode: "graduated" | "volume";
  tiers: PriceTier[];
};
export type PricePlan = {
  name: string;
  fee: string;
  minimum: string;
  rates: MeterRate[];
};
export type PricingProject = {
  version: 1;
  title: string;
  currency: (typeof currencies)[number];
  meters: string[];
  rules: OperationRule[];
  plans: PricePlan[];
  usage: UsageRecord[];
};
export class PricingError extends Error {
  constructor(
    public code:
      | "source"
      | "limit"
      | "project"
      | "names"
      | "rule"
      | "rate"
      | "tiers"
      | "usage"
      | "conflict"
      | "har"
      | "prefix"
      | "overflow",
    public detail = "",
  ) {
    super(code);
  }
}

const validText = (s: unknown, length = 80): s is string =>
  typeof s === "string" &&
  s.length > 0 &&
  s.length <= length &&
  s === s.trim() &&
  !/[\p{Cc}]/u.test(s);
const integer = (n: number, max: number) =>
  Number.isSafeInteger(n) && n >= 0 && n <= max;
const amount = (s: string) =>
  typeof s === "string" && /^\d{1,7}(\.\d{1,2})?$/.test(s);
const namesValid = (names: string[]) =>
  names.every((s) => validText(s)) &&
  new Set(names.map((s) => s.toLowerCase())).size === names.length;
export function checkUsage(
  row: UsageRecord,
  operations: Set<string>,
  position: number,
) {
  if (
    !row ||
    !validText(row.id, 160) ||
    !validText(row.account) ||
    typeof row.month !== "string" ||
    !/^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(row.month) ||
    !operations.has(row.operation) ||
    !integer(row.status, 599) ||
    row.status < 100 ||
    !integer(row.count, 100_000_000)
  )
    throw new PricingError("usage", String(position));
}

export function checkPricing(project: PricingProject) {
  if (
    !project ||
    project.version !== 1 ||
    !currencies.includes(project.currency) ||
    !Array.isArray(project.rules) ||
    !Array.isArray(project.meters) ||
    !Array.isArray(project.plans) ||
    !Array.isArray(project.usage) ||
    !project.plans.length ||
    !project.meters.length ||
    !project.rules.length
  )
    throw new PricingError("project");
  const { meters, rules, plans, usage } = project;
  if (
    meters.length > 8 ||
    plans.length > 6 ||
    rules.length > 200 ||
    usage.length > 5000
  )
    throw new PricingError("limit");
  if (
    !validText(project.title, 160) ||
    !namesValid(meters) ||
    !namesValid(plans.map((p) => p?.name))
  )
    throw new PricingError("names");
  const operations = new Set<string>();
  for (const rule of rules) {
    if (
      !rule ||
      !validText(rule.operation, 512) ||
      !/^[A-Z]{1,16} \/[^\s?#\\]*$/.test(rule.operation) ||
      operations.has(rule.operation) ||
      !integer(rule.meter, meters.length - 1) ||
      !integer(rule.weight, 100) ||
      !["success", "redirects", "all"].includes(rule.policy)
    )
      throw new PricingError("rule");
    operations.add(rule.operation);
  }
  for (const plan of plans) {
    if (
      !amount(plan.fee) ||
      !amount(plan.minimum) ||
      !Array.isArray(plan.rates) ||
      plan.rates.length !== meters.length
    )
      throw new PricingError("rate", plan.name);
    for (const rate of plan.rates) {
      if (
        !rate ||
        !integer(rate.included, 1e12) ||
        !["graduated", "volume"].includes(rate.mode) ||
        !Array.isArray(rate.tiers) ||
        !rate.tiers.length ||
        rate.tiers.length > 8
      )
        throw new PricingError("rate", plan.name);
      let previous = 0;
      for (const [index, tier] of rate.tiers.entries()) {
        if (!tier || !amount(tier.perThousand))
          throw new PricingError("rate", plan.name);
        if (index === rate.tiers.length - 1) {
          if (tier.through !== null) throw new PricingError("tiers", plan.name);
        } else {
          if (
            tier.through === null ||
            !integer(tier.through, 1e12) ||
            tier.through <= previous
          )
            throw new PricingError("tiers", plan.name);
          previous = tier.through;
        }
      }
    }
  }
  const ids = new Set<string>();
  const groups = new Set<string>();
  for (const [i, row] of usage.entries()) {
    checkUsage(row, operations, i + 1);
    if (ids.has(row.id)) throw new PricingError("conflict", row.id);
    ids.add(row.id);
    groups.add(row.month + " " + row.account);
  }
  if (
    groups.size > 200 ||
    getByteSize(JSON.stringify(project)) > MAX_PRICING_BYTES
  )
    throw new PricingError("limit");
}

export function emptyRate(): MeterRate {
  return {
    included: 0,
    mode: "graduated",
    tiers: [{ through: null, perThousand: "1.00" }],
  };
}

export function newPricingProject(
  title: string,
  operations: string[],
): PricingProject {
  return {
    version: 1,
    title,
    currency: "USD",
    meters: ["Requests"],
    rules: operations.map((operation) => ({
      operation,
      meter: 0,
      policy: "success",
      weight: 1,
    })),
    plans: [
      { name: "Flex", fee: "0", minimum: "0", rates: [emptyRate()] },
      {
        name: "Growth",
        fee: "25",
        minimum: "0",
        rates: [
          {
            included: 30_000,
            mode: "graduated",
            tiers: [{ through: null, perThousand: "0.50" }],
          },
        ],
      },
    ],
    usage: [],
  };
}

export function pricingDemo(): PricingProject {
  const read = "GET /photos/{id}",
    edit = "POST /renders",
    upload = "POST /photos";
  const project = newPricingProject("Studio API", [read, upload, edit]);
  project.meters = ["Delivery", "Rendering"];
  project.rules[1].weight = 5;
  project.rules[2].meter = 1;
  project.plans = [
    {
      name: "Flex",
      fee: "0",
      minimum: "5",
      rates: [
        {
          included: 1000,
          mode: "graduated",
          tiers: [
            { through: 50_000, perThousand: "1.20" },
            { through: null, perThousand: "0.80" },
          ],
        },
        {
          included: 0,
          mode: "graduated",
          tiers: [{ through: null, perThousand: "8.00" }],
        },
      ],
    },
    {
      name: "Growth",
      fee: "49",
      minimum: "0",
      rates: [
        {
          included: 60_000,
          mode: "volume",
          tiers: [
            { through: 100_000, perThousand: "0.60" },
            { through: null, perThousand: "0.45" },
          ],
        },
        {
          included: 3000,
          mode: "graduated",
          tiers: [{ through: null, perThousand: "5.00" }],
        },
      ],
    },
  ];
  for (const [account, month, views, renders] of [
    ["Atlas", "2026-05", 95000, 4000],
    ["Atlas", "2026-06", 180000, 8000],
    ["Cedar", "2026-05", 4000, 200],
    ["Cedar", "2026-06", 9000, 600],
  ] as const) {
    for (const [operation, count, status] of [
      [read, views, 200],
      [read, 150, 404],
      [upload, 500, 201],
      [edit, renders, 202],
    ] as const)
      project.usage.push({
        id: "demo-" + (project.usage.length + 1),
        account,
        month,
        operation,
        count,
        status,
      });
  }
  return project;
}

function cents(amount: string) {
  const [whole, fraction = ""] = amount.split(".");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
}
function safe(n: number) {
  if (!Number.isSafeInteger(n)) throw new PricingError("overflow");
  return n;
}
export function decimal(cents: number) {
  const digits = String(Math.abs(cents)).padStart(3, "0");
  return ((cents < 0 ? "-" : "") +
    digits.slice(0, -2) +
    "." +
    digits.slice(-2)) as `${number}`;
}

// Prices are cents per 1,000 units. Round once per meter after adding the tiers.
function charge(rate: MeterRate, units: number) {
  const included = Math.min(rate.included, units);
  const billable = units - included;
  const slices: { tier: number; quantity: number; rateCents: number }[] = [];
  let numerator = BigInt(0);
  let previous = 0;
  for (const [index, tier] of rate.tiers.entries()) {
    if (previous >= billable) break;
    const end = Math.min(tier.through ?? billable, billable);
    if (rate.mode === "graduated" || end === billable) {
      const quantity = rate.mode === "volume" ? billable : end - previous;
      const rateCents = cents(tier.perThousand);
      slices.push({ tier: index + 1, quantity, rateCents });
      numerator += BigInt(quantity) * BigInt(rateCents);
    }
    previous = end;
  }
  return {
    units,
    included,
    billable,
    slices,
    chargeCents: safe(Number((numerator + BigInt(500)) / BigInt(1000))),
  };
}

export function estimate(plan: PricePlan, units: number[], percent = 100) {
  if (!integer(percent, 500)) throw new PricingError("limit");
  const lines = plan.rates.map((rate, i) =>
    charge(rate, Math.round(safe(units[i] * percent) / 100)),
  );
  const feeCents = cents(plan.fee);
  const subtotal = safe(lines.reduce((n, l) => n + l.chargeCents, feeCents));
  const minimumCents = Math.max(0, cents(plan.minimum) - subtotal);
  return {
    plan: plan.name,
    lines,
    feeCents,
    minimumCents,
    totalCents: subtotal + minimumCents,
  };
}

export function priceUsage(project: PricingProject) {
  checkPricing(project);
  const rules = new Map(project.rules.map((r) => [r.operation, r]));
  const groups = new Map<
    string,
    {
      account: string;
      month: string;
      units: number[];
      requests: number;
      excluded: number;
    }
  >();
  for (const row of project.usage) {
    const key = row.month + " " + row.account;
    const group = groups.get(key) ?? {
      account: row.account,
      month: row.month,
      units: project.meters.map(() => 0),
      requests: 0,
      excluded: 0,
    };
    const rule = rules.get(row.operation)!;
    group.requests += row.count;
    const accepted =
      rule.policy === "all" ||
      (row.status >= 200 &&
        row.status < (rule.policy === "success" ? 300 : 400));
    if (accepted && rule.weight)
      group.units[rule.meter] += row.count * rule.weight;
    else group.excluded += row.count;
    groups.set(key, group);
  }
  const statements = Array.from(groups, ([key, g]) => ({
    key,
    ...g,
    quotes: project.plans.map((p) => estimate(p, g.units)),
  })).sort(
    (a, b) =>
      b.month.localeCompare(a.month) || a.account.localeCompare(b.account),
  );
  const totals = project.plans.map((plan, i) => ({
    plan: plan.name,
    totalCents: safe(
      statements.reduce((sum, s) => sum + s.quotes[i].totalCents, 0),
    ),
  }));
  return { statements, totals };
}
export type PricingReport = ReturnType<typeof priceUsage>;
