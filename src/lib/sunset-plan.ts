import { resolve } from "./mcp-tools";
import type { OperationUsage } from "./usage-analysis";

export type SunsetInput = {
  method: string;
  path: string;
  /** YYYY-MM-DD */
  deprecation: string;
  sunset: string;
  successor: string;
  docs: string;
};

export type SunsetErrorCode = "date" | "order" | "link" | "reference";

export class SunsetError extends Error {
  constructor(public code: SunsetErrorCode) {
    super(code);
  }
}

const DAY = 86_400_000;

function readDate(value: string) {
  const time = Date.parse(`${value}T00:00:00Z`);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    Number.isNaN(time) ||
    !new Date(time).toISOString().startsWith(value)
  )
    throw new SunsetError("date");
  return time;
}

function readLink(value: string) {
  const link = value.trim();
  // It is written inside <…> of a header, which these would break out of.
  if (link && (!/^(https?:\/\/|\/)/i.test(link) || /[\s<>"\\]/.test(link)))
    throw new SunsetError("link");
  // Header values are ASCII; existing %XX escapes are left as they are.
  return link.replace(/[^\x21-\x7e]+/gu, (text) =>
    encodeURIComponent(text.toWellFormed()),
  );
}

/** RFC 9745 Deprecation, RFC 8594 Sunset and the matching Link relations. */
export function sunsetHeaders(input: SunsetInput) {
  const deprecation = readDate(input.deprecation);
  const sunset = readDate(input.sunset);
  if (sunset < deprecation) throw new SunsetError("order");
  const docs = readLink(input.docs);
  const successor = readLink(input.successor);
  const links = [
    docs && `<${docs}>; rel="deprecation"; type="text/html"`,
    successor && `<${successor}>; rel="successor-version"`,
  ].filter(Boolean);
  return [
    `Deprecation: @${deprecation / 1000}`,
    `Sunset: ${new Date(sunset).toUTCString()}`,
    ...(links.length ? [`Link: ${links.join(", ")}`] : []),
  ];
}

/** Short planned outages that surface forgotten callers before removal. */
export function brownouts(input: SunsetInput) {
  const sunset = readDate(input.sunset);
  const deprecation = readDate(input.deprecation);
  return [
    { days: 30, hours: 1 },
    { days: 14, hours: 4 },
    { days: 7, hours: 24 },
  ]
    .map(({ days, hours }) => ({ time: sunset - days * DAY, hours }))
    .filter(({ time }) => time > deprecation)
    .map(({ time, hours }) => ({
      date: new Date(time).toISOString().slice(0, 10),
      hours,
    }));
}

const NOTE =
  /\n*Deprecated on \d{4}-\d{2}-\d{2}; it will be removed on [^\n]*$/;

/** An OpenAPI Overlay that records the plan on the operation. */
export function sunsetOverlay(document: unknown, input: SunsetInput) {
  sunsetHeaders(input);
  const root = (document ?? {}) as Record<string, unknown>;
  const paths = (root.paths ?? {}) as Record<string, unknown>;
  const item = paths[input.path] as Record<string, unknown> | undefined;
  const method = input.method.toLowerCase();
  // A referenced path item lives elsewhere, where the target cannot reach.
  if (!item || typeof item[method] !== "object")
    throw new SunsetError("reference");
  const current = String(resolve(root, item[method]).description ?? "").replace(
    NOTE,
    "",
  );
  const successor = input.successor.trim();
  const note = `Deprecated on ${input.deprecation}; it will be removed on ${input.sunset}.${successor ? ` Use ${successor} instead.` : ""}`;
  const quoted = input.path.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
  return {
    overlay: "1.0.0",
    info: {
      title: `Deprecate ${input.method} ${input.path}`,
      version: "1.0.0",
    },
    actions: [
      {
        target: `$.paths['${quoted}'].${method}`,
        update: {
          deprecated: true,
          "x-deprecation-date": input.deprecation,
          "x-sunset": input.sunset,
          description: current ? `${current}\n\n${note}` : note,
        },
      },
    ],
  };
}

const cell = (value: string) =>
  value.replace(/[\\|`*_<>[\]]/g, "\\$&").replace(/[\r\n]+/g, " ");

export function sunsetNotice(input: SunsetInput, usage?: OperationUsage) {
  const day = (time: number) => new Date(time).toISOString().slice(0, 10);
  const windows = brownouts(input);
  return [
    `# Deprecation of \`${input.method} ${input.path}\``,
    "",
    `This operation is deprecated as of ${input.deprecation} and will be removed on **${input.sunset}**.`,
    ...(input.successor.trim()
      ? ["", `Replacement: ${input.successor.trim()}`]
      : []),
    ...(input.docs.trim() ? ["", `Details: ${input.docs.trim()}`] : []),
    "",
    "## Response headers",
    "",
    "```http",
    ...sunsetHeaders(input),
    "```",
    ...(windows.length
      ? [
          "",
          "## Planned brownouts",
          "",
          ...windows.map((window) => `- ${window.date} for ${window.hours} h`),
        ]
      : []),
    ...(usage?.clients.length
      ? [
          "",
          "## Clients seen calling it",
          "",
          "| Client | Requests | Last seen |",
          "| --- | ---: | --- |",
          ...usage.clients
            .slice(0, 100)
            .map(
              (item) =>
                `| ${cell(item.client)} | ${item.count} | ${day(item.lastSeen)} |`,
            ),
        ]
      : []),
    "",
  ].join("\n");
}

/** Spreadsheets run cells starting with these as formulas. */
export function clientsCsv(usage: OperationUsage) {
  const safe = (value: string) =>
    `"${(/^[=+\-@\t\r]/.test(value) ? `'${value}` : value).replace(/"/g, '""')}"`;
  return [
    "client,requests,last_seen",
    ...usage.clients.map(
      (item) =>
        `${safe(item.client)},${item.count},${new Date(item.lastSeen).toISOString()}`,
    ),
  ].join("\r\n");
}
