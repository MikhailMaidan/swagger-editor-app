import type {
  GuardMedia,
  GuardOperation,
  GuardParameter,
  GuardPolicy,
  GuardSchema,
} from "./guard-runtime";
import {
  createSchemaConverter,
  resolve,
  swaggerSchema,
  type McpIssueCode,
} from "./mcp-tools";

export type GuardCompilation = {
  policy: GuardPolicy;
  /** Origin of the first server URL, when the document has one. */
  upstream: string;
  /** Parts of the contract that will not be checked. */
  gaps: ("external-ref" | "schema-limit" | "operation-limit")[];
};

export const MAX_GUARD_OPERATIONS = 1_000;
const METHODS = [
  "get",
  "put",
  "post",
  "delete",
  "options",
  "head",
  "patch",
  "trace",
];

type Json = Record<string, unknown>;
const isObject = (value: unknown): value is Json =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const object = (value: unknown): Json => (isObject(value) ? value : {});
const text = (value: unknown) => (typeof value === "string" ? value : "");

function readServer(root: Json) {
  const server = object(
    Array.isArray(root.servers) ? root.servers[0] : undefined,
  );
  let url = text(server.url).replace(/\{([^{}]+)\}/g, (match, name) =>
    String(object(object(server.variables)[name]).default ?? match),
  );
  if (!url && (root.host || root.basePath)) {
    const schemes = Array.isArray(root.schemes) ? root.schemes : [];
    const scheme = schemes.includes("https")
      ? "https"
      : (schemes[0] ?? "https");
    url = root.host
      ? `${scheme}://${text(root.host)}${text(root.basePath)}`
      : text(root.basePath);
  }
  const absolute = /^https?:\/\/[^/?#]+/i.exec(url)?.[0] ?? "";
  const basePath = url.slice(absolute.length).replace(/\/+$/, "");
  return {
    upstream: absolute,
    basePath: basePath && !basePath.startsWith("/") ? `/${basePath}` : basePath,
  };
}

/** Turns an OpenAPI or Swagger document into the rules the guard enforces. */
export function compileGuardPolicy(document: unknown): GuardCompilation {
  const root = object(document);
  const issues = new Set<McpIssueCode>();
  // Requests and responses see different properties, so their $defs differ.
  const request = createSchemaConverter(root, issues, "readOnly");
  const response = createSchemaConverter(root, issues, "writeOnly");
  const renamed = (schema: unknown): unknown =>
    Array.isArray(schema)
      ? schema.map(renamed)
      : isObject(schema)
        ? Object.fromEntries(
            Object.entries(schema).map(([key, value]) => [
              key,
              key === "$ref" && typeof value === "string"
                ? value.replace("#/$defs/", "#/$defs/response.")
                : renamed(value),
            ]),
          )
        : schema;
  const toRequest = (schema: unknown) => request.convert(schema);
  const toResponse = (schema: unknown) =>
    renamed(response.convert(schema)) as GuardSchema;

  const schemes = object(
    object(root.components).securitySchemes ?? root.securityDefinitions,
  );
  const readSecurity = (requirements: unknown): GuardOperation["security"] => {
    if (!Array.isArray(requirements)) return [];
    // An empty requirement makes credentials optional.
    if (requirements.some((item) => !Object.keys(object(item)).length))
      return [];
    return requirements.map((requirement) =>
      Object.keys(object(requirement)).flatMap((id) => {
        const scheme = resolve(root, schemes[id]);
        if (scheme.type === "apiKey")
          return scheme.in === "header" ||
            scheme.in === "query" ||
            scheme.in === "cookie"
            ? [{ in: scheme.in, name: text(scheme.name) } as const]
            : [];
        // Client certificates leave no trace in the request.
        return scheme.type === "mutualTLS"
          ? []
          : [{ in: "header", name: "authorization" } as const];
      }),
    );
  };

  const readContent = (
    content: unknown,
    convert: (schema: unknown) => GuardSchema,
  ): GuardMedia[] =>
    Object.entries(object(content)).map(([type, media]) => ({
      type: type.split(";")[0].trim().toLowerCase(),
      schema: convert(object(media).schema),
    }));

  const operations: GuardOperation[] = [];
  const gaps = new Set<GuardCompilation["gaps"][number]>();

  for (const [path, rawItem] of Object.entries(object(root.paths))) {
    if (!path.startsWith("/")) continue;
    const item = resolve(root, rawItem);
    if (typeof object(rawItem).$ref === "string" && !Object.keys(item).length)
      gaps.add("external-ref");
    for (const method of METHODS) {
      if (!isObject(item[method])) continue;
      if (operations.length >= MAX_GUARD_OPERATIONS) {
        gaps.add("operation-limit");
        break;
      }
      const operation = item[method] as Json;
      const merged = new Map<string, Json>();
      for (const list of [item.parameters, operation.parameters])
        for (const raw of Array.isArray(list) ? list : []) {
          const parameter = resolve(root, raw);
          if (text(parameter.name))
            merged.set(`${parameter.in}:${parameter.name}`, parameter);
          else if (text(object(raw).$ref)) gaps.add("external-ref");
        }

      const parameters: GuardParameter[] = [];
      let body: GuardOperation["body"];
      const form: Json[] = [];
      const consumes = (operation.consumes ?? root.consumes) as unknown;
      const produces = (operation.produces ?? root.produces) as unknown;
      const types = (value: unknown) =>
        Array.isArray(value) && value.length
          ? value.map((type) => text(type).split(";")[0].toLowerCase())
          : ["application/json"];

      for (const parameter of merged.values()) {
        const location = parameter.in;
        if (location === "formData") form.push(parameter);
        if (location === "body") {
          const schema = toRequest(parameter.schema);
          body = {
            required: parameter.required === true,
            media: types(consumes).map((type) => ({ type, schema })),
          };
        }
        if (
          location !== "path" &&
          location !== "query" &&
          location !== "header" &&
          location !== "cookie"
        )
          continue;
        const name = text(parameter.name);
        // Content negotiation and authentication are checked elsewhere.
        if (
          location === "header" &&
          /^(accept|content-type|authorization)$/i.test(name)
        )
          continue;
        const json =
          parameter.schema === undefined && parameter.content !== undefined;
        const media = object(Object.values(object(parameter.content))[0]);
        const fallback =
          location === "query" || location === "cookie" ? "form" : "simple";
        const collection = text(parameter.collectionFormat);
        const swagger = typeof parameter.type === "string";
        const style =
          text(parameter.style) ||
          (collection === "pipes"
            ? "pipeDelimited"
            : collection === "ssv"
              ? "spaceDelimited"
              : fallback);
        parameters.push({
          name,
          in: location,
          required: parameter.required === true || location === "path",
          style,
          explode:
            typeof parameter.explode === "boolean"
              ? parameter.explode
              : swagger
                ? collection === "multi"
                : style === "form",
          schema: toRequest(
            parameter.schema ??
              (json ? media.schema : swaggerSchema(parameter)),
          ),
          ...(json ? { json: true } : {}),
        });
      }

      if (form.length) {
        const schema = toRequest({
          type: "object",
          properties: Object.fromEntries(
            form
              .filter((field) => field.type !== "file")
              .map((field) => [text(field.name), swaggerSchema(field)]),
          ),
          required: form
            .filter((field) => field.required && field.type !== "file")
            .map((field) => field.name),
        });
        const multipart = form.some((field) => field.type === "file");
        body = {
          required: form.some((field) => field.required),
          media: [
            {
              type: multipart
                ? "multipart/form-data"
                : "application/x-www-form-urlencoded",
              schema,
            },
          ],
        };
      }
      if (operation.requestBody !== undefined) {
        const source = resolve(root, operation.requestBody);
        const media = readContent(source.content, toRequest);
        if (media.length) body = { required: source.required === true, media };
        else if (text(object(operation.requestBody).$ref))
          gaps.add("external-ref");
      }

      const responses: GuardOperation["responses"] = {};
      for (const [status, raw] of Object.entries(object(operation.responses))) {
        if (status.startsWith("x-")) continue;
        const source = resolve(root, raw);
        responses[status.toUpperCase() === "DEFAULT" ? "default" : status] =
          source.schema !== undefined
            ? types(produces).map((type) => ({
                type,
                schema: toResponse(source.schema),
              }))
            : readContent(source.content, toResponse);
      }

      operations.push({
        method: method.toUpperCase(),
        path,
        parameters,
        ...(body ? { body } : {}),
        responses,
        security: readSecurity(operation.security ?? root.security),
      });
    }
  }

  for (const issue of issues)
    if (issue === "external-ref" || issue === "schema-limit") gaps.add(issue);
  const server = readServer(root);
  return {
    policy: {
      title: text(object(root.info).title) || "API",
      basePath: server.basePath,
      operations,
      defs: {
        ...(request.defs as Record<string, GuardSchema>),
        ...Object.fromEntries(
          Object.entries(response.defs).map(([name, schema]) => [
            `response.${name}`,
            renamed(schema) as GuardSchema,
          ]),
        ),
      },
    },
    upstream: server.upstream,
    gaps: [...gaps],
  };
}
