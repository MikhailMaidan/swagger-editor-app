import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import YAML from "yaml";
import { OverlayStudioPanel } from "./overlay-studio-panel";
import { setAppLanguage } from "./i18n-provider";
import { writeTextToClipboard } from "@/lib/clipboard";
import { downloadTextFile } from "@/lib/schema-download";
import { overlayTranslations } from "@/lib/overlay-translations";
import { MAX_JSONPATH_LENGTH } from "@/lib/jsonpath";
import { MAX_QUERY_RESULTS } from "@/lib/openapi-overlay";

vi.mock("@/lib/clipboard", () => ({ writeTextToClipboard: vi.fn() }));
vi.mock("@/lib/schema-download", () => ({ downloadTextFile: vi.fn() }));

const en = overlayTranslations.en;
const original = YAML.stringify({
  openapi: "3.1.0",
  info: { title: "Shop", version: "1.0.0" },
  paths: {
    "/items": {
      get: {
        summary: "List items",
        responses: { "200": { description: "OK" } },
      },
    },
    "/legacy": {
      get: {
        deprecated: true,
        responses: { "200": { description: "OK" } },
      },
    },
  },
});
const button = (name: string) => screen.getByRole("button", { name });
const change = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

function startImport() {
  let finish!: (text: string) => void;
  const pending = new Promise<string>((resolve) => {
    finish = resolve;
  });
  fireEvent.change(screen.getByLabelText(en["overlay.file"]), {
    target: { files: [{ size: 100, text: () => pending }] },
  });
  return (text: string) =>
    act(async () => {
      finish(text);
      await pending;
    });
}

async function setup() {
  let editor = original;
  const apply = vi.fn((value: string) => {
    editor = value;
  });
  render(<OverlayStudioPanel getSchemaText={() => editor} onApply={apply} />);
  fireEvent.click(screen.getByText(en["overlay.title"]));
  await screen.findByRole("button", { name: en["overlay.runQuery"] });
  return {
    apply,
    getEditor: () => editor,
    edit: (text: string) => {
      editor = text;
    },
  };
}

beforeEach(() => {
  vi.mocked(writeTextToClipboard).mockReset().mockResolvedValue(true);
  vi.mocked(downloadTextFile).mockReset().mockReturnValue(true);
});

