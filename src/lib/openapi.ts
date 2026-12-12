import YAML, { YAMLParseError } from "yaml";
import { keepVersionText } from "./yaml-version";
import { readParameterSerialization } from "./parameter-serialization";
import { buildCookieHeaderValue, buildRequestUrl } from "./request-url";
import { getTextOffset, getTextPosition } from "./text-position";

export type SchemaFormat = "json" | "yaml";

export type EndpointParameter = {
  description: string;
  name: string;
  location: "path" | "query" | "header" | "cookie";
  example: string;
  required: boolean;
  enumValues?: string[];
  /** Normalized exclusive bounds: a value must be strictly greater / less. */
  exclusiveMaximum?: number;
  exclusiveMinimum?: number;
  maximum?: number;
  maxLength?: number;
  minimum?: number;
  minLength?: number;
  multipleOf?: number;
  pattern?: string;
  /** Schema format, e.g. uuid, date or int32. */
  format?: string;
  type?: string;
  /** Serialization of array and object values, as the document states it;
   * the defaults depend on the location. */
  style?: string;
  explode?: boolean;
};

export type CurlParameter = Pick<EndpointParameter, "location" | "name"> & {
  value: string;
};

export type SecuritySchemeSummary = {
  bearerFormat: string;
  description: string;
  location: "header" | "query" | "cookie" | "";
  name: string;
  parameterName: string;
  scheme: string;
  type: "apiKey" | "http" | "oauth2" | "openIdConnect" | "unsupported";
};

export type SchemaDetails = {
  exampleName: string;
  type: string;
  properties: string[];
  propertyTypes?: Record<string, string>;
  requiredProperties?: string[];
  example: string;
  hasExplicitExample?: boolean;
};

export type RequestBodySummary = {
  contentType: string;
  description: string;
  required: boolean;
  schema: SchemaDetails;
};

export type ResponseHeaderSummary = {
  description: string;
  name: string;
  value: string;
};

export type ResponseSummary = {
  status: string;
  description: string;
  contentTypes: string[];
  headers?: ResponseHeaderSummary[];
  schema: SchemaDetails | null;
  schemasByContentType?: Record<string, SchemaDetails>;
};

export type EndpointSummary = {
  deprecated: boolean;
  method: string;
  operationId: string;
  path: string;
  secured: boolean;
  securityRequirementGroups?: string[][];
  securityRequirements: string[];
  serverUrl: string;
  summary: string;
  description: string;
  parameters: EndpointParameter[];
  requestBodies: RequestBodySummary[];
  responses: ResponseSummary[];
  tags: string[];
};

export type EndpointStats = {
  deprecatedCount: number;
  endpointCount: number;
  methodCounts: Record<string, number>;
  methods: string[];
  requestBodyCount: number;
  securedCount: number;
  tagCounts: Record<string, number>;
  tags: string[];
};

export type ParsedOpenApiSchema = {
  format: SchemaFormat;
  title: string;
  version: string;
  serverUrl: string;
  serverUrls: string[];
  schema: Record<string, unknown>;
  endpoints: EndpointSummary[];
  securitySchemes: SecuritySchemeSummary[];
};

export type OpenApiParseResult =
  | {
      ok: true;
      value: ParsedOpenApiSchema;
    }
  | {
      ok: false;
      format: SchemaFormat;
      error: string;
      errorPosition?: {
        column: number;
        line: number;
        offset: number;
      };
    };

const HTTP_METHODS = new Set([
  "delete",
  "get",
  "head",
  "options",
  "patch",
  "post",
  "put",
  "trace",
]);

export const DEFAULT_OPENAPI_SCHEMA = `openapi: 3.0.0
info:
  title: RSSwag Demo API
  version: 1.0.0
servers:
  - url: https://jsonplaceholder.typicode.com
paths:
  /users/{id}:
    parameters:
      - name: id
        in: path
        required: true
        schema:
          type: string
    get:
      summary: Get user by id
      parameters:
        - name: search
          in: query
          schema:
            type: string
        - name: X-Trace-Id
          in: header
          schema:
            type: string
        - name: sessionId
          in: cookie
          schema:
            type: string
      responses:
        '200':
          description: Successful response
          content:
            application/json:
              schema:
                type: object
                properties:
                  id:
                    type: string
                  name:
                    type: string
              example:
                id: "42"
                name: "Alex Smith"
        '404':
          description: User not found
    post:
      summary: Update user
      requestBody:
        content:
          application/json:
            schema:
              type: object
              properties:
                name:
                  type: string
            example:
              name: "Alex Smith"
      responses:
        '200':
          description: Updated user
          content:
            application/json:
              schema:
                type: object
                properties:
                  id:
                    type: string
                  name:
                    type: string`;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isParameterLocation(
  value: unknown,
): value is EndpointParameter["location"] {
  return (
    value === "path" ||
    value === "query" ||
    value === "header" ||
    value === "cookie"
  );
}

function readString(value: unknown, fallback = "") {
  return typeof value === "string" ? value : fallback;
}

function readSchemaType(value: unknown) {
  if (typeof value === "string") {
    return value;
  }

  // OpenAPI 3.1 dropped `nullable` in favour of type arrays such as
  // ["integer", "null"]. Collapse those to their single concrete type so the
  // parameter keeps its controls and validation; a genuine union such as
  // ["integer", "string"] stays untyped rather than rejecting valid input.
  const concreteTypes = readStringArray(value).filter(
    (type) => type !== "null",
  );

  return concreteTypes.length === 1 ? concreteTypes[0] : "";
}

