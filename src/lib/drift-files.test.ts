import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync, unlinkSync, rmdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { DEFAULT_OPENAPI_SCHEMA } from "./openapi";
import {
  batchProfile,
  compareDrift,
  emptyDrift,
  fieldKey,
} from "./drift-engine";
import {
  driftCsv,
  driftDemo,
  harProfile,
  readDriftProject,
} from "./drift-files";
import { driftRunner } from "./drift-runner";

function entry(id: string, content: unknown, status = 200) {
  return {
    request: {
      method: "GET",
      url: "https://example.org/api/users/" + id + "?key=secret",
    },
    response: { content, status },
  };
}
const har = JSON.stringify({
  log: {
    entries: [
      {},
      entry("11", { text: '{"a":"private"}' }),
      entry("22", { encoding: "base64", text: btoa('{"a":"value"}') }),
      entry("33", { text: "null" }, 404),
      entry("44", { text: "unreadable" }),
      entry("55", { encoding: "gzip", text: "42" }),
      entry("56/history", { text: "42" }),
    ],
  },
});
it("matches HAR templates, groups statuses, counts omissions and omits URL and body strings", () => {
  const p = harProfile(har, DEFAULT_OPENAPI_SCHEMA, "/api");
  expect(p.samples).toBe(3);
  expect(p.skipped).toBe(4);
  expect(p.fields.map((f) => f.group)).toEqual([
    "GET /users/{id} · 200",
    "GET /users/{id} · 200",
    "GET /users/{id} · 404",
  ]);
  expect(p.fields[1].counts.string).toBe(2);
  expect(JSON.stringify(p)).not.toMatch(/private|secret|example.org/);
  expect(() => harProfile(har, DEFAULT_OPENAPI_SCHEMA, "")).toThrow("har");
  expect(() => harProfile(har, DEFAULT_OPENAPI_SCHEMA, "invalid")).toThrow(
    "prefix",
  );
  expect(() => harProfile(har, "openapi: [", "")).toThrow("editor");
  expect(() => harProfile("{}", DEFAULT_OPENAPI_SCHEMA, "")).toThrow("har");
});
it("round trips aggregate projects and strips unknown keys", () => {
  const p = driftDemo();
  p.ignored = [fieldKey(p.candidate!.fields[0])];
  expect(readDriftProject(JSON.stringify({ ...p, raw: "secret" }))).toEqual(p);
  const one = { ...p, candidate: null };
  expect(readDriftProject(JSON.stringify(one))).toEqual(one);
});
it("rejects forged thresholds, detached children, invalid statistics, exclusions and duplicates", () => {
  const project = driftDemo();
  const restore = () => readDriftProject(JSON.stringify(project));
  project.policy.minimum = 0;
  expect(restore).toThrow("project");
  project.policy.minimum = 1;
  project.ignored = ["unknown"];
  expect(restore).toThrow("project");
  project.ignored = [];
  const fields = project.baseline!.fields;
  fields.push(fields[0]);
  expect(restore).toThrow("project");
  fields.pop();
  fields[1].stats.number!.min = 999999;
  expect(restore).toThrow("project");
  fields[1].stats.number!.min = 0;
  fields.shift();
  expect(restore).toThrow("project");
});
it("exports eligible parent counts even when a field is absent from one batch", () => {
  const before = batchProfile('[{"items":[{"old":1},null,{}]}]', "json");
  const after = batchProfile(
    '[{"items":[{"new":2},{"new":3},{},false]}]',
    "json",
  );
  const { rows } = compareDrift(before, after, emptyDrift().policy, []);
  const csv = driftCsv(rows);
  // Only the two baseline objects and three candidate objects can own a field.
  expect(csv).toContain('"removed","1","0","2","3","0","0"');
  expect(csv).toContain('"added","0","2","2","3","0","0"');
});
it("guards formula-like labels in CSV", () => {
  const p = batchProfile('{"group":"=label","body":1}', "grouped");
  expect(driftCsv(compareDrift(p, p, driftDemo().policy, []).rows)).toContain(
    "'=label",
  );
});
it("runs the downloaded Node checker against fresh input with the same results and safe exit codes", () => {
  const dir = mkdtempSync(join(tmpdir(), "rsswag-drift-"));
  const file = join(dir, "batch.json");
  const original = '[{"a":1,"<name>":"secret"}]';
  const batch = '[{"a":4,"<name>":"hidden"}]';
  const project = {
    ...emptyDrift(),
    baseline: batchProfile(original, "json"),
    candidate: batchProfile('[{"candidateOnly":true}]', "json"),
  };
  project.policy.minimum = 1;
  const code = driftRunner(project);
  expect(code).not.toMatch(/secret|candidateOnly/);
  function run(data: string) {
    writeFileSync(file, data);
    return spawnSync(
      process.execPath,
      ["--input-type=module", "-", "json", file],
      { input: code, encoding: "utf8" },
    );
  }
  try {
    expect(run(original).status).toBe(0);
    const failed = run(batch);
    expect(failed.status).toBe(1);
    expect(JSON.parse(failed.stdout)).toEqual(
      compareDrift(
        project.baseline,
        batchProfile(batch, "json"),
        project.policy,
        [],
      ),
    );
    expect(run("[").status).toBe(2);
  } finally {
    unlinkSync(file);
    rmdirSync(dir);
  }
});
