import type { McpAuth, McpParameter, McpSchema, McpTool } from "./mcp-runtime";

export type McpIssueCode =
  | "no-description"
  | "no-operation-id"
  | "external-ref"
  | "unsupported-body"
  | "unsupported-auth"
  | "large-schema"
  | "schema-limit";

export type McpCandidate = {
  /** Stable across recompiles: "GET /items". */
  id: string;
  tool: McpTool;
  issues: McpIssueCode[];
  /** Rough context cost of listing this tool. */
  tokens: number;
  /** False when a required part of the request cannot be produced. */
  usable: boolean;
};

export type McpCompilation = {
  title: string;
  version: string;
  baseUrl: string;
  candidates: McpCandidate[];
  truncated: boolean;
};

export const MAX_MCP_TOOLS = 500;
const MAX_SCHEMA_NODES = 5_000;
const LARGE_SCHEMA_TOKENS = 2_000;
const METHODS = [
  "get",
  "put",
  "post",
  "delete",
  "options",
  "head",
  "patch",
] as const;
const DROPPED_KEYWORDS = new Set([
  "discriminator",
  "example",
  "externalDocs",
  "nullable",
  "xml",
  "$schema",
  "$id",
  "$anchor",
]);
const SCHEMA_MAPS = new Set(["properties", "patternProperties"]);
const SCHEMA_VALUES = new Set([
  "items",
  "additionalProperties",
  "not",
  "contains",
  "propertyNames",
]);
const SCHEMA_LISTS = new Set(["allOf", "anyOf", "oneOf", "prefixItems"]);

type Json = Record<string, unknown>;
const isObject = (value: unknown): value is Json =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const object = (value: unknown): Json => (isObject(value) ? value : {});
const text = (value: unknown) =>
  typeof value === "string" ? value.trim() : "";

/** Follows local $ref chains of a parameter, body or security object. */
export function resolve(root: Json, value: unknown): Json {
  let current = object(value);
  const seen = new Set<string>();
  while (typeof current.$ref === "string" && current.$ref.startsWith("#/")) {
    if (seen.has(current.$ref)) return {};
    seen.add(current.$ref);
    current = object(lookup(root, current.$ref));
  }
  return current;
}

function lookup(root: Json, ref: string): unknown {
  return ref
    .slice(2)
    .split("/")
    .reduce<unknown>((node, raw) => {
      let key = raw;
      try {
        key = decodeURIComponent(raw);
      } catch {
        // A literal "%" is part of the name.
      }
      key = key.replace(/~1/g, "/").replace(/~0/g, "~");
      return isObject(node) || Array.isArray(node)
        ? Object.hasOwn(node, key)
          ? (node as Json)[key]
          : undefined
        : undefined;
    }, root);
}

/** A safe, unique identifier within MCP's 64-character names. */
function claimName(wanted: string, taken: Set<string>) {
  const base =
    wanted
      .replace(/[^A-Za-z0-9_-]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 64) || "tool";
  let name = base;
  for (let index = 2; taken.has(name); index += 1) {
    const suffix = `_${index}`;
    name = base.slice(0, 64 - suffix.length) + suffix;
  }
  taken.add(name);
  return name;
}

/**
 * Converts OpenAPI schemas to self-contained JSON Schema: referenced
 * components move into $defs, so recursive models stay finite.
 */
