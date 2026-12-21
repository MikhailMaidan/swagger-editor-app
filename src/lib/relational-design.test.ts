import { createRequire, isBuiltin } from "node:module";
import { describe, expect, it } from "vitest";
import { DEFAULT_OPENAPI_SCHEMA } from "./openapi";
import {
  compileDesign,
  MAX_PROJECT_BYTES,
  parseDesignProject,
  serializeDesignProject,
} from "./relational-design";
import { DESIGN_EXAMPLE, importRelationalDesign } from "./relational-import";
import { planMigration, schemaSql } from "./relational-sql";

const library = () => importRelationalDesign(DESIGN_EXAMPLE);
const model = (properties: object, required: string[] = []) => ({
  type: "object",
  properties,
  required,
});
const schemas = (objects: object) =>
  importRelationalDesign(
    JSON.stringify({
      openapi: "3.1.0",
      info: { title: "Test", version: "1" },
      paths: {},
      components: { schemas: objects },
    }),
  );
const ref = (name: string) => ({ $ref: "#/components/schemas/" + name });
const integer = { type: "integer" },
  text = { type: "string" };

describe("OpenAPI to relational mapping", () => {
  it("imports inline JSON request and success bodies from the bundled editor document", () => {
    const draft = importRelationalDesign(DEFAULT_OPENAPI_SCHEMA);
    expect(draft.entities.map((e) => e.source)).toEqual([
      "GET /users/{id} 200",
      "POST /users/{id} request",
      "POST /users/{id} 200",
    ]);
    expect(compileDesign(draft)[0].columns.map((c) => c.name)).toEqual([
      "row_id",
      "id",
      "name",
    ]);
  });
  it("handles Swagger definitions, body parameters, and inline array results", () => {
    const draft = importRelationalDesign(
      JSON.stringify({
        swagger: "2.0",
        info: { title: "People", version: "1" },
        definitions: { Person: model({ age: integer }) },
        paths: {
          "/people": {
            post: {
              parameters: [
                {
                  in: "body",
                  name: "body",
                  schema: model({ person: { $ref: "#/definitions/Person" } }),
                },
              ],
              responses: {
                201: {
                  description: "OK",
                  schema: { type: "array", items: model({ message: text }) },
                },
                400: { description: "Error", schema: model({ reason: text }) },
              },
            },
          },
        },
      }),
    );
    expect(compileDesign(draft).map((t) => t.name)).toEqual([
      "person",
      "post_people_request",
      "post_people_201",
    ]);
    expect(compileDesign(draft)[1].columns[1].reference?.table).toBe("person");
  });
  it("resolves inheritance, pointer escapes and nullable scalars without following recursive relationships", () => {
    const draft = schemas({
      "Base/A": model({ id: integer }, ["id"]),
      User: {
        allOf: [
          ref("Base~1A"),
          model(
            {
              parent: ref("User"),
              age: { type: ["integer", "null"] },
              started: { type: "string", format: "date-time", nullable: true },
            },
            ["age", "started"],
          ),
        ],
      },
    });
    expect(compileDesign(draft)[1]).toMatchObject({
      name: "user",
      primary: ["id"],
      columns: [
        { name: "id", type: "integer", required: true },
        {
          name: "parent_id",
          type: "integer",
          reference: { table: "user", column: "id" },
        },
        { name: "age", type: "integer", required: false },
        { name: "started", type: "timestamp", required: false },
      ],
    });
  });
  it("keeps mixed values and external references as JSON, and reports skipped models", () => {
    const draft = schemas({
      Code: text,
      Sample: model({
        code: ref("Code"),
        options: { type: ["string", "boolean"] },
        other: { $ref: "remote.yaml#/Other" },
      }),
    });
    expect(draft.entities[0].fields.map((f) => f.kind)).toEqual([
      "text",
      "json",
      "json",
    ]);
    expect(draft.notices).toContainEqual({
      code: "unresolved",
      path: "Sample.other",
    });
    expect(draft.notices).toContainEqual({ code: "skipped", path: "Code" });
  });
  it("generates distinct, bounded names even for reserved identifiers and collisions", () => {
    const draft = schemas({
      sqlite_log: model({
        "Full Name": text,
        fullName: text,
        "123": integer,
        "!!!": integer,
        ctid: text,
      }),
      Model: model({ id: text }),
      模型: model({ id: text }),
      ["x".repeat(100)]: model({ select: text }),
    });
    const tables = compileDesign(draft);
    expect(tables.map((t) => t.name)).toEqual([
      "api_sqlite_log",
      "model",
      "model_2",
      "x".repeat(48),
    ]);
    expect(tables[0].columns.map((c) => c.name)).toEqual([
      "id",
      "api_123",
      "full_name",
      "full_name_2",
      "field",
      "api_ctid",
    ]);
    expect(schemaSql(draft, "postgres")).toContain('"select" TEXT');
  });
  it("updates all referencing columns when target names, primary keys or types change", () => {
    const draft = library();
    const publisher = draft.entities[1];
    publisher.name = "imprint";
    publisher.key = "name";
    publisher.fields[1].name = "code";
    expect(schemaSql(draft, "sqlite")).toContain(
      '"publisher_id" TEXT NOT NULL REFERENCES "imprint" ("code")',
    );
    publisher.included = false;
    expect(() => schemaSql(draft, "sqlite")).toThrow("target");
    draft.entities[0].fields[3].kind = "json";
    expect(schemaSql(draft, "sqlite")).not.toContain("imprint");
  });
  it("handles cyclic foreign keys after all PostgreSQL tables exist", () => {
    const draft = schemas({
      A: model({ b: ref("B") }),
      B: model({ a: ref("A") }),
    });
    const sql = schemaSql(draft, "postgres");
    expect(sql.indexOf("ALTER TABLE")).toBeGreaterThan(
      sql.lastIndexOf("CREATE TABLE"),
    );
    expect(sql).toContain(
      'ALTER TABLE "a" ADD FOREIGN KEY ("b_id") REFERENCES "b" ("id")',
    );
    expect(sql).toContain(
      'ALTER TABLE "b" ADD FOREIGN KEY ("a_id") REFERENCES "a" ("id")',
    );
    expect(sql).toContain("GENERATED BY DEFAULT AS IDENTITY");
  });
  it("rejects invalid sources and oversized models", () => {
    expect(() => importRelationalDesign("{")).toThrow("source");
    expect(() => schemas({ Code: text })).toThrow("empty");
    expect(() =>
      schemas({
        Large: model(
          Object.fromEntries(
            Array.from({ length: 101 }, (_, i) => ["p" + i, text]),
          ),
        ),
      }),
    ).toThrow("limit");
  });
});

