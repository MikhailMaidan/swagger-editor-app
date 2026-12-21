import { getByteSize } from "./text-encoding";

export const scalarKinds = [
  "text",
  "integer",
  "number",
  "boolean",
  "uuid",
  "date",
  "timestamp",
  "json",
] as const;
export type ScalarKind = (typeof scalarKinds)[number];
export type StorageKind = ScalarKind | "reference" | "list";
export type DatabaseDialect = "sqlite" | "postgres";
export type IndexMode = "none" | "index" | "unique";
export type DesignField = {
  source: string;
  name: string;
  included: boolean;
  kind: StorageKind;
  target: string;
  required: boolean;
  index: IndexMode;
};
export type DesignEntity = {
  source: string;
  name: string;
  included: boolean;
  // Source property name, or null for a generated integer key.
  key: string | null;
  fields: DesignField[];
};
export type DesignNotice = {
  code: "unresolved" | "composition" | "skipped" | "json" | "merged";
  path: string;
};
export type RelationalDesign = {
  title: string;
  entities: DesignEntity[];
  notices: DesignNotice[];
};
export type DesignProject = {
  dialect: DatabaseDialect;
  design: RelationalDesign;
  baseline: RelationalDesign | null;
};

export const MAX_ENTITIES = 80;
export const MAX_FIELDS = 100;
export const MAX_TOTAL_FIELDS = 1200;
export const MAX_PROJECT_BYTES = 2 * 1024 * 1024;
export const MAX_NAME = 48;
export type DesignProblem =
  | "source"
  | "empty"
  | "limit"
  | "project"
  | "title"
  | "name"
  | "duplicate"
  | "key"
  | "target"
  | "none";
export class DesignError extends Error {
  constructor(
    public code: DesignProblem,
    public detail = "",
  ) {
    super(code);
  }
}

export function isKeyType(kind: StorageKind) {
  return kind === "integer" || kind === "text" || kind === "uuid";
}

const reserved = /^(?:sqlite_|rss_|pg_|(?:ctid|tableoid|xmin|xmax|cmin|cmax)$)/;
export function validSqlName(name: string) {
  return /^[a-z_][a-z0-9_]{0,47}$/.test(name) && !reserved.test(name);
}

export function sqlName(raw: string, taken: Set<string>, fallback: string) {
  let base =
    raw
      .normalize("NFKD")
      .replace(/\p{M}/gu, "")
      .replace(/([A-Z]+)([A-Z][a-z])/g, "$1_$2")
      .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "") || fallback;
  if (/^[0-9]/.test(base) || reserved.test(base)) base = "api_" + base;
  let name = base.slice(0, MAX_NAME);
  for (let i = 2; taken.has(name); i++) {
    const suffix = "_" + i;
    name = base.slice(0, MAX_NAME - suffix.length) + suffix;
  }
  taken.add(name);
  return name;
}

export type DbColumn = {
  name: string;
  type: ScalarKind;
  required: boolean;
  index: IndexMode;
  generated?: boolean;
  reference?: { table: string; column: string; cascade: boolean };
};
export type DbTable = {
  name: string;
  source: string;
  bridge: boolean;
  columns: DbColumn[];
  primary: string[];
};

function checkName(name: string, taken: Set<string>, origin: string) {
  if (!validSqlName(name)) throw new DesignError("name", origin);
  if (taken.has(name))
    throw new DesignError("duplicate", origin + " → " + name);
  taken.add(name);
}

export function compileDesign(design: RelationalDesign): DbTable[] {
  if (!label(design.title) || !design.title.trim())
    throw new DesignError("title");
  const entities = design.entities.filter((e) => e.included);
  if (!entities.length) throw new DesignError("none");
  const tableNames = new Set<string>();
  const keys = new Map<
    string,
    { table: string; column: string; type: ScalarKind }
  >();
  for (const entity of entities) {
    checkName(entity.name, tableNames, entity.source);
    const names = new Set<string>();
    for (const field of entity.fields) {
      if (field.included && field.kind !== "list")
        checkName(field.name, names, entity.source + "." + field.source);
    }
    const key = entity.fields.find(
      (f) => f.source === entity.key && f.included,
    );
    if (entity.key !== null && (!key || !isKeyType(key.kind)))
      throw new DesignError("key", entity.source);
    keys.set(entity.source, {
      table: entity.name,
      column:
        key?.name ?? sqlName(names.has("id") ? "row_id" : "id", names, "id"),
      type: key ? (key.kind as ScalarKind) : "integer",
    });
  }
  const tables: DbTable[] = [],
    bridges: DbTable[] = [];
  for (const entity of entities) {
    const key = keys.get(entity.source)!;
    const columns: DbColumn[] = [];
    if (entity.key === null)
      columns.push({
        name: key.column,
        type: "integer",
        generated: true,
        required: true,
        index: "none",
      });
    for (const field of entity.fields) {
      if (!field.included) continue;
      const primary = field.source === entity.key;
      if (field.kind === "list" || field.kind === "reference") {
        const target = keys.get(field.target);
        const origin = entity.source + "." + field.source;
        if (!target)
          throw new DesignError("target", origin + " → " + field.target);
        const reference = {
          table: target.table,
          column: target.column,
          cascade: false,
        };
        if (field.kind === "list") {
          checkName(field.name, tableNames, origin);
          bridges.push({
            name: field.name,
            source: origin,
            bridge: true,
            primary: ["owner_id", "position"],
            columns: [
              {
                name: "owner_id",
                type: key.type,
                required: true,
                index: "none",
                reference: {
                  table: key.table,
                  column: key.column,
                  cascade: true,
                },
              },
              {
                name: "position",
                type: "integer",
                required: true,
                index: "none",
              },
              {
                name: "item_id",
                type: target.type,
                required: true,
                index: "index",
                reference,
              },
            ],
          });
        } else {
          columns.push({
            name: field.name,
            type: target.type,
            required: field.required,
            index: field.index,
            reference,
          });
        }
      } else {
        columns.push({
          name: field.name,
          type: field.kind,
          required: primary || field.required,
          index: primary ? "none" : field.index,
        });
      }
    }
    tables.push({
      name: entity.name,
      source: entity.source,
      bridge: false,
      columns,
      primary: [key.column],
    });
  }
  return [...tables, ...bridges];
}