export function createSchemaConverter(
  root: Json,
  issues: Set<McpIssueCode>,
  // Properties a message in this direction must not carry.
  omit: "readOnly" | "writeOnly" = "readOnly",
) {
  const defs: Json = Object.create(null) as Json;
  const names = new Map<string, string>();
  const taken = new Set<string>();
  let nodes = 0;

  function convert(value: unknown, depth = 0): McpSchema {
    if (!isObject(value)) return {};
    if (++nodes > MAX_SCHEMA_NODES || depth > 40) {
      issues.add("schema-limit");
      return {};
    }
    if (typeof value.$ref === "string") {
      const ref = value.$ref;
      const target = ref.startsWith("#/") ? lookup(root, ref) : undefined;
      if (!isObject(target)) {
        issues.add("external-ref");
        return {};
      }
      let name = names.get(ref);
      if (name === undefined) {
        name = claimName(ref.split("/").pop() ?? "schema", taken);
        names.set(ref, name);
        defs[name] = {};
        defs[name] = convert(target, depth + 1);
      }
      return { $ref: `#/$defs/${name}` };
    }

    const result: Json = {};
    for (const [key, item] of Object.entries(value)) {
      if (DROPPED_KEYWORDS.has(key) || key.startsWith("x-")) continue;
      if (SCHEMA_MAPS.has(key))
        result[key] = Object.fromEntries(
          Object.entries(object(item))
            // readOnly values are the server's, writeOnly ones the client's.
            .filter(([, child]) => object(child)[omit] !== true)
            .map(([name, child]) => [name, convert(child, depth + 1)]),
        );
      else if (SCHEMA_LISTS.has(key) && Array.isArray(item))
        result[key] = item.map((child) => convert(child, depth + 1));
      else if (SCHEMA_VALUES.has(key) && isObject(item))
        result[key] = convert(item, depth + 1);
      else result[key] = item;
    }
    if (Array.isArray(result.required) && isObject(result.properties)) {
      const properties = result.properties;
      const all = object(value.properties);
      result.required = result.required.filter(
        (name) =>
          typeof name === "string" &&
          (Object.hasOwn(properties, name) || !Object.hasOwn(all, name)),
      );
    }
    // OpenAPI 3.0 and Swagger 2.0 spellings of standard JSON Schema.
    for (const [flag, bound] of [
      ["exclusiveMinimum", "minimum"],
      ["exclusiveMaximum", "maximum"],
    ]) {
      if (result[flag] === true && typeof result[bound] === "number") {
        result[flag] = result[bound];
        delete result[bound];
      } else if (typeof result[flag] === "boolean") delete result[flag];
    }
    if (value.nullable === true && typeof result.type === "string") {
      result.type = [result.type, "null"];
      if (Array.isArray(result.enum) && !result.enum.includes(null))
        result.enum = [...result.enum, null];
    }
    return result;
  }

  return { convert, defs };
}

function readSecurity(
  root: Json,
  requirements: unknown,
  issues: Set<McpIssueCode>,
) {
  if (!Array.isArray(requirements)) return [];
  const schemes = object(
    object(root.components).securitySchemes ?? root.securityDefinitions,
  );
  const alternatives: McpAuth[][] = [];
  for (const requirement of requirements) {
    const found = Object.keys(object(requirement)).map((id): McpAuth | null => {
      const scheme = resolve(root, schemes[id]);
      const http = text(scheme.scheme).toLowerCase();
      if (scheme.type === "oauth2" || scheme.type === "openIdConnect")
        return { id, kind: "bearer" };
      if (
        scheme.type === "basic" ||
        (scheme.type === "http" && http === "basic")
      )
        return { id, kind: "basic" };
      if (scheme.type === "http" && http === "bearer")
        return { id, kind: "bearer" };
      if (
        scheme.type === "apiKey" &&
        text(scheme.name) &&
        (scheme.in === "header" ||
          scheme.in === "query" ||
          scheme.in === "cookie")
      )
        return { id, kind: "apiKey", in: scheme.in, name: text(scheme.name) };
      return null;
    });
    if (found.every((auth): auth is McpAuth => auth !== null)) {
      if (found.length) alternatives.push(found);
    } else issues.add("unsupported-auth");
  }
  return alternatives;
}

function readBaseUrl(document: Json) {
  const server = object(
    Array.isArray(document.servers) ? document.servers[0] : undefined,
  );
  if (text(server.url)) {
    const variables = object(server.variables);
    return text(server.url).replace(/\{([^{}]+)\}/g, (match, name: string) =>
      String(object(variables[name]).default ?? match),
    );
  }
  if (text(document.host)) {
    const schemes = Array.isArray(document.schemes) ? document.schemes : [];
    const scheme =
      schemes.includes("http") && !schemes.includes("https") ? "http" : "https";
    return `${scheme}://${text(document.host)}${text(document.basePath)}`;
  }
  return "";
}

const COLLECTION_STYLES: Record<string, [string, boolean]> = {
  csv: ["form", false],
  multi: ["form", true],
  pipes: ["pipeDelimited", false],
  ssv: ["spaceDelimited", false],
};

