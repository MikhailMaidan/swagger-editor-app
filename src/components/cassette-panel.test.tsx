import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { downloadTextFile } from "@/lib/schema-download";
import { newCassette } from "@/lib/cassette-files";
import { CassettePanel } from "./cassette-panel";

vi.mock("@/lib/schema-download", () => ({ downloadTextFile: vi.fn() }));
const download = vi.mocked(downloadTextFile);
const click = (label: string) => fireEvent.click(screen.getByText(label));
const change = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

beforeEach(async () => {
  download.mockReset().mockReturnValue(true);
  render(<CassettePanel getSchemaText={() => ""} />);
  click("API replay studio");
  await screen.findByText("Load order polling demo");
});

it("replays polling, rewinds one call, runs the full recording and exports a reproducible script", () => {
  click("Load order polling demo");
  expect(screen.getByLabelText("Request URL or path")).toHaveValue(
    "/orders/42",
  );
  click("Play request");
  expect(screen.getByText("HTTP 503 · 350 ms")).toBeVisible();
  click("Play request");
  click("Play request");
  expect(
    screen.getByText(/"state": "ready"/, { selector: "pre" }),
  ).toBeVisible();
  click("Undo last call");
  expect(
    screen.getByText(/"state": "processing"/, { selector: "pre" }),
  ).toBeVisible();
  click("Test every enabled step");
  expect(
    screen.getByText(/5 of 5 enabled steps played · 5 calls · 0 failed checks/),
  ).toBeVisible();
  click("Replay a test script");
  click("Record session as script");
  click("Save request script");
  expect(JSON.parse(download.mock.calls[0][0])[3]).toMatchObject({
    step: 4,
    method: "POST",
    expect: 201,
    body: { quantity: 2 },
  });
  click("Restart playback");
  click("Run script from start");
  click("Download replay report");
  const [report, filename] = download.mock.calls[1];
  expect(filename).toBe("replay-report.json");
  expect(JSON.parse(report).complete).toBe(true);
  expect(report).not.toMatch(/orders|tea/);
});

it("preserves the last session on invalid input and disables playback until edits are valid", () => {
  click("New recording");
  click("Play request");
  click("Import a HAR or restore a recording");
  change("Recording input format", "project");
  change("Paste replay data", "{}");
  click("Import replay data");
  expect(screen.getByRole("alert")).toHaveTextContent("Invalid recording");
  expect(screen.getByText("Played 1×")).toBeVisible();
  click("Duplicate step");
  change("Path or template", "invalid");
  expect(screen.getByRole("alert")).toHaveTextContent("path at step 2");
  expect(screen.queryByText("Play request")).toBeNull();
  click("Undo recording edit");
  expect(screen.getByLabelText("Path or template")).toHaveValue("/items");
  click("Redo recording edit");
  expect(screen.getByLabelText("Path or template")).toHaveValue("invalid");
  click("Remove step");
  click("Save recording");
  expect(JSON.parse(download.mock.calls[0][0])).toEqual(newCassette());
  click("Clear studio");
  expect(screen.getByText("Undo recording edit")).toBeDisabled();
  expect(screen.queryByText("Recorded responses")).toBeNull();
});

it("explains failing assertions without copying payloads into reports", () => {
  click("New recording");
  click("Replay a test script");
  change(
    "Request script (JSON array)",
    JSON.stringify([
      {
        method: "GET",
        url: "/items",
        step: 2,
        expect: 404,
        expectBody: "private",
      },
    ]),
  );
  click("Run script from start");
  expect(screen.getByText("Expected status or outcome 404.")).toBeVisible();
  expect(screen.getByText("Expected step 2.")).toBeVisible();
  expect(
    screen.getByText("The response differs from the expected JSON."),
  ).toBeVisible();
  click("Download replay report");
  const [text] = download.mock.calls[0];
  expect(text).not.toContain("private");
  expect(JSON.parse(text).calls[0].failedChecks).toEqual([
    "expect",
    "step",
    "expectBody",
  ]);
});

it("ignores a stale file read after a different recording is selected", async () => {
  change("Recording input format", "project");
  let finish!: (value: string) => void;
  const pending = new Promise<string>((resolve) => {
    finish = resolve;
  });
  fireEvent.change(screen.getByLabelText("Open replay file"), {
    target: { files: [{ size: 256, text: () => pending }] },
  });
  expect(screen.getByText("Reading file…")).toBeVisible();
  click("Load order polling demo");
  await act(async () => {
    finish(JSON.stringify(newCassette()));
    await pending;
  });
  expect(screen.getByLabelText("Path or template")).toHaveValue("/orders/{id}");
});
