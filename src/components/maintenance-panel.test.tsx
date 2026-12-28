import {
  act,
  fireEvent,
  render,
  screen,
  within,
  waitFor,
} from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { DEFAULT_OPENAPI_SCHEMA } from "@/lib/openapi";
import { downloadTextFile } from "@/lib/schema-download";
import { importMaintenance } from "@/lib/maintenance-files";
import { MaintenancePanel } from "./maintenance-panel";
import { setAppLanguage } from "./i18n-provider";

vi.mock("@/lib/schema-download", () => ({ downloadTextFile: vi.fn() }));
const download = vi.mocked(downloadTextFile);
const click = (name: string) => fireEvent.click(screen.getByText(name));
const change = (name: string | RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(name), { target: { value } });
const paste = (data: string) => {
  change("Paste maintenance data", data);
  click("Import maintenance data");
};
const example = [3, 0, 5]
  .map((n, i) =>
    JSON.stringify({
      at: "2026-01-05T0" + i + ":00:00Z",
      counts: { orders: n },
    }),
  )
  .join("\n");
const eventButton = () => screen.getByText("Download tentative event (.ics)");
const selected = () =>
  screen
    .getByRole("table", { name: "Start times · UTC" })
    .querySelector('button[aria-pressed="true"]')!;
const details = () =>
  within(screen.getByRole("region", { name: "Window details" }));
const loadHours = () => {
  paste(example);
  change("Search from (UTC)", "2026-01-12");
  change(/Days to search/, "1");
};
beforeEach(async () => {
  download.mockReset().mockReturnValue(true);
  render(<MaintenancePanel getSchemaText={() => DEFAULT_OPENAPI_SCHEMA} />);
  click("API maintenance window planner");
  await screen.findByText("Load store maintenance demo");
});

