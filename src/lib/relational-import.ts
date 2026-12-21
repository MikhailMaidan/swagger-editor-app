import { readTransformSource } from "./api-transform";
import { isJsonMediaType } from "./request-body";
import {
  DesignError,
  MAX_ENTITIES,
  MAX_FIELDS,
  MAX_TOTAL_FIELDS,
  isKeyType,
  sqlName,
  type DesignEntity,
  type DesignField,
  type DesignNotice,
  type RelationalDesign,
  type ScalarKind,
} from "./relational-design";

type Obj = Record<string, unknown>;
const object = (v: unknown): Obj =>
  v !== null && typeof v === "object" && !Array.isArray(v) ? (v as Obj) : {};
const string = (v: unknown) => (typeof v === "string" ? v : "");
const types = (v: Obj) => (Array.isArray(v.type) ? v.type : [v.type]);
function kindOf(v: Obj) {
  const choices = types(v).filter((t) => t !== "null");
  return choices.length === 1 ? choices[0] : undefined;
}
function nullable(v: Obj) {
  return (
    v.nullable === true || v["x-nullable"] === true || types(v).includes("null")
  );
}
function scalar(v: Obj): ScalarKind {
  if (v.oneOf || v.anyOf || v.allOf || v.$ref) return "json";
  switch (kindOf(v)) {
    case "boolean":
      return "boolean";
    case "number":
      return "number";
    case "integer":
      return "integer";
    case "string":
      if (v.format === "uuid") return "uuid";
      if (v.format === "date") return "date";
      if (v.format === "date-time") return "timestamp";
      return "text";
    default:
      return "json";
  }
}

function boundedName(name: string) {
  if (!name || name.length > 512 || /[\u0000-\u001f\u007f]/.test(name))
    throw new DesignError("limit");
  return name;
}