function record(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === "object" && !Array.isArray(v);
}
function label(v: unknown): v is string {
  return (
    typeof v === "string" &&
    v.length > 0 &&
    v.length <= 512 &&
    !/[\u0000-\u001f\u007f]/.test(v)
  );
}
function check(condition: unknown): asserts condition {
  if (!condition) throw new DesignError("project");
}

function readDesign(value: unknown): RelationalDesign {
  check(
    record(value) &&
      label(value.title) &&
      Array.isArray(value.entities) &&
      value.entities.length > 0 &&
      value.entities.length <= MAX_ENTITIES &&
      Array.isArray(value.notices) &&
      value.notices.length <= MAX_TOTAL_FIELDS,
  );
  const sources = new Set<string>();
  let count = 0;
  const entities = value.entities.map((entity: unknown): DesignEntity => {
    check(
      record(entity) &&
        label(entity.source) &&
        !sources.has(entity.source) &&
        typeof entity.name === "string" &&
        entity.name.length <= MAX_NAME &&
        typeof entity.included === "boolean" &&
        (entity.key === null || label(entity.key)) &&
        Array.isArray(entity.fields) &&
        entity.fields.length <= MAX_FIELDS,
    );
    sources.add(entity.source);
    const properties = new Set<string>();
    const fields = entity.fields.map((field: unknown): DesignField => {
      check(
        ++count <= MAX_TOTAL_FIELDS &&
          record(field) &&
          label(field.source) &&
          !properties.has(field.source) &&
          typeof field.name === "string" &&
          field.name.length <= MAX_NAME &&
          typeof field.included === "boolean" &&
          typeof field.required === "boolean" &&
          (field.target === "" || label(field.target)) &&
          typeof field.kind === "string" &&
          [...scalarKinds, "reference", "list"].includes(field.kind) &&
          (field.index === "index" ||
            field.index === "none" ||
            field.index === "unique"),
      );
      properties.add(field.source);
      return {
        source: field.source,
        name: field.name,
        kind: field.kind as StorageKind,
        target: field.target,
        required: field.required,
        index: field.index,
        included: field.included,
      };
    });
    return {
      source: entity.source,
      name: entity.name,
      key: entity.key,
      included: entity.included,
      fields,
    };
  });
  const notices = value.notices.map((item: unknown): DesignNotice => {
    check(
      record(item) &&
        typeof item.path === "string" &&
        item.path.length <= 1025 &&
        (item.code === "unresolved" ||
          item.code === "composition" ||
          item.code === "skipped" ||
          item.code === "json" ||
          item.code === "merged"),
    );
    return { code: item.code, path: item.path };
  });
  const design = { title: value.title, entities, notices };
  compileDesign(design);
  return design;
}

export function serializeDesignProject(project: DesignProject) {
  const text = JSON.stringify(
    { kind: "rsswag-database", version: 1, ...project },
    null,
    2,
  );
  if (getByteSize(text) > MAX_PROJECT_BYTES) throw new DesignError("limit");
  return text;
}

export function parseDesignProject(text: string): DesignProject {
  if (text.length > MAX_PROJECT_BYTES || getByteSize(text) > MAX_PROJECT_BYTES)
    throw new DesignError("limit");
  try {
    const raw: unknown = JSON.parse(text.replace(/^\uFEFF/, ""));
    check(
      record(raw) &&
        raw.kind === "rsswag-database" &&
        raw.version === 1 &&
        (raw.dialect === "postgres" || raw.dialect === "sqlite"),
    );
    return {
      dialect: raw.dialect,
      design: readDesign(raw.design),
      baseline: raw.baseline === null ? null : readDesign(raw.baseline),
    };
  } catch {
    throw new DesignError("project");
  }
}