function readStringArray(value: unknown) {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

function readSecurityRequirementGroups(value: unknown) {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter(isRecord).map((requirement) => Object.keys(requirement));
}

function readSecurityRequirementNames(value: unknown) {
  const names = readSecurityRequirementGroups(value).flat();

  return Array.from(new Set(names));
}

function readOperationSecurityRequirementGroups(
  schema: Record<string, unknown>,
  operation: Record<string, unknown>,
) {
  return readSecurityRequirementGroups(
    "security" in operation ? operation.security : schema.security,
  );
}

function readOperationSecurityRequirements(
  schema: Record<string, unknown>,
  operation: Record<string, unknown>,
) {
  if ("security" in operation) {
    return readSecurityRequirementNames(operation.security);
  }

  return readSecurityRequirementNames(schema.security);
}

function resolveLocalReference(
  schema: Record<string, unknown>,
  value: Record<string, unknown>,
) {
  const seen = new Set<string>();
  let aliasFields: Record<string, unknown> = {};
  let resolved = value;
  while (typeof resolved.$ref === "string" && resolved.$ref.startsWith("#/")) {
    const reference = resolved.$ref;
    if (seen.has(reference) || seen.size >= 128) return value;
    // Keep fields that the previous one-hop resolver exposed on intermediate aliases.
    if (seen.size) {
      aliasFields = {
        ...Object.fromEntries(
          Object.entries(resolved).filter(([key]) => key !== "$ref"),
        ),
        ...aliasFields,
      };
    }
    seen.add(reference);
    let pointer: string;
    try {
      pointer = decodeURIComponent(reference.slice(1));
    } catch {
      return value;
    }
    if (/~(?![01])/.test(pointer)) return value;
    let current: unknown = schema;
    for (const part of pointer.slice(1).split("/")) {
      const segment = part.replaceAll("~1", "/").replaceAll("~0", "~");
      if (
        (!isRecord(current) && !Array.isArray(current)) ||
        !Object.hasOwn(current, segment)
      )
        return value;
      current = (current as Record<string, unknown>)[segment];
    }
    if (!isRecord(current)) return value;
    resolved = current;
  }
  return Object.keys(aliasFields).length
    ? { ...resolved, ...aliasFields }
    : resolved;
}

function isSecurityParameterLocation(
  value: unknown,
): value is SecuritySchemeSummary["location"] {
  return value === "header" || value === "query" || value === "cookie";
}

function normalizeSecurityScheme(
  schema: Record<string, unknown>,
  name: string,
  value: unknown,
): SecuritySchemeSummary {
  const rawScheme = isRecord(value) ? resolveLocalReference(schema, value) : {};
  const rawType = readString(rawScheme.type);
  const location = isSecurityParameterLocation(rawScheme.in)
    ? rawScheme.in
    : "";
  const common = {
    bearerFormat: readString(rawScheme.bearerFormat),
    description: readString(rawScheme.description),
    location,
    name,
    parameterName: readString(rawScheme.name),
    scheme: readString(rawScheme.scheme).toLowerCase(),
  };

  if (rawType === "apiKey") {
    return { ...common, type: "apiKey" };
  }

  if (rawType === "http") {
    return { ...common, type: "http" };
  }

  if (rawType === "basic") {
    return { ...common, scheme: "basic", type: "http" };
  }

  if (rawType === "oauth2") {
    return { ...common, type: "oauth2" };
  }

  if (rawType === "openIdConnect") {
    return { ...common, type: "openIdConnect" };
  }

  return { ...common, type: "unsupported" };
}

export function extractSecuritySchemes(schema: Record<string, unknown>) {
  const components = isRecord(schema.components) ? schema.components : {};
  const definitions = isRecord(components.securitySchemes)
    ? components.securitySchemes
    : isRecord(schema.securityDefinitions)
      ? schema.securityDefinitions
      : {};

  return Object.entries(definitions).map(([name, value]) =>
    normalizeSecurityScheme(schema, name, value),
  );
}

export const DEFAULT_SERVER_URL = "https://api.example.com";

function readSwagger2ServerUrl(schema: Record<string, unknown>) {
  const host = readString(schema.host);

  if (!host) {
    return null;
  }

  const schemes = Array.isArray(schema.schemes)
    ? schema.schemes.filter((scheme) => scheme === "http" || scheme === "https")
    : [];
  const scheme = schemes.includes("https")
    ? "https"
    : schemes[0] === "http"
      ? "http"
      : "https";
  const basePath = readString(schema.basePath);
  const normalizedBasePath =
    basePath && !basePath.startsWith("/") ? `/${basePath}` : basePath;

  return `${scheme}://${host}${normalizedBasePath}`;
}

function resolveServerVariables(server: Record<string, unknown>) {
  const serverUrl = readString(server.url) || DEFAULT_SERVER_URL;
  const variables = isRecord(server.variables) ? server.variables : {};

  return serverUrl.replace(
    /\{([^{}]+)\}/g,
    (placeholder: string, variableName: string) => {
      const variable = variables[variableName];

      return isRecord(variable) && typeof variable.default === "string"
        ? variable.default
        : placeholder;
    },
  );
}

function readServerUrls(schema: Record<string, unknown>) {
  if (Array.isArray(schema.servers)) {
    const serverUrls = schema.servers
      .filter(isRecord)
      .map(resolveServerVariables);

    if (serverUrls.length > 0) {
      return Array.from(new Set(serverUrls));
    }
  }

  return [readSwagger2ServerUrl(schema) ?? DEFAULT_SERVER_URL];
}

function readServerUrl(schema: Record<string, unknown>) {
  return readServerUrls(schema)[0];
}

function formatExample(value: unknown) {
  if (value === undefined) {
    return "";
  }

  if (typeof value === "string") {
    return value;
  }

  return JSON.stringify(value, null, 2);
}

/** The value of the first usable entry of an examples map, following
 * references to components; entries that only link a file have none. */
function readExamplesMapValue(
  examples: unknown,
  rootSchema: Record<string, unknown>,
) {
  if (!isRecord(examples)) {
    return undefined;
  }

  for (const entry of Object.values(examples)) {
    const example = isRecord(entry)
      ? resolveLocalReference(rootSchema, entry)
      : undefined;

    if (example && example.value !== undefined) {
      return example.value;
    }
  }

  return undefined;
}

/** Like readFirstFormattedExample, on one line: the value goes in a URL. */
function readCompactExample(...values: unknown[]) {
  for (const value of values) {
    const example =
      value === undefined || typeof value === "string"
        ? (value ?? "")
        : JSON.stringify(value);

    if (example) {
      return example;
    }
  }

  return "";
}

function readFirstFormattedExample(...values: unknown[]) {
  for (const value of values) {
    const example = formatExample(value);

    if (example) {
      return example;
    }
  }

  return "";
}

type MediaTypeExample = {
  name: string;
  value: string;
};

function readMediaTypeExample(value: Record<string, unknown>) {
  if ("example" in value && value.example !== undefined) {
    return {
      name: "",
      value: formatExample(value.example),
    } satisfies MediaTypeExample;
  }

  if (!isRecord(value.examples)) {
    return null;
  }

  for (const [name, exampleConfig] of Object.entries(value.examples)) {
    if (isRecord(exampleConfig) && !("value" in exampleConfig)) {
      continue;
    }

    const rawExample = isRecord(exampleConfig)
      ? exampleConfig.value
      : exampleConfig;

    if (rawExample !== undefined) {
      return {
        name,
        value: formatExample(rawExample),
      } satisfies MediaTypeExample;
    }
  }

  return null;
}

function readSchemaDetails(
  value: unknown,
  mediaTypeExample: MediaTypeExample | null = null,
  rootSchema?: Record<string, unknown>,
): SchemaDetails {
  const rawSchema = isRecord(value) ? value : {};
  const schema = rootSchema
    ? resolveLocalReference(rootSchema, rawSchema)
    : rawSchema;
  const schemaProperties = isRecord(schema.properties) ? schema.properties : {};
  const properties = Object.keys(schemaProperties);
  const propertyTypes = Object.fromEntries(
    Object.entries(schemaProperties).map(([name, propertySchema]) => {
      const rawPropertySchema = isRecord(propertySchema) ? propertySchema : {};
      const resolvedPropertySchema = rootSchema
        ? resolveLocalReference(rootSchema, rawPropertySchema)
        : rawPropertySchema;
      const nestedProperties = isRecord(resolvedPropertySchema.properties)
        ? Object.keys(resolvedPropertySchema.properties)
        : [];

      return [
        name,
        readString(
          resolvedPropertySchema.type,
          nestedProperties.length > 0 ? "object" : "unknown",
        ),
      ];
    }),
  );
  const hasExplicitExample =
    Boolean(mediaTypeExample) ||
    ("example" in schema && schema.example !== undefined);

  return {
    example: mediaTypeExample
      ? mediaTypeExample.value
      : formatExample(schema.example),
    exampleName: mediaTypeExample?.name ?? "",
    hasExplicitExample,
    properties,
    propertyTypes,
    requiredProperties: readStringArray(schema.required),
    type: readString(schema.type, properties.length > 0 ? "object" : "unknown"),
  };
}

function readFiniteNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value)
    ? value
    : undefined;
}

