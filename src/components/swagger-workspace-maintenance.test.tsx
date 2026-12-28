import {
  fireEvent,
  render,
  screen,
  within,
  waitFor,
} from "@testing-library/react";
import { expect, it } from "vitest";
import { SwaggerWorkspace } from "./swagger-workspace";

it("opens the maintenance planner from Quality and retains traffic while the editor is invalid", async () => {
  render(<SwaggerWorkspace />);
  const nav = () =>
    document.querySelector(
      'button[aria-controls="workspace-tool-maintenance"]',
    )!;
  const container = document.getElementById("workspace-tool-maintenance")!;
  const panel = within(container);
  fireEvent.click(nav());
  expect(container).toHaveFocus();
  fireEvent.click(panel.getByText("API maintenance window planner"));
  const source = await panel.findByLabelText("Traffic source");
  const editor = screen.getByLabelText(
    "OpenAPI schema editor",
  ) as HTMLTextAreaElement;
  const original = editor.value;
  fireEvent.change(source, { target: { value: "log" } });
  function load() {
    fireEvent.change(panel.getByLabelText("Paste maintenance data"), {
      target: {
        value:
          '{"time":"2026-01-05T05:12:00Z","method":"GET","path":"/users/352?key=secret","status":200}',
      },
    });
    fireEvent.click(panel.getByText("Import maintenance data"));
  }
  load();
  expect(panel.getByText("Maintenance recommendations")).toBeVisible();
  expect(panel.getByText("GET /users/{id}", { selector: "th" })).toBeVisible();
  expect(container.textContent).not.toContain("secret");
  expect(editor.value).toBe(original);
  fireEvent.change(editor, { target: { value: "openapi: [" } });
  await waitFor(() =>
    expect(
      screen.getByRole("button", { name: "Format schema" }),
    ).toBeDisabled(),
  );
  expect(nav()).toBeInTheDocument();
  fireEvent.click(panel.getByText("Import traffic or restore a plan"));
  load();
  expect(panel.getByRole("alert")).toHaveTextContent(
    "Open a valid API definition",
  );
  expect(panel.getByText("Maintenance recommendations")).toBeVisible();
  expect(editor.value).toBe("openapi: [");
});
