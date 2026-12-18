// Shared by the in-app traffic replay and the exported proxy
// (scripts/build-guard-runtime.mjs compiles this file into it), so it must
// stay free of imports and of anything only a browser or only Node has.

export type GuardSchema = Record<string, unknown>;

export type GuardParameter = {
  name: string;
  in: "path" | "query" | "header" | "cookie";
  required: boolean;
  style: string;
  explode: boolean;
  schema: GuardSchema;
  /** A `content` parameter: its value is JSON text. */
  json?: boolean;
};

export type GuardMedia = { type: string; schema: GuardSchema };

export type GuardOperation = {
  method: string;
  path: string;
  parameters: GuardParameter[];
  body?: { required: boolean; media: GuardMedia[] };
  /** Keyed by status, "2XX" or "default". */
  responses: Record<string, GuardMedia[]>;
  /** Alternatives; each lists the places a credential must be present. */
  security: { in: "header" | "query" | "cookie"; name: string }[][];
};

export type GuardPolicy = {
  title: string;
  /** Path prefix of the server URL, without a trailing slash. */
  basePath: string;
  operations: GuardOperation[];
  defs: Record<string, GuardSchema>;
};

export type GuardViolation = {
  code: string;
  /** "error" is blocked in enforce mode; "warning" is only reported. */
  severity: "error" | "warning";
  /** Where, never the value: reports must not collect user data. */
  at: string;
  message: string;
};

export type GuardMessage = {
  headers: Record<string, string>;
  /** Text of the body; undefined when there is none or it was not read. */
  body?: string;
};

export type GuardRequest = GuardMessage & { method: string; url: string };
export type GuardResponse = GuardMessage & { status: number };

const MAX_ERRORS = 10;
const MAX_STEPS = 50_000;
const MAX_PATTERN_INPUT = 4_096;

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

