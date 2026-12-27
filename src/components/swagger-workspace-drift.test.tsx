import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { SwaggerWorkspace } from "./swagger-workspace";

it("opens drift in Quality and profiles captured JSON using the current editor without modifying it", async () => {
  render(<SwaggerWorkspace />);
  const container = document.getElementById("workspace-tool-drift")!;
  const panel = within(container);
  fireEvent.click(
    document.querySelector('button[aria-controls="workspace-tool-drift"]')!,
  );
  expect(container).toHaveFocus();
  fireEvent.click(panel.getByText("API response drift monitor"));
  const format = await panel.findByLabelText("Response input format");
  const editor = screen.getByLabelText(
    "OpenAPI schema editor",
  ) as HTMLTextAreaElement;
  const original = editor.value;
  fireEvent.change(format, { target: { value: "har" } });
  const data = JSON.stringify({
    log: {
      entries: Array(5).fill({
        request: { method: "GET", url: "https://example.com/users/42" },
        response: { status: 200, content: { text: '{"id":42}' } },
      }),
    },
  });
  function paste() {
    fireEvent.change(panel.getByLabelText("Paste response data"), {
      target: { value: data },
    });
    fireEvent.click(panel.getByText("Import pasted data"));
  }
  paste();
  paste();
  expect(panel.getByText("Passed")).toBeVisible();
  expect(
    panel.getByRole("option", { name: "GET /users/{id} · 200" }),
  ).toBeInTheDocument();
  expect(editor.value).toBe(original);
  fireEvent.change(editor, { target: { value: "openapi: [" } });
  fireEvent.click(panel.getByText("Import responses or restore a project"));
  paste();
  expect(panel.getByRole("alert")).toHaveTextContent(
    "Open a valid API definition",
  );
  expect(panel.getByText("Passed")).toBeVisible();
  expect(editor.value).toBe("openapi: [");
});