function serializationOf(parameter: Json, location: McpParameter["in"]) {
  const fallback =
    location === "query" || location === "cookie" ? "form" : "simple";
  if (
    parameter.schema === undefined &&
    parameter.collectionFormat !== "multi"
  ) {
    // Swagger 2.0 joins arrays with commas unless told otherwise.
    if (typeof parameter.type === "string") {
      const mapped =
        COLLECTION_STYLES[text(parameter.collectionFormat) || "csv"];
      if (mapped)
        return {
          style: mapped[0] === "form" ? fallback : mapped[0],
          explode: false,
        };
    }
  }
  const style = text(parameter.style) || fallback;
  return {
    style,
    explode:
      typeof parameter.explode === "boolean"
        ? parameter.explode
        : parameter.collectionFormat === "multi" || style === "form",
  };
}

/** A Swagger 2.0 non-body parameter carries its schema keywords itself. */
export function swaggerSchema(parameter: Json) {
  const schema: Json = {};
  for (const key of [
    "type",
    "format",
    "items",
    "enum",
    "default",
    "minimum",
    "maximum",
    "exclusiveMinimum",
    "exclusiveMaximum",
    "minLength",
    "maxLength",
    "pattern",
    "minItems",
    "maxItems",
    "multipleOf",
  ])
    if (parameter[key] !== undefined) schema[key] = parameter[key];
  return schema;
}

function readRequestBody(
  root: Json,
  operation: Json,
  parameters: Json[],
): { type?: string; schema?: unknown; required: boolean; missing: boolean } {
  const consumes = (operation.consumes ?? root.consumes) as unknown;
  const mediaTypes = Array.isArray(consumes) ? consumes.map(text) : [];
  const isJson = (type: string) =>
    /^application\/([\w.-]+\+)?json\b/i.test(type);
  const isForm = (type: string) => /x-www-form-urlencoded/i.test(type);

  const bodyParameter = parameters.find((parameter) => parameter.in === "body");
  if (bodyParameter)
    return {
      type: mediaTypes.find(isJson) ?? "application/json",
      schema: bodyParameter.schema,
      required: bodyParameter.required === true,
      missing: false,
    };
  const fields = parameters.filter((parameter) => parameter.in === "formData");
  if (fields.length) {
    const required = fields.filter((field) => field.required === true);
    if (fields.some((field) => field.type === "file"))
      return { required: required.length > 0, missing: true };
    return {
      type: "application/x-www-form-urlencoded",
      schema: {
        type: "object",
        properties: Object.fromEntries(
          fields.map((field) => [
            text(field.name),
            { ...swaggerSchema(field), description: field.description },
          ]),
        ),
        required: required.map((field) => text(field.name)),
      },
      required: required.length > 0,
      missing: false,
    };
  }

  const body = resolve(root, operation.requestBody);
  const content = object(body.content);
  const types = Object.keys(content);
  if (!types.length) return { required: false, missing: false };
  const type =
    types.find(isJson) ??
    types.find(isForm) ??
    (types.includes("*/*") ? "*/*" : undefined);
  if (!type) return { required: body.required === true, missing: true };
  return {
    type: type === "*/*" ? "application/json" : type,
    schema: object(content[type]).schema,
    required: body.required === true,
    missing: false,
  };
}

