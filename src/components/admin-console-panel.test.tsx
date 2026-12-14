import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AdminConsolePanel } from "./admin-console-panel";
import { I18nProvider } from "./i18n-provider";
import { downloadTextFile } from "@/lib/schema-download";

vi.mock("@/lib/schema-download", () => ({ downloadTextFile: vi.fn() }));

const schema = JSON.stringify({
  openapi: "3.0.3",
  info: { title: "Shop", version: "1" },
  servers: [{ url: "https://api.example.com" }],
  paths: {
    "/users": { get: { responses: {} }, post: { responses: {} } },
  },
});

function open(text: string) {
  render(
    <I18nProvider initialLanguage="en">
      <AdminConsolePanel getSchemaText={() => text} />
    </I18nProvider>,
  );
  const summary = screen.getByText("Admin Console Builder");
  const details = summary.closest("details")!;
  details.open = true;
  fireEvent(details, new Event("toggle"));
  fireEvent.click(screen.getByRole("button", { name: "Read document" }));
}

describe("AdminConsolePanel", () => {
  it("builds a read-only console by default and requires an absolute URL", () => {
    open(schema);
    expect(screen.getByText("GET")).toBeTruthy();
    fireEvent.click(screen.getByLabelText(/^Read only/));
    expect(screen.getByText("GET POST")).toBeTruthy();
    const download = screen.getByRole("button", {
      name: "Download console (HTML)",
    }) as HTMLButtonElement;
    fireEvent.change(screen.getByLabelText("API base URL"), {
      target: { value: "/relative" },
    });
    expect(download.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("API base URL"), {
      target: { value: "https://api.example.com" },
    });
    fireEvent.click(download);
    expect(downloadTextFile).toHaveBeenCalledWith(
      expect.stringContaining("<!doctype html>"),
      "admin-console.html",
      "text/html",
    );
  });

  it("reports an unreadable document", () => {
    open("{ nope");
    expect(screen.getByRole("alert")).toBeTruthy();
  });
});
