/** OpenAPI Overlay Specification (1.0, 1.1 and 1.2 action semantics) on top
 * of the RFC 9535 JSONPath engine: parse and validate overlay documents,
 * apply them to the editor's OpenAPI description with a per-action report,
 * and generate an overlay that reproduces edits made since a baseline. */
import YAML from "yaml";
import {
  MAX_TRANSFORM_BYTES,
  TransformError,
  cloneJson,
  describeTransformChanges,
  equalJson,
  type JsonValue,
  type TransformChange,
  type TransformSource,
} from "./api-transform";
import { toJsonPointer } from "./example-validation";
import {
  JsonPathError,
  formatNormalizedPath,
  parseJsonPath,
  queryJsonPath,
  type JsonPathLocation,
  type JsonPathNode,
  type ParsedJsonPath,
} from "./jsonpath";
import { parseOpenApiSchema, type SchemaFormat } from "./openapi";
import { previewJsonValue } from "./response-data-explorer";
import { getByteSize } from "./text-encoding";
import { keepVersionText } from "./yaml-version";

export const MAX_OVERLAY_ACTIONS = 500;
export const MAX_REPORTED_PATHS = 25;
export const MAX_QUERY_RESULTS = 200;

export type OverlayVersion = "1.0" | "1.1" | "1.2";
export type OverlayErrorCode =
  | "parse"
  | "limit"
  | "structure"
  | "version"
  | "info"
  | "actions"
  | "field"
  | "target"
  | "copyQuery"
  | "both"
  | "reusable"
  | "copyVersion"
  | "copySource"
  | "mixed"
  | "updateType"
  | "primitiveTarget"
  | "incompatible"
  | "root"
  | "result"
  | "source"
  | "noChanges";

export class OverlayError extends Error {
  constructor(
    public code: OverlayErrorCode,
    /** Zero-based action index, when the problem belongs to one action. */
    public action: number | null = null,
    /** Technical detail shown verbatim, e.g. a field name or path. */
    public detail = "",
    /** One-based location within a multiline JSONPath expression. */
    public queryLocation?: { line: number; column: number },
  ) {
    super(code);
    this.name = "OverlayError";
  }
}

export type OverlayActionKind = "update" | "copy" | "remove" | "none";
export type OverlayAction = {
  target: string;
  query: ParsedJsonPath;
  description: string;
  kind: OverlayActionKind;
  update?: JsonValue;
  copy?: string;
  copyQuery?: ParsedJsonPath;
};
export type OverlayDocument = {
  version: OverlayVersion;
  versionText: string;
  title: string;
  infoVersion: string;
  extends: string;
  actions: OverlayAction[];
};
export type OverlayWarning = "noMatch" | "noOp" | "legacyPrimitive";
export type OverlayActionReport = {
  index: number;
  kind: OverlayActionKind;
  target: string;
  description: string;
  matched: number;
  paths: string[];
  warning: OverlayWarning | null;
};
export type OverlayPreview = {
  source: TransformSource;
  overlay: OverlayDocument;
  document: JsonValue;
  actions: OverlayActionReport[];
  changes: TransformChange[];
  truncated: boolean;
};

type JsonObject = { [key: string]: JsonValue };
const isObject = (value: unknown): value is JsonObject =>
  value !== null && typeof value === "object" && !Array.isArray(value);
const isPrimitive = (value: JsonValue) =>
  value === null || typeof value !== "object";
const extension = (key: string) => key.startsWith("x-");

/** Own data property, so a member named "__proto__" stays plain data. */
function setOwn(target: JsonObject, key: string, value: JsonValue) {
  Object.defineProperty(target, key, {
    configurable: true,
    enumerable: true,
    value,
    writable: true,
  });
}