function compileOperation(
  root: Json,
  path: string,
  method: (typeof METHODS)[number],
  operation: Json,
  shared: unknown,
  toolNames: Set<string>,
): McpCandidate {
  const issues = new Set<McpIssueCode>();
  const converter = createSchemaConverter(root, issues);
  const merged = new Map<string, Json>();
  for (const list of [shared, operation.parameters])
    for (const raw of Array.isArray(list) ? list : []) {
      const parameter = resolve(root, raw);
      if (typeof raw?.$ref === "string" && !raw.$ref.startsWith("#/"))
        issues.add("external-ref");
      if (text(parameter.name))
        merged.set(`${parameter.in}:${parameter.name}`, parameter);
    }
  const rawParameters = [...merged.values()];

  const properties: [string, unknown][] = [];
  const required: string[] = [];
  const parameters: McpParameter[] = [];
  const argNames = new Set<string>(["body"]);
  for (const parameter of rawParameters) {
    const location = parameter.in;
    if (
      location !== "path" &&
      location !== "query" &&
      location !== "header" &&
      location !== "cookie"
    )
      continue;
    const name = text(parameter.name);
    // These are set by the client or by authentication, never by a model.
    if (
      location === "header" &&
      /^(accept|authorization|content-type|content-length|host|cookie)$/i.test(
        name,
      )
    )
      continue;
    const media = object(Object.values(object(parameter.content))[0]);
    const json =
      parameter.schema === undefined && parameter.content !== undefined;
    const schema = converter.convert(
      parameter.schema ?? (json ? media.schema : swaggerSchema(parameter)),
    );
    const plain =
      name.replace(/[^A-Za-z0-9_.-]+/g, "_").slice(0, 64) || "value";
    let arg = plain;
    if (argNames.has(arg)) arg = `${location}_${plain}`.slice(0, 64);
    for (let index = 2; argNames.has(arg); index += 1)
      arg = `${location}_${plain}`.slice(0, 60) + `_${index}`;
    argNames.add(arg);
    const description = text(parameter.description);
    properties.push([arg, description ? { ...schema, description } : schema]);
    if (parameter.required === true || location === "path") required.push(arg);
    parameters.push({
      arg,
      name,
      in: location,
      ...serializationOf(parameter, location),
      ...(json ? { json: true } : {}),
    });
  }

  const body = readRequestBody(root, operation, rawParameters);
  if (body.missing) issues.add("unsupported-body");
  if (body.type) {
    properties.push(["body", converter.convert(body.schema)]);
    if (body.required) required.push("body");
  }

  const inputSchema: McpSchema = {
    type: "object",
    properties: Object.fromEntries(properties),
    ...(required.length ? { required } : {}),
    additionalProperties: false,
    ...(Object.keys(converter.defs).length
      ? { $defs: { ...converter.defs } }
      : {}),
  };
  const operationId = text(operation.operationId);
  if (!operationId) issues.add("no-operation-id");
  const summary = text(operation.summary);
  const details = text(operation.description);
  if (!summary && !details) issues.add("no-description");
  const upper = method.toUpperCase();
  const readOnly = ["GET", "HEAD", "OPTIONS"].includes(upper);
  const tool: McpTool = {
    name: claimName(operationId || `${method}_${path}`, toolNames),
    title: summary || `${upper} ${path}`,
    description: [
      summary,
      details === summary ? "" : details,
      `HTTP ${upper} ${path}.`,
      operation.deprecated === true ? "Deprecated." : "",
    ]
      .filter(Boolean)
      .join("\n")
      .slice(0, 1024),
    method: upper,
    path,
    inputSchema,
    readOnly,
    destructive: upper === "DELETE",
    idempotent: readOnly || upper === "PUT" || upper === "DELETE",
    parameters,
    ...(body.type ? { bodyType: body.type } : {}),
    security: readSecurity(root, operation.security ?? root.security, issues),
  };
  const tokens = Math.ceil(
    (tool.name.length +
      tool.description.length +
      JSON.stringify(tool.inputSchema).length) /
      4,
  );
  if (tokens > LARGE_SCHEMA_TOKENS) issues.add("large-schema");
  return {
    id: `${upper} ${path}`,
    tool,
    issues: [...issues],
    tokens,
    usable: !(body.missing && body.required),
  };
}

/** Turns each operation of an OpenAPI or Swagger document into an MCP tool. */
export function compileMcpTools(document: unknown): McpCompilation {
  const root = object(document);
  const info = object(root.info);
  const candidates: McpCandidate[] = [];
  const names = new Set<string>();
  let truncated = false;

  for (const [path, rawItem] of Object.entries(object(root.paths))) {
    if (!path.startsWith("/")) continue;
    const item = resolve(root, rawItem);
    for (const method of METHODS) {
      if (!isObject(item[method])) continue;
      if (candidates.length >= MAX_MCP_TOOLS) {
        truncated = true;
        break;
      }
      candidates.push(
        compileOperation(
          root,
          path,
          method,
          item[method] as Json,
          item.parameters,
          names,
        ),
      );
    }
  }

  return {
    title: text(info.title) || "API",
    version: String(info.version ?? "1.0.0"),
    baseUrl: readBaseUrl(root),
    candidates,
    truncated,
  };
}
