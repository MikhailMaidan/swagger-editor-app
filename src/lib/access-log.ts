export const MAX_LOG_BYTES = 20 * 1024 * 1024;
export const MAX_LOG_LINES = 200_000;

export type AccessEntry = {
  /** Milliseconds since the epoch. */
  time: number;
  method: string;
  /** Path only: query strings often carry credentials and are dropped. */
  path: string;
  status: number;
  latencyMs?: number;
  /** A client id or user agent, else a masked address. */
  client: string;
};

export type ParsedLog = {
  entries: AccessEntry[];
  unreadable: number;
  truncated: boolean;
};

// Common and combined log formats. Apache may put the virtual host first, and
// Nginx formats often append fields such as "$http_x_forwarded_for".
const TEXT_LINE =
  /^(?:\S+:\d+ )?(\S+) \S+ \S+ \[([^\]]+)\] "([A-Z]+) (\S+)(?: [^"]*)?" (\d{3}) \S+(?: "(?:[^"\\]|\\.)*" "((?:[^"\\]|\\.)*)")?((?:\s+(?:"(?:[^"\\]|\\.)*"|[^\s"]+(?:"(?:[^"\\]|\\.)*")?))*)\s*$/;
const LOG_DATE =
  /^(\d{2})\/([A-Za-z]{3})\/(\d{4}):(\d{2}):(\d{2}):(\d{2}) ([+-])(\d{2})(\d{2})$/;
const MONTHS = "JanFebMarAprMayJunJulAugSepOctNovDec";

function parseLogDate(text: string) {
  const match = LOG_DATE.exec(text);
  if (!match) return Number.NaN;
  const [, day, name, year, hour, minute, second, sign, zh, zm] = match;
  const month = MONTHS.indexOf(name);
  if (month < 0 || month % 3) return Number.NaN;
  const offset = (Number(zh) * 60 + Number(zm)) * (sign === "-" ? -1 : 1);
  return (
    Date.UTC(+year, month / 3, +day, +hour, +minute, +second) - offset * 60_000
  );
}

/** Hides the host part of an address: logs are often shared. */
export function maskAddress(address: string) {
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(address))
    return address.replace(/\.\d+$/, ".x");
  return address.includes(":")
    ? `${address.split(":").slice(0, 3).join(":")}:…`
    : address;
}

function cleanPath(target: string) {
  const path = target
    .replace(/^[a-z][a-z0-9+.-]*:\/\/[^/?#]*/i, "")
    .split(/[?#]/)[0];
  return path.startsWith("/") ? path.slice(0, 2_000) : null;
}

type Json = Record<string, unknown>;
const pick = (record: Json, names: string[]) => {
  for (const name of names) {
    const value = record[name];
    // Servers write "-" for a variable that has no value.
    if (
      typeof value === "number" ||
      (typeof value === "string" && value && value !== "-")
    )
      return value;
  }
  return undefined;
};

function readTime(value: string | number | undefined) {
  // Nginx JSON formats often quote epoch times, such as "$msec".
  const epoch =
    typeof value === "string" && /^\d{9,}(\.\d+)?$/.test(value)
      ? Number(value)
      : value;
  // Seconds until the year 5000, milliseconds beyond that.
  if (typeof epoch === "number") return epoch < 1e11 ? epoch * 1000 : epoch;
  const parsed = Date.parse(String(epoch));
  return Number.isNaN(parsed) ? parseLogDate(String(epoch)) : parsed;
}

function readJsonLine(line: string): AccessEntry | null {
  let record: Json;
  try {
    const value: unknown = JSON.parse(line);
    if (typeof value !== "object" || value === null) return null;
    record = value as Json;
  } catch {
    return null;
  }
  const request = /^([A-Z]+) (\S+)/.exec(String(record.request ?? ""));
  const rawTime = pick(record, [
    "time",
    "timestamp",
    "@timestamp",
    "ts",
    "time_iso8601",
    "time_local",
    "msec",
  ]);
  const time = readTime(rawTime);
  const method = String(
    pick(record, ["method", "request_method"]) ?? request?.[1] ?? "",
  ).toUpperCase();
  const path = cleanPath(
    String(
      pick(record, ["path", "uri", "url", "request_uri"]) ?? request?.[2] ?? "",
    ),
  );
  const status = Number(pick(record, ["status", "status_code", "statusCode"]));
  if (!Number.isFinite(time) || !method || !path || !(status >= 100))
    return null;

  const millis = pick(record, [
    "latency_ms",
    "duration_ms",
    "response_time_ms",
  ]);
  const seconds = pick(record, ["request_time"]);
  const latency =
    millis !== undefined
      ? Number(millis)
      : seconds !== undefined
        ? Number(seconds) * 1000
        : Number.NaN;
  const named = pick(record, [
    "client_id",
    "consumer",
    "api_client",
    "user_agent",
    "http_user_agent",
  ]);
  const address = String(
    pick(record, ["ip", "remote_addr", "client_ip"]) ?? "",
  );
  return {
    time,
    method,
    path,
    status,
    ...(latency >= 0 ? { latencyMs: latency } : {}),
    client: String(named ?? (maskAddress(address) || "unknown")).slice(0, 120),
  };
}

function readTextLine(line: string): AccessEntry | null {
  const match = TEXT_LINE.exec(line);
  if (!match) return null;
  const [, address, date, method, target, status, agent, extra] = match;
  // $request_time comes first, or else is the last number with a fraction.
  const fields = extra.trim().split(/\s+/);
  const last = fields[fields.length - 1];
  const seconds = /^\d+(?:\.\d+)?$/.test(fields[0])
    ? fields[0]
    : /^\d+\.\d+$/.test(last)
      ? last
      : undefined;
  const time = parseLogDate(date);
  const path = cleanPath(target);
  if (!Number.isFinite(time) || !path) return null;
  return {
    time,
    method,
    path,
    status: Number(status),
    ...(seconds === undefined ? {} : { latencyMs: Number(seconds) * 1000 }),
    client: (agent && agent !== "-" ? agent : maskAddress(address)).slice(
      0,
      120,
    ),
  };
}

/** Reads Nginx or Apache access logs and JSON lines, mixed if need be. */
export function parseAccessLog(source: string): ParsedLog {
  const lines = source.replace(/^﻿/, "").split(/\r?\n/);
  const entries: AccessEntry[] = [];
  let unreadable = 0;
  let read = 0;
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    if (read === MAX_LOG_LINES) return { entries, unreadable, truncated: true };
    read++;
    const entry =
      line.length > 16_000
        ? null
        : line.startsWith("{")
          ? readJsonLine(line)
          : readTextLine(line);
    if (entry) entries.push(entry);
    else unreadable++;
  }
  return { entries, unreadable, truncated: false };
}
