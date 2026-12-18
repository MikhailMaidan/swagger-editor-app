import { afterEach, describe, expect, it, vi } from "vitest";
import { mountConsole } from "./console-app";
import { buildConsoleModel, createConsoleConfig } from "./console-model";

const note = {
  type: "object",
  required: ["title", "text"],
  properties: {
    title: { type: "string" },
    text: { type: "string" },
    memo: { type: "string" },
  },
};
const body = { content: { "application/json": { schema: note } } };
const model = buildConsoleModel({
  openapi: "3.0.3",
  info: { title: "Notes", version: "1" },
  paths: {
    "/notes": {
      get: { responses: {} },
      post: { requestBody: body, responses: {} },
    },
    "/notes/{id}": {
      parameters: [
        { name: "id", in: "path", required: true, schema: { type: "string" } },
      ],
      get: { responses: {} },
      put: { requestBody: body, responses: {} },
    },
  },
});

const stored = { id: "1", title: "", text: "first\r\nsecond", memo: "a\nb" };

function mount() {
  const fetch = vi.fn(async (url: string, init: RequestInit) => {
    if (init.method !== "GET") return new Response("{}");
    return new Response(
      JSON.stringify(url.endsWith("/notes") ? [stored] : stored),
    );
  });
  const target = document.body.appendChild(document.createElement("div"));
  mountConsole(
    target,
    createConsoleConfig(model, {
      baseUrl: "https://api.example.com",
      readOnly: false,
    }),
    { fetch, confirm: () => true },
  );
  const sent = (method: string) =>
    fetch.mock.calls
      .filter((call) => call[1].method === method)
      .map((call) => JSON.parse(call[1].body as string));
  return { sent };
}

const press = (name: string) => {
  const found = [...document.querySelectorAll("button")].find(
    (item) => item.textContent === name,
  );
  if (!found) throw new Error(`No button ${name}`);
  found.click();
};
const shown = (text: string) =>
  vi.waitFor(() => expect(document.body.textContent).toContain(text));

async function openNote() {
  press("Notes");
  press("Load");
  await shown("1 rows.");
  press("Open");
  await shown("Edit");
}

afterEach(() => {
  document.body.innerHTML = "";
});

describe("admin console forms", () => {
  it("saves untouched text exactly, including line breaks and blanks", async () => {
    const { sent } = mount();
    await openNote();
    press("Save");
    await shown("Saved");
    const { title, text, memo } = stored;
    expect(sent("PUT")).toEqual([{ title, text, memo }]);
  });

  it("edits multi-line text in a box that keeps its lines", async () => {
    const { sent } = mount();
    await openNote();
    const area = document.querySelector<HTMLTextAreaElement>(
      'textarea[name="memo"]',
    )!;
    area.value = "a\nb\nc";
    press("Save");
    await shown("Saved");
    expect(sent("PUT")[0].memo).toBe("a\nb\nc");
  });

  it("closes the new-record form once the record is created", async () => {
    const { sent } = mount();
    press("Notes");
    press("New");
    for (const name of ["title", "text"])
      document.querySelector<HTMLInputElement>(`[name="${name}"]`)!.value = "x";
    press("Create");
    await shown("Saved");
    expect(sent("POST")).toHaveLength(1);
    expect(document.body.textContent).not.toContain("New in Notes");
  });
});

describe("admin console empty and unusual values", () => {
  const item = {
    type: "object",
    required: ["deletedAt"],
    properties: {
      deletedAt: { type: "string", nullable: true },
      state: { type: "string", enum: ["on", "off"] },
      count: { type: "integer" },
      score: { type: "integer", nullable: true },
    },
  };
  const content = { content: { "application/json": { schema: item } } };
  const record = {
    id: "1",
    deletedAt: null,
    state: "legacy",
    count: 3,
    score: 5,
  };

  function mountItem(method: "put" | "patch") {
    const model = buildConsoleModel({
      openapi: "3.0.3",
      info: { title: "Items", version: "1" },
      paths: {
        "/items": { get: { responses: {} } },
        "/items/{id}": {
          parameters: [
            {
              name: "id",
              in: "path",
              required: true,
              schema: { type: "string" },
            },
          ],
          [method]: { requestBody: content, responses: {} },
        },
      },
    });
    const fetch = vi.fn(async (url: string, init: RequestInit) => {
      if (init.method !== "GET") return new Response("{}");
      return new Response(JSON.stringify([record]));
    });
    mountConsole(
      document.body.appendChild(document.createElement("div")),
      createConsoleConfig(model, {
        baseUrl: "https://api.example.com",
        readOnly: false,
      }),
      { fetch, confirm: () => true },
    );
    return () =>
      fetch.mock.calls
        .filter((call) => call[1].method !== "GET")
        .map((call) => JSON.parse(call[1].body as string));
  }

  async function edit() {
    press("Items");
    press("Load");
    await shown("1 rows.");
    press("Open");
    await shown("Edit");
  }
  const set = (name: string, value: string) => {
    document.querySelector<HTMLInputElement>(`[name="${name}"]`)!.value = value;
  };

  it("keeps stored nulls and reports a value outside the choices", async () => {
    const sent = mountItem("put");
    await edit();
    press("Save");
    // The old value is not dropped without saying so.
    await shown("body.state must be one of");
    expect(sent()).toEqual([]);
    const state = document.querySelector<HTMLSelectElement>('[name="state"]')!;
    state.selectedIndex = 1;
    press("Save");
    await shown("Saved");
    expect(sent()).toEqual([
      { deletedAt: null, state: "on", count: 3, score: 5 },
    ]);
  });

  it("sends only real changes, and null when a nullable field is cleared", async () => {
    const sent = mountItem("patch");
    await edit();
    set("score", "");
    press("Save");
    await shown("Saved");
    expect(sent()).toEqual([{ score: null }]);
  });

  it("says so when a field cannot be cleared", async () => {
    const sent = mountItem("patch");
    await edit();
    set("count", "");
    press("Save");
    await shown("count cannot be cleared.");
    expect(sent()).toEqual([]);
  });
});
