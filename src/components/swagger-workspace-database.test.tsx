import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { expect, it } from "vitest";
import { SwaggerWorkspace } from "./swagger-workspace";

it("reads the current editor without modifying it and keeps the database draft across parse errors", async () => {
  render(<SwaggerWorkspace />);
  const container = document.getElementById("workspace-tool-database")!;
  const panel = within(container);
  const nav = () =>
    document.querySelector('button[aria-controls="workspace-tool-database"]')!;
  expect(nav()).toHaveTextContent("Database Designer");
  fireEvent.click(nav());
  expect(container).toHaveFocus();
  fireEvent.click(container.querySelector("summary")!);
  const read = await panel.findByRole("button", { name: "Read editor" });
  const editor = screen.getByLabelText(
    "OpenAPI schema editor",
  ) as HTMLTextAreaElement;
  const text = editor.value;
  fireEvent.click(read);
  expect(panel.getByDisplayValue("RSSwag Demo API")).toBeVisible();
  expect(editor.value).toBe(text);
  fireEvent.change(editor, { target: { value: "openapi: [" } });
  await waitFor(() =>
    expect(
      screen.getByRole("button", { name: "Format schema" }),
    ).toBeDisabled(),
  );
  expect(nav()).toBeInTheDocument();
  fireEvent.click(read);
  expect(panel.getByRole("alert")).toHaveTextContent("Could not read");
  expect(panel.getByDisplayValue("RSSwag Demo API")).toBeVisible();
  expect(editor.value).toBe("openapi: [");
});