const FORMATS: Record<string, (value: string) => boolean> = {
  date: (value) =>
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    new Date(`${value}T00:00:00Z`).toISOString().startsWith(value),
  "date-time": (value) =>
    /^\d{4}-\d{2}-\d{2}[Tt ]\d{2}:\d{2}:\d{2}(\.\d+)?([Zz]|[+-]\d{2}:\d{2})$/.test(
      value,
    ) && !Number.isNaN(Date.parse(value.replace(" ", "T"))),
  uuid: (value) =>
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      value,
    ),
  email: (value) => /^[^\s@]+@[^\s@]+$/.test(value),
  ipv4: (value) =>
    /^((25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(25[0-5]|2[0-4]\d|1?\d?\d)$/.test(value),
};

type Check = { errors: { at: string; message: string }[]; steps: number };

function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (isObject(value))
    return `{${Object.keys(value)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${canonical(value[key])}`)
      .join(",")}}`;
  return JSON.stringify(value) ?? "";
}

/** JSON Schema validation over the keywords OpenAPI documents commonly use. */
export function validateSchema(
  schema: GuardSchema,
  value: unknown,
  defs: Record<string, GuardSchema>,
  root = "value",
) {
  const state: Check = { errors: [], steps: 0 };

  function passes(rule: unknown, data: unknown, depth: number) {
    const trial: Check = { errors: [], steps: state.steps };
    check(rule, data, "", depth, trial);
    state.steps = trial.steps;
    return !trial.errors.length;
  }

  function check(
    rule: unknown,
    data: unknown,
    at: string,
    depth: number,
    out: Check,
  ) {
    if (out.errors.length >= MAX_ERRORS || depth > 40) return;
    if (++out.steps > MAX_STEPS) return;
    if (!isObject(rule)) return;
    const fail = (message: string) => out.errors.push({ at, message });

    if (typeof rule.$ref === "string") {
      const key = rule.$ref.slice("#/$defs/".length);
      if (own(defs, key)) check(defs[key], data, at, depth + 1, out);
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
      !rule.enum.some((item) => canonical(item) === canonical(data))
    )
      fail("is not one of the allowed values");
    if (own(rule, "const") && canonical(rule.const) !== canonical(data))
      fail("is not the allowed value");
    if (Array.isArray(rule.allOf))
      for (const part of rule.allOf) check(part, data, at, depth + 1, out);
    if (
      Array.isArray(rule.anyOf) &&
      !rule.anyOf.some((part) => passes(part, data, depth + 1))
    )
      fail("matches none of the anyOf schemas");
    if (Array.isArray(rule.oneOf)) {
      const count = rule.oneOf.filter((part) =>
        passes(part, data, depth + 1),
      ).length;
      if (count !== 1) fail(`matches ${count} of the oneOf schemas, not 1`);
    }
    if (isObject(rule.not) && passes(rule.not, data, depth + 1))
      fail("matches a schema it must not");

    if (typeof data === "number") {
      if (typeof rule.minimum === "number" && data < rule.minimum)
        fail(`must be at least ${rule.minimum}`);
      if (typeof rule.maximum === "number" && data > rule.maximum)
        fail(`must be at most ${rule.maximum}`);
      if (
        typeof rule.exclusiveMinimum === "number" &&
        data <= rule.exclusiveMinimum
      )
        fail(`must be greater than ${rule.exclusiveMinimum}`);
      if (
        typeof rule.exclusiveMaximum === "number" &&
        data >= rule.exclusiveMaximum
      )
        fail(`must be less than ${rule.exclusiveMaximum}`);
      if (rule.format === "int32" && (data < -2147483648 || data > 2147483647))
        fail("is outside int32");
    }
    if (typeof data === "string") {
      const length = Array.from(data).length;
      if (typeof rule.minLength === "number" && length < rule.minLength)
        fail(`must have at least ${rule.minLength} characters`);
      if (typeof rule.maxLength === "number" && length > rule.maxLength)
        fail(`must have at most ${rule.maxLength} characters`);
      if (
        typeof rule.format === "string" &&
        own(FORMATS, rule.format) &&
        !FORMATS[rule.format](data)
      )
        fail(`is not a valid ${rule.format}`);
      // A backtracking pattern on long input could stall the proxy.
      if (
        typeof rule.pattern === "string" &&
        data.length <= MAX_PATTERN_INPUT
      ) {
        let pattern: RegExp | null = null;
        try {
          pattern = new RegExp(rule.pattern, "u");
        } catch {
          // A pattern JavaScript cannot read is not enforced.
        }
        if (pattern && !pattern.test(data))
          fail("does not match the required pattern");
      }
    }
    if (Array.isArray(data)) {
      if (typeof rule.minItems === "number" && data.length < rule.minItems)
        fail(`must have at least ${rule.minItems} items`);
      if (typeof rule.maxItems === "number" && data.length > rule.maxItems)
        fail(`must have at most ${rule.maxItems} items`);
      if (
        rule.uniqueItems === true &&
        new Set(data.map(canonical)).size !== data.length
      )
        fail("must not repeat items");
      if (rule.items !== undefined)
        data.forEach((item, index) =>
          check(rule.items, item, `${at}[${index}]`, depth + 1, out),
        );
    }
    if (isObject(data)) {
      const properties = isObject(rule.properties) ? rule.properties : {};
      if (Array.isArray(rule.required))
        for (const key of rule.required)
          if (typeof key === "string" && !own(data, key))
            out.errors.push({ at: `${at}.${key}`, message: "is required" });
      for (const [key, item] of Object.entries(data)) {
        const next = `${at}.${key.slice(0, 80)}`;
        if (own(properties, key))
          check(properties[key], item, next, depth + 1, out);
        else if (rule.additionalProperties === false)
          out.errors.push({
            at: next,
            message: "is not a documented property",
          });
        else if (isObject(rule.additionalProperties))
          check(rule.additionalProperties, item, next, depth + 1, out);
      }
    }
  }

  check(schema, value, root, 0, state);
  if (state.steps > MAX_STEPS)
    state.errors.push({ at: root, message: "is too large to check fully" });
  return state.errors.slice(0, MAX_ERRORS);
}

/** The JSON types a parameter's text may be read as. */
function typesOf(
  schema: unknown,
  defs: Record<string, GuardSchema>,
  depth = 0,
): string[] {
  if (!isObject(schema) || depth > 10) return [];
  if (typeof schema.$ref === "string")
    return typesOf(defs[schema.$ref.slice(8)], defs, depth + 1);
  if (schema.type !== undefined)
    return ([] as unknown[]).concat(schema.type).map(String);
  return ["allOf", "anyOf", "oneOf"].flatMap((key) =>
    Array.isArray(schema[key])
      ? (schema[key] as unknown[]).flatMap((part) =>
          typesOf(part, defs, depth + 1),
        )
      : [],
  );
}

function member(
  schema: unknown,
  key: "items" | "properties",
  defs: Record<string, GuardSchema>,
): unknown {
  if (!isObject(schema)) return undefined;
  if (typeof schema.$ref === "string")
    return member(defs[schema.$ref.slice(8)], key, defs);
  return schema[key];
}

/** Text from a URL or header read as the type the schema expects. */
function coerce(
  text: string,
  schema: unknown,
  defs: Record<string, GuardSchema>,
): unknown {
  const types = typesOf(schema, defs);
  if (types.includes("string")) return text;
  if (
    (types.includes("integer") || types.includes("number")) &&
    /^-?(\d+(\.\d+)?)([eE][+-]?\d+)?$/.test(text)
  )
    return Number(text);
  if (types.includes("boolean") && (text === "true" || text === "false"))
    return text === "true";
  if (types.includes("null") && text === "") return null;
  return text;
}

function decode(text: string) {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

function readPairs(query: string) {
  return query
    .split("&")
    .filter(Boolean)
    .map((part): [string, string] => {
      const at = part.indexOf("=");
      const plain = (value: string) => decode(value.replace(/\+/g, " "));
      return at < 0
        ? [plain(part), ""]
        : [plain(part.slice(0, at)), plain(part.slice(at + 1))];
    });
}

function readCookies(header: string) {
  return header
    .split(";")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part): [string, string] => {
      const at = part.indexOf("=");
      return at < 0
        ? [part, ""]
        : [part.slice(0, at), decode(part.slice(at + 1))];
    });
}

/** Finds the operation a request path belongs to; literal segments win. */
export function matchPath(policy: GuardPolicy, path: string) {
  const base = policy.basePath;
  if (base && path !== base && !path.startsWith(`${base}/`)) return [];
  const segments = path.slice(base.length).split("/");
  const matches: {
    operation: GuardOperation;
    values: Record<string, string>;
    score: string;
  }[] = [];
  for (const operation of policy.operations) {
    const template = operation.path.split("/");
    if (template.length !== segments.length) continue;
    const values: Record<string, string> = Object.create(null);
    let score = "";
    const fits = template.every((part, index) => {
      const names: string[] = [];
      const source = part
        .split(/(\{[^{}]+\})/)
        .map((piece) => {
          if (/^\{.+\}$/.test(piece)) {
            names.push(piece.slice(1, -1));
            return "(.+?)";
          }
          return piece.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        })
        .join("");
      score += names.length ? (part.startsWith("{") ? "1" : "2") : "3";
      if (!names.length) return part === segments[index];
      // Several lazy captures over a huge segment would backtrack for long.
      if (names.length > 1 && segments[index].length > 1_024) return false;
      const found = new RegExp(`^${source}$`).exec(segments[index]);
      if (!found) return false;
      names.forEach((name, i) => (values[name] = found[i + 1]));
      return true;
    });
    if (fits) matches.push({ operation, values, score });
  }
  const best = matches
    .map((match) => match.score)
    .sort()
    .pop();
  return matches.filter((match) => match.score === best);
}

function readParameter(
  parameter: GuardParameter,
  raw: {
    path: Record<string, string>;
    query: [string, string][];
    headers: Record<string, string>;
    cookies: [string, string][];
  },
  defs: Record<string, GuardSchema>,
): { present: boolean; value?: unknown; repeated?: boolean } {
  const { name, schema, style, explode } = parameter;
  const types = typesOf(schema, defs);
  const isArray = types.includes("array");
  const isMap = types.includes("object") && !parameter.json;
  const properties = member(schema, "properties", defs);
  const property = (key: string) =>
    isObject(properties) ? properties[key] : undefined;

  if (parameter.in === "query" && isMap && style === "deepObject") {
    const prefix = `${name}[`;
    const entries = raw.query.filter(
      ([key]) => key.startsWith(prefix) && key.endsWith("]"),
    );
    return {
      present: entries.length > 0,
      value: Object.fromEntries(
        entries.map(([key, value]) => {
          const field = key.slice(prefix.length, -1);
          return [field, coerce(value, property(field), defs)];
        }),
      ),
    };
  }
  // An exploded form object spreads its fields over the query, where they
  // cannot be told from other parameters.
  if (parameter.in === "query" && isMap && explode && style === "form")
    return { present: false };

  let texts: string[];
  if (parameter.in === "query")
    texts = raw.query.filter(([key]) => key === name).map(([, value]) => value);
  else if (parameter.in === "cookie")
    texts = raw.cookies
      .filter(([key]) => key === name)
      .map(([, value]) => value);
  else if (parameter.in === "header") {
    const key = name.toLowerCase();
    texts = own(raw.headers, key) ? [raw.headers[key]] : [];
  } else texts = own(raw.path, name) ? [decode(raw.path[name])] : [];
  if (!texts.length) return { present: false };

  let text = texts[0];
  if (parameter.json) {
    try {
      return { present: true, value: JSON.parse(text) };
    } catch {
      return { present: true, value: text };
    }
  }
  let separator = ",";
  if (parameter.in === "path" && style === "label") {
    text = text.replace(/^\./, "");
    if (explode) separator = ".";
  } else if (parameter.in === "path" && style === "matrix") {
    text = text.replace(/^;/, "");
    const prefix = `${name}=`;
    if (explode && isArray) {
      texts = text.split(";").map((item) => item.replace(prefix, ""));
      separator = "";
    } else text = text.replace(prefix, "");
  } else if (style === "spaceDelimited") separator = " ";
  else if (style === "pipeDelimited") separator = "|";

  if (isArray) {
    const items =
      texts.length > 1
        ? texts
        : !separator
          ? texts
          : explode && parameter.in === "query"
            ? texts
            : text === ""
              ? []
              : text.split(separator);
    const itemSchema = member(schema, "items", defs);
    return {
      present: true,
      value: items.map((item) => coerce(item, itemSchema, defs)),
    };
  }
  if (isMap) {
    const parts = text.split(explode && style === "matrix" ? ";" : separator);
    const pairs = explode
      ? parts.map((part) => part.split("=") as [string, string])
      : parts.flatMap((part, index) =>
          index % 2 ? [] : [[part, parts[index + 1] ?? ""] as [string, string]],
        );
    return {
      present: true,
      value: Object.fromEntries(
        pairs.map(([key, value]) => [
          key,
          coerce(value ?? "", property(key), defs),
        ]),
      ),
    };
  }
  return {
    present: true,
    value: coerce(text, schema, defs),
    repeated: texts.length > 1,
  };
}

const essence = (type: string) => type.split(";")[0].trim().toLowerCase();
const isJsonType = (type: string) => /^[^/]+\/([\w.-]+\+)?json$/.test(type);

function findMedia(media: GuardMedia[], contentType: string) {
  const type = essence(contentType);
  return (
    media.find((item) => item.type === type) ??
    media.find((item) => item.type === `${type.split("/")[0]}/*`) ??
    media.find((item) => item.type === "*/*")
  );
}

