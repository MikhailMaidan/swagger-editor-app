import { execFileSync, spawn } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import http from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { parseJson } from "./console-app";
import { createConsoleHtml, createConsoleServer } from "./console-export";
import { buildConsoleModel, createConsoleConfig } from "./console-model";

const user = {
  type: "object",
  required: ["name"],
  properties: {
    name: { type: "string" },
    role: { type: "string", enum: ["admin", "guest"] },
    age: { type: "integer" },
  },
};
const body = { content: { "application/json": { schema: user } } };
const id = {
  name: "userId",
  in: "path",
  required: true,
  schema: { type: "integer" },
};
const document_ = {
  openapi: "3.0.3",
  info: { title: "Shop </script>", version: "1" },
  servers: [{ url: "https://api.example.com/v1" }],
  components: {
    securitySchemes: { bearer: { type: "http", scheme: "bearer" } },
  },
  security: [{ bearer: [] }],
  paths: {
    "/users": {
      get: { responses: {} },
      post: { requestBody: body, responses: {} },
    },
    "/users/{userId}": {
      parameters: [id],
      get: { responses: {} },
      patch: { requestBody: body, responses: {} },
      delete: { responses: {} },
    },
    "/reports/run": { post: { responses: {} } },
  },
};
const model = buildConsoleModel(document_);
const config = (readOnly: boolean) =>
  createConsoleConfig(model, {
    baseUrl: "https://api.example.com/v1",
    readOnly,
  });

const BIG = "9007199254740993";
const listing = `{"data":[{"id":${BIG},"name":"<img src=x onerror=alert(1)>","age":30}]}`;

/** Runs the script of the exported page against this test's document. */
function open(readOnly: boolean, confirmed = true) {
  const html = createConsoleHtml(config(readOnly));
  const page = new DOMParser().parseFromString(html, "text/html");
  document.body.innerHTML = '<div id="app"></div>';
  document.body.append(document.adoptNode(page.getElementById("config")!));
  const script = page.querySelector('script[type="module"]')!.textContent!;
  const fetch = vi.fn(async (url: string, init: RequestInit) => {
    if (init.method === "GET" && url.endsWith("/users"))
      return new Response(listing);
    if (init.method === "GET")
      return new Response(`{"id":${BIG},"name":"Ann","age":30}`);
    return new Response("{}");
  });
  const confirm = vi.fn(() => confirmed);
  new Function("fetch", "confirm", script.replace(/^export /gm, ""))(
    fetch,
    confirm,
  );
  return { fetch, confirm };
}

const press = (name: string) => {
  const found = [...document.querySelectorAll("button")].find(
    (item) => item.textContent === name,
  );
  if (!found) throw new Error(`No button ${name}`);
  found.click();
};
const field = (name: string) =>
  document.querySelector<HTMLInputElement>(`[name="${name}"]`)!;
const shown = (text: string) =>
  vi.waitFor(() => expect(document.body.textContent).toContain(text));

afterEach(() => {
  document.body.innerHTML = "";
});