describe("OverlayStudioPanel", () => {
  it("runs JSONPath queries with normalized paths and explains invalid ones", async () => {
    await setup();
    fireEvent.click(button(en["overlay.runQuery"]));
    expect(screen.getByRole("status")).toHaveTextContent(
      "1 nodes matched; showing 1.",
    );
    expect(
      screen.getByText("$['paths']['/legacy']['get']"),
    ).toBeInTheDocument();
    change(en["overlay.query"], "$.paths[");
    // Enter that confirms an IME composition must not run the query.
    for (const composing of [{ isComposing: true }, { keyCode: 229 }]) {
      fireEvent.keyDown(screen.getByLabelText(en["overlay.query"]), {
        key: "Enter",
        ...composing,
      });
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    }
    fireEvent.keyDown(screen.getByLabelText(en["overlay.query"]), {
      key: "Enter",
    });
    expect(screen.getByRole("alert")).toHaveTextContent(
      "The query is not valid JSONPath (character 9).",
    );
    change(en["overlay.query"], "$[?length(@)]");
    fireEvent.click(button(en["overlay.runQuery"]));
    expect(screen.getByRole("alert")).toHaveTextContent("not well-typed");
    const query = "$[?@ == 1e-400]";
    change(en["overlay.query"], query);
    fireEvent.click(button(en["overlay.runQuery"]));
    expect(screen.getByRole("alert")).toHaveTextContent(
      "outside the supported numeric range (character 9)",
    );
    expect(screen.getByLabelText(en["overlay.query"])).toHaveProperty(
      "selectionStart",
      query.indexOf("1e-400"),
    );
  });

  it("preserves pasted line breaks instead of joining JSONPath member names", async () => {
    const user = userEvent.setup();
    await setup();
    const input = screen.getByLabelText(en["overlay.query"]);
    const query = "$.info.ti\ntle";
    await user.clear(input);
    await user.paste(query);
    expect(input).toHaveValue(query);
    await user.keyboard("{Enter}");
    expect(input).toBeInvalid();
    expect(input).toHaveProperty("selectionStart", query.indexOf("\n"));
    expect(screen.queryByText('"Shop"')).toBeNull();
  });

  it("inserts a line break with Shift+Enter and runs the multiline query with Enter", async () => {
    const user = userEvent.setup();
    await setup();
    const input = screen.getByLabelText(en["overlay.query"]);
    await user.clear(input);
    await user.keyboard("$.info{Shift>}{Enter}{/Shift}");
    expect(input).toHaveValue("$.info\n");
    expect(screen.queryByRole("status")).toBeNull();
    await user.keyboard(".title{Enter}");
    expect(input).toHaveValue("$.info\n.title");
    expect(screen.getByText('"Shop"')).toBeVisible();
  });

  it("reports the multiline error at the caret and translates its Unicode column", async () => {
    await setup();
    const input = screen.getByLabelText(en["overlay.query"]);
    const query = "$[\n  ?@.🚀 == flase\n]";
    change(en["overlay.query"], query);
    fireEvent.click(button(en["overlay.runQuery"]));
    expect(input).toHaveProperty("selectionStart", query.indexOf("flase"));
    expect(input).toHaveAccessibleDescription(
      /character 14.*Line 2, column 11/,
    );
    try {
      act(() => setAppLanguage("ru"));
      expect(input).toHaveAccessibleDescription(/Строка 2, столбец 11/);
    } finally {
      act(() => setAppLanguage("en"));
    }
  });

  it("focuses the JSONPath error and clears its accessible description on edit", async () => {
    await setup();
    const input = screen.getByLabelText(
      en["overlay.query"],
    ) as HTMLTextAreaElement;
    const query = "$['🚀'][?length(@)]";
    change(en["overlay.query"], query);
    fireEvent.click(button(en["overlay.runQuery"]));
    expect(input).toHaveFocus();
    expect(input.selectionStart).toBe(query.indexOf("length"));
    expect(input.selectionEnd).toBe(input.selectionStart);
    expect(input).toBeInvalid();
    expect(input).toHaveAccessibleDescription(/character 9/);

    const typo = "$['🚀'][?@ == flase]";
    change(en["overlay.query"], typo);
    fireEvent.click(button(en["overlay.runQuery"]));
    expect(input.selectionStart).toBe(typo.indexOf("flase"));
    expect(input).toHaveAccessibleDescription(/character 14/);

    change(en["overlay.query"], "$.paths[");
    expect(input).toBeValid();
    expect(input).toHaveAccessibleDescription(en["overlay.queryKeys"]);
    input.setSelectionRange(0, 0);
    fireEvent.keyDown(input, { key: "Enter" });
    expect(input.selectionStart).toBe(input.value.length);
  });

  it("preserves an oversized paste and blocks running a truncated JSONPath", async () => {
    const user = userEvent.setup();
    await setup();
    const input = screen.getByLabelText(
      en["overlay.query"],
    ) as HTMLTextAreaElement;
    const run = button(en["overlay.runQuery"]);
    const atLimit = "$" + " ".repeat(MAX_JSONPATH_LENGTH - 6) + ".info";
    const pasted = atLimit + ".title";
    await user.click(input);
    input.select();
    await user.paste(pasted);
    expect(input.value.endsWith(".info.title")).toBe(true);
    expect(input).toHaveAccessibleDescription(/4096/);
    expect(run).toBeDisabled();
    await user.keyboard("{Enter}");
    expect(screen.queryByRole("status")).toBeNull();

    change(en["overlay.query"], atLimit);
    expect(input).toBeValid();
    expect(run).toBeEnabled();
    fireEvent.click(run);
    expect(screen.getByText("$['info']")).toBeVisible();
  });

  it("counts emoji once in query and overlay target error positions", async () => {
    await setup();
    change(en["overlay.query"], "$['🚀'][");
    fireEvent.click(button(en["overlay.runQuery"]));
    expect(screen.getByRole("alert")).toHaveTextContent("character 8");

    change(en["overlay.query"], "$");
    const target = "$['🚀'][?length(@)]";
    change(
      en["overlay.document"],
      JSON.stringify({
        overlay: "1.1.0",
        info: { title: "T", version: "1" },
        actions: [{ target, remove: true }],
      }),
    );
    fireEvent.click(button(en["overlay.preview"]));
    expect(screen.getByRole("alert")).toHaveTextContent(`${target} (type, 9)`);
  });

  it("explains that a 64-bit number blocks editing, and where it is", async () => {
    const { edit } = await setup();
    edit(
      original.replace(
        "openapi: 3.1.0",
        "openapi: 3.1.0\nx-example:\n  ids: [1, 9007199254740993]",
      ),
    );
    fireEvent.click(button(en["overlay.runQuery"]));
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent(en["overlay.error.precision"]);
    expect(alert).toHaveTextContent("/x-example/ids/1");
  });

  it("loads a match into the query field for refinement without changing the document or clipboard", async () => {
    const { getEditor } = await setup();
    const input = screen.getByLabelText(en["overlay.query"]);
    const path = "$['paths']['/legacy']['get']";
    fireEvent.click(button(en["overlay.runQuery"]));
    fireEvent.click(button(en["overlay.usePathLabel"].replace("{path}", path)));
    expect(input).toHaveFocus();
    expect(input).toHaveValue(path);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    change(en["overlay.query"], path + ".deprecated");
    fireEvent.keyDown(input, { key: "Enter" });
    expect(screen.getByText(path + "['deprecated']")).toBeVisible();
    expect(screen.getByText("true")).toBeVisible();
    expect(getEditor()).toBe(original);
    expect(writeTextToClipboard).not.toHaveBeenCalled();
  });

  it("keeps long paths copyable without loading a truncated query", async () => {
    const { edit } = await setup();
    const key = "x-" + "a".repeat(MAX_JSONPATH_LENGTH);
    edit(JSON.stringify({ ...YAML.parse(original), [key]: true }));
    change(en["overlay.query"], "$.*");
    fireEvent.click(button(en["overlay.runQuery"]));
    const row = within(screen.getByText("$['" + key + "']").closest("li")!);
    expect(row.getByText(en["overlay.usePath"])).toBeDisabled();
    expect(row.getByText(en["overlay.copy"])).toBeEnabled();
  });

  it("copies only normalized paths as JSON in match order, including duplicates", async () => {
    const { getEditor } = await setup();
    change(en["overlay.query"], "$.paths['/legacy','/items','/legacy']");
    fireEvent.click(button(en["overlay.runQuery"]));
    await act(async () => {
      fireEvent.click(button(en["overlay.copyShownPaths"]));
    });
    const [text] = vi.mocked(writeTextToClipboard).mock.calls[0];
    expect(JSON.parse(text)).toEqual([
      "$['paths']['/legacy']",
      "$['paths']['/items']",
      "$['paths']['/legacy']",
    ]);
    expect(screen.getByText(en["overlay.copied"])).toBeVisible();
    expect(getEditor()).toBe(original);
    change(en["overlay.query"], "$.info");
    fireEvent.click(button(en["overlay.runQuery"]));
    expect(screen.queryByText(en["overlay.copyShownPaths"])).toBeNull();
  });

  it("limits bulk copying to displayed results and reports clipboard failures", async () => {
    const { edit } = await setup();
    const items = Array(MAX_QUERY_RESULTS + 1).fill("value");
    edit(JSON.stringify({ ...YAML.parse(original), "x-items": items }));
    change(en["overlay.query"], "$['x-items'][*]");
    fireEvent.click(button(en["overlay.runQuery"]));
    vi.mocked(writeTextToClipboard).mockResolvedValueOnce(false);
    await act(async () => {
      fireEvent.click(screen.getByText(en["overlay.copyShownPaths"]));
    });
    const [text] = vi.mocked(writeTextToClipboard).mock.calls[0];
    expect(JSON.parse(text)).toHaveLength(MAX_QUERY_RESULTS);
    expect(screen.getByRole("alert")).toHaveTextContent(
      en["overlay.error.copy"],
    );
  });

  it("copies a match as a JSON Pointer without changing the query or copying an empty root pointer", async () => {
    await setup();
    const query = "$.paths.*.get";
    change(en["overlay.query"], query);
    fireEvent.click(button(en["overlay.runQuery"]));
    const pointer = "/paths/~1legacy/get";
    await act(async () => {
      fireEvent.click(
        button(en["overlay.copyPointerLabel"].replace("{pointer}", pointer)),
      );
    });
    expect(writeTextToClipboard).toHaveBeenCalledWith(pointer);
    expect(screen.getByLabelText(en["overlay.query"])).toHaveValue(query);
    expect(screen.getByText(en["overlay.copied"])).toBeVisible();
    change(en["overlay.query"], "$");
    fireEvent.click(button(en["overlay.runQuery"]));
    expect(screen.queryByText(en["overlay.copyPointer"])).toBeNull();
    expect(screen.getByText(en["overlay.copy"])).toBeEnabled();
  });

  it("copies a matched normalized path that works as an action target", async () => {
    const { getEditor, apply } = await setup();
    fireEvent.click(button(en["overlay.runQuery"]));
    const path = "$['paths']['/legacy']['get']";
    await act(async () => {
      fireEvent.click(button(en["overlay.copyPath"].replace("{path}", path)));
    });
    expect(writeTextToClipboard).toHaveBeenCalledWith(path);
    expect(screen.getByText(en["overlay.copied"])).toBeVisible();
    change(
      en["overlay.document"],
      YAML.stringify({
        overlay: "1.1.0",
        info: { title: "T", version: "1" },
        actions: [{ target: path, remove: true }],
      }),
    );
    fireEvent.click(button(en["overlay.preview"]));
    fireEvent.click(button(en["overlay.apply"]));
    expect(apply).toHaveBeenCalledTimes(1);
    expect(YAML.parse(getEditor()).paths["/legacy"]).toEqual({});
  });

  it("previews, applies and undoes an overlay without requests or storage writes", async () => {
    const { apply, getEditor } = await setup();
    const network = vi.spyOn(globalThis, "fetch");
    const storage = vi.spyOn(Storage.prototype, "setItem");
    fireEvent.click(button(en["overlay.example"]));
    fireEvent.click(button(en["overlay.preview"]));
    const result = within(
      screen.getByRole("region", { name: en["overlay.result"] }),
    );
    expect(
      result.getByText(
        "Public documentation overlay 1.0.0 · Overlay 1.1.0 · 3 actions · 2 changes",
      ),
    ).toBeVisible();
    // Direct children only: each action also lists its matched paths.
    const actions = Array.from(
      result.getByRole("list", { name: en["overlay.actions"] }).children,
    );
    expect(actions).toHaveLength(3);
    expect(actions[0]).toHaveTextContent("Action 1 · Update · 1 matched");
    expect(actions[1]).toHaveTextContent("Action 2 · Remove · 1 matched");
    expect(actions[2]).toHaveTextContent(en["overlay.warning.noMatch"]);
    fireEvent.click(button(en["overlay.apply"]));
    expect(apply).toHaveBeenCalledTimes(1);
    const applied = YAML.parse(getEditor());
    expect(applied.info["x-audience"]).toBe("public");
    expect(applied.paths["/legacy"]).toEqual({});
    expect(screen.getByRole("status")).toHaveTextContent(en["overlay.applied"]);
    fireEvent.click(button(en["overlay.undo"]));
    expect(getEditor()).toBe(original);
    expect(network).not.toHaveBeenCalled();
    expect(storage).not.toHaveBeenCalled();
  });

  it("refuses to apply a stale preview and points errors at the failing action", async () => {
    const { apply, edit } = await setup();
    fireEvent.click(button(en["overlay.example"]));
    fireEvent.click(button(en["overlay.preview"]));
    edit(original.replace("Shop", "Shop 2"));
    fireEvent.click(button(en["overlay.apply"]));
    expect(screen.getByRole("alert")).toHaveTextContent(
      en["overlay.error.stale"],
    );
    expect(apply).not.toHaveBeenCalled();
    change(
      en["overlay.document"],
      YAML.stringify({
        overlay: "1.1.0",
        info: { title: "T", version: "1" },
        actions: [
          { target: "$.info", update: { x: 1 } },
          { target: "$.paths[?@.x ==]", remove: true },
        ],
      }),
    );
    fireEvent.click(button(en["overlay.preview"]));
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent(`Action 2: ${en["overlay.error.target"]}`);
    expect(alert).toHaveTextContent("$.paths[?@.x ==] (syntax, 16)");
    expect(
      screen.queryByRole("region", { name: en["overlay.result"] }),
    ).not.toBeInTheDocument();
  });

  it.each(["target", "copy"])(
    "locates errors inside a multiline action %s query",
    async (field) => {
      await setup();
      const query = "$[\n  ?@.🚀 == flase\n]";
      change(
        en["overlay.document"],
        YAML.stringify({
          overlay: "1.1.0",
          info: { title: "Test", version: "1" },
          actions: [{ target: "$.info", [field]: query }],
        }),
      );
      fireEvent.click(button(en["overlay.preview"]));
      const alert = screen.getByRole("alert");
      expect(alert).toHaveTextContent(
        field === "copy" ? "The copy source" : "The target",
      );
      expect(alert).toHaveTextContent("JSONPath line 2, column 11.");
      expect(alert).toHaveTextContent("(syntax, 14)");
    },
  );

  it("generates a verified overlay from edits since a baseline", async () => {
    const { apply, edit, getEditor } = await setup();
    expect(button(en["overlay.generate"])).toBeDisabled();
    fireEvent.click(button(en["overlay.captureBaseline"]));
    fireEvent.click(button(en["overlay.generate"]));
    expect(screen.getByRole("alert")).toHaveTextContent(
      en["overlay.error.noChanges"],
    );
    const edited = YAML.parse(original);
    edited.info.version = "2.0.0";
    delete edited.paths["/legacy"];
    edited.paths["/items"].get.tags = ["items"];
    edit(YAML.stringify(edited));
    fireEvent.click(button(en["overlay.generate"]));
    expect(screen.getByRole("status")).toHaveTextContent(
      "Generated 3 actions and verified that they reproduce the edits.",
    );
    const generated = YAML.parse(
      (screen.getByLabelText(en["overlay.document"]) as HTMLTextAreaElement)
        .value,
    );
    expect(generated.overlay).toBe("1.1.0");
    expect(generated.info.title).toBe("Shop changes");
    // The overlay targets the baseline: applying it there reproduces the edit.
    edit(original);
    fireEvent.click(button(en["overlay.preview"]));
    fireEvent.click(button(en["overlay.apply"]));
    expect(apply).toHaveBeenCalledTimes(1);
    expect(YAML.parse(getEditor())).toEqual(edited);
  });

  it("clears outdated query results and previews after apply and undo", async () => {
    await setup();
    change(en["overlay.query"], "$.info.title");
    fireEvent.click(button(en["overlay.runQuery"]));
    expect(screen.getByText('"Shop"')).toBeVisible();
    change(
      en["overlay.document"],
      YAML.stringify({
        overlay: "1.1.0",
        info: { title: "Rename", version: "1" },
        actions: [{ target: "$.info", update: { title: "Store" } }],
      }),
    );
    fireEvent.click(button(en["overlay.preview"]));
    fireEvent.click(button(en["overlay.apply"]));
    expect(screen.queryByText('"Shop"')).not.toBeInTheDocument();

    fireEvent.click(button(en["overlay.runQuery"]));
    expect(screen.getByText('"Store"')).toBeVisible();
    fireEvent.click(button(en["overlay.preview"]));
    fireEvent.click(button(en["overlay.undo"]));
    expect(screen.queryByText('"Store"')).not.toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: en["overlay.result"] }),
    ).not.toBeInTheDocument();
    expect(screen.getByLabelText(en["overlay.query"])).toHaveValue(
      "$.info.title",
    );
  });

  it("downloads flow-style YAML overlays with their original text and YAML file type", async () => {
    await setup();
    const text =
      "{overlay: 1.1.0, info: {title: Flow, version: '1'}, actions: [{target: '$'}]}";
    change(en["overlay.document"], text);
    fireEvent.click(button(en["overlay.downloadOverlay"]));
    expect(downloadTextFile).toHaveBeenCalledWith(
      text,
      "rsswag-overlay.yaml",
      "application/yaml",
    );
  });

  it("keeps an overlay import running while querying and copying a matched path", async () => {
    await setup();
    const finish = startImport();
    fireEvent.click(button(en["overlay.runQuery"]));
    const path = "$['paths']['/legacy']['get']";
    await act(async () => {
      fireEvent.click(button(en["overlay.copyPath"].replace("{path}", path)));
    });
    expect(screen.getByText(en["overlay.loading"])).toBeVisible();
    await finish("overlay: 1.1.0");
    expect(screen.getByLabelText(en["overlay.document"])).toHaveValue(
      "overlay: 1.1.0",
    );
    expect(screen.getByText(en["overlay.imported"])).toBeVisible();
    expect(screen.getByText(path)).toBeVisible();
    expect(screen.queryByText(en["overlay.loading"])).toBeNull();
  });

  it("ignores older file reads after another selection or a manual edit", async () => {
    await setup();
    const first = startImport();
    const second = startImport();
    await first("old file");
    expect(screen.getByText(en["overlay.loading"])).toBeVisible();
    expect(screen.getByLabelText(en["overlay.document"])).toHaveValue("");
    change(en["overlay.document"], "manual edit");
    await second("new file");
    expect(screen.getByLabelText(en["overlay.document"])).toHaveValue(
      "manual edit",
    );
    expect(screen.queryByText(en["overlay.imported"])).toBeNull();
    expect(screen.queryByText(en["overlay.loading"])).toBeNull();
  });

  it("imports overlay files and exports the overlay and result", async () => {
    await setup();
    const text = JSON.stringify({
      overlay: "1.0.0",
      info: { title: "Servers", version: "1" },
      actions: [
        { target: "$", update: { servers: [{ url: "https://staging" }] } },
      ],
    });
    const file = new File([text], "overlay.json", {
      type: "application/json",
    });
    Object.defineProperty(file, "text", { value: async () => text });
    await act(async () => {
      fireEvent.change(screen.getByLabelText(en["overlay.file"]), {
        target: { files: [file] },
      });
    });
    expect(screen.getByRole("status")).toHaveTextContent(
      en["overlay.imported"],
    );
    await act(async () => {
      fireEvent.click(button(en["overlay.downloadOverlay"]));
    });
    expect(downloadTextFile).toHaveBeenLastCalledWith(
      text,
      "rsswag-overlay.json",
      "application/json",
    );
    fireEvent.click(button(en["overlay.preview"]));
    change(en["overlay.format"], "json");
    await act(async () => {
      fireEvent.click(button(en["overlay.downloadResult"]));
    });
    const [result, name, type] = vi.mocked(downloadTextFile).mock.calls.at(-1)!;
    expect(JSON.parse(result).servers).toEqual([{ url: "https://staging" }]);
    expect([name, type]).toEqual([
      "rsswag-overlaid-openapi.json",
      "application/json",
    ]);
    await act(async () => {
      fireEvent.click(button(en["overlay.copyResult"]));
    });
    expect(writeTextToClipboard).toHaveBeenCalledWith(result);
    expect(screen.getByRole("status")).toHaveTextContent(en["overlay.copied"]);
  });

  it("switches language", async () => {
    await setup();
    act(() => setAppLanguage("ru"));
    expect(
      screen.getByText(overlayTranslations.ru["overlay.title"]),
    ).toBeVisible();
    expect(button(overlayTranslations.ru["overlay.runQuery"])).toBeVisible();
    act(() => setAppLanguage("en"));
  });
});