function checkBody(
  media: GuardMedia,
  contentType: string,
  body: string,
  defs: Record<string, GuardSchema>,
): { at: string; message: string }[] {
  const type = essence(contentType);
  if (isJsonType(type)) {
    let value: unknown;
    try {
      value = JSON.parse(body.replace(/^﻿/, ""));
    } catch {
      return [{ at: "body", message: "is not valid JSON" }];
    }
    return validateSchema(media.schema, value, defs, "body");
  }
  if (type === "application/x-www-form-urlencoded") {
    const properties = member(media.schema, "properties", defs);
    const fields: Record<string, unknown> = Object.create(null);
    for (const [key, text] of readPairs(body)) {
      const rule = isObject(properties) ? properties[key] : undefined;
      if (typesOf(rule, defs).includes("array"))
        ((fields[key] ??= []) as unknown[]).push(
          coerce(text, member(rule, "items", defs), defs),
        );
      else fields[key] = coerce(text, rule, defs);
    }
    return validateSchema(media.schema, { ...fields }, defs, "body");
  }
  return [];
}

export function checkRequest(policy: GuardPolicy, request: GuardRequest) {
  const violations: GuardViolation[] = [];
  const add = (
    code: string,
    at: string,
    message: string,
    severity: GuardViolation["severity"] = "error",
  ) => violations.push({ code, severity, at, message });
  const done = (operation: GuardOperation | null) => ({
    operation,
    violations,
  });

  const [target] = request.url.split("#");
  const mark = target.indexOf("?");
  const path = mark < 0 ? target : target.slice(0, mark);
  // Servers disagree about these, so a path could be checked as one
  // operation and served as another.
  if (
    !path.startsWith("/") ||
    path.includes("//") ||
    path.includes("\\") ||
    /%(2f|5c)/i.test(path) ||
    path.split("/").some((part) => /^(\.|%2e){1,2}$/i.test(part))
  ) {
    add("ambiguous-path", "path", "is not in its canonical form");
    return done(null);
  }
  const matches = matchPath(policy, path);
  if (!matches.length) {
    add("unknown-path", "path", "is not documented");
    return done(null);
  }
  const method = request.method.toUpperCase();
  const match =
    matches.find((item) => item.operation.method === method) ??
    (method === "HEAD"
      ? matches.find((item) => item.operation.method === "GET")
      : undefined);
  if (!match) {
    // A CORS preflight is the server's to answer.
    if (method !== "OPTIONS")
      add("unknown-method", "method", `${method} is not documented here`);
    return done(null);
  }
  const { operation } = match;
  const headers = Object.fromEntries(
    Object.entries(request.headers).map(([key, value]) => [
      key.toLowerCase(),
      value,
    ]),
  );
  const raw = {
    path: match.values,
    query: mark < 0 ? [] : readPairs(target.slice(mark + 1)),
    headers,
    cookies: readCookies(headers.cookie ?? ""),
  };

  for (const parameter of operation.parameters) {
    const at = `${parameter.in}.${parameter.name}`;
    const read = readParameter(parameter, raw, policy.defs);
    if (!read.present) {
      const spread =
        parameter.in === "query" &&
        parameter.style === "form" &&
        parameter.explode &&
        typesOf(parameter.schema, policy.defs).includes("object");
      if (parameter.required && !spread)
        add("missing-parameter", at, "is required");
      continue;
    }
    if (read.repeated) add("repeated-parameter", at, "is given more than once");
    for (const error of validateSchema(
      parameter.schema,
      read.value,
      policy.defs,
      at,
    ))
      add("invalid-parameter", error.at, error.message);
  }

  const queryNames = operation.parameters.filter((p) => p.in === "query");
  const open = queryNames.some(
    (p) =>
      p.style === "form" &&
      p.explode &&
      typesOf(p.schema, policy.defs).includes("object"),
  );
  const credentials = operation.security.flat();
  if (!open)
    for (const [key] of raw.query)
      if (
        !queryNames.some(
          (p) =>
            p.name === key ||
            (p.style === "deepObject" && key.startsWith(`${p.name}[`)),
        ) &&
        !credentials.some((c) => c.in === "query" && c.name === key)
      )
        add(
          "unknown-parameter",
          `query.${key.slice(0, 80)}`,
          "is not documented",
          "warning",
        );

  // Only presence is checked: the API remains the judge of a credential.
  if (
    operation.security.length &&
    !operation.security.some((alternative) =>
      alternative.every((place) =>
        place.in === "query"
          ? raw.query.some(([key]) => key === place.name)
          : place.in === "cookie"
            ? raw.cookies.some(([key]) => key === place.name)
            : own(headers, place.name.toLowerCase()),
      ),
    )
  )
    add("missing-credentials", "security", "no required credential was sent");

  const hasBody = Boolean(request.body);
  if (!operation.body) {
    if (hasBody) add("unexpected-body", "body", "is not documented", "warning");
    return done(operation);
  }
  if (!hasBody) {
    if (operation.body.required) add("missing-body", "body", "is required");
    return done(operation);
  }
  const contentType = headers["content-type"] ?? "";
  const media = findMedia(operation.body.media, contentType);
  if (!media) {
    add("content-type", "header.content-type", "is not a documented type");
    return done(operation);
  }
  for (const error of checkBody(media, contentType, request.body!, policy.defs))
    add("invalid-body", error.at, error.message);
  return done(operation);
}

export function checkResponse(
  policy: GuardPolicy,
  operation: GuardOperation,
  response: GuardResponse,
) {
  const violations: GuardViolation[] = [];
  const add = (code: string, at: string, message: string) =>
    violations.push({ code, severity: "error", at, message });
  const status = String(response.status);
  // HTTP itself answers cache and range requests; documents rarely list these.
  if (
    (response.status === 304 || response.status === 206) &&
    !own(operation.responses, status)
  )
    return violations;
  const key = [status, `${status[0]}XX`, "default"].find((candidate) =>
    own(operation.responses, candidate),
  );
  if (!key) {
    add("unknown-status", "status", `${status} is not documented`);
    return violations;
  }
  const media = operation.responses[key];
  if (!media.length || !response.body) return violations;
  const contentType =
    Object.entries(response.headers).find(
      ([name]) => name.toLowerCase() === "content-type",
    )?.[1] ?? "";
  const found = findMedia(media, contentType);
  if (!found) {
    add("content-type", "header.content-type", "is not a documented type");
    return violations;
  }
  for (const error of checkBody(found, contentType, response.body, policy.defs))
    add("invalid-response", error.at, error.message);
  return violations;
}
