import type { EndpointParameter } from "./openapi";

type SerializableParameter = Pick<
  EndpointParameter,
  "explode" | "location" | "name" | "style" | "type"
>;

export type SerializedParameter = {
  location: EndpointParameter["location"];
  name: string;
  value: string;
};

type Primitive = string | number | boolean | null;

function isPrimitive(value: unknown): value is Primitive {
  return (
    value === null ||
    typeof value === "string" ||
    typeof value === "boolean" ||
    (typeof value === "number" && Number.isFinite(value))
  );
}

// JSON.parse turns 12345678901234567890 into 12345678901234567000, so each
// number is carried through the parse as its own text.
const NUMBER_MARK = "\u0000number:";
const JSON_TOKEN = /"(?:[^"\\]|\\.)*"|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g;

function keepNumberText(text: string) {
  return text.replace(JSON_TOKEN, (token) =>
    token.startsWith('"') ? token : JSON.stringify(NUMBER_MARK + token),
  );
}

function restoreNumberText<T>(value: T): T {
  return (
    typeof value === "string" && value.startsWith(NUMBER_MARK)
      ? value.slice(NUMBER_MARK.length)
      : value
  ) as T;
}

function readCollection(value: string, type: string | undefined) {
  const text = value.trim();
  const opener = type === "array" ? "[" : type === "object" ? "{" : "";
  if (!opener || !text.startsWith(opener) || text.includes("\\u0000"))
    return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(keepNumberText(text));
  } catch {
    return null;
  }
  // Nested values have no defined serialization: leave those as typed.
  if (Array.isArray(parsed))
    return type === "array" && parsed.every(isPrimitive)
      ? parsed.map(restoreNumberText)
      : null;
  if (typeof parsed === "object" && parsed !== null && type === "object") {
    const entries = Object.entries(parsed);
    return entries.every(([, item]) => isPrimitive(item))
      ? entries.map(([key, item]) => [key, restoreNumberText(item)] as const)
      : null;
  }
  return null;
}

const text = (value: Primitive) => (value === null ? "" : String(value));

/**
 * Applies the OpenAPI `style` and `explode` rules to an array or object
 * parameter typed as JSON, so `ids = [1, 2]` is sent as `ids=1&ids=2`
 * rather than as the JSON text. Any other value is returned as typed.
 * Matrix style is left alone: its `;` and `=` would be percent-encoded.
 */
export function serializeParameter(
  parameter: SerializableParameter,
  value: string,
): SerializedParameter[] {
  const { location, name } = parameter;
  const asTyped = [{ location, name, value }];
  const collection = readCollection(value, parameter.type);
  if (!collection) return asTyped;

  const style =
    parameter.style ??
    (location === "query" || location === "cookie" ? "form" : "simple");
  const explode = parameter.explode ?? style === "form";
  const pairs: [string, Primitive][] = collection.map((item, index) =>
    Array.isArray(item) ? [item[0], item[1]] : [String(index), item],
  );
  const isArray = parameter.type === "array";
  const flat = isArray
    ? pairs.map(([, item]) => text(item))
    : pairs.flatMap(([key, item]) => [key, text(item)]);
  const assignments = pairs.map(([key, item]) => `${key}=${text(item)}`);
  const one = (serialized: string) => [{ location, name, value: serialized }];

  if (collection.length === 0) return [];

  switch (style) {
    case "form":
      if (location !== "query" && location !== "cookie") return asTyped;
      if (!explode) return one(flat.join(","));
      return isArray
        ? flat.map((item) => ({ location, name, value: item }))
        : pairs.map(([key, item]) => ({
            location,
            name: key,
            value: text(item),
          }));
    case "spaceDelimited":
    case "pipeDelimited":
      // OpenAPI 3 allows these in the query only, but Swagger 2.0 also has
      // ssv and pipes for paths and headers.
      if (location === "cookie") return asTyped;
      if (explode && isArray && location === "query")
        return flat.map((item) => ({ location, name, value: item }));
      return one(flat.join(style === "spaceDelimited" ? " " : "|"));
    case "deepObject":
      if (location !== "query" || isArray) return asTyped;
      return pairs.map(([key, item]) => ({
        location,
        name: `${name}[${key}]`,
        value: text(item),
      }));
    case "simple":
      if (location !== "path" && location !== "header") return asTyped;
      return one(explode && !isArray ? assignments.join(",") : flat.join(","));
    case "label":
      if (location !== "path") return asTyped;
      return one(
        `.${explode ? (isArray ? flat : assignments).join(".") : flat.join(",")}`,
      );
    default:
      return asTyped;
  }
}

const COLLECTION_FORMATS: Record<string, [string, boolean]> = {
  csv: ["form", false],
  multi: ["form", true],
  pipes: ["pipeDelimited", false],
  ssv: ["spaceDelimited", false],
};

/**
 * Reads `style` and `explode` from an OpenAPI 3 parameter, or derives them
 * from a Swagger 2.0 `collectionFormat`, whose default `csv` is not exploded.
 */
export function readParameterSerialization(
  parameter: Record<string, unknown>,
): Pick<EndpointParameter, "explode" | "style"> {
  const isSwagger2 =
    parameter.schema === undefined && typeof parameter.type === "string";
  if (isSwagger2) {
    if (parameter.type !== "array") return {};
    const format =
      typeof parameter.collectionFormat === "string"
        ? parameter.collectionFormat
        : "csv";
    const mapped = COLLECTION_FORMATS[format];
    if (!mapped) return {};
    // Only csv and multi differ there: form is a query and cookie style.
    const style =
      mapped[0] === "form" &&
      (parameter.in === "path" || parameter.in === "header")
        ? "simple"
        : mapped[0];
    return { explode: mapped[1], style };
  }
  return {
    ...(typeof parameter.style === "string" && parameter.style
      ? { style: parameter.style }
      : {}),
    ...(typeof parameter.explode === "boolean"
      ? { explode: parameter.explode }
      : {}),
  };
}