it("pins a low traffic start, navigates by keyboard, exports comparisons and blocks unknown hours", async () => {
  loadHours();
  expect(selected()).toHaveAccessibleName(/01:00 UTC.*Impact 0/);
  click("Pin for comparison");
  fireEvent.keyDown(selected(), { key: "ArrowRight" });
  await waitFor(() => expect(selected()).toHaveFocus());
  expect(selected()).toHaveAccessibleName(/02:00 UTC.*Impact 5/);
  expect(details().getByText(/Impact difference.*\+5/)).toBeVisible();
  fireEvent.click(eventButton());
  expect(download.mock.calls[0][0]).toContain("DTSTART:20260112T020000Z");
  click("Download planning report");
  const report = JSON.parse(download.mock.calls[1][0]);
  expect(report.pinned.score).toBe(0);
  expect(report.selected.score).toBe(5);
  click("Download all starts (CSV)");
  expect(download.mock.calls[2][0].trim().split("\r\n")).toHaveLength(25);
  fireEvent.keyDown(selected(), { key: "ArrowRight" });
  expect(eventButton()).toBeDisabled();
  expect(details().getByText(/No complete historical match/)).toBeVisible();
  click("★ Show best window");
  expect(selected()).toHaveAccessibleName(/01:00 UTC/);
  click("Unpin window");
  expect(screen.getByText("Pin for comparison")).toBeVisible();
});
it("keeps the UTC hour when paging into a short week and respects the last possible start", async () => {
  loadHours();
  change(/Days to search/, "9");
  change(/Duration in hours/, "3");
  fireEvent.click(screen.getByTitle(/^Inspect 2026-01-16 04:00 UTC/));
  click("Next week");
  expect(selected()).toHaveAccessibleName(/2026-01-20 04:00 UTC/);
  fireEvent.keyDown(selected(), { key: "PageUp" });
  await waitFor(() => expect(selected()).toHaveFocus());
  expect(selected()).toHaveAccessibleName(/2026-01-13 04:00 UTC/);
  fireEvent.click(screen.getByTitle(/^Inspect 2026-01-13 23:00 UTC/));
  fireEvent.keyDown(selected(), { key: "PageDown" });
  await waitFor(() => expect(selected()).toHaveFocus());
  expect(selected()).toHaveAccessibleName(/2026-01-20 21:00 UTC/);
  expect(screen.getByText("Next week")).toBeDisabled();
  fireEvent.keyDown(selected(), { key: "PageDown" });
  expect(selected()).toHaveAccessibleName(/2026-01-20 21:00 UTC/);
});
it("moves focus to the edges of a UTC day or the full search period", async () => {
  loadHours();
  change(/Days to search/, "9");
  change(/Duration in hours/, "3");
  fireEvent.click(screen.getByTitle(/^Inspect 2026-01-14 12:00 UTC/));
  async function jump(key: string, expected: RegExp, ctrlKey = false) {
    fireEvent.keyDown(selected(), { key, ctrlKey });
    expect(selected()).toHaveAccessibleName(expected);
    await waitFor(() => expect(selected()).toHaveFocus());
  }
  await jump("Home", /2026-01-14 00:00 UTC/);
  await jump("End", /2026-01-14 23:00 UTC/);
  await jump("End", /2026-01-20 21:00 UTC/, true);
  await jump("Home", /2026-01-20 00:00 UTC/);
  await jump("End", /2026-01-20 21:00 UTC/);
  await jump("Home", /2026-01-12 00:00 UTC/, true);
});
it("clears a pinned comparison without changing the inspected window", () => {
  loadHours();
  click("Pin for comparison");
  click("2026-01-12 02:00");
  expect(details().getByText(/Impact difference/)).toBeVisible();
  click("Unpin window");
  expect(selected()).toHaveAccessibleName(/02:00 UTC.*Impact 5/);
  expect(details().queryByText(/Impact difference/)).toBeNull();
  expect(details().getByText("Pin for comparison")).toBeVisible();
  click("Download planning report");
  const report = JSON.parse(download.mock.calls[0][0]);
  expect(report.pinned).toBeNull();
  expect(report.selected.startUtc).toBe("2026-01-12T02:00:00.000Z");
});
it("protects a selected window, validates rules and supports undo, redo and weights", () => {
  loadHours();
  fireEvent.click(selected());
  click("Team availability and blackouts · UTC · 0");
  click("Add blackout");
  expect(eventButton()).toBeDisabled();
  expect(details().getByText("Blackout")).toBeVisible();
  click("Undo planner edit");
  expect(eventButton()).toBeEnabled();
  click("Redo planner edit");
  expect(eventButton()).toBeDisabled();
  click("Remove blackout 1");
  change("Team time zone", "Invalid/Zone");
  expect(screen.getByRole("alert")).toHaveTextContent("time zone");
  expect(screen.queryByText("Maintenance recommendations")).toBeNull();
  change("Team time zone", "UTC");
  click("Operation weights · 1");
  change(/^orders/, "0");
  expect(screen.getByRole("alert")).toHaveTextContent("weights");
  click("Set all weights to 1");
  change(/Minimum past windows/, "2");
  expect(screen.getByText(/No start meets all rules/)).toBeVisible();
  expect(eventButton()).toBeDisabled();
  change(/Duration in hours/, "");
  expect(screen.getByRole("alert")).toHaveTextContent("whole numbers");
});
it("restores a project without replacing it on subsequent invalid input", () => {
  loadHours();
  click("Save maintenance plan");
  const data = download.mock.calls[0][0];
  expect(importMaintenance(data, "project").days).toBe(1);
  click("Clear plan");
  change("Traffic source", "project");
  paste(data);
  expect(selected()).toHaveAccessibleName(/01:00 UTC/);
  click("Import traffic or restore a plan");
  paste("{}");
  expect(screen.getByRole("alert")).toHaveTextContent(
    "Invalid maintenance plan",
  );
  expect(screen.getByLabelText("Paste maintenance data")).toHaveValue("{}");
  expect(selected()).toHaveAccessibleName(/01:00 UTC/);
  download.mockReturnValueOnce(false);
  click("Save maintenance plan");
  expect(screen.getByRole("alert")).toHaveTextContent("Could not start");
});
it("ignores a stale file read, changes the ranking and pages through the demo in both languages", async () => {
  let finish!: (input: string) => void;
  const file = {
    size: 100,
    text: () =>
      new Promise<string>((resolve) => {
        finish = resolve;
      }),
  };
  fireEvent.change(screen.getByLabelText("Open maintenance file"), {
    target: { files: [file] },
  });
  click("Load store maintenance demo");
  await act(async () => finish(example));
  expect(screen.getByText(/3 operations/)).toBeVisible();
  change("Rank by weighted impact", "worst");
  change(/Days to search/, "14");
  click("Next week");
  expect(screen.getByText("Next week")).toBeDisabled();
  click("Previous week");
  expect(screen.getByText("Previous week")).toBeDisabled();
  act(() => setAppLanguage("ru"));
  expect(screen.getByText("Рекомендации по обслуживанию")).toBeVisible();
});