function readExclusiveBound(exclusive: unknown, inclusive: unknown) {
  // OpenAPI 3.1 / JSON Schema: the exclusive bound is itself a number.
  const numericBound = readFiniteNumber(exclusive);
  if (numericBound !== undefined) {
    return numericBound;
  }

  // OpenAPI 3.0: a boolean flag that makes `minimum`/`maximum` exclusive.
  return exclusive === true ? readFiniteNumber(inclusive) : undefined;
}

function readNonNegativeInteger(value: unknown) {
  return typeof value === "number" && Number.isInteger(value) && value >= 0
    ? value
    : undefined;
}

function formatParameterOption(value: unknown) {
  if (typeof value === "string") {
    return value;
  }

  if (
    typeof value === "number" ||
    typeof value === "boolean" ||
    value === null
  ) {
    return String(value);
  }

  return formatExample(value);
}

/**
 * "X or null" written as anyOf/oneOf, as Pydantic writes optional values,
 * reads as X: its type, constraints and enum apply to any value sent.
 */
function unwrapNullableUnion(
  schema: Record<string, unknown>,
  rootSchema: Record<string, unknown>,
): Record<string, unknown> {
  for (const keyword of ["anyOf", "oneOf"]) {
    const branches = schema[keyword];

    if (schema.type !== undefined || !Array.isArray(branches)) {
      continue;
    }

    const concrete = branches
      .filter(isRecord)
      .map((branch) => resolveLocalReference(rootSchema, branch))
      .filter((branch) => branch.type !== "null");

    if (branches.length === 2 && concrete.length === 1) {
      const outer = { ...schema };
      delete outer[keyword];
      return { ...concrete[0], ...outer };
    }
  }

  return schema;
}

