// Shared by the in-app dry run and the exported MCP server
// (scripts/build-mcp-runtime.mjs compiles this file into it), so it must
// stay free of imports and of anything only a browser or only Node has.

export type McpSchema = Record<string, unknown>;

export type McpAuth = {
  id: string;
  kind: "bearer" | "basic" | "apiKey";
  in?: "header" | "query" | "cookie";
  name?: string;
};

export type McpParameter = {
  /** Property name in the tool's input schema. */
  arg: string;
  /** Name sent to the API. */
  name: string;
  in: "path" | "query" | "header" | "cookie";
  style: string;
  explode: boolean;
  /** A `content` parameter: the value is sent as JSON text. */
  json?: boolean;
};

export type McpTool = {
  name: string;
  title: string;
  description: string;
  method: string;
  path: string;
  inputSchema: McpSchema;
  readOnly: boolean;
  destructive: boolean;
  idempotent: boolean;
  parameters: McpParameter[];
  bodyType?: string;
  /** Alternatives; all schemes of one alternative apply together. */
  security: McpAuth[][];
};

export type McpCatalog = {
  title: string;
  version: string;
  baseUrl: string;
  tools: McpTool[];
};

export type McpEnv = Record<string, string | undefined>;

export type McpRequest = {
  method: string;
  url: string;
  headers: Record<string, string>;
  body?: string;
};

export const MCP_PROTOCOL_VERSIONS = ["2025-06-18", "2025-03-26", "2024-11-05"];
export const MCP_MAX_RESPONSE_CHARS = 100_000;
const TIMEOUT_MS = 30_000;
const MAX_ERRORS = 10;
const MAX_DEPTH = 40;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const own = (value: object, key: string) =>
  Object.prototype.hasOwnProperty.call(value, key);

function typeOf(value: unknown) {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  if (typeof value === "number")
    return Number.isInteger(value) ? "integer" : "number";
  return typeof value;
}

/**
 * Checks arguments against the parts of JSON Schema a model can act on.
 * Keywords it does not know are left to the API.
 */
export function validateArguments(schema: McpSchema, value: unknown) {
  const defs = isObject(schema.$defs) ? schema.$defs : {};
  const errors: string[] = [];
  let steps = 0;

  function check(rule: unknown, data: unknown, at: string, depth: number) {
    if (errors.length >= MAX_ERRORS || depth > MAX_DEPTH || ++steps > 20_000)
      return;
    if (!isObject(rule)) return;
    const fail = (message: string) =>
      errors.push(`${at || "input"} ${message}`);

    if (typeof rule.$ref === "string") {
      const key = rule.$ref.slice("#/$defs/".length);
      if (own(defs, key)) check(defs[key], data, at, depth + 1);
      return;
    }
    const types = ([] as unknown[])
      .concat(rule.type ?? [])
      .filter((type): type is string => typeof type === "string");
    const actual = typeOf(data);
    if (
      types.length &&
      !types.includes(actual) &&
      !(actual === "integer" && types.includes("number"))
    ) {
      fail(`must be ${types.join(" or ")}, not ${actual}`);
      return;
    }
    if (
      Array.isArray(rule.enum) &&
      !rule.enum.some((item) => JSON.stringify(item) === JSON.stringify(data))
    )
      fail(`must be one of ${JSON.stringify(rule.enum).slice(0, 200)}`);
    if (Array.isArray(rule.allOf))
      for (const part of rule.allOf) check(part, data, at, depth + 1);

    if (typeof data === "number") {
      if (typeof rule.minimum === "number" && data < rule.minimum)
        fail(`must be at least ${rule.minimum}`);
      if (typeof rule.maximum === "number" && data > rule.maximum)
        fail(`must be at most ${rule.maximum}`);
    }
    if (typeof data === "string") {
      const length = Array.from(data).length;
      if (typeof rule.minLength === "number" && length < rule.minLength)
        fail(`must have at least ${rule.minLength} characters`);
      if (typeof rule.maxLength === "number" && length > rule.maxLength)
        fail(`must have at most ${rule.maxLength} characters`);
    }
    if (Array.isArray(data) && rule.items !== undefined)
      data.forEach((item, index) =>
        check(rule.items, item, `${at}[${index}]`, depth + 1),
      );
    if (isObject(data)) {
      const properties = isObject(rule.properties) ? rule.properties : {};
      if (Array.isArray(rule.required))
        for (const key of rule.required)
          if (typeof key === "string" && !own(data, key))
            errors.push(`${at ? `${at}.` : ""}${key} is required`);
      for (const [key, item] of Object.entries(data)) {
        if (own(properties, key))
          check(properties[key], item, at ? `${at}.${key}` : key, depth + 1);
        else if (rule.additionalProperties === false)
          fail(`has no property ${JSON.stringify(key)}`);
      }
    }
  }

  check(schema, value, "", 0);
  return errors.slice(0, MAX_ERRORS);
}

const scalar = (value: unknown) =>
  value === null
    ? ""
    : typeof value === "object"
      ? JSON.stringify(value)
      : String(value);

