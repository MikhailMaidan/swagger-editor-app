import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { downloadTextFile } from "@/lib/schema-download";
import { DEFAULT_OPENAPI_SCHEMA } from "@/lib/openapi";
import { pricingDemo } from "@/lib/api-pricing";
import { PricingStudioPanel } from "./pricing-studio-panel";
import { setAppLanguage } from "./i18n-provider";

vi.mock("@/lib/schema-download", () => ({ downloadTextFile: vi.fn() }));
beforeEach(() => {
  vi.mocked(downloadTextFile).mockReset().mockReturnValue(true);
});
const button = (name: string) => screen.getByRole("button", { name });
const click = (name: string) => fireEvent.click(button(name));
const change = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
async function setup() {
  render(<PricingStudioPanel getSchemaText={() => DEFAULT_OPENAPI_SCHEMA} />);
  fireEvent.click(screen.getByText("API Pricing Studio"));
  await screen.findByRole("button", { name: "Read editor operations" });
}
it("compares customer-months and allows separate volume scenarios without changing exports", async () => {
  await setup();
  click("Try photo API example");
  const detail = within(
    screen.getByRole("region", { name: "Estimated charges" }),
  );
  expect(detail.getByText("Estimated charges · Flex · 100%")).toBeVisible();
  expect(detail.getByText("$229.20")).toBeVisible();
  change("Usage multiplier", "0");
  expect(detail.getByText("Monthly total").parentElement).toHaveTextContent(
    "$5.00",
  );
  click("Cedar · 2026-05");
  expect(screen.getByRole("slider")).toHaveValue("100");
  change("Month", "2026-06");
  expect(screen.queryByRole("button", { name: "Atlas · 2026-05" })).toBeNull();
  click("Download itemized JSON");
  const report = JSON.parse(vi.mocked(downloadTextFile).mock.calls[0][0]);
  expect(report.statements).toHaveLength(4);
  expect(report.statements[0].quotes[0].totalCents).toBe(22920);
  expect(report.usage).toBeUndefined();
  click("Download comparison CSV");
  expect(
    vi.mocked(downloadTextFile).mock.calls[1][0].split("\r\n"),
  ).toHaveLength(9);
});
it("connects editor meters, tier validation, ledger edits and project history", async () => {
  await setup();
  click("Read editor operations");
  expect(screen.getByDisplayValue("RSSwag Demo API")).toBeVisible();
  click("Add meter");
  change("Meter 2", "Writes");
  const write = within(screen.getByRole("group", { name: "POST /users/{id}" }));
  fireEvent.change(write.getByLabelText("Meter"), { target: { value: "1" } });
  fireEvent.change(write.getByLabelText("Units per request"), {
    target: { value: "5" },
  });
  click("Plans & tiers");
  const meter = within(screen.getByRole("group", { name: "Writes" }));
  fireEvent.click(meter.getByRole("button", { name: "Insert tier" }));
  fireEvent.change(meter.getByLabelText("Tier 1 · Through unit"), {
    target: { value: "0" },
  });
  expect(screen.getByRole("alert")).toHaveTextContent("Tier caps");
  expect(button("Save pricing project")).toBeDisabled();
  click("Undo pricing edit");
  expect(screen.queryByRole("alert")).toBeNull();
  click("Redo pricing edit");
  expect(screen.getByRole("alert")).toHaveTextContent("Tier caps");
  click("Undo pricing edit");
  click("Usage ledger");
  change("Operation", "POST /users/{id}");
  change("Requests", "2000");
  click("Add usage record");
  click("Edit");
  change("Requests", "3000");
  click("Update record");
  click("Compare plans");
  expect(
    screen.getByText("15,000 units · 0 covered · 15,000 billable"),
  ).toBeVisible();
  click("Save pricing project");
  const saved = JSON.parse(vi.mocked(downloadTextFile).mock.calls[0][0]);
  expect(saved.usage).toHaveLength(1);
  expect(saved.usage[0].count).toBe(3000);
  expect(saved.plans[0].rates[1].tiers).toHaveLength(2);
}, 15000);
it("keeps the ledger search and current page when updating a record", async () => {
  await setup();
  click("Start with one operation");
  click("Usage ledger");
  click("JSON / NDJSON");
  const rows = Array.from({ length: 42 }, (_, i) => ({
    id: "entry-" + i,
    operation: "GET /items",
    account: i === 0 ? "Cedar" : "Atlas",
    month: "2026-01",
    status: 200,
    count: 10,
  }));
  change("Import text", JSON.stringify(rows));
  click("Preview usage");
  click("Append records");
  change("Search usage records", "Atlas");
  click("Next");
  const record = () => screen.getByText("entry-21").closest("tr")!;
  fireEvent.click(within(record()).getByRole("button", { name: "Edit" }));
  change("Requests", "85");
  click("Update record");
  expect(screen.getByLabelText("Search usage records")).toHaveValue("Atlas");
  expect(within(record()).getByText("85")).toBeVisible();
  expect(screen.getByText("21–40 / 41")).toBeVisible();
});
it("previews usage atomically and invalidates stale imports", async () => {
  await setup();
  click("Start with one operation");
  click("Usage ledger");
  click("JSON / NDJSON");
  const row = {
    id: "a",
    operation: "GET /items",
    month: "2026-01",
    account: "A",
    status: 200,
    count: 12,
  };
  change("Import text", JSON.stringify([row, row]));
  click("Preview usage");
  expect(screen.getByText(/1 new · 1 duplicates/)).toBeVisible();
  change("Import text", "{");
  expect(screen.queryByRole("button", { name: "Append records" })).toBeNull();
  click("Preview usage");
  expect(screen.getByRole("alert")).toBeVisible();
  change("Import text", JSON.stringify([row]));
  click("Preview usage");
  click("Append records");
  expect(button("Edit")).toBeVisible();
  click("Clear ledger");
  expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();
  click("Undo pricing edit");
  expect(button("Edit")).toBeVisible();
});
it("rechecks the selected HAR origin before appending and exports only ledger data", async () => {
  await setup();
  click("Start with one operation");
  click("Usage ledger");
  click("HAR capture");
  const entries = ["other.test", "shop.test"].map((host, index) => ({
    request: {
      method: "GET",
      url: "https://" + host + "/v1/items?private=secret",
    },
    response: { status: 200 + index },
  }));
  change("Strip path prefix", "/v1");
  change("Import text", JSON.stringify({ log: { entries } }));
  click("Preview usage");
  change("Selected origin", "https://shop.test");
  expect(screen.queryByRole("button", { name: "Append records" })).toBeNull();
  click("Preview usage");
  click("Append records");
  click("Save pricing project");
  const text = vi.mocked(downloadTextFile).mock.calls[0][0];
  expect(text).not.toMatch(/secret|shop\.test|other\.test/);
  expect(JSON.parse(text).usage).toMatchObject([
    { operation: "GET /items", status: 201, count: 1 },
  ]);
});
it("keeps the active draft after a failed or superseded project read", async () => {
  await setup();
  const input = document.querySelector('input[type="file"]')!;
  const upload = (text: () => Promise<string>) =>
    fireEvent.change(input, { target: { files: [{ size: 30, text }] } });
  click("Start with one operation");
  await act(async () => {
    upload(async () => "{}");
  });
  expect(screen.getByRole("alert")).toBeVisible();
  expect(screen.getByDisplayValue("My API")).toBeVisible();
  let finish!: (s: string) => void;
  upload(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  change("Project name", "New draft");
  await act(async () => finish(JSON.stringify(pricingDemo())));
  expect(screen.getByDisplayValue("New draft")).toBeVisible();
  await act(async () => {
    upload(async () => JSON.stringify(pricingDemo()));
  });
  expect(screen.getByRole("heading", { name: "Studio API" })).toBeVisible();
  act(() => setAppLanguage("ru"));
  expect(screen.getByText("Студия тарифов API")).toBeVisible();
  act(() => setAppLanguage("en"));
});