function normalizeParameters(
  value: unknown,
  rootSchema: Record<string, unknown>,
): EndpointParameter[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.reduce<EndpointParameter[]>((parameters, rawParameter) => {
    if (!isRecord(rawParameter)) {
      return parameters;
    }

    const parameter = resolveLocalReference(rootSchema, rawParameter);

    if (!isParameterLocation(parameter.in)) {
      return parameters;
    }

    // A parameter describes its value with either a schema or a content
    // map; the content form is sent as that media type, such as JSON text.
    const contentEntry = isRecord(parameter.schema)
      ? undefined
      : isRecord(parameter.content)
        ? Object.values(parameter.content).find(isRecord)
        : undefined;
    const rawParameterSchema = isRecord(parameter.schema)
      ? parameter.schema
      : contentEntry && isRecord(contentEntry.schema)
        ? contentEntry.schema
        : parameter;
    const parameterSchema = unwrapNullableUnion(
      resolveLocalReference(rootSchema, rawParameterSchema),
      rootSchema,
    );
    // A null default means "leave it out", not the text "null".
    const schemaDefault = parameterSchema.default ?? undefined;
    const enumValues = Array.isArray(parameterSchema.enum)
      ? Array.from(new Set(parameterSchema.enum.map(formatParameterOption)))
      : [];

    parameters.push({
      description: readString(parameter.description),
      enumValues: enumValues.length > 0 ? enumValues : undefined,
      example: contentEntry
        ? readCompactExample(
            parameter.example,
            readExamplesMapValue(parameter.examples, rootSchema),
            contentEntry.example,
            readExamplesMapValue(contentEntry.examples, rootSchema),
            parameterSchema.example,
            schemaDefault,
          )
        : readFirstFormattedExample(
            parameter.example,
            readExamplesMapValue(parameter.examples, rootSchema),
            parameterSchema.example,
            Array.isArray(parameterSchema.examples)
              ? parameterSchema.examples[0]
              : undefined,
            schemaDefault,
          ),
      exclusiveMaximum: readExclusiveBound(
        parameterSchema.exclusiveMaximum,
        parameterSchema.maximum,
      ),
      exclusiveMinimum: readExclusiveBound(
        parameterSchema.exclusiveMinimum,
        parameterSchema.minimum,
      ),
      location: parameter.in,
      maximum: readFiniteNumber(parameterSchema.maximum),
      maxLength: readNonNegativeInteger(parameterSchema.maxLength),
      minimum: readFiniteNumber(parameterSchema.minimum),
      minLength: readNonNegativeInteger(parameterSchema.minLength),
      // JSON Schema requires multipleOf to be strictly positive.
      multipleOf:
        (readFiniteNumber(parameterSchema.multipleOf) ?? 0) > 0
          ? (parameterSchema.multipleOf as number)
          : undefined,
      name: readString(parameter.name, "Unnamed parameter"),
      pattern: readString(parameterSchema.pattern),
      format:
        typeof parameterSchema.format === "string" && parameterSchema.format
          ? parameterSchema.format
          : undefined,
      required: parameter.required === true || parameter.in === "path",
      type: readSchemaType(parameterSchema.type),
      ...(contentEntry
        ? { style: "content" }
        : readParameterSerialization(parameter)),
    });

    return parameters;
  }, []);
}

function mergeParameters(
  sharedParameters: EndpointParameter[],
  operationParameters: EndpointParameter[],
): EndpointParameter[] {
  const parametersByKey = new Map<string, EndpointParameter>();

  [...sharedParameters, ...operationParameters].forEach((parameter) => {
    parametersByKey.set(`${parameter.location}:${parameter.name}`, parameter);
  });

  return Array.from(parametersByKey.values());
}

function normalizeRequestBodies(
  value: unknown,
  rootSchema: Record<string, unknown>,
): RequestBodySummary[] {
  if (!isRecord(value)) {
    return [];
  }

  const content = isRecord(value.content) ? value.content : {};

  return Object.entries(content).reduce<RequestBodySummary[]>(
    (requestBodies, [contentType, contentConfig]) => {
      if (!isRecord(contentConfig)) {
        return requestBodies;
      }

      requestBodies.push({
        contentType,
        description: readString(value.description),
        required: value.required === true,
        schema: readSchemaDetails(
          contentConfig.schema,
          readMediaTypeExample(contentConfig),
          rootSchema,
        ),
      });

      return requestBodies;
    },
    [],
  );
}

function readLegacyResponseExample(
  responseConfig: Record<string, unknown>,
  contentType: string,
) {
  if (!contentType || !isRecord(responseConfig.examples)) {
    return null;
  }

  if (!(contentType in responseConfig.examples)) {
    return null;
  }

  return {
    name: "",
    value: formatExample(responseConfig.examples[contentType]),
  } satisfies MediaTypeExample;
}

