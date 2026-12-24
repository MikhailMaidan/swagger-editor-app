import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { expect, it } from "vitest";
import { SwaggerWorkspace } from "./swagger-workspace";

it("opens pricing from Design and preserves the project across editor parse errors", async () => {
  render(<SwaggerWorkspace />);
  const container = document.getElementById("workspace-tool-pricing")!;
  const panel = within(container);
  const nav = () =>
    document.querySelector('button[aria-controls="workspace-tool-pricing"]')!;
  expect(nav()).toHaveTextContent("API Pricing Studio");
  fireEvent.click(nav());
  expect(container).toHaveFocus();
  fireEvent.click(container.querySelector("summary")!);
  const read = await panel.findByRole("button", {
    name: "Read editor operations",
  });
  const editor = screen.getByLabelText(
    "OpenAPI schema editor",
  ) as HTMLTextAreaElement;
  const original = editor.value;
  fireEvent.click(read);
  expect(panel.getByText("POST /users/{id}")).toBeVisible();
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
    "Could not read API operations",
  );
  expect(panel.getByDisplayValue("RSSwag Demo API")).toBeVisible();
  expect(editor.value).toBe("openapi: [");
}, 20000);
