import { describe, expect, it } from "vitest";
import {
  createReplay,
  readReplayScript,
  type ReplayProbe,
} from "./cassette-engine";
import { cassetteDemo, newCassette, newInteraction } from "./cassette-files";

const poll = { method: "GET", url: "/orders/42" } as const;

describe("offline playback", () => {
  it("previews without consuming, exhausts, rewinds and resets the polling sequence", () => {
    const player = createReplay(cassetteDemo());
    expect(player.inspect(poll)).toMatchObject({
      step: 1,
      status: 503,
      delayMs: 350,
    });
    expect(player.report().calls).toHaveLength(0);
    expect(player.play(poll).status).toBe(503);
    expect(
      player.play({ ...poll, expectBody: { state: "processing", id: "42" } })
        .passed,
    ).toBe(true);
    expect(player.play({ ...poll, expect: 201 }).passed).toBe(false);
    expect(player.play(poll).outcome).toBe("exhausted");
    player.undo();
    player.undo();
    expect(player.play({ ...poll, step: 3 }).passed).toBe(true);
    const report = player.report();
    expect(report).toMatchObject({
      passed: true,
      complete: false,
      unused: [4, 5],
    });
    report.counts[0] = 0;
    report.calls[0].passed = false;
    expect(player.report()).toMatchObject({
      counts: [1, 1, 1, 0, 0],
      passed: true,
    });
    player.reset();
    expect(player.report().calls).toEqual([]);
    expect(player.play(poll).step).toBe(1);
  });

  it("never falls through exhausted exact matches and repeats only on request", () => {
    const exact = {
      ...poll,
      url: "https://demo.test/orders/latest?view=short",
    };
    const player = createReplay(cassetteDemo());
    expect(player.play(exact).reasons).toEqual([
      "weaker",
      "weaker",
      "weaker",
      "method",
      "chosen",
    ]);
    expect(player.play(exact).outcome).toBe("exhausted");
    expect(player.play(poll).step).toBe(1);
    const repeat = createReplay({ ...cassetteDemo(), repeatLast: true });
    expect(repeat.play(exact).repeated).toBe(false);
    expect(repeat.play(exact)).toMatchObject({ repeated: true, step: 5 });
  });

  it("skips disabled rules in strict order and preserves the next step on misses", () => {
    const project = cassetteDemo();
    project.mode = "ordered";
    project.steps = project.steps.slice(2);
    project.steps[1].enabled = false;
    const later = { method: "GET", url: "/orders/latest?view=short" } as const;
    project.steps[0].path = "/other/{id}";
    const strict = createReplay(project);
    expect(strict.play({ ...later, expect: "order" })).toMatchObject({
      reasons: ["path", "disabled", "waiting"],
      passed: true,
    });
    expect(strict.play({ ...poll, expect: "miss" }).passed).toBe(true);
    expect(strict.play({ ...poll, url: "/other/1" }).step).toBe(1);
    expect(strict.play(later).step).toBe(3);
    expect(strict.play({ ...later, expect: "exhausted" }).passed).toBe(true);
    expect(strict.report().complete).toBe(true);
  });

  it("compares decoded query multisets and structural JSON while preserving array order", () => {
    const step = {
      ...newInteraction(),
      method: "POST" as const,
      query: "x=1&x=2&q=a+b",
      requestBody: '{"n":null,"a":[1,2]}',
    };
    const player = createReplay(newCassette([newInteraction(), step]));
    const probe: ReplayProbe = {
      method: "POST",
      url: "/items?q=a%20b&x=2&x=1",
      body: { a: [1, 2], n: null },
    };
    expect(
      player.inspect({ ...probe, url: probe.url + "&x=1" }).reasons[1],
    ).toBe("query");
    expect(
      player.inspect({ ...probe, body: { a: [2, 1], n: null } }).reasons[1],
    ).toBe("body");
    expect(player.play(probe)).toMatchObject({ passed: true, step: 2 });
  });

  it("substitutes decoded path values as strings without reinterpreting JSON or templates", () => {
    const step = {
      ...newInteraction(),
      path: "/u/{id}",
      interpolate: true,
      response: '{"v":["{{path.id}}","x{{path.id}}"]}',
    };
    const player = createReplay(newCassette([step]));
    const id = '"/☕{{path.id}}';
    const result = player.play({
      ...poll,
      url: "/u/" + encodeURIComponent(id),
    });
    expect(JSON.parse(result.response)).toEqual({ v: [id, "x{{path.id}}"] });
    expect(JSON.stringify(player.report())).not.toContain("☕");
    expect(() =>
      createReplay(newCassette([{ ...step, path: "/u/{uid}" }])),
    ).toThrow("binding");
  });

  it.each([
    [{ path: "/a/{id}/{id}" }, "path"],
    [{ path: "/a/%2e%2e" }, "path"],
    [{ status: 204 }, "emptyBody"],
    [{ response: "9007199254740992" }, "json"],
    [{ query: "%gg" }, "query"],
    [{ requestBody: "null" }, "emptyBody"],
    [{ delayMs: 30001 }, "step"],
    [{ response: JSON.stringify("☕".repeat(24000)) }, "limit"],
  ] as const)("rejects invalid steps with row and reason %#", (patch, code) => {
    expect(() =>
      createReplay(
        newCassette([newInteraction(), { ...newInteraction(), ...patch }]),
      ),
    ).toThrow(expect.objectContaining({ row: 2, code }));
  });
  it("validates scripts before playback and enforces call limits", () => {
    for (const patch of [
      { url: "//example.test" },
      { url: "file:///tmp" },
      { body: null },
      { expect: 0 },
      { expectBod: null },
      { step: 0 },
      { url: "/%ZZ" },
    ])
      expect(() =>
        readReplayScript(JSON.stringify([poll, { ...poll, ...patch }])),
      ).toThrow(expect.objectContaining({ row: 2, code: "probe" }));
    const player = createReplay(cassetteDemo());
    Array.from({ length: 200 }, () => player.play(poll));
    expect(() => player.play(poll)).toThrow("limit");
  });
});