const HTTP_HEADER_NAME_PATTERN = /^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/;

function formatResponseHeaderValue(value: unknown) {
  return formatParameterOption(value)
    .replace(/[\r\n]+/g, " ")
    .trim();
}

function readResponseHeaderValue(
  header: Record<string, unknown>,
  schema: Record<string, unknown>,
) {
  const enumValue = Array.isArray(schema.enum) ? schema.enum[0] : undefined;

  for (const value of [
    header.example,
    schema.example,
    schema.default,
    enumValue,
  ]) {
    if (value !== undefined) {
      return formatResponseHeaderValue(value);
    }
  }

  switch (readString(schema.type).toLowerCase()) {
    case "boolean":
      return "false";
    case "integer":
    case "number":
      return "0";
    default:
      return "string";
  }
}

function normalizeResponseHeaders(
  value: unknown,
  rootSchema: Record<string, unknown>,
): ResponseHeaderSummary[] {
  if (!isRecord(value)) {
    return [];
  }

  return Object.entries(value).reduce<ResponseHeaderSummary[]>(
    (headers, [rawName, rawHeader]) => {
      const name = rawName.trim();

      if (!HTTP_HEADER_NAME_PATTERN.test(name) || !isRecord(rawHeader)) {
        return headers;
      }

      const header = resolveLocalReference(rootSchema, rawHeader);
      const rawHeaderSchema = isRecord(header.schema) ? header.schema : header;
      const headerSchema = resolveLocalReference(rootSchema, rawHeaderSchema);

      headers.push({
        description: readString(header.description),
        name,
        value: readResponseHeaderValue(header, headerSchema),
      });

      return headers;
    },
    [],
  );
}

function normalizeResponses(
  value: unknown,
  legacyContentTypes: string[],
  rootSchema: Record<string, unknown>,
): ResponseSummary[] {
  if (!isRecord(value)) {
    return [];
  }

  return Object.entries(value).reduce<ResponseSummary[]>(
    (responses, [status, rawResponseConfig]) => {
      if (!isRecord(rawResponseConfig)) {
        return responses;
      }

      const responseConfig = resolveLocalReference(
        rootSchema,
        rawResponseConfig,
      );

      const content = isRecord(responseConfig.content)
        ? responseConfig.content
        : {};
      const openApiContentTypes = Object.keys(content);
      const contentTypes =
        openApiContentTypes.length > 0
          ? openApiContentTypes
          : legacyContentTypes;
      const schemasByContentType = contentTypes.reduce<
        Record<string, SchemaDetails>
      >((schemas, contentType) => {
        const contentConfig = content[contentType];

        if (isRecord(contentConfig)) {
          schemas[contentType] = readSchemaDetails(
            contentConfig.schema,
            readMediaTypeExample(contentConfig),
            rootSchema,
          );
        } else if ("schema" in responseConfig) {
          schemas[contentType] = readSchemaDetails(
            responseConfig.schema,
            readLegacyResponseExample(responseConfig, contentType),
            rootSchema,
          );
        }

        return schemas;
      }, {});
      const firstContentType = contentTypes[0];
      const fallbackSchema =
        "schema" in responseConfig
          ? readSchemaDetails(responseConfig.schema, null, rootSchema)
          : null;

      responses.push({
        contentTypes,
        description: readString(responseConfig.description, "No description"),
        headers: normalizeResponseHeaders(responseConfig.headers, rootSchema),
        schema:
          (firstContentType && schemasByContentType[firstContentType]) ||
          fallbackSchema,
        schemasByContentType,
        status,
      });

      return responses;
    },
    [],
  );
}

export function selectDefaultResponse(responses: ResponseSummary[]) {
  return (
    responses.find((response) => response.status.trim() === "200") ||
    responses.find((response) =>
      /^2(?:\d{2}|xx)$/i.test(response.status.trim()),
    ) ||
    responses[0]
  );
}

