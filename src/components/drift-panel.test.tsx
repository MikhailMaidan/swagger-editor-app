import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { DEFAULT_OPENAPI_SCHEMA } from "@/lib/openapi";
import { readDriftProject } from "@/lib/drift-files";
import { downloadTextFile } from "@/lib/schema-download";
import { DriftPanel } from "./drift-panel";
import { setAppLanguage } from "./i18n-provider";

vi.mock("@/lib/schema-download", () => ({ downloadTextFile: vi.fn() }));
const download = vi.mocked(downloadTextFile);
const click = (name: string | RegExp) =>
  fireEvent.click(screen.getByRole("button", { name }));
const change = (label: string | RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
function paste(text: string) {
  change("Paste response data", text);
  click("Import pasted data");
}
beforeEach(async () => {
  download.mockReset().mockReturnValue(true);
  render(<DriftPanel getSchemaText={() => DEFAULT_OPENAPI_SCHEMA} />);
  fireEvent.click(screen.getByText("API response drift monitor"));
  await screen.findByText("Load order drift demo");
});
it("guides two imports, explains drift, excludes a field and promotes a new baseline with undo", () => {
  paste("[1,1,1,1,1]");
  expect(screen.getByLabelText("Replace batch")).toHaveValue("candidate");
  paste("[2,2,2,2,2]");
  expect(screen.getByText("Drift detected")).toBeVisible();
  const detail = within(
    screen.getByRole("region", { name: "Field comparison" }),
  );
  expect(detail.getByText("Number p50 · Number p95")).toBeVisible();
  click("Exclude this field");
  expect(screen.getByText("Insufficient comparable data")).toBeVisible();
  click("Restore this field");
  click("Use candidate as next baseline");
  expect(
    screen.getByText("Load both batches to compare fields."),
  ).toBeVisible();
  click("Undo drift change");
  expect(screen.getByText("Drift detected")).toBeVisible();
  click("Redo drift change");
  paste("[2,2,2,2,2]");
  expect(screen.getByText("Passed")).toBeVisible();
});
it("shows zero presence for missing properties only when parent objects exist", () => {
  paste('[{"items":[{"old":1,"nested":{"child":true}},null,{}]}]');
  paste('[{"items":[{"new":2},{},false,{}]}]');
  const presence = () =>
    within(screen.getByRole("row", { name: /^Presence/ })).getAllByRole("cell");
  change("Search field paths", "old");
  expect(presence()[1]).toHaveTextContent("0% (0/3)");
  change("Search field paths", "new");
  expect(presence()[0]).toHaveTextContent("0% (0/2)");
  change("Search field paths", "child");
  expect(presence()[1]).toHaveTextContent("—");
});
it("filters groups and fields, shows denominators and lets users change rules without stale results", () => {
  click("Load order drift demo");
  change("Response group", "GET /health · 200");
  expect(screen.getByRole("button", { name: "All fields 2" })).toBeVisible();
  expect(screen.getByRole("button", { name: "Alerts 0" })).toBeVisible();
  expect(screen.getByText("Drift detected")).toBeVisible();
  click(/^Alerts/);
  expect(screen.getByText("No matching fields.")).toBeVisible();
  expect(screen.getByRole("button", { name: "Stable 2" })).toBeVisible();
  change("Response group", "");
  change("Search field paths", "discount");
  expect(screen.getByRole("button", { name: "All fields 1" })).toBeVisible();
  expect(screen.getByRole("button", { name: "Alerts 1" })).toBeVisible();
  click(/Inspect.*discount/);
  expect(screen.getByText("(60/100)")).toBeVisible();
  fireEvent.click(screen.getByText("Alert rules"));
  change(/Minimum observations/, "");
  expect(screen.queryByText("Drift detected")).toBeNull();
  expect(screen.getByRole("alert")).toHaveTextContent("Enter whole numbers");
  expect(
    screen.getByRole("button", { name: "Download Node checker" }),
  ).toBeDisabled();
  change(/Minimum observations/, "500");
  expect(screen.getByText("Insufficient comparable data")).toBeVisible();
  change(/Minimum observations/, "5");
  expect(screen.getByText("Drift detected")).toBeVisible();
});
it("keeps exact group labels when filtering grouped NDJSON", () => {
  change("Response input format", "grouped");
  const data = [
    '{"group":"order  history","body":{"items":[]}}',
    '{"group":"order history","body":{"total":42}}',
  ].join("\n");
  paste(data);
  paste(data);
  change("Response group", "order  history");
  expect(screen.getByLabelText("Response group")).toHaveValue("order  history");
  expect(screen.getByRole("button", { name: /Inspect.*items/ })).toBeVisible();
  expect(screen.queryByRole("button", { name: /Inspect.*total/ })).toBeNull();
});
it("round trips projects, rejects bad paste atomically and exports reports", () => {
  click("Load order drift demo");
  click("Exclude this field");
  click("Save drift project");
  const data = download.mock.calls[0][0];
  expect(readDriftProject(data).ignored).toHaveLength(1);
  click("Clear monitor");
  change("Response input format", "project");
  paste(data);
  expect(screen.getByText("Drift project restored.")).toBeVisible();
  fireEvent.click(screen.getByText("Import responses or restore a project"));
  paste("{}");
  expect(screen.getByRole("alert")).toHaveTextContent("Invalid drift project");
  expect(screen.getByLabelText("Paste response data")).toHaveValue("{}");
  click("Download drift report");
  expect(JSON.parse(download.mock.calls[1][0]).counts.ignored).toBe(1);
  click("Download Node checker");
  expect(download.mock.calls[2][1]).toBe("drift.mjs");
  download.mockReturnValueOnce(false);
  click("Download field CSV");
  expect(screen.getByRole("alert")).toHaveTextContent("Could not start");
});
it("paginates many fields and retains the selection when inspecting a path", () => {
  const data = JSON.stringify(
    Array(5).fill(
      Object.fromEntries(
        Array.from({ length: 22 }, (_, i) => ["field" + i, i]),
      ),
    ),
  );
  paste(data);
  paste(data);
  click("Next fields");
  expect(screen.getByText("16–23 of 23")).toBeVisible();
  click(/Inspect.*field9/);
  expect(
    within(screen.getByRole("region", { name: "Field comparison" })).getByText(
      '$["field9"]',
    ),
  ).toBeVisible();
  click("Previous fields");
  expect(screen.getByText("1–15 of 23")).toBeVisible();
  click(/Inspect.*field0/);
  click("Exclude this field");
  expect(screen.getByText("16–23 of 23")).toBeVisible();
  expect(
    screen.getByRole("button", { name: /Inspect.*field0/ }),
  ).toHaveAttribute("aria-pressed", "true");
  click("Restore this field");
  expect(screen.getByText("1–15 of 23")).toBeVisible();
  expect(
    screen.getByRole("button", { name: /Inspect.*field0/ }),
  ).toHaveAttribute("aria-pressed", "true");
});
it("discards a late file read and renders the Russian interface", async () => {
  let finish!: (data: string) => void;
  const file = {
    size: 6,
    text: () =>
      new Promise<string>((resolve) => {
        finish = resolve;
      }),
  };
  fireEvent.change(screen.getByLabelText("Open drift file"), {
    target: { files: [file] },
  });
  click("Load order drift demo");
  await act(async () => finish("[1]"));
  expect(screen.getAllByText(/125 responses/)).toHaveLength(2);
  act(() => setAppLanguage("ru"));
  expect(screen.getByText("Обнаружены изменения")).toBeVisible();
});
