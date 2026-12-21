import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { downloadTextFile } from "@/lib/schema-download";
import { writeTextToClipboard } from "@/lib/clipboard";
import { DEFAULT_OPENAPI_SCHEMA } from "@/lib/openapi";
import { parseDesignProject } from "@/lib/relational-design";
import { DatabaseDesignerPanel } from "./database-designer-panel";

vi.mock("@/lib/schema-download", () => ({ downloadTextFile: vi.fn() }));
vi.mock("@/lib/clipboard", () => ({ writeTextToClipboard: vi.fn() }));

const button = (name: string | RegExp) => screen.getByRole("button", { name });
const click = (name: string | RegExp) => fireEvent.click(button(name));
const change = (input: HTMLElement, value: string) =>
  fireEvent.change(input, { target: { value } });
function open() {
  const getSchemaText = vi.fn(() => DEFAULT_OPENAPI_SCHEMA);
  render(<DatabaseDesignerPanel getSchemaText={getSchemaText} />);
  expect(getSchemaText).not.toHaveBeenCalled();
  const details = screen.getByText("Database Designer").closest("details")!;
  details.open = true;
  fireEvent(details, new Event("toggle"));
  return getSchemaText;
}

describe("Database Designer", () => {
  beforeEach(() => {
    vi.mocked(downloadTextFile).mockReturnValue(true);
  });
  afterEach(() => vi.restoreAllMocks());
  it("edits mappings, catches name collisions and exports the selected dialect", () => {
    const read = open();
    click("Read editor");
    expect(read).toHaveBeenCalledOnce();
    expect(screen.getByText(/3 tables · 8 columns/)).toBeVisible();
    click("Try library example");
    expect(
      screen.getByText(/4 tables · 13 columns · 3 foreign keys/),
    ).toBeVisible();
    change(screen.getByLabelText("Table name"), "author");
    expect(screen.getByRole("alert")).toHaveTextContent("unique");
    expect(button("Save project")).toBeDisabled();
    click("Undo design edit");
    expect(screen.queryByRole("alert")).toBeNull();
    click("Redo design edit");
    expect(screen.getByRole("alert")).toBeVisible();
    change(screen.getByLabelText("Table name"), "novel");
    const title = within(screen.getByRole("group", { name: "title" }));
    change(title.getByLabelText("Index"), "unique");
    change(screen.getByLabelText("SQL dialect"), "postgres");
    click("Schema SQL");
    const sql = (screen.getByLabelText("Schema SQL") as HTMLTextAreaElement)
      .value;
    expect(sql).toContain('CREATE TABLE "novel"');
    expect(sql).toContain("JSONB");
    expect(sql).toContain('REFERENCES "novel" ("id")');
    expect(sql).toContain("CREATE UNIQUE INDEX");
    click("Download schema (SQL)");
    expect(downloadTextFile).toHaveBeenCalledWith(
      sql,
      "schema-postgres.sql",
      "application/sql",
    );
    expect(screen.getByRole("status")).toHaveTextContent("Download started");
  });

  it("shows related tables, saves SVG, and navigates back to the selected entity", () => {
    open();
    click("Try library example");
    click("Diagram");
    const diagram = within(screen.getByRole("group", { name: "Diagram" }));
    fireEvent.keyDown(diagram.getByRole("button", { name: "publisher" }), {
      key: "Enter",
    });
    fireEvent.click(screen.getByLabelText("Show related tables only"));
    expect(diagram.queryByRole("button", { name: "author" })).toBeNull();
    expect(diagram.getByRole("button", { name: "book" })).toBeInTheDocument();
    click("Download diagram (SVG)");
    const svg = vi.mocked(downloadTextFile).mock.calls[0][0];
    const parsed = new DOMParser().parseFromString(svg, "image/svg+xml");
    expect(parsed.documentElement.localName).toBe("svg");
    expect(parsed.querySelector("script")).toBeNull();
    expect(parsed.documentElement.textContent).toContain(
      "book.publisher_id → publisher.id",
    );
    click("Edit publisher");
    expect(screen.getByLabelText("Table name")).toHaveValue("publisher");
  });

  it("restores the baseline and draft, withholding SQL after a destructive edit", async () => {
    open();
    click("Try library example");
    click("Migration");
    click("Pin current design");
    expect(screen.getByText("The table definitions match.")).toBeVisible();
    click("Tables");
    click(/Add column/);
    click(/^Migration/);
    expect(
      (screen.getByLabelText("Migration") as HTMLTextAreaElement).value,
    ).toContain("ADD COLUMN");
    click("Save project");
    const saved = vi.mocked(downloadTextFile).mock.calls[0][0];
    expect(parseDesignProject(saved).baseline?.title).toBe("Reading room");
    click("Tables");
    fireEvent.click(screen.getByLabelText("Include title"));
    click(/^Migration/);
    expect(screen.getByText(/Manual migration required/)).toBeVisible();
    expect(screen.queryByLabelText("Migration")).toBeNull();
    await act(async () => {
      fireEvent.change(screen.getByLabelText("Open project"), {
        target: { files: [{ size: saved.length, text: async () => saved }] },
      });
    });
    click(/^Migration/);
    expect(screen.getByText(/Only additions detected/)).toBeVisible();
    click("Download migration (SQL)");
    expect(downloadTextFile).toHaveBeenLastCalledWith(
      expect.stringContaining(
        'ALTER TABLE "book" ADD COLUMN "new_column" TEXT',
      ),
      "migration-sqlite.sql",
      "application/sql",
    );
  });

  it("compares a saved project against a separate hand-built draft and ignores stale file reads", async () => {
    open();
    click("Start blank");
    change(screen.getByLabelText("Design title"), "Original");
    change(screen.getByLabelText("Table name"), "customer");
    click("Save project");
    const saved = vi.mocked(downloadTextFile).mock.calls[0][0];
    change(screen.getByLabelText("Design title"), "Next release");
    click(/Add column/);
    change(screen.getByLabelText("Column name"), "address");
    click("Migration");
    await act(async () => {
      fireEvent.change(screen.getByLabelText("Use saved project as baseline"), {
        target: { files: [{ size: saved.length, text: async () => saved }] },
      });
    });
    expect(screen.getByText("Baseline · Original")).toBeVisible();
    expect(screen.getByText("customer.address")).toBeVisible();
    let finish!: (text: string) => void;
    const late = new Promise<string>((resolve) => {
      finish = resolve;
    });
    fireEvent.change(screen.getByLabelText("Open project"), {
      target: { files: [{ size: saved.length, text: () => late }] },
    });
    change(screen.getByLabelText("Design title"), "Keep this edit");
    await act(async () => finish(saved));
    expect(screen.getByLabelText("Design title")).toHaveValue("Keep this edit");
    expect(screen.getByText("customer.address")).toBeVisible();
  });

  it("keeps the current project after a failed import and discards late clipboard feedback", async () => {
    const read = open();
    click("Try library example");
    read.mockReturnValue("{");
    click("Read editor");
    expect(screen.getByRole("alert")).toHaveTextContent("Could not read");
    expect(screen.getByLabelText("Table name")).toHaveValue("book");
    click("Schema SQL");
    let finish!: (value: boolean) => void;
    vi.mocked(writeTextToClipboard).mockReturnValueOnce(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    click("Copy SQL");
    vi.mocked(downloadTextFile).mockReturnValueOnce(false);
    click("Download schema (SQL)");
    await act(async () => finish(true));
    expect(screen.getByRole("alert")).toHaveTextContent("Download failed");
    expect(screen.queryByText("SQL copied.")).toBeNull();
  });
});