// Keep references as edges. Only expand inheritance and wrapper objects,
// so a self-referencing property never causes a recursive table expansion.
export function importRelationalDesign(text: string): RelationalDesign {
  let source;
  try {
    source = readTransformSource(text, { readOnly: true });
  } catch {
    throw new DesignError("source");
  }
  const root = object(source.document);
  const notices: DesignNotice[] = [];
  function notice(code: DesignNotice["code"], path: string) {
    if (notices.length >= MAX_TOTAL_FIELDS) throw new DesignError("limit");
    notices.push({ code, path: path.slice(0, 1025) });
  }
  let remaining = 80000;
  function spend(n = 1) {
    remaining -= n;
    if (remaining < 0) throw new DesignError("limit");
  }
  function pointer(ref: string): Obj | undefined {
    if (!ref.startsWith("#/") || ref.length > 4096) return;
    let part: unknown = root;
    try {
      for (const raw of decodeURIComponent(ref.slice(2)).split("/")) {
        spend();
        const key = raw.replace(/~1/g, "/").replace(/~0/g, "~");
        if (!part || typeof part !== "object" || !Object.hasOwn(part, key))
          return;
        part = (part as Obj)[key];
      }
    } catch (error) {
      if (error instanceof DesignError) throw error;
      return;
    }
    if (part && typeof part === "object" && !Array.isArray(part))
      return part as Obj;
  }
  function resolve(v: unknown, path: string) {
    let node = object(v);
    const seen = new Set<Obj>();
    while (typeof node.$ref === "string") {
      const next = pointer(node.$ref);
      if (!next || seen.has(next) || seen.size >= 32) {
        notice("unresolved", path);
        return {};
      }
      seen.add(next);
      node = next;
    }
    return node;
  }

  const candidates = new Map<
    string,
    { properties: Map<string, Obj>; required: Set<string> }
  >();
  const models = new Map<Obj, string>();
  const definitions = object(
    root.swagger ? root.definitions : object(root.components).schemas,
  );
  function collect(name: string, raw: Obj, named: boolean) {
    const properties = new Map<string, Obj>(),
      required = new Set<string>(),
      active = new Set<Obj>();
    function visit(node: Obj) {
      spend();
      if (active.has(node) || active.size >= 32) {
        notice("composition", name);
        return;
      }
      active.add(node);
      if (typeof node.$ref === "string") {
        const parent = pointer(node.$ref);
        if (parent) visit(parent);
        else notice("unresolved", name);
      }
      if (Array.isArray(node.allOf))
        for (const base of node.allOf) visit(object(base));
      if (node.oneOf || node.anyOf) notice("composition", name);
      if (Array.isArray(node.required)) {
        spend(node.required.length);
        for (const key of node.required)
          if (typeof key === "string") required.add(key);
      }
      const entries = Object.entries(object(node.properties));
      spend(entries.length);
      for (const [key, prop] of entries) {
        if (properties.has(key)) notice("merged", name + "." + key);
        properties.set(boundedName(key), object(prop));
      }
      active.delete(node);
    }
    visit(raw);
    if (!properties.size) {
      if (named) notice("skipped", name);
      return;
    }
    if (properties.size > MAX_FIELDS || candidates.size >= MAX_ENTITIES)
      throw new DesignError("limit");
    let origin = boundedName(name);
    for (let i = 2; candidates.has(origin); i++)
      origin = boundedName(name + " (" + i + ")");
    candidates.set(origin, { properties, required });
    if (named) models.set(raw, origin);
  }
  for (const [name, model] of Object.entries(definitions))
    collect(name, object(model), true);

  // One JSON representation per operation input or successful response.
  function inline(name: string, wrapper: Obj) {
    const media = Object.entries(object(wrapper.content));
    spend(media.length + 1);
    const rep = media.find(([type]) => isJsonMediaType(type));
    let schema = object(rep ? object(rep[1]).schema : wrapper.schema);
    if (kindOf(schema) === "array") schema = object(schema.items);
    if (
      typeof schema.$ref === "string" &&
      models.has(pointer(schema.$ref) ?? {})
    )
      return;
    if (schema.properties || schema.allOf || schema.$ref)
      collect(name, schema, false);
  }
  for (const [path, item] of Object.entries(object(root.paths))) {
    const pathItem = resolve(item, path);
    const operations = Object.entries(pathItem);
    spend(operations.length);
    for (const [method, op] of operations) {
      if (
        !/^(get|post|put|patch|delete|head|options|trace|query)$/.test(method)
      )
        continue;
      const operation = object(op);
      const label = method.toUpperCase() + " " + path;
      if (operation.requestBody)
        inline(label + " request", resolve(operation.requestBody, label));
      if (root.swagger) {
        for (const params of [operation.parameters, pathItem.parameters]) {
          if (!Array.isArray(params)) continue;
          spend(params.length);
          const body = params
            .map((p) => resolve(p, label))
            .find((p) => p.in === "body");
          if (body) {
            inline(label + " request", body);
            break;
          }
        }
      }
      for (const [status, response] of Object.entries(
        object(operation.responses),
      )) {
        spend();
        if (/^2(\d\d|XX)$/i.test(status))
          inline(label + " " + status, resolve(response, label));
      }
    }
  }
  if (!candidates.size) throw new DesignError("empty");
  const tables = new Set<string>(),
    entities: DesignEntity[] = [];
  let count = 0;
  for (const [origin, candidate] of candidates) {
    count += candidate.properties.size;
    if (count > MAX_TOTAL_FIELDS) throw new DesignError("limit");
    entities.push({
      source: origin,
      name: sqlName(origin, tables, "model"),
      key: null,
      included: true,
      fields: [],
    });
  }
  for (const entity of entities) {
    const { properties, required } = candidates.get(entity.source)!;
    const names = new Set<string>();
    for (const [key, raw] of properties) {
      const path = entity.source + "." + key;
      const resolved = resolve(raw, path);
      const many = kindOf(resolved) === "array";
      const child = many ? object(resolved.items) : raw;
      const ref = string(child.$ref);
      const model = ref ? pointer(ref) : undefined;
      const target =
        model && !raw.oneOf && !raw.anyOf && !raw.allOf
          ? models.get(model)
          : undefined;
      const kind = target ? (many ? "list" : "reference") : scalar(resolved);
      if (kind === "json") notice("json", path);
      const name =
        kind === "list"
          ? sqlName(entity.name + "_" + key, tables, "items")
          : sqlName(
              kind === "reference" && !/(?:_id|Id|ID)$/.test(key)
                ? key + "_id"
                : key,
              names,
              "field",
            );
      const field: DesignField = {
        source: key,
        name,
        included: true,
        kind,
        target: target ?? "",
        required: required.has(key) && !nullable(raw) && !nullable(resolved),
        index: kind === "reference" ? "index" : "none",
      };
      entity.fields.push(field);
      if (
        entity.key === null &&
        /^id$/i.test(key) &&
        isKeyType(kind) &&
        field.required
      )
        entity.key = key;
    }
  }
  return { title: boundedName(source.title), entities, notices };
}

export const DESIGN_EXAMPLE = JSON.stringify({
  openapi: "3.1.0",
  info: { title: "Reading room", version: "1.0.0" },
  paths: {},
  components: {
    schemas: {
      Book: {
        type: "object",
        required: ["id", "title", "publisher"],
        properties: {
          id: { type: "string", format: "uuid" },
          title: { type: "string" },
          published: { type: "string", format: "date" },
          publisher: { $ref: "#/components/schemas/Publisher" },
          authors: {
            type: "array",
            items: { $ref: "#/components/schemas/Author" },
          },
          tags: { type: "array", items: { type: "string" } },
        },
      },
      Publisher: {
        type: "object",
        required: ["id", "name"],
        properties: { id: { type: "integer" }, name: { type: "string" } },
      },
      Author: {
        type: "object",
        required: ["name"],
        properties: {
          name: { type: "string" },
          biography: { type: ["string", "null"] },
        },
      },
    },
  },
});