describe("database projects and migration planning", () => {
  it("restores a self-contained design and its separate comparison baseline", () => {
    const design = library(),
      baseline = library();
    design.entities[1].fields[1].index = "unique";
    const project = { design, baseline, dialect: "postgres" } as const;
    const saved = serializeDesignProject(project);
    expect(parseDesignProject(saved)).toEqual(project);
    expect(schemaSql(parseDesignProject(saved).design, "postgres")).toContain(
      "CREATE UNIQUE INDEX",
    );
    expect(() =>
      parseDesignProject(saved.replace("rsswag-database", "unknown")),
    ).toThrow("project");
    expect(() => parseDesignProject(" ".repeat(MAX_PROJECT_BYTES + 1))).toThrow(
      "limit",
    );
  });
  it("rejects untrusted type strings, duplicate column names and invalid key selections", () => {
    const raw = JSON.parse(
      serializeDesignProject({
        design: library(),
        baseline: null,
        dialect: "sqlite",
      }),
    );
    const book = raw.design.entities[0];
    book.fields[0].kind = "INTEGER); DROP TABLE book;--";
    expect(() => parseDesignProject(JSON.stringify(raw))).toThrow("project");
    book.fields[0].kind = "uuid";
    book.fields[0].name = "title";
    expect(() => parseDesignProject(JSON.stringify(raw))).toThrow("project");
    book.fields[0].name = "id";
    book.key = "authors";
    expect(() => parseDesignProject(JSON.stringify(raw))).toThrow("project");
    book.key = "id";
    book.name = 'unsafe"identifier';
    expect(() => parseDesignProject(JSON.stringify(raw))).toThrow("project");
  });
  it("ignores field reordering and declines a partial migration when existing data is at risk", () => {
    const before = schemas({
      Foo: model({ id: integer, value: text }, ["id"]),
    });
    const same = schemas({ Foo: model({ value: text, id: integer }, ["id"]) });
    expect(planMigration(before, same, "sqlite")).toEqual({
      sql: "",
      changes: [],
    });
    const after = schemas({
      Foo: model({ id: integer, date: text, extra: integer }, ["id", "date"]),
      Bar: model({ code: text }),
    });
    const plan = planMigration(before, after, "postgres");
    expect(plan.sql).toBeNull();
    expect(plan.changes.map((c) => c.kind)).toEqual([
      "requiredColumn",
      "newColumn",
      "removedColumn",
      "newTable",
    ]);
  });
  it("allows a new ordinary index but requires review for uniqueness and changed keys", () => {
    const before = library(),
      after = library();
    const title = after.entities[0].fields[1];
    title.index = "index";
    const plan = planMigration(before, after, "postgres");
    expect(plan.sql).toContain("CREATE INDEX");
    expect(plan.sql).not.toContain("CREATE TABLE");
    title.index = "unique";
    expect(planMigration(before, after, "postgres").sql).toBeNull();
    after.entities[0].key = "title";
    expect(planMigration(before, after, "sqlite").changes).toContainEqual({
      path: "book",
      kind: "changedKey",
      manual: true,
    });
  });
});

