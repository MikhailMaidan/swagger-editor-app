import type { AccessEntry } from "./access-log";
import { compileGuardPolicy } from "./guard-policy";
import { matchPath } from "./guard-runtime";
import { resolve } from "./mcp-tools";

export const MAX_SHADOW_ROUTES = 200;
const DAY = 86_400_000;

export type ClientUsage = { client: string; count: number; lastSeen: number };

export type OperationUsage = {
  /** "GET /items/{id}" */
  id: string;
  method: string;
  path: string;
  deprecated: boolean;
  sunset: string;
  count: number;
  clientErrors: number;
  serverErrors: number;
  p50?: number;
  p95?: number;
  lastSeen?: number;
  /** Change of the second half of the window against the first, in percent. */
  trend?: number;
  clients: ClientUsage[];
};

export type UsageReport = {
  requests: number;
  from: number;
  to: number;
  days: number;
  operations: OperationUsage[];
  /** Answered routes that the document does not describe. */
  shadow: { route: string; count: number }[];
  /** Undocumented requests answered only with 404: mostly scanners. */
  noise: number;
};

type Json = Record<string, unknown>;
const object = (value: unknown): Json =>
  typeof value === "object" && value !== null ? (value as Json) : {};

export function readOperations(document: unknown) {
  const root = object(document);
  const { policy } = compileGuardPolicy(document);
  const paths = object(root.paths);
  const operations = policy.operations.map((item) => {
    const operation = object(
      resolve(root, paths[item.path])[item.method.toLowerCase()],
    );
    return {
      id: `${item.method} ${item.path}`,
      method: item.method,
      path: item.path,
      deprecated: operation.deprecated === true,
      sunset: String(operation["x-sunset"] ?? ""),
    };
  });
  return { policy, operations };
}

/** Replaces ids so requests to one unknown route are counted together. */
function routeShape(path: string) {
  return path
    .split("/")
    .map((part) =>
      /^\d+$|^[0-9a-f]{8}-[0-9a-f-]{27}$|^(?=.*\d)[0-9a-zA-Z_-]{16,}$/i.test(
        part,
      )
        ? "{id}"
        : part,
    )
    .join("/");
}

function percentile(sorted: number[], share: number) {
  return sorted[Math.max(0, Math.ceil(sorted.length * share) - 1)];
}

export function analyzeUsage(
  document: unknown,
  entries: AccessEntry[],
): UsageReport {
  const { policy, operations } = readOperations(document);
  const stats = new Map(
    operations.map((operation) => [
      operation.id,
      {
        operation,
        times: [] as number[],
        latencies: [] as number[],
        clients: new Map<string, ClientUsage>(),
        clientErrors: 0,
        serverErrors: 0,
      },
    ]),
  );
  const shadow = new Map<string, number>();
  let noise = 0;
  let from = Infinity;
  let to = -Infinity;

  for (const entry of entries) {
    from = Math.min(from, entry.time);
    to = Math.max(to, entry.time);
    // Logs behind a path-stripping gateway lack the server's base path.
    let matches = matchPath(policy, entry.path);
    if (!matches.length && policy.basePath)
      matches = matchPath(policy, policy.basePath + entry.path);
    const match =
      matches.find((item) => item.operation.method === entry.method) ??
      (entry.method === "HEAD"
        ? matches.find((item) => item.operation.method === "GET")
        : undefined);
    if (!match) {
      if (entry.method === "OPTIONS") continue;
      const route = `${entry.method} ${routeShape(entry.path)}`;
      if (entry.status === 404) noise++;
      else if (shadow.has(route) || shadow.size < MAX_SHADOW_ROUTES)
        shadow.set(route, (shadow.get(route) ?? 0) + 1);
      continue;
    }
    const found = stats.get(
      `${match.operation.method} ${match.operation.path}`,
    )!;
    found.times.push(entry.time);
    if (entry.latencyMs !== undefined) found.latencies.push(entry.latencyMs);
    if (entry.status >= 500) found.serverErrors++;
    else if (entry.status >= 400) found.clientErrors++;
    const client = found.clients.get(entry.client);
    if (client) {
      client.count++;
      client.lastSeen = Math.max(client.lastSeen, entry.time);
    } else
      found.clients.set(entry.client, {
        client: entry.client,
        count: 1,
        lastSeen: entry.time,
      });
  }

  const middle = from + (to - from) / 2;
  return {
    requests: entries.length,
    from: entries.length ? from : 0,
    to: entries.length ? to : 0,
    days: entries.length ? Math.max(1, Math.ceil((to - from) / DAY)) : 0,
    operations: [...stats.values()]
      .map(({ operation, times, latencies, clients, ...errors }) => {
        latencies.sort((a, b) => a - b);
        const early = times.filter((time) => time < middle).length;
        return {
          ...operation,
          ...errors,
          count: times.length,
          clients: [...clients.values()].sort((a, b) => b.count - a.count),
          ...(latencies.length
            ? {
                p50: percentile(latencies, 0.5),
                p95: percentile(latencies, 0.95),
              }
            : {}),
          ...(times.length
            ? { lastSeen: times.reduce((a, b) => Math.max(a, b)) }
            : {}),
          // A trend over less than two days would compare times of day.
          ...(early && to - from >= 2 * DAY
            ? {
                trend: Math.round(
                  ((times.length - early - early) / early) * 100,
                ),
              }
            : {}),
        };
      })
      .sort((a, b) => b.count - a.count),
    shadow: [...shadow]
      .map(([route, count]) => ({ route, count }))
      .sort((a, b) => b.count - a.count),
    noise,
  };
}

export type Readiness = "unused" | "quiet" | "in-use";

/** Whether removing the operation would break a caller seen in the logs. */
export function readiness(
  usage: OperationUsage,
  report: UsageReport,
): Readiness {
  if (!usage.count) return "unused";
  return report.to - (usage.lastSeen ?? 0) > 7 * DAY ? "quiet" : "in-use";
}
