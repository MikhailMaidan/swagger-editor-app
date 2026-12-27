import {
  fireEvent,
  render,
  screen,
  within,
  waitFor,
} from "@testing-library/react";
import { expect, it } from "vitest";
import { SwaggerWorkspace } from "./swagger-workspace";

it("opens the capacity planner from Quality without mutating the schema or losing the comparison during parse errors", async () => {
  render(<SwaggerWorkspace />);
  const nav = () =>
    document.querySelector('button[aria-controls="workspace-tool-capacity"]')!;
  const container = document.getElementById("workspace-tool-capacity")!;
  const panel = within(container);
  expect(nav()).toHaveTextContent("API capacity and autoscaling planner");
  fireEvent.click(nav());
  expect(container).toHaveFocus();
  fireEvent.click(container.querySelector("summary")!);
  const read = await panel.findByText("Read capacity operations from editor");
  const editor = screen.getByLabelText(
    "OpenAPI schema editor",
  ) as HTMLTextAreaElement;
  const original = editor.value;
  fireEvent.click(read);
  expect(panel.getByText("Capacity comparison")).toBeVisible();
  expect(
    container.querySelector('datalist option[value="POST /users/{id}"]'),
  ).toBeInTheDocument();
  expect(editor.value).toBe(original);
  fireEvent.change(editor, { target: { value: "openapi: [" } });
  await waitFor(() =>
    expect(
      screen.getByRole("button", { name: "Format schema" }),
    ).toBeDisabled(),
  );
  expect(nav()).toBeInTheDocument();
  fireEvent.click(read);
  expect(panel.getByRole("alert")).toHaveTextContent(
    "Open a valid API definition",
  );
  expect(panel.getByText("Capacity comparison")).toBeVisible();
  expect(editor.value).toBe("openapi: [");
});
