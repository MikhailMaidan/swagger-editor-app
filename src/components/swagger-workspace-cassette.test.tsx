import {
  fireEvent,
  render,
  screen,
  within,
  waitFor,
} from "@testing-library/react";
import { expect, it } from "vitest";
import { SwaggerWorkspace } from "./swagger-workspace";

it("opens the replay studio from Testing and retains recordings when the live schema becomes invalid", async () => {
  render(<SwaggerWorkspace />);
  const container = document.getElementById("workspace-tool-cassette")!;
  const panel = within(container);
  fireEvent.click(
    document.querySelector('button[aria-controls="workspace-tool-cassette"]')!,
  );
  expect(container).toHaveFocus();
  fireEvent.click(panel.getByText("API replay studio"));
  const load = await panel.findByText("Import editor responses");
  const editor = screen.getByLabelText(
    "OpenAPI schema editor",
  ) as HTMLTextAreaElement;
  const original = editor.value;
  fireEvent.click(load);
  expect(panel.getByLabelText("Path or template")).toHaveValue("/users/{id}");
  expect(editor.value).toBe(original);
  fireEvent.change(editor, { target: { value: "openapi: [" } });
  await waitFor(() =>
    expect(
      screen.getByRole("button", { name: "Format schema" }),
    ).toBeDisabled(),
  );
  fireEvent.click(load);
  expect(panel.getByRole("alert")).toHaveTextContent(
    "Open a valid API definition",
  );
  expect(panel.getByLabelText("Request URL or path")).toHaveValue("/users/42");
  expect(editor.value).toBe("openapi: [");
}, 15000);