const encode = (value: string) =>
  encodeURIComponent(value.toWellFormed ? value.toWellFormed() : value);

/** Name and value pairs of one parameter, not yet percent-encoded. */
function serialize(
  parameter: McpParameter,
  value: unknown,
): [string, string][] {
  const { name, style, explode } = parameter;
  if (parameter.json) return [[name, JSON.stringify(value)]];
  if (Array.isArray(value)) {
    const items = value.map(scalar);
    if (!items.length) return [];
    if (explode && (style === "form" || parameter.in === "query"))
      return items.map((item) => [name, item]);
    const separator =
      style === "spaceDelimited" ? " " : style === "pipeDelimited" ? "|" : ",";
    return [[name, items.join(separator)]];
  }
  if (isObject(value)) {
    const entries = Object.entries(value).map(
      ([key, item]) => [key, scalar(item)] as [string, string],
    );
    if (!entries.length) return [];
    if (style === "deepObject")
      return entries.map(([key, item]) => [`${name}[${key}]`, item]);
    if (explode && style === "form") return entries;
    return [
      [name, entries.map((pair) => pair.join(explode ? "=" : ",")).join(",")],
    ];
  }
  return [[name, scalar(value)]];
}

function pathValue(parameter: McpParameter, value: unknown) {
  const items = Array.isArray(value)
    ? value.map((item) => encode(scalar(item)))
    : isObject(value)
      ? Object.entries(value).map(
          ([key, item]) =>
            encode(key) +
            (parameter.explode ? "=" : ",") +
            encode(scalar(item)),
        )
      : [encode(scalar(value))];
  if (parameter.style === "label")
    return `.${items.join(parameter.explode ? "." : ",")}`;
  if (parameter.style === "matrix") {
    const prefix = `;${encode(parameter.name)}=`;
    if (!parameter.explode) return prefix + items.join(",");
    return isObject(value)
      ? `;${items.join(";")}`
      : items.map((item) => prefix + item).join("");
  }
  return items.join(",");
}

export function envKey(id: string, suffix: string) {
  return `MCP_AUTH_${id.toUpperCase().replace(/[^A-Z0-9]+/g, "_")}_${suffix}`;
}

export function authEnvNames(auth: McpAuth) {
  return auth.kind === "basic"
    ? [envKey(auth.id, "USERNAME"), envKey(auth.id, "PASSWORD")]
    : [envKey(auth.id, auth.kind === "apiKey" ? "KEY" : "TOKEN")];
}

function toBase64(value: string) {
  let binary = "";
  for (const byte of new TextEncoder().encode(value))
    binary += String.fromCharCode(byte);
  return btoa(binary);
}

/** Builds the HTTP request a tool call makes. Arguments must be validated. */
export function buildHttpRequest(
  tool: McpTool,
  args: Record<string, unknown>,
  baseUrl: string,
  env: McpEnv,
): McpRequest {
  let path = tool.path;
  const query: string[] = [];
  const headers: Record<string, string> = {
    Accept: "application/json, */*;q=0.5",
  };
  const cookies: string[] = [];

  function setHeader(name: string, value: string) {
    if (/[\r\n\0]/.test(value))
      throw new Error(`Header ${name} may not contain line breaks.`);
    headers[name] = value;
  }

  for (const parameter of tool.parameters) {
    if (!own(args, parameter.arg)) continue;
    const value = args[parameter.arg];
    if (value === undefined || (value === null && parameter.in !== "path"))
      continue;
    if (parameter.in === "path") {
      const text = parameter.json
        ? encode(JSON.stringify(value))
        : pathValue(parameter, value);
      // "." and ".." would be resolved away and reach another endpoint.
      if (text === "" || text === "." || text === "..")
        throw new Error(`${parameter.arg} is not a usable path value.`);
      path = path.split(`{${parameter.name}}`).join(text);
      continue;
    }
    for (const [name, item] of serialize(parameter, value)) {
      if (parameter.in === "query")
        query.push(`${encode(name)}=${encode(item)}`);
      else if (parameter.in === "header") setHeader(name, item);
      else cookies.push(`${name}=${encode(item)}`);
    }
  }
  if (/[{}]/.test(path)) throw new Error("A path parameter is missing.");

  // The first alternative whose credentials are all set.
  const credentials = tool.security.find((alternative) =>
    alternative.every((auth) =>
      authEnvNames(auth).every((key) => env[key] !== undefined),
    ),
  );
  for (const auth of credentials ?? []) {
    const [first, second] = authEnvNames(auth).map((key) => env[key] ?? "");
    if (auth.kind === "bearer") setHeader("Authorization", `Bearer ${first}`);
    else if (auth.kind === "basic")
      setHeader("Authorization", `Basic ${toBase64(`${first}:${second}`)}`);
    else if (auth.in === "query")
      query.push(`${encode(auth.name ?? "")}=${encode(first)}`);
    else if (auth.in === "cookie")
      cookies.push(`${auth.name}=${encode(first)}`);
    else setHeader(auth.name ?? "", first);
  }
  if (cookies.length) setHeader("Cookie", cookies.join("; "));

  const base = new URL(baseUrl);
  if (base.protocol !== "http:" && base.protocol !== "https:")
    throw new Error("The base URL must use HTTP or HTTPS.");
  let url = baseUrl.replace(/\/+$/, "") + path;
  if (query.length) url += (url.includes("?") ? "&" : "?") + query.join("&");

  let body: string | undefined;
  if (tool.bodyType && own(args, "body")) {
    setHeader("Content-Type", tool.bodyType);
    if (tool.bodyType.includes("x-www-form-urlencoded")) {
      const form = new URLSearchParams();
      const fields = isObject(args.body) ? args.body : {};
      for (const [key, value] of Object.entries(fields))
        for (const item of Array.isArray(value) ? value : [value])
          form.append(key, scalar(item));
      body = form.toString();
    } else body = JSON.stringify(args.body);
  }

  return {
    method: tool.method,
    url,
    headers,
    ...(body === undefined ? {} : { body }),
  };
}

