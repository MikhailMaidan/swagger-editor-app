import { readTransformSource } from "./api-transform";
import { extractEndpoints } from "./openapi";
import {
  analyzeHarCapture,
  parseHarCapture,
  validHarPrefix,
} from "./har-inspector";
import { exportDqCsv } from "./data-query-import";
import { getByteSize } from "./text-encoding";
import {
  checkPricing,
  checkUsage,
  decimal,
  MAX_PRICING_BYTES,
  newPricingProject,
  PricingError,
  type PricingProject,
  type PricingReport,
  type UsageRecord,
} from "./api-pricing";

export function pricingFromEditor(text: string) {
  try {
    const source = readTransformSource(text, { readOnly: true });
    const ops = extractEndpoints(
      source.document as Record<string, unknown>,
    ).map((e) => e.method + " " + e.path);
    if (!ops.length) throw new PricingError("source");
    const project = newPricingProject(
      source.title.trim().slice(0, 160).trim() || "API",
      ops,
    );
    checkPricing(project);
    return project;
  } catch (error) {
    if (error instanceof PricingError) throw error;
    throw new PricingError("source");
  }
}

function recordFields(row: UsageRecord): UsageRecord {
  const { id, account, month, operation, status, count } = row;
  return { id, account, month, operation, status, count };
}

export function readPricingProject(text: string): PricingProject {
  if (getByteSize(text) > MAX_PRICING_BYTES) throw new PricingError("limit");
  try {
    const data: PricingProject = JSON.parse(text.replace(/^\uFEFF/, ""));
    checkPricing(data);
    return {
      version: 1,
      title: data.title,
      currency: data.currency,
      meters: data.meters,
      rules: data.rules.map(({ operation, meter, weight, policy }) => ({
        operation,
        meter,
        weight,
        policy,
      })),
      plans: data.plans.map(({ name, fee, minimum, rates }) => ({
        name,
        fee,
        minimum,
        rates: rates.map(({ included, mode, tiers }) => ({
          included,
          mode,
          tiers: tiers.map(({ through, perThousand }) => ({
            through,
            perThousand,
          })),
        })),
      })),
      usage: data.usage.map(recordFields),
    };
  } catch (error) {
    if (error instanceof PricingError) throw error;
    throw new PricingError("project");
  }
}

export function readUsage(text: string): UsageRecord[] {
  if (getByteSize(text) > MAX_PRICING_BYTES) throw new PricingError("limit");
  const input = text.trim();
  if (!input) throw new PricingError("usage");
  try {
    const rows = input.startsWith("[")
      ? JSON.parse(input)
      : input
          .split(/\r\n?|\n/)
          .filter((s) => s.trim())
          .map((line) => JSON.parse(line));
    if (!Array.isArray(rows) || !rows.length) throw new PricingError("usage");
    if (rows.length > 5000) throw new PricingError("limit");
    return rows;
  } catch (error) {
    if (error instanceof PricingError) throw error;
    throw new PricingError("usage");
  }
}

export function mergeUsage(project: PricingProject, incoming: UsageRecord[]) {
  const operations = new Set(project.rules.map((r) => r.operation));
  const seen = new Map(project.usage.map((r) => [r.id, recordFields(r)]));
  const usage = project.usage.slice();
  for (const [i, raw] of incoming.entries()) {
    checkUsage(raw, operations, i + 1);
    const row = recordFields(raw);
    const existing = seen.get(row.id);
    if (existing) {
      if (JSON.stringify(existing) !== JSON.stringify(row))
        throw new PricingError("conflict", row.id);
      continue;
    }
    seen.set(row.id, row);
    usage.push(row);
  }
  const next = { ...project, usage };
  checkPricing(next);
  const added = usage.length - project.usage.length;
  return { next, added, duplicates: incoming.length - added };
}

export function readPricingHar(
  text: string,
  project: PricingProject,
  options: {
    account: string;
    month: string;
    batch: string;
    prefix: string;
    origin: string;
  },
) {
  if (!validHarPrefix(options.prefix)) throw new PricingError("prefix");
  const result = parseHarCapture(text);
  if (!result.ok || !/^[a-zA-Z0-9._-]{1,64}$/.test(options.batch))
    throw new PricingError("har");
  const origins = Array.from(
    new Set(result.capture.requests.map((r) => r.origin)),
  );
  const origin = origins.includes(options.origin) ? options.origin : origins[0];
  const endpoints = project.rules.map((r) => {
    const [method, path] = r.operation.split(" ");
    return { method, path, responses: [] };
  });
  const analysis = analyzeHarCapture(result.capture, endpoints, {
    origin,
    pathPrefix: options.prefix,
  });
  const rows: UsageRecord[] = [];
  for (const { endpoint, request } of analysis.matches) {
    if (endpoint && request.status !== 0)
      rows.push({
        id: `har:${options.batch}:${request.index}`,
        account: options.account,
        month: options.month,
        operation: endpoint,
        status: request.status,
        count: 1,
      });
  }
  return {
    rows,
    origin,
    origins,
    skipped: result.capture.total - rows.length,
    ambiguous: analysis.summary.ambiguous,
  };
}

export function pricingCsv(project: PricingProject, report: PricingReport) {
  return exportDqCsv(
    report.statements.flatMap((statement) =>
      statement.quotes.map((quote) => ({
        month: statement.month,
        account: statement.account,
        plan: quote.plan,
        currency: project.currency,
        requests: statement.requests,
        excluded: statement.excluded,
        fee: decimal(quote.feeCents),
        ...Object.fromEntries(
          quote.lines.flatMap((line, index) => {
            const name = project.meters[index];
            return [
              [name + " units", line.units],
              [name + " included", line.included],
              [name + " charge", decimal(line.chargeCents)],
            ];
          }),
        ),
        minimumAdjustment: decimal(quote.minimumCents),
        total: decimal(quote.totalCents),
      })),
    ),
  );
}
