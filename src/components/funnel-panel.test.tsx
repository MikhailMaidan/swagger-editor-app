import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { DEFAULT_OPENAPI_SCHEMA } from "@/lib/openapi";
import { downloadTextFile } from "@/lib/schema-download";
import { setAppLanguage } from "./i18n-provider";
import { FunnelPanel } from "./funnel-panel";

vi.mock("@/lib/schema-download", () => ({ downloadTextFile: vi.fn() }));
beforeEach(() => {
  vi.mocked(downloadTextFile).mockReset().mockReturnValue(true);
});
const click = (name: string | RegExp) =>
  fireEvent.click(screen.getByRole("button", { name }));
const change = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const events = JSON.stringify([
  { session: "first", operation: "start", status: 200, atMs: 0 },
  { session: "first", operation: "finish", status: 201, atMs: 25 },
  { session: "second", operation: "start", status: 200, atMs: 0 },
  { session: "second", operation: "finish", status: 503, atMs: 10 },
]);
async function setup() {
  render(<FunnelPanel getSchemaText={() => DEFAULT_OPENAPI_SCHEMA} />);
  fireEvent.click(screen.getByText("API conversion funnels"));
  await screen.findByText("Load checkout demo");
  fireEvent.click(screen.getByText("Import traffic or restore a project"));
}
function paste(text: string) {
  change("Paste input", text);
  click("Import pasted data");
}
it("drills down into lost sessions, displays matched calls and compares status policies", async () => {
  await setup();
  paste(events);
  click("2. finish · 1 lost");
  expect(screen.getByText("Sessions · 1 / 2")).toBeVisible();
  fireEvent.click(screen.getByText("A / second · #1"));
  expect(screen.getByText("Step 1")).toBeVisible();
  expect(screen.getByText("503")).toBeVisible();
  click("Clear selection");
  change("Find session, operation or status", "503");
  expect(screen.getByText("Sessions · 1 / 2")).toBeVisible();
  change("Status for step 2", "any");
  expect(screen.getByText("2. finish · Any status")).toBeVisible();
  click("2. finish · 2 reached");
  expect(screen.getByText("Sessions · 2 / 2")).toBeVisible();
  click("Undo funnel change");
  expect(screen.getByLabelText("Status for step 2")).toHaveValue("2xx");
  click("Redo funnel change");
  expect(screen.getByLabelText("Status for step 2")).toHaveValue("any");
});
it.each([
  ["2. finish · 1 lost", "2. finish · Потеряно — 1"],
  ["2. finish · 1 reached", "2. finish · Дошли — 1"],
  ["Path 1 · 2", "Путь 1"],
])(
  "translates the active %s selection without resetting session search",
  async (name, translated) => {
    await setup();
    paste(events);
    if (name.startsWith("Path")) click("Observed paths (1)");
    click(name);
    change("Find session, operation or status", "finish");
    act(() => setAppLanguage("ru"));
    expect(screen.getByText(translated)).toBeVisible();
    expect(screen.getByRole("searchbox")).toHaveValue("finish");
  },
);
it("keeps session filters when inspecting and clearing a funnel step", async () => {
  await setup();
  paste(events);
  change("Find session, operation or status", "503");
  change("Session outcome", "status");
  click("2. finish · 1 reached");
  expect(screen.getByText("Sessions · 0 / 2")).toBeVisible();
  click("Clear selection");
  expect(screen.getByRole("searchbox")).toHaveValue("503");
  expect(screen.getByLabelText("Session outcome")).toHaveValue("status");
  expect(screen.getByText("Sessions · 1 / 2")).toBeVisible();
  expect(screen.getByText("A / second · #1")).toBeVisible();
});
it("keeps session filters across result views and resets them for another cohort", async () => {
  await setup();
  paste(events);
  change("Find session, operation or status", "503");
  change("Session outcome", "status");
  click("Observed paths (1)");
  expect(screen.queryByRole("searchbox")).not.toBeInTheDocument();
  click("Sessions (2)");
  expect(screen.getByRole("searchbox")).toHaveValue("503");
  expect(screen.getByLabelText("Session outcome")).toHaveValue("status");
  click("Transitions (1)");
  click("start → finish");
  expect(screen.getByText("Sessions · 1 / 2")).toBeVisible();
  expect(screen.getByText("A / second · #1")).toBeVisible();
  click("A");
  expect(screen.getByRole("searchbox")).toHaveValue("");
  expect(screen.getByLabelText("Session outcome")).toHaveValue("");
  expect(screen.getByText("Sessions · 2 / 2")).toBeVisible();
});
it("returns to the first session page when selecting or clearing a step", async () => {
  await setup();
  click("Load checkout demo");
  click("Next page");
  click(/^1\. GET \/products · \d+ reached$/);
  expect(screen.getByRole("button", { name: "Previous page" })).toBeDisabled();
  click("Next page");
  click("Clear selection");
  expect(screen.getByRole("button", { name: "Previous page" })).toBeDisabled();
});
it("clears session search with Escape while keeping the funnel selection and outcome", async () => {
  await setup();
  paste(
    JSON.stringify(
      Array.from({ length: 12 }, (_, i) => ({
        session: "visit-" + i,
        operation: "start",
        atMs: 0,
        status: 200,
      })),
    ),
  );
  click("1. start · 12 reached");
  change("Session outcome", "complete");
  change("Find session, operation or status", "visit-");
  click("Next page");
  const input = screen.getByRole("searchbox");
  input.focus();
  expect(screen.getByText("11–12 / 12")).toBeVisible();
  for (const options of [
    { ctrlKey: true },
    { isComposing: true },
    { keyCode: 229 },
  ]) {
    expect(fireEvent.keyDown(input, { key: "Escape", ...options })).toBe(true);
    expect(input).toHaveValue("visit-");
  }
  expect(fireEvent.keyDown(input, { key: "Escape" })).toBe(false);
  expect(input).toHaveValue("");
  expect(input).toHaveFocus();
  expect(input).toHaveAttribute("aria-keyshortcuts", "Escape");
  expect(screen.getByText("1–10 / 12")).toBeVisible();
  expect(screen.getByLabelText("Session outcome")).toHaveValue("complete");
  expect(screen.getByText("Clear selection")).toBeVisible();
  expect(fireEvent.keyDown(input, { key: "Escape" })).toBe(true);
});
it("discovers transitions and turns an observed variant into editable steps", async () => {
  await setup();
  paste(events);
  click("Transitions (1)");
  const table = within(screen.getByRole("table", { name: "Transitions" }));
  expect(table.getByText("10 ms")).toBeVisible();
  click("start → finish");
  expect(screen.getByText("Sessions · 2 / 2")).toBeVisible();
  click("Observed paths (1)");
  click("Use as funnel");
  expect(screen.getByLabelText("Status for step 1")).toHaveValue("any");
  click("Move step 1 down");
  expect(screen.getByLabelText("Operation for step 1")).toHaveValue("finish");
  click("Remove step 2");
  click("Add funnel step");
  expect(screen.getByLabelText("Operation for step 2")).toHaveValue("start");
});
it("appends cohorts, exports all groups, restores projects and retains edits after invalid imports", async () => {
  await setup();
  paste(events);
  fireEvent.click(screen.getByLabelText(/Append calls/));
  change("Default cohort", "beta");
  paste(events);
  click("beta");
  expect(screen.getByText("Sessions · 2 / 2")).toBeVisible();
  click("Download funnel report");
  const report = JSON.parse(vi.mocked(downloadTextFile).mock.calls[0][0]);
  expect(report.overall.sessions).toBe(4);
  expect(report.cohorts).toHaveLength(2);
  click("Save funnel project");
  const project = vi.mocked(downloadTextFile).mock.calls[1][0];
  click("Load checkout demo");
  change("Input format", "project");
  paste(project);
  expect(screen.getByText("Sessions · 4 / 4")).toBeVisible();
  paste("{}");
  expect(screen.getByRole("alert")).toHaveTextContent("Invalid funnel project");
  expect(screen.getByText("Sessions · 4 / 4")).toBeVisible();
  vi.mocked(downloadTextFile).mockReturnValueOnce(false);
  click("Download stages CSV");
  expect(screen.getByRole("alert")).toHaveTextContent("Download failed");
});
it("keeps a pasted draft through file imports and clears it only after successful submission", async () => {
  await setup();
  const input = screen.getByLabelText("Paste input");
  change("Paste input", "unfinished");
  fireEvent.change(screen.getByLabelText("Import from file"), {
    target: { files: [{ size: events.length, text: async () => events }] },
  });
  expect(await screen.findByText("Sessions · 2 / 2")).toBeVisible();
  expect(input).toHaveValue("unfinished");
  click("Import pasted data");
  expect(screen.getByRole("alert")).toBeVisible();
  expect(input).toHaveValue("unfinished");
  paste(events);
  expect(input).toHaveValue("");
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});
it("updates existing import notices and error details when the language changes", async () => {
  await setup();
  paste(events);
  expect(screen.getByRole("status")).toHaveTextContent("Imported 4 calls.");
  act(() => setAppLanguage("ru"));
  expect(screen.getByRole("status")).toHaveTextContent(
    "Импортировано вызовов — 4.",
  );
  act(() => setAppLanguage("en"));
  paste('[{"session":"s","operation":"start","atMs":0,"status":200},{}]');
  expect(screen.getByRole("alert")).toHaveTextContent("Entry 2.");
  act(() => setAppLanguage("ru"));
  expect(screen.getByRole("alert")).toHaveTextContent(
    /Проверьте поля событий.*Запись 2\./,
  );
});
it("ignores a late file after loading the demo and supports Russian controls", async () => {
  await setup();
  let finish!: (s: string) => void;
  const file = {
    size: 8,
    text: () =>
      new Promise<string>((resolve) => {
        finish = resolve;
      }),
  };
  fireEvent.change(screen.getByLabelText("Import from file"), {
    target: { files: [file] },
  });
  click("Load checkout demo");
  await act(async () => finish(events));
  click("Mobile");
  expect(screen.getByText("Sessions · 24 / 24")).toBeVisible();
  act(() => setAppLanguage("ru"));
  expect(screen.getByText("Воронки конверсии API")).toBeVisible();
  expect(screen.getByLabelText("Операция шага 1")).toHaveValue("GET /products");
});