// Backslash, double quote, `$`, and backtick all have special meaning inside
// a double-quoted shell string; left raw, a URL or header containing any of
// them (e.g. `say "hi"`) produces a cURL command with an unterminated quote
// or, worse, one that runs `$(...)`/backtick command substitution if pasted
// into a real shell. Interactive shells also expand "!" there ("!!" becomes the
// previous command) and keep a backslash before it, so it gets single quotes.
function escapeCurlDoubleQuoted(value: string) {
  return value.replace(/[\\"$`]/g, "\\$&").replace(/!+/g, `"'$&'"`);
}

/** The headers a request is sent with, each once, as Try it out sends them: a
 * Content-Type parameter overrides the body's type, and cookie parameters
 * replace a Cookie header. Names match regardless of case. */
export function resolveRequestHeaders(
  parameters: CurlParameter[],
  bodyContentType: string | null,
): Array<[string, string]> {
  const headers = new Map<string, [string, string]>();

  for (const { location, name, value } of parameters) {
    if (location === "header") {
      headers.set(name.toLowerCase(), [name, value]);
    }
  }

  const cookieHeader = buildCookieHeaderValue(parameters);

  if (cookieHeader) {
    headers.delete("cookie");
    headers.set("cookie", ["Cookie", cookieHeader]);
  }

  if (bodyContentType !== null && !headers.has("content-type")) {
    headers.set("content-type", ["Content-Type", bodyContentType]);
  }

  return [...headers.values()];
}

export function createCurlPreview(
  method: string,
  path: string,
  hasRequestBody: boolean,
  serverUrl = "https://api.example.com",
  parameters: CurlParameter[] = [],
  requestBody = "",
  contentType = "application/json",
) {
  const url = buildRequestUrl(serverUrl, path, parameters);
  const methodArgument = /^[A-Za-z0-9_-]+$/.test(method)
    ? method
    : `"${escapeCurlDoubleQuoted(method)}"`;
  const parts = [
    // `-X HEAD` only renames the method: curl still waits for the body that
    // Content-Length announces, so the command hangs. `-I` is a real HEAD.
    method.toUpperCase() === "HEAD" ? "curl -I" : `curl -X ${methodArgument}`,
    `"${escapeCurlDoubleQuoted(url)}"`,
  ];

  resolveRequestHeaders(
    parameters,
    hasRequestBody ? contentType : null,
  ).forEach(([name, value]) => {
    parts.push(
      `-H "${escapeCurlDoubleQuoted(name)}: ${escapeCurlDoubleQuoted(value)}"`,
    );
  });

  if (hasRequestBody) {
    const body = requestBody.trim() ? requestBody : "{...}";
    // A leading @ is payload text, never a local file or stdin reference.
    const dataOption = body.startsWith("@") ? "--data-raw" : "-d";

    parts.push(`${dataOption} '${body.replaceAll("'", "'\\''")}'`);
  }

  return parts.join(" \\\n  ");
}

export function createFetchPreview(
  method: string,
  path: string,
  hasRequestBody: boolean,
  serverUrl = "https://api.example.com",
  parameters: CurlParameter[] = [],
  requestBody = "",
  contentType = "application/json",
) {
  const url = buildRequestUrl(serverUrl, path, parameters);
  const headers = createRequestPreviewHeaders(
    parameters,
    hasRequestBody,
    contentType,
  );

  const options: Record<string, unknown> = {
    method: method.toUpperCase(),
  };

  if (Object.keys(headers).length > 0) {
    // Header pairs avoid special prototype-key handling in JavaScript and Headers.
    options.headers = Object.hasOwn(headers, "__proto__")
      ? Object.entries(headers)
      : headers;
  }

  if (hasRequestBody) {
    options.body = requestBody.trim() ? requestBody : "{...}";
  }

  return `fetch(${JSON.stringify(url)}, ${JSON.stringify(options, null, 2)});`;
}

function createRequestPreviewHeaders(
  parameters: CurlParameter[],
  hasRequestBody: boolean,
  contentType: string,
) {
  const headers: Record<string, string> = Object.create(null);

  for (const [name, value] of resolveRequestHeaders(
    parameters,
    hasRequestBody ? contentType : null,
  )) {
    headers[name] = value;
  }

  return headers;
}

export function createHttpPreview(
  method: string,
  path: string,
  hasRequestBody: boolean,
  serverUrl = "https://api.example.com",
  parameters: CurlParameter[] = [],
  requestBody = "",
  contentType = "application/json",
) {
  const url = buildRequestUrl(serverUrl, path, parameters).replace(
    /[\r\n]+/g,
    "",
  );
  const headers = createRequestPreviewHeaders(
    parameters,
    hasRequestBody,
    contentType,
  );
  const lines = [`${method.toUpperCase()} ${url} HTTP/1.1`];

  Object.entries(headers).forEach(([name, value]) => {
    lines.push(
      `${name.replace(/[\r\n]+/g, "")}: ${value.replace(/[\r\n]+/g, " ")}`,
    );
  });

  if (hasRequestBody) {
    lines.push("", requestBody.trim() ? requestBody : "{...}");
  }

  return lines.join("\n");
}

export function detectSchemaFormat(schemaText: string): SchemaFormat {
  const trimmedText = schemaText.trim();

  if (trimmedText.startsWith("{") || trimmedText.startsWith("[")) {
    return "json";
  }

  return "yaml";
}

export function parseSchemaText(schemaText: string, format: SchemaFormat) {
  if (format === "json") {
    return JSON.parse(schemaText);
  }

  const document = YAML.parseDocument(schemaText);

  if (document.errors.length > 0) {
    throw document.errors[0];
  }

  keepVersionText(document);
  return document.toJS();
}

export function extractEndpoints(schema: Record<string, unknown>) {
  const paths = isRecord(schema.paths) ? schema.paths : {};
  const serverUrl = readServerUrl(schema);

  return Object.entries(paths).flatMap(([path, pathConfig]) => {
    if (!isRecord(pathConfig)) {
      return [];
    }
    // Bundled Path Items retain references; explicit local fields remain authoritative.
    const resolvedPathConfig = {
      ...resolveLocalReference(schema, pathConfig),
      ...pathConfig,
    };

    const sharedParameters = normalizeParameters(
      resolvedPathConfig.parameters,
      schema,
    );

    return Object.entries(resolvedPathConfig).reduce<EndpointSummary[]>(
      (endpoints, [method, operation]) => {
        if (!HTTP_METHODS.has(method) || !isRecord(operation)) {
          return endpoints;
        }

        const requestBodies = normalizeRequestBodies(
          operation.requestBody,
          schema,
        );
        const operationProduces = readStringArray(operation.produces);
        const responses = normalizeResponses(
          operation.responses,
          operationProduces.length > 0
            ? operationProduces
            : readStringArray(schema.produces),
          schema,
        );
        const securityRequirements = readOperationSecurityRequirements(
          schema,
          operation,
        );
        const securityRequirementGroups =
          readOperationSecurityRequirementGroups(schema, operation);

        endpoints.push({
          deprecated: operation.deprecated === true,
          description: readString(operation.description),
          method: method.toUpperCase(),
          operationId: readString(operation.operationId),
          parameters: mergeParameters(
            sharedParameters,
            normalizeParameters(operation.parameters, schema),
          ),
          path,
          requestBodies,
          responses,
          secured: securityRequirements.length > 0,
          securityRequirementGroups,
          securityRequirements,
          serverUrl,
          summary: readString(operation.summary, "Untitled endpoint"),
          tags: readStringArray(operation.tags),
        });

        return endpoints;
      },
      [],
    );
  });
}

export function createEndpointStats(
  endpoints: EndpointSummary[],
): EndpointStats {
  const methodCounts = endpoints.reduce<Record<string, number>>(
    (counts, endpoint) => {
      counts[endpoint.method] = (counts[endpoint.method] ?? 0) + 1;
      return counts;
    },
    {},
  );
  const tagCounts = endpoints.reduce<Record<string, number>>(
    (counts, endpoint) => {
      new Set(endpoint.tags).forEach((tag) => {
        counts[tag] = (counts[tag] ?? 0) + 1;
      });

      return counts;
    },
    Object.create(null) as Record<string, number>,
  );

  return {
    deprecatedCount: endpoints.filter((endpoint) => endpoint.deprecated).length,
    endpointCount: endpoints.length,
    methodCounts,
    methods: Object.keys(methodCounts).sort(),
    requestBodyCount: endpoints.filter(
      (endpoint) => endpoint.requestBodies.length > 0,
    ).length,
    securedCount: endpoints.filter((endpoint) => endpoint.secured).length,
    tagCounts: { ...tagCounts },
    tags: Object.keys(tagCounts).sort((first, second) =>
      first.localeCompare(second),
    ),
  };
}

export function validateOpenApiSchema(value: unknown) {
  if (!isRecord(value)) {
    return "Schema must be an object.";
  }

  if (!value.openapi && !value.swagger) {
    return "Schema must include an openapi or swagger version.";
  }

  if (!isRecord(value.info) || !readString(value.info.title)) {
    return "Schema info.title is required.";
  }

  if (!isRecord(value.paths)) {
    return "Schema paths object is required.";
  }

  return "";
}

function getParseErrorPosition(schemaText: string, error: unknown) {
  let offset: number | undefined;

  if (error instanceof YAMLParseError) {
    offset = error.pos[0];
  } else if (error instanceof Error) {
    const offsetMatch = error.message.match(/\bat position\s+(\d+)/i);

    if (offsetMatch) {
      offset = Number(offsetMatch[1]);
    } else {
      const positionMatch = error.message.match(
        /\bline\s+(\d+)(?:,\s*|\s+)column\s+(\d+)/i,
      );

      if (positionMatch) {
        offset = getTextOffset(schemaText, {
          column: Number(positionMatch[2]),
          line: Number(positionMatch[1]),
        });
      }
    }
  }

  if (offset === undefined || !Number.isFinite(offset)) {
    return undefined;
  }

  const boundedOffset = Math.min(Math.max(offset, 0), schemaText.length);

  return {
    ...getTextPosition(schemaText, boundedOffset),
    offset: boundedOffset,
  };
}

export function parseOpenApiSchema(schemaText: string): OpenApiParseResult {
  const format = detectSchemaFormat(schemaText);

  try {
    const parsedSchema = parseSchemaText(schemaText, format);
    const validationError = validateOpenApiSchema(parsedSchema);

    if (validationError) {
      return {
        error: validationError,
        format,
        ok: false,
      };
    }

    const schema = parsedSchema as Record<string, unknown>;
    const info = schema.info as Record<string, unknown>;
    const serverUrls = readServerUrls(schema);
    const serverUrl = serverUrls[0];

    return {
      ok: true,
      value: {
        endpoints: extractEndpoints(schema),
        format,
        schema,
        securitySchemes: extractSecuritySchemes(schema),
        serverUrl,
        serverUrls,
        title: readString(info.title, "Untitled API"),
        version:
          typeof info.version === "number"
            ? String(info.version)
            : readString(info.version, "0.0.0"),
      },
    };
  } catch (error) {
    return {
      error:
        error instanceof Error
          ? error.message
          : "Unable to parse the OpenAPI schema.",
      errorPosition: getParseErrorPosition(schemaText, error),
      format,
      ok: false,
    };
  }
}

/** Lays out YAML the way YAML.stringify would (block collections, two-space
 * indentation) but from the document itself, so comments, quoting and
 * anchors survive. Returns null if the result would not read back the same. */
function isJsonText(sourceText: string) {
  if (detectSchemaFormat(sourceText.replace(/^\uFEFF/, "")) !== "json") {
    return false;
  }

  try {
    JSON.parse(sourceText.replace(/^\uFEFF/, ""));
    return true;
  } catch {
    return false;
  }
}

function formatYamlText(sourceText: string) {
  if (/^\s*[{[]/.test(sourceText.replace(/^\uFEFF/, ""))) return null;
  const document = YAML.parseDocument(sourceText);
  if (document.errors.length > 0) return null;
  YAML.visit(document, {
    Map: (_, node) => {
      node.flow = false;
    },
    Seq: (_, node) => {
      node.flow = false;
    },
  });
  const text = document.toString();
  const reread = YAML.parseDocument(text);
  return reread.errors.length === 0 &&
    JSON.stringify(reread.toJS()) === JSON.stringify(document.toJS())
    ? text
    : null;
}

/** Re-indents JSON text like JSON.stringify(value, null, 2), but copies every
 * number and string exactly as written: parsing first would round integers
 * beyond 2^53 (such as 64-bit IDs) and rewrite 19.90 as 19.9. The text must
 * already be valid JSON. */
function formatJsonText(sourceText: string) {
  const text = sourceText.replace(/^\uFEFF/, "");
  let output = "";
  let depth = 0;
  const newline = () => "\n" + "  ".repeat(depth);

  for (let i = 0; i < text.length; i++) {
    const c = text[i];

    if (c === '"') {
      let end = i + 1;
      while (text[end] !== '"') end += text[end] === "\\" ? 2 : 1;
      output += text.slice(i, end + 1);
      i = end;
    } else if (c === "{" || c === "[") {
      const close = c === "{" ? "}" : "]";
      let next = i + 1;
      while (/\s/.test(text[next])) next++;
      if (text[next] === close) {
        output += c + close;
        i = next;
      } else {
        depth++;
        output += c + newline();
      }
    } else if (c === "}" || c === "]") {
      depth--;
      output += newline() + c;
    } else if (c === ",") {
      output += "," + newline();
    } else if (c === ":") {
      output += ": ";
    } else if (!/\s/.test(c)) {
      output += c;
    }
  }

  return output;
}

/** A number written into JSON output exactly as its source spelled it. */
class SourceNumber {
  constructor(readonly text: string) {}
}

/** JSON.stringify(value, null, 2), plus SourceNumber values. */
function writeJson(value: unknown, depth = 0): string {
  if (value instanceof SourceNumber) return value.text;
  const inner = "\n" + "  ".repeat(depth + 1);
  const close = "\n" + "  ".repeat(depth);
  if (Array.isArray(value)) {
    return value.length === 0
      ? "[]"
      : `[${inner}${value.map((item) => writeJson(item ?? null, depth + 1)).join(`,${inner}`)}${close}]`;
  }
  if (value !== null && typeof value === "object") {
    const entries = Object.entries(value).filter(
      ([, item]) => item !== undefined,
    );
    return entries.length === 0
      ? "{}"
      : `{${inner}${entries.map(([key, item]) => `${JSON.stringify(key)}: ${writeJson(item, depth + 1)}`).join(`,${inner}`)}${close}}`;
  }
  return JSON.stringify(value) ?? "null";
}

const sameJson = (left: unknown, right: unknown) =>
  JSON.stringify(left) === JSON.stringify(right);

/** YAML to JSON, writing each number as the YAML spelled it, so integers
 * beyond 2^53 (such as 64-bit IDs) are not rounded. */
function yamlToJsonText(sourceText: string, schema: unknown) {
  const document = YAML.parseDocument(sourceText);
  if (document.errors.length > 0) return null;
  keepVersionText(document);
  YAML.visit(document, {
    Scalar: (_, node) => {
      if (
        typeof node.value === "number" &&
        node.source !== undefined &&
        /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][-+]?\d+)?$/.test(node.source)
      )
        node.value = new SourceNumber(node.source);
    },
  });
  const text = writeJson(document.toJS());
  return sameJson(JSON.parse(text), schema) ? text : null;
}

/** JSON to YAML with integers read exactly, so none are rounded. */
function jsonToYamlText(sourceText: string, schema: unknown) {
  const document = YAML.parseDocument(sourceText.replace(/^\uFEFF/, ""), {
    intAsBigInt: true,
  });
  if (document.errors.length > 0) return null;
  YAML.visit(document, {
    Map: (_, node) => {
      node.flow = node.items.length === 0;
    },
    Seq: (_, node) => {
      node.flow = node.items.length === 0;
    },
    Scalar: (_, node) => {
      node.type = undefined;
    },
  });
  const text = document.toString();
  return sameJson(YAML.parse(text), schema) ? text : null;
}

/** With the editor's text as sourceText, formatting keeps YAML comments and
 * every number exactly as written, also when switching between YAML and JSON. */
export function formatOpenApiSchema(
  schema: Record<string, unknown>,
  format: SchemaFormat,
  sourceText?: string,
) {
  const sourceIsJson = sourceText !== undefined && isJsonText(sourceText);

  if (format === "json") {
    if (sourceText === undefined) return JSON.stringify(schema, null, 2);
    return sourceIsJson
      ? formatJsonText(sourceText)
      : (yamlToJsonText(sourceText, schema) ?? JSON.stringify(schema, null, 2));
  }

  if (sourceText === undefined) return YAML.stringify(schema);
  return (
    (sourceIsJson
      ? jsonToYamlText(sourceText, schema)
      : formatYamlText(sourceText)) ?? YAML.stringify(schema)
  );
}
