import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync, unlinkSync, rmdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { cassetteDemo, exampleProbe } from "./cassette-files";
import { exportCassette } from "./cassette-export";

it("keeps the embedded module in sync with the studio engine and client", () => {
  const result = spawnSync(
    process.execPath,
    ["scripts/build-cassette-runtime.mjs", "--check"],
    { encoding: "utf8" },
  );
  expect(result.status, result.stderr).toBe(0);
}, 15000);

it("runs the standalone Fetch and Playwright adapters offline against a shared ordered recording", () => {
  const project = cassetteDemo();
  project.steps = [project.steps[3], project.steps[1], project.steps[0]];
  project.mode = "ordered";
  project.steps[2].response = JSON.stringify("</script>` ${x} ☕");
  const source = exportCassette(project);
  expect(source).not.toContain("</script>");
  const result = spawnSync(process.execPath, ["--input-type=module"], {
    input:
      source +
      `
    import assert from "node:assert/strict";
    globalThis.fetch = () => { throw new Error("live request"); };
    const api = createClient();
    await assert.rejects(api.fetch("/orders", {method:"POST",body:"invalid"}));
    await assert.rejects(api.fetch("/orders/1",{signal: AbortSignal.abort()}));
    const controller = new AbortController();
    const stalled = api.fetch("/orders",{
      method:"POST",body:new ReadableStream(),duplex:"half",signal:controller.signal
    });
    setTimeout(()=>controller.abort(),5);
    await assert.rejects(stalled,{name:"AbortError"});
    assert.equal(api.report().calls.length,0);
    const [created,poll] = await Promise.all([
      api.fetch("/orders",{method:"POST",body:JSON.stringify({quantity:2,sku:"tea"})}),
      api.fetch(new Request("https://api.test/orders/55"))
    ]);
    assert.equal(created.status,201);
    assert.deepEqual(await poll.json(),{id:"55",state:"processing"});
    let response,aborted = false;
    const route = {
      request:()=>({method:()=>"GET",url:()=>"https://api.test/orders/1",postData:()=>null}),
      fulfill:async r=>{ response = r; }, abort:async()=>{aborted=true}
    };
    await api.route(route);
    assert.equal(response.status,503);
    assert.equal(response.contentType,"application/json");
    assert.equal(JSON.parse(response.body),${project.steps[2].response});
    assert.equal(api.report().complete,true);
    await api.route(route);
    assert.equal(aborted,true);
    await assert.rejects(api.fetch("/orders/1"),/exhausted/);
    api.reset();
    assert.equal(api.report().calls.length,0);
    assert.equal(openCassette().report().calls.length,0);
  `,
    encoding: "utf8",
  });
  expect(result.status, result.stderr).toBe(0);
});

it("aborts queued Fetch calls promptly without advancing past an unfinished upload", () => {
  const result = spawnSync(process.execPath, ["--input-type=module"], {
    input:
      exportCassette(cassetteDemo()) +
      `
      import assert from "node:assert/strict";
      import { setImmediate } from "node:timers/promises";
      const api = createClient();
      let upload;
      const first = api.fetch("/orders", {
        method: "POST", duplex: "half",
        body: new ReadableStream({ start(controller) { upload = controller; } })
      });
      const controller = new AbortController();
      const queued = api.fetch("/orders/42", {signal: controller.signal});
      const next = api.fetch("/orders/42");
      const reason = new Error("cancel queued call");
      controller.abort(reason);
      const rejected = queued.catch(error => error);
      assert.equal(await Promise.race([rejected, setImmediate("still queued")]), reason);
      assert.equal(api.report().calls.length, 0);
      upload.enqueue(new TextEncoder().encode('{"quantity":2,"sku":"tea"}'));
      upload.close();
      assert.equal((await first).status, 201);
      assert.equal((await next).status, 503);
      assert.deepEqual(api.report().calls.map(call => call.step), [4, 1]);
    `,
    encoding: "utf8",
  });
  expect(result.status, result.stderr).toBe(0);
});

it("treats empty Fetch and Playwright uploads as absent while matching JSON null separately", () => {
  const project = cassetteDemo();
  const post = project.steps[3];
  project.steps = [
    { ...post, requestBody: "null" },
    { ...post, requestBody: null, status: 204, response: "" },
  ];
  const result = spawnSync(process.execPath, ["--input-type=module"], {
    input:
      exportCassette(project) +
      `
      import assert from "node:assert/strict";
      const api = createClient();
      const post = body => api.fetch("/orders", {method:"POST", body});
      await assert.rejects(post("invalid"), /json/);
      assert.equal((await post("")).status, 204);
      assert.equal((await post("null")).status, 201);
      assert.equal(api.report().complete, true);
      api.reset();
      const statuses = [];
      for (const raw of ["", "null"]) {
        await api.route({
          request: () => ({method: () => "POST", url: () => "https://api.test/orders", postData: () => raw}),
          fulfill: async res => { statuses.push(res.status); },
          abort: async () => assert.fail("unexpected abort")
        });
      }
      assert.deepEqual(statuses, [204, 201]);
      assert.equal(api.report().complete, true);
    `,
    encoding: "utf8",
  });
  expect(result.status, result.stderr).toBe(0);
});

it("runs exported CI checks with distinct exits for failed expectations, unused responses and invalid scripts", () => {
  const dir = mkdtempSync(join(tmpdir(), "rsswag-replay-"));
  const file = join(dir, "requests.json");
  const project = cassetteDemo();
  const probes = project.steps.map(exampleProbe);
  const input = exportCassette(project, true);
  function run(script: unknown, all = false) {
    writeFileSync(file, JSON.stringify(script));
    return spawnSync(
      process.execPath,
      ["--input-type=module", "-", file, ...(all ? ["--all"] : [])],
      { input, encoding: "utf8" },
    );
  }
  try {
    const single = run([probes[0]]);
    expect(single.status, single.stderr).toBe(0);
    expect(single.stdout).not.toMatch(/orders|temporarily|tea/);
    expect(run([probes[0]], true).status).toBe(1);
    expect(run(probes, true).status).toBe(0);
    expect(run([{ ...probes[0], expectBody: null }]).status).toBe(1);
    const invalid = run([probes[0], { url: "private" }]);
    expect(invalid.status).toBe(2);
    expect(invalid.stderr.trim()).toBe("probe at row 2");
  } finally {
    unlinkSync(file);
    rmdirSync(dir);
  }
}, 15000);
