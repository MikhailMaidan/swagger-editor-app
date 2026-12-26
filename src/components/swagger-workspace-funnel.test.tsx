import {
  fireEvent,
  render,
  screen,
  within,
  waitFor,
} from "@testing-library/react";
import { expect, it } from "vitest";
import { SwaggerWorkspace } from "./swagger-workspace";

it("opens funnels from Quality and keeps unobserved editor operations across schema errors", async () => {
  render(<SwaggerWorkspace />);
  const nav = () =>
    document.querySelector('button[aria-controls="workspace-tool-funnel"]')!;
  const container = document.getElementById("workspace-tool-funnel")!;
  const panel = within(container);
  expect(nav()).toHaveTextContent("API conversion funnels");
  fireEvent.click(nav());
  expect(container).toHaveFocus();
  fireEvent.click(container.querySelector("summary")!);
  fireEvent.click(await panel.findByText("Load checkout demo"));
  const editor = screen.getByLabelText(
    "OpenAPI schema editor",
  ) as HTMLTextAreaElement;
  const original = editor.value;
  fireEvent.click(panel.getByText("Include editor operations"));
  fireEvent.change(panel.getByLabelText("Operation for step 2"), {
    target: { value: "POST /users/{id}" },
  });
  expect(
    panel.getByRole("button", { name: "2. POST /users/{id} · 0 reached" }),
  ).toBeVisible();
  expect(editor.value).toBe(original);
  fireEvent.change(editor, { target: { value: "openapi: [" } });
  await waitFor(() =>
    expect(
      screen.getByRole("button", { name: "Format schema" }),
    ).toBeDisabled(),
  );
  expect(nav()).toBeInTheDocument();
  fireEvent.click(panel.getByText("Include editor operations"));
  expect(panel.getByRole("alert")).toHaveTextContent(
    "Open a valid OpenAPI document",
  );
  expect(panel.getByLabelText("Operation for step 2")).toHaveValue(
    "POST /users/{id}",
  );
  expect(editor.value).toBe("openapi: [");
});