describe("admin console", () => {
  it("groups operations into resources and actions", () => {
    expect(model.resources).toHaveLength(1);
    expect(model.resources[0]).toMatchObject({
      title: "Users",
      itemParam: "userId",
    });
    expect(model.actions.map((tool) => tool.path)).toEqual(["/reports/run"]);
    const safe = config(true);
    expect(safe.actions).toEqual([]);
    expect(safe.resources[0].remove).toBeUndefined();
    expect(safe.resources[0].create).toBeUndefined();
  });

  it("keeps long integers exact without touching strings", () => {
    expect(parseJson(`{"id":${BIG},"note":"a \\" ${BIG}","n":1.5}`)).toEqual({
      id: BIG,
      note: `a " ${BIG}`,
      n: 1.5,
    });
  });

  it("offers no changes when read only", async () => {
    open(true);
    press("Users");
    press("Load");
    await shown("1 rows.");
    const labels = [...document.querySelectorAll("button")].map(
      (item) => item.textContent,
    );
    expect(labels).toEqual(["Users", "Load", "Open"]);
  });

  it("lists, edits, creates and deletes through the API", async () => {
    const { fetch, confirm } = open(false);
    const token = document.querySelector<HTMLInputElement>("header input")!;
    token.value = "secret";
    token.dispatchEvent(new Event("input"));
    press("Users");
    press("Load");
    await shown("1 rows.");
    // Data from the API stays text.
    expect(document.querySelector("img")).toBeNull();
    expect(fetch.mock.calls[0]).toEqual([
      "https://api.example.com/v1/users",
      expect.objectContaining({
        headers: expect.objectContaining({ Authorization: "Bearer secret" }),
        redirect: "error",
      }),
    ]);

    press("Open");
    await shown("Edit");
    expect(fetch.mock.calls[1][0]).toBe(
      `https://api.example.com/v1/users/${BIG}`,
    );
    field("age").value = "31";
    press("Save");
    await shown("Saved");
    const patch = fetch.mock.calls.find((c) => c[1].method === "PATCH")!;
    expect(JSON.parse(patch[1].body as string)).toEqual({ age: 31 });

    press("New");
    const before = fetch.mock.calls.length;
    press("Create");
    await shown("body.name is required");
    expect(fetch.mock.calls).toHaveLength(before);
    document.querySelector<HTMLInputElement>('section [name="name"]')!.value =
      "Bo";
    const created = document.querySelector<HTMLSelectElement>(
      'section [name="role"]',
    )!;
    created.selectedIndex = 2;
    press("Create");
    await vi.waitFor(() =>
      expect(
        fetch.mock.calls.find((c) => c[1].method === "POST")?.[1].body,
      ).toBe('{"name":"Bo","role":"guest"}'),
    );

    await shown("Saved");
    press("Delete");
    await vi.waitFor(() =>
      expect(fetch.mock.calls.find((c) => c[1].method === "DELETE")?.[0]).toBe(
        `https://api.example.com/v1/users/${BIG}`,
      ),
    );
    expect(confirm).toHaveBeenCalledOnce();
  });

  it("sends nothing when a delete is not confirmed", async () => {
    const { fetch } = open(false, false);
    press("Users");
    press("Load");
    await shown("1 rows.");
    press("Delete");
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("cannot be broken out of by document text", () => {
    const html = createConsoleHtml(config(false));
    expect(html).not.toContain("Shop </script>");
    expect(html.match(/<\/script>/g)).toHaveLength(2);
  });

  it("ships a current runtime", () => {
    execFileSync(process.execPath, [
      "scripts/build-console-runtime.mjs",
      "--check",
    ]);
  });

  it("serves the page and forwards only same-origin API calls", async () => {
    const seen: http.IncomingMessage[] = [];
    let released = () => {};
    const closed = new Promise<void>((done) => (released = done));
    const api = http.createServer((request, response) => {
      if (request.url === "/v1/live") {
        response.write("data: 1\n\n");
        response.on("close", released);
        return;
      }
      seen.push(request);
      response.end("ok");
    });
    await new Promise<void>((done) => api.listen(0, "127.0.0.1", done));
    const folder = mkdtempSync(path.join(tmpdir(), "console-"));
    const file = path.join(folder, "server.mjs");
    const { port } = api.address() as { port: number };
    writeFileSync(
      file,
      createConsoleServer(config(false), `http://127.0.0.1:${port}/v1`),
    );
    const child = spawn(process.execPath, [file], {
      env: { ...process.env, CONSOLE_PORT: "0" },
    });
    try {
      const url = await new Promise<string>((done, fail) => {
        child.stdout.on("data", (chunk) =>
          done(/http:\/\/127\.0\.0\.1:\d+/.exec(String(chunk))![0]),
        );
        child.on("exit", () => fail(new Error("The server stopped.")));
      });
      const get = (target: string, headers: Record<string, string> = {}) =>
        new Promise<{ status: number; text: string }>((done, fail) => {
          http
            .get(url, { path: target, headers }, (response) => {
              let text = "";
              response.on("data", (chunk) => (text += chunk));
              response.on("end", () =>
                done({ status: response.statusCode!, text }),
              );
            })
            .on("error", fail);
        });
      expect((await get("/")).text).toContain('"baseUrl":"/api"');
      expect(
        await get("/api/users?q=1", {
          authorization: "Bearer t",
          cookie: "a=1",
        }),
      ).toEqual({ status: 200, text: "ok" });
      expect(seen[0].url).toBe("/v1/users?q=1");
      expect(seen[0].headers.authorization).toBe("Bearer t");
      expect(seen[0].headers.cookie).toBeUndefined();
      const refused = [
        await get("/api/users", { origin: "https://evil.example" }),
        await get("/api/users", { host: "evil.example" }),
        await get("/api/users", { "sec-fetch-site": "cross-site" }),
        await get("/api/%2e%2e/admin"),
        await get("/other"),
      ].map((result) => result.status);
      expect(refused).toEqual([403, 403, 403, 404, 404]);
      expect(seen).toHaveLength(1);
      // Leaving a live stream also closes it at the API.
      const live = http.get(`${url}/api/live`, (response) =>
        response.once("data", () => live.destroy()),
      );
      live.on("error", () => {});
      await closed;
    } finally {
      child.kill();
      api.close();
      rmSync(folder, { recursive: true, force: true });
    }
  });
});
