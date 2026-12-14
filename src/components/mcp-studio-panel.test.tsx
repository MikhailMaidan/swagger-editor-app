import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { setAppLanguage } from "./i18n-provider";
import { McpStudioPanel } from "./mcp-studio-panel";

const schema = `openapi: 3.0.3
info: { title: Shop, version: '1' }
servers: [{ url: 'https://shop.test/api' }]
components:
  securitySchemes:
    key: { type: apiKey, in: header, name: X-Key }
security: [{ key: [] }]
paths:
  /orders/{id}:
    parameters:
      - { name: id, in: path, required: true, schema: { type: integer } }
    get: { operationId: readOrder, summary: Read, responses: {} }
    delete: { operationId: removeOrder, summary: Remove, responses: {} }
`;

function openPanel(text = schema) {
  render(<McpStudioPanel getSchemaText={() => text} />);
  const details = screen.getByText("MCP Studio").closest("details")!;
  act(() => {
    details.open = true;
    fireEvent(details, new Event("toggle"));
  });
  fireEvent.click(screen.getByRole("button", { name: "Analyze document" }));
}

describe("MCP Studio panel", () => {
  it("selects read-only tools and dry-runs a call without credentials", () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");
    openPanel();
    const [read, remove] = screen.getAllByRole("checkbox");
    expect(read).toBeChecked();
    expect(remove).not.toBeChecked();
    expect(screen.getByText(/1 of 2 tools selected/)).toBeInTheDocument();
    expect(screen.getByText("MCP_AUTH_KEY_KEY")).toBeInTheDocument();

    const args = screen.getByLabelText("Arguments (JSON)");
    fireEvent.click(screen.getByRole("button", { name: "Show request" }));
    const output = () =>
      screen.getByLabelText("Request the server would send").textContent;
    expect(output()).toBe("id is required");
    fireEvent.change(args, { target: { value: '{"id": 7}' } });
    fireEvent.click(screen.getByRole("button", { name: "Show request" }));
    expect(output()).toContain("GET https://shop.test/api/orders/7");
    expect(output()).toContain("X-Key: MCP_AUTH_KEY_KEY");
    fireEvent.change(args, { target: { value: "[" } });
    fireEvent.click(screen.getByRole("button", { name: "Show request" }));
    expect(output()).toBe("The arguments are not a JSON object.");
    expect(fetchMock).not.toHaveBeenCalled();
    fetchMock.mockRestore();
  });

  it("blocks export without tools or a usable base URL", () => {
    openPanel();
    const download = () =>
      screen.getByRole("button", { name: "Download server" });
    expect(download()).toBeEnabled();
    fireEvent.change(screen.getByLabelText("Base URL the server calls"), {
      target: { value: "/api" },
    });
    expect(download()).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Base URL the server calls"), {
      target: { value: "https://x.test" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Select none" }));
    expect(download()).toBeDisabled();
  });

  it("explains unreadable documents, in Russian too", () => {
    openPanel("a: [");
    expect(screen.getByRole("alert")).toHaveTextContent(
      "does not hold a readable",
    );
    act(() => setAppLanguage("ru"));
    expect(screen.getByRole("alert")).toHaveTextContent("нет читаемого");
    act(() => setAppLanguage("en"));
  });
});