// Node 22+ ships SQLite. Older supported development runtimes still run
// all compiler, importer and migration tests above.
describe.skipIf(!isBuiltin("node:sqlite"))(
  "generated scripts on in-memory SQLite",
  () => {
    function database() {
      const { DatabaseSync } = createRequire(import.meta.url)("node:sqlite");
      return new DatabaseSync(":memory:");
    }
    it("enforces foreign keys, JSON, unique indexes, ordering and owner cleanup", () => {
      const db = database();
      try {
        const design = library();
        design.entities[1].fields[1].index = "unique";
        db.exec(schemaSql(design, "sqlite"));
        db.exec(
          "INSERT INTO publisher VALUES (1,'Acme'); INSERT INTO author(name) VALUES ('Ada');",
        );
        expect(() =>
          db.exec("INSERT INTO publisher VALUES (2,'Acme')"),
        ).toThrow(/UNIQUE/);
        expect(() =>
          db.exec(
            "INSERT INTO book(id,title,publisher_id) VALUES ('x','X',99)",
          ),
        ).toThrow(/FOREIGN KEY/);
        expect(() =>
          db.exec(
            "INSERT INTO book(id,title,publisher_id,tags) VALUES ('x','X',1,'not json')",
          ),
        ).toThrow(/CHECK/);
        db.exec(
          "INSERT INTO book(id,title,publisher_id) VALUES ('x','X',1); INSERT INTO book_authors VALUES ('x',0,1),('x',1,1);",
        );
        expect(() =>
          db.exec("INSERT INTO book_authors VALUES ('x',0,1)"),
        ).toThrow(/UNIQUE/);
        expect(() => db.exec("DELETE FROM author")).toThrow(/FOREIGN KEY/);
        db.exec("DELETE FROM book");
        expect(db.prepare("SELECT * FROM book_authors").all()).toEqual([]);
      } finally {
        db.close();
      }
    });
    it("adds referenced tables, nullable fields and indexes while preserving existing rows", () => {
      const before = schemas({ Item: model({ id: integer }, ["id"]) });
      const after = schemas({
        Item: model(
          { id: integer, tag: ref("Tag"), active: { type: "boolean" } },
          ["id"],
        ),
        Tag: model({ name: text }),
      });
      const db = database();
      try {
        db.exec(schemaSql(before, "sqlite"));
        db.exec("INSERT INTO item VALUES (7)");
        const { sql } = planMigration(before, after, "sqlite");
        expect(sql).toContain("ALTER TABLE");
        db.exec(sql);
        expect(db.prepare("SELECT * FROM item").get()).toMatchObject({
          id: 7,
          tag_id: null,
          active: null,
        });
        expect(() => db.exec("UPDATE item SET active=5")).toThrow(/CHECK/);
        expect(() => db.exec("UPDATE item SET tag_id=77")).toThrow(
          /FOREIGN KEY/,
        );
        expect(db.prepare("PRAGMA index_list(item)").all()).toContainEqual(
          expect.objectContaining({ origin: "c" }),
        );
      } finally {
        db.close();
      }
    });
  },
);