function readStructuredText(text: string): unknown {
  if (getByteSize(text) > MAX_TRANSFORM_BYTES) throw new OverlayError("limit");
  const trimmed = text.replace(/^\uFEFF/, "").trimStart();
  try {
    if (/^[{[]/.test(trimmed)) {
      // Text starting with { or [ is usually JSON, but flow-style YAML such
      // as {overlay: 1.1.0, ...} is valid too; YAML is a superset of JSON.
      let json: unknown;
      let isJson = true;
      try {
        json = JSON.parse(trimmed);
      } catch {
        isJson = false;
      }
      if (isJson) return cloneJson(json);
    }
    const parsed = YAML.parseDocument(text, { uniqueKeys: true });
    if (parsed.errors.length || parsed.warnings.length)
      throw new OverlayError("parse");
    keepVersionText(parsed);
    return cloneJson(parsed.toJS({ maxAliasCount: 50 }));
  } catch (error) {
    if (error instanceof OverlayError) throw error;
    if (error instanceof TransformError && error.code === "limit")
      throw new OverlayError("limit");
    throw new OverlayError("parse");
  }
}

function compileActionQuery(
  text: unknown,
  action: number,
  field: "target" | "copy",
): ParsedJsonPath {
  if (typeof text !== "string" || !text)
    throw new OverlayError("structure", action, field);
  try {
    return parseJsonPath(text);
  } catch (error) {
    if (error instanceof JsonPathError)
      throw new OverlayError(
        field === "copy" ? "copyQuery" : "target",
        action,
        `${text} (${error.code}, ${error.characterNumber(text)})`,
        error.code !== "limit" && /[\r\n]/.test(text)
          ? error.lineAndColumn(text)
          : undefined,
      );
    throw error;
  }
}

/** Validates an already parsed overlay object. */
export function validateOverlay(value: unknown): OverlayDocument {
  if (!isObject(value)) throw new OverlayError("structure");
  const versionText = value.overlay;
  const versionMatch =
    typeof versionText === "string"
      ? /^1\.([012])\.\d+$/.exec(versionText)
      : null;
  if (!versionMatch)
    throw new OverlayError("version", null, String(versionText ?? ""));
  const version = `1.${versionMatch[1]}` as OverlayVersion;
  const rootFields = new Set(["overlay", "info", "extends", "actions"]);
  if (version === "1.2") {
    rootFields.add("$self");
    rootFields.add("components");
  }
  for (const key of Object.keys(value))
    if (!rootFields.has(key) && !extension(key))
      throw new OverlayError("field", null, key);
  const info = value.info;
  if (
    !isObject(info) ||
    typeof info.title !== "string" ||
    typeof info.version !== "string" ||
    (info.description !== undefined && typeof info.description !== "string") ||
    Object.keys(info).some(
      (key) =>
        !["title", "version", "description"].includes(key) && !extension(key),
    )
  )
    throw new OverlayError("info");
  if (value.extends !== undefined && typeof value.extends !== "string")
    throw new OverlayError("structure", null, "extends");
  const actions = value.actions;
  if (
    !Array.isArray(actions) ||
    actions.length === 0 ||
    actions.length > MAX_OVERLAY_ACTIONS
  )
    throw new OverlayError(
      Array.isArray(actions) && actions.length > MAX_OVERLAY_ACTIONS
        ? "limit"
        : "actions",
    );
  const allowed = new Set(["target", "description", "update", "remove"]);
  if (version !== "1.0") allowed.add("copy");
  return {
    version,
    versionText: versionText as string,
    title: info.title,
    infoVersion: info.version,
    extends: typeof value.extends === "string" ? value.extends : "",
    actions: actions.map((raw, index): OverlayAction => {
      if (!isObject(raw)) throw new OverlayError("structure", index);
      if (Object.hasOwn(raw, "$ref")) throw new OverlayError("reusable", index);
      for (const key of Object.keys(raw)) {
        if (key === "copy" && version === "1.0")
          throw new OverlayError("copyVersion", index);
        if (!allowed.has(key) && !extension(key))
          throw new OverlayError("field", index, key);
      }
      const query = compileActionQuery(raw.target, index, "target");
      if (raw.description !== undefined && typeof raw.description !== "string")
        throw new OverlayError("structure", index, "description");
      if (raw.remove !== undefined && typeof raw.remove !== "boolean")
        throw new OverlayError("structure", index, "remove");
      const hasUpdate = Object.hasOwn(raw, "update");
      const hasCopy = Object.hasOwn(raw, "copy");
      const base = {
        target: raw.target as string,
        query,
        description: (raw.description as string | undefined) ?? "",
      };
      if (raw.remove === true) return { ...base, kind: "remove" };
      if (hasUpdate && hasCopy) throw new OverlayError("both", index);
      if (hasUpdate) return { ...base, kind: "update", update: raw.update };
      if (hasCopy) {
        if (typeof raw.copy !== "string")
          throw new OverlayError("structure", index, "copy");
        return {
          ...base,
          kind: "copy",
          copy: raw.copy,
          copyQuery: compileActionQuery(raw.copy, index, "copy"),
        };
      }
      return { ...base, kind: "none" };
    }),
  };
}

export function parseOverlay(text: string): OverlayDocument {
  return validateOverlay(readStructuredText(text));
}

function evaluate(query: ParsedJsonPath, document: JsonValue, action: number) {
  try {
    const seen = new Set<string>();
    const unique: (JsonPathNode & { path: string })[] = [];
    for (const node of queryJsonPath(query, document)) {
      const path = formatNormalizedPath(node.location);
      if (seen.has(path)) continue;
      seen.add(path);
      unique.push({ ...node, path });
    }
    return unique;
  } catch (error) {
    if (error instanceof JsonPathError) throw new OverlayError("limit", action);
    throw error;
  }
}

function parentOf(document: JsonValue, location: JsonPathLocation) {
  let parent: JsonValue = document;
  for (const part of location.slice(0, -1))
    parent = (parent as Record<string | number, JsonValue>)[part];
  return { parent, key: location[location.length - 1] };
}

function merge(
  target: JsonObject,
  update: JsonObject,
  location: JsonPathLocation,
  action: number,
) {
  for (const key of Object.keys(update)) {
    const next = update[key];
    if (!Object.hasOwn(target, key)) {
      setOwn(target, key, structuredClone(next));
      continue;
    }
    const current = target[key];
    if (isPrimitive(current) && isPrimitive(next)) setOwn(target, key, next);
    else if (Array.isArray(current) && Array.isArray(next))
      current.push(...structuredClone(next));
    else if (isObject(current) && isObject(next))
      merge(current, next, [...location, key], action);
    else
      throw new OverlayError(
        "incompatible",
        action,
        formatNormalizedPath([...location, key]),
      );
  }
}

/** Applies every action in order, each to the result of the previous one. */
export function applyOverlay(
  source: TransformSource,
  overlay: OverlayDocument,
): OverlayPreview {
  const document = structuredClone(source.document);
  const reports: OverlayActionReport[] = [];
  let inserted = 0;
  overlay.actions.forEach((action, index) => {
    const nodes = evaluate(action.query, document, index);
    const report: OverlayActionReport = {
      index,
      kind: action.kind,
      target: action.target,
      description: action.description,
      matched: nodes.length,
      paths: nodes.slice(0, MAX_REPORTED_PATHS).map((node) => node.path),
      warning: null,
    };
    reports.push(report);
    if (!nodes.length) {
      report.warning = "noMatch";
      return;
    }
    if (action.kind === "none") {
      report.warning = "noOp";
      return;
    }
    if (action.kind === "remove") {
      const arrays = new Map<JsonValue[], Set<number>>();
      const deletions: [JsonObject, string][] = [];
      for (const node of nodes) {
        if (!node.location.length) throw new OverlayError("root", index);
        if (overlay.version === "1.0" && isPrimitive(node.value))
          report.warning = "legacyPrimitive";
        const { parent, key } = parentOf(document, node.location);
        if (Array.isArray(parent)) {
          const indexes = arrays.get(parent);
          if (indexes) indexes.add(key as number);
          else arrays.set(parent, new Set([key as number]));
        } else deletions.push([parent as JsonObject, key as string]);
      }
      for (const [parent, key] of deletions) delete parent[key];
      // Compact each array once, using the original indexes for every match.
      for (const [array, indexes] of arrays) {
        let write = 0;
        for (let read = 0; read < array.length; read++) {
          if (!indexes.has(read)) array[write++] = array[read];
        }
        array.length = write;
      }
      return;
    }
    let value: JsonValue;
    if (action.kind === "copy") {
      const sources = evaluate(action.copyQuery!, document, index);
      if (sources.length !== 1)
        throw new OverlayError("copySource", index, String(sources.length));
      value = structuredClone(sources[0].value);
    } else value = action.update!;
    inserted += getByteSize(JSON.stringify(value)) * nodes.length;
    if (inserted > MAX_TRANSFORM_BYTES * 2)
      throw new OverlayError("limit", index);
    const kinds = new Set(
      nodes.map((node) =>
        Array.isArray(node.value)
          ? "array"
          : isObject(node.value)
            ? "object"
            : "primitive",
      ),
    );
    if (overlay.version === "1.0" && kinds.has("primitive"))
      throw new OverlayError("primitiveTarget", index);
    if (kinds.size > 1) throw new OverlayError("mixed", index);
    for (const node of nodes) {
      if (Array.isArray(node.value)) {
        if (Array.isArray(value)) node.value.push(...structuredClone(value));
        else node.value.push(structuredClone(value));
      } else if (isObject(node.value)) {
        if (!isObject(value)) throw new OverlayError("updateType", index);
        merge(node.value, value, node.location, index);
      } else {
        if (!isPrimitive(value)) throw new OverlayError("updateType", index);
        const { parent, key } = parentOf(document, node.location);
        if (Array.isArray(parent)) parent[key as number] = value;
        else setOwn(parent as JsonObject, key as string, value);
      }
    }
  });
  const text = JSON.stringify(document);
  if (getByteSize(text) > MAX_TRANSFORM_BYTES * 2)
    throw new OverlayError("limit");
  if (!parseOpenApiSchema(text).ok) throw new OverlayError("result");
  return {
    source,
    overlay,
    document,
    actions: reports,
    ...describeTransformChanges(source.document, document),
  };
}

export function summarizeOverlayValue(value: JsonValue): string {
  return previewJsonValue(value, 120);
}

/** JSONPath playground: evaluates a query against the editor document. */
export function runOverlayQuery(document: JsonValue, query: string) {
  const nodes = queryJsonPath(parseJsonPath(query), document);
  return {
    count: nodes.length,
    items: nodes.slice(0, MAX_QUERY_RESULTS).map((node) => ({
      path: formatNormalizedPath(node.location),
      pointer: toJsonPointer(node.location.map(String)),
      summary: summarizeOverlayValue(node.value),
    })),
  };
}

type GeneratedAction = {
  target: string;
  update?: JsonValue;
  remove?: true;
};

/** Builds an Overlay 1.1 document that turns `before` into `after`.
 * Removals come first, then merged updates grouped by parent object, then
 * pure appends to arrays; anything else is replaced by remove + re-insert.
 * The result is verified by applying it to `before`. */
export function generateOverlay(
  before: JsonValue,
  after: JsonValue,
  title: string,
) {
  if (!isObject(before) || !isObject(after)) throw new OverlayError("source");
  const removals: GeneratedAction[] = [];
  const updates = new Map<string, JsonObject>();
  const appends: GeneratedAction[] = [];
  const insert = (
    location: JsonPathLocation,
    key: string,
    value: JsonValue,
  ) => {
    const target = formatNormalizedPath(location);
    const group = updates.get(target) ?? {};
    setOwn(group, key, value);
    updates.set(target, group);
  };
  const visit = (
    left: JsonObject,
    right: JsonObject,
    location: JsonPathLocation,
  ) => {
    for (const key of Object.keys(left))
      if (!Object.hasOwn(right, key))
        removals.push({
          target: formatNormalizedPath([...location, key]),
          remove: true,
        });
    for (const key of Object.keys(right)) {
      const next = right[key];
      if (!Object.hasOwn(left, key)) {
        insert(location, key, next);
        continue;
      }
      const previous = left[key];
      if (equalJson(previous, next)) continue;
      const path = [...location, key];
      if (isObject(previous) && isObject(next)) visit(previous, next, path);
      else if (isPrimitive(previous) && isPrimitive(next))
        insert(location, key, next);
      else if (
        Array.isArray(previous) &&
        Array.isArray(next) &&
        next.length > previous.length &&
        previous.every((item, i) => equalJson(item, next[i]))
      )
        appends.push({
          target: formatNormalizedPath(path),
          update: next.slice(previous.length),
        });
      else {
        removals.push({ target: formatNormalizedPath(path), remove: true });
        insert(location, key, next);
      }
    }
  };
  visit(before, after, []);
  const actions: GeneratedAction[] = [
    ...removals,
    ...[...updates].map(([target, update]) => ({ target, update })),
    ...appends,
  ];
  if (!actions.length) throw new OverlayError("noChanges");
  if (actions.length > MAX_OVERLAY_ACTIONS) throw new OverlayError("limit");
  const overlay = {
    overlay: "1.1.0",
    info: { title, version: "1.0.0" },
    actions,
  };
  const reproduced = applyOverlay(
    { text: "", document: before, format: "json", title },
    validateOverlay(structuredClone(overlay)),
  ).document;
  if (!equalJson(reproduced, after)) throw new OverlayError("result");
  return overlay;
}

export function serializeOverlay(overlay: unknown, format: SchemaFormat) {
  return format === "json"
    ? `${JSON.stringify(overlay, null, 2)}\n`
    : YAML.stringify(overlay, { aliasDuplicateObjects: false, lineWidth: 0 });
}

export const EXAMPLE_OVERLAY = `overlay: 1.1.0
info:
  title: Public documentation overlay
  version: 1.0.0
actions:
  - target: $.info
    description: Mark the published audience
    update:
      x-audience: public
  - target: $.paths.*[?@.deprecated == true]
    description: Hide deprecated operations from the public description
    remove: true
  - target: $.paths.*[?@.responses && !@.summary]
    description: Give operations without a summary a visible placeholder
    update:
      summary: Undocumented operation
`;
