import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { DEFAULT_OPENAPI_SCHEMA } from "@/lib/openapi";
import { downloadTextFile } from "@/lib/schema-download";
import { readCapacityProject } from "@/lib/capacity-files";
import { CapacityPanel } from "./capacity-panel";
import { setAppLanguage } from "./i18n-provider";
vi.mock("@/lib/schema-download", () => ({ downloadTextFile: vi.fn() }));
beforeEach(() => {
  vi.mocked(downloadTextFile).mockReset().mockReturnValue(true);
});
const click = (name: string | RegExp) =>
  fireEvent.click(screen.getByRole("button", { name }));
const change = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const plan = (id: string) =>
  within(screen.getByRole("group", { name: "Plan " + id }));
const summary = (id: string) =>
  within(screen.getByRole("region", { name: "Plan " + id }));
const calls = JSON.stringify(
  Array.from({ length: 24 }, () => ({
    operation: "GET /test",
    atMs: 2000,
    serviceMs: 100,
  })),
);
async function setup() {
  render(<CapacityPanel getSchemaText={() => DEFAULT_OPENAPI_SCHEMA} />);
  fireEvent.click(screen.getByText("API capacity and autoscaling planner"));
  await screen.findByText("Load flash sale demo");
}
function paste(text: string) {
  change("Paste capacity data", text);
  click("Import capacity data");
}
it("compares policies, inspects timeline and restores invalid edits via undo", async () => {
  await setup();
  click("Load flash sale demo");
  expect(summary("A").getByText("Misses goals")).toBeVisible();
  expect(summary("B").getByText("Meets goals")).toBeVisible();
  expect(screen.getByText("+1964")).toBeVisible();
  expect(screen.getByRole("img", { name: "Ready replicas" })).toBeVisible();
  change("Chart metric", "peakQueue");
  expect(screen.getByRole("img", { name: "Peak queue" })).toBeVisible();
  fireEvent.change(screen.getByRole("slider"), { target: { value: "17" } });
  expect(screen.getByRole("slider")).toHaveValue("17");
  change("Maximum replicas", "1");
  expect(screen.getByRole("alert")).toHaveTextContent("at least the minimum");
  expect(screen.queryByText("Capacity comparison")).toBeNull();
  click("Undo capacity edit");
  expect(screen.getByText("Capacity comparison")).toBeVisible();
  click("Redo capacity edit");
  expect(screen.getByRole("alert")).toBeVisible();
  change("Maximum replicas", "");
  fireEvent.change(plan("B").getByLabelText("Scaling mode"), {
    target: { value: "fixed" },
  });
  expect(screen.getByText("Capacity comparison")).toBeVisible();
});
it("sizes a burst, applies a passing plan, and invalidates stale sizing", async () => {
  await setup();
  fireEvent.click(screen.getByText("Import workload or restore plan"));
  paste(calls);
  fireEvent.click(screen.getByText("Shared capacity, cost and goals"));
  change("Queue capacity", "0");
  change("Maximum loss (%)", "0");
  expect(summary("A").getByText("Misses goals")).toBeVisible();
  fireEvent.click(
    screen.getAllByRole("button", { name: /Jump to first loss/ })[0],
  );
  expect(screen.getByRole("slider")).toHaveValue("2");
  click("Test 32 pool sizes");
  await screen.findByText(
    "Smallest passing pool · 6 replicas",
    {},
    { timeout: 5000 },
  );
  click("Use 6 replicas in plan A");
  expect(plan("A").getByLabelText("Replicas")).toHaveValue(6);
  expect(summary("A").getByText("Meets goals")).toBeVisible();
  expect(screen.queryByText(/Smallest passing pool/)).toBeNull();
  click("Undo capacity edit");
  expect(plan("A").getByLabelText("Replicas")).toHaveValue(2);
});
it("filters calls from operation results while keeping the plan and outcome", async () => {
  await setup();
  click("Load flash sale demo");
  fireEvent.click(screen.getByText("Inspect operations and requests"));
  click("Plan B");
  change("Request outcome", "served");
  click("Next calls");
  const orders = screen.getByRole("button", { name: "POST /orders" });
  fireEvent.click(orders);
  expect(orders).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByLabelText("Filter by operation")).toHaveValue(
    "POST /orders",
  );
  expect(screen.getByRole("button", { name: "Previous calls" })).toBeDisabled();
  const requests = within(
    screen.getByRole("table", { name: "Inspect operations and requests" }),
  );
  expect(requests.getAllByText("POST /orders")).toHaveLength(20);
  expect(requests.queryByText("GET /catalog")).toBeNull();
  fireEvent.click(orders);
  expect(orders).toHaveAttribute("aria-pressed", "false");
  expect(screen.getByLabelText("Filter by operation")).toHaveValue("");
  expect(screen.getByLabelText("Request outcome")).toHaveValue("served");
  expect(screen.getByRole("button", { name: "Plan B" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  expect(requests.getAllByText("GET /catalog")).toHaveLength(20);
});
it("inspects outcomes, exports and restores a plan without modifying a pasted draft on failure", async () => {
  await setup();
  fireEvent.click(screen.getByText("Import workload or restore plan"));
  paste(calls);
  fireEvent.click(screen.getByText("Inspect operations and requests"));
  click("Next calls");
  expect(screen.getByText("2 / 2")).toBeVisible();
  change("Request outcome", "timeout");
  expect(screen.getByText("Showing 0 of 24 calls")).toBeVisible();
  click("Save capacity project");
  const text = vi.mocked(downloadTextFile).mock.calls[0][0];
  expect(readCapacityProject(text).trace).toHaveLength(24);
  click("Load flash sale demo");
  change("Capacity input format", "project");
  paste(text);
  expect(screen.getByText("Capacity plan restored.")).toBeVisible();
  paste("{}");
  expect(screen.getByRole("alert")).toHaveTextContent(
    "Invalid capacity project",
  );
  expect(screen.getByLabelText("Paste capacity data")).toHaveValue("{}");
  click("Download capacity report");
  const report = JSON.parse(vi.mocked(downloadTextFile).mock.calls[1][0]);
  expect(report.plans[0].summary.requests).toBe(24);
  vi.mocked(downloadTextFile).mockReturnValueOnce(false);
  click("Download timeline CSV");
  expect(screen.getByRole("alert")).toHaveTextContent("Could not start");
});
it("keeps later edits when a file read finishes late and switches language", async () => {
  await setup();
  fireEvent.click(screen.getByText("Import workload or restore plan"));
  let finish!: (s: string) => void;
  const file = {
    size: 10,
    text: () =>
      new Promise<string>((resolve) => {
        finish = resolve;
      }),
  };
  fireEvent.change(screen.getByLabelText("Open capacity file"), {
    target: { files: [file] },
  });
  click("New capacity plan");
  await act(async () => finish(calls));
  fireEvent.click(
    screen.getByText("Traffic phases (1) and imported calls (0)"),
  );
  click("Add traffic phase");
  expect(screen.getByText("Traffic phase 2")).toBeVisible();
  click("Remove phase 1");
  act(() => setAppLanguage("ru"));
  expect(screen.getByText("Сравнение мощности")).toBeVisible();
});