/** Tools a client may see: writes only when MCP_ALLOW_WRITES is "true". */
export function availableTools(catalog: McpCatalog, env: McpEnv) {
  return env.MCP_ALLOW_WRITES === "true"
    ? catalog.tools
    : catalog.tools.filter((tool) => tool.readOnly);
}

type FetchLike = (url: string, init: RequestInit) => Promise<Response>;

/** Answers MCP JSON-RPC messages; returns null for notifications. */
export function createMcpHandler(
  catalog: McpCatalog,
  options: { env: McpEnv; fetch: FetchLike },
) {
  const { env } = options;

  async function callTool(tool: McpTool, args: unknown) {
    const text = (value: string, isError: boolean) => ({
      content: [{ type: "text", text: value }],
      isError,
    });
    const errors = validateArguments(tool.inputSchema, args);
    if (errors.length || !isObject(args))
      return text(`Invalid arguments:\n${errors.join("\n")}`, true);
    try {
      const request = buildHttpRequest(
        tool,
        args,
        env.MCP_BASE_URL || catalog.baseUrl,
        env,
      );
      const response = await options.fetch(request.url, {
        method: request.method,
        headers: request.headers,
        body: request.body,
        // Following a redirect could hand credentials to another host.
        redirect: "manual",
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      const type = response.headers.get("content-type") ?? "";
      let body: string;
      if (/^(image|audio|video)\/|octet-stream|pdf|zip/i.test(type))
        body = `(${(await response.arrayBuffer()).byteLength} bytes of ${type})`;
      else body = await response.text();
      if (body.length > MCP_MAX_RESPONSE_CHARS)
        body = `${body.slice(0, MCP_MAX_RESPONSE_CHARS)}\n… truncated`;
      const location = response.headers.get("location");
      const status =
        `HTTP ${response.status} ${response.statusText}`.trim() +
        (location ? `\nLocation: ${location}` : "");
      return text(`${status}\n\n${body}`, !response.ok);
    } catch (error) {
      return text(
        `The request failed: ${error instanceof Error ? error.message : String(error)}`,
        true,
      );
    }
  }

  return async function handle(message: unknown) {
    const request = isObject(message) ? message : {};
    const id =
      typeof request.id === "string" || typeof request.id === "number"
        ? request.id
        : null;
    const reply = (result: unknown) => ({ jsonrpc: "2.0", id, result });
    const fail = (code: number, errorMessage: string) => ({
      jsonrpc: "2.0",
      id,
      error: { code, message: errorMessage },
    });

    if (request.jsonrpc !== "2.0" || typeof request.method !== "string")
      return fail(-32600, "Invalid request.");
    if (!own(request, "id")) return null;
    const params = isObject(request.params) ? request.params : {};

    switch (request.method) {
      case "initialize": {
        const asked = String(params.protocolVersion);
        return reply({
          protocolVersion: MCP_PROTOCOL_VERSIONS.includes(asked)
            ? asked
            : MCP_PROTOCOL_VERSIONS[0],
          capabilities: { tools: {} },
          serverInfo: { name: catalog.title, version: catalog.version },
        });
      }
      case "ping":
        return reply({});
      case "tools/list":
        return reply({
          tools: availableTools(catalog, env).map((tool) => ({
            name: tool.name,
            title: tool.title,
            description: tool.description,
            inputSchema: tool.inputSchema,
            annotations: {
              readOnlyHint: tool.readOnly,
              destructiveHint: tool.destructive,
              idempotentHint: tool.idempotent,
              openWorldHint: true,
            },
          })),
        });
      case "tools/call": {
        const tool = availableTools(catalog, env).find(
          (candidate) => candidate.name === params.name,
        );
        if (!tool) return fail(-32602, `Unknown tool: ${String(params.name)}`);
        return reply(await callTool(tool, params.arguments ?? {}));
      }
      default:
        return fail(-32601, "Method not found.");
    }
  };
}
