import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { setAppLanguage } from "./i18n-provider";
import { ApiLifecyclePanel } from "./api-lifecycle-panel";

const schema = `openapi: 3.0.3
info: { title: Shop, version: '1' }
paths:
  # Kept while the document is patched.
  /orders/{id}:
    get: { responses: { '200': { description: OK } } }
`;
const log =
  '{"time":"2027-01-01T00:00:00Z","method":"GET","path":"/orders/5","status":200,"client_id":"erp"}';

function openPanel(onApply = vi.fn()) {
  render(<ApiLifecyclePanel getSchemaText={() => schema} onApply={onApply} />);
  const details = screen.getByText("API Lifecycle").closest("details")!;
  act(() => {
    details.open = true;
    fireEvent(details, new Event("toggle"));
  });
  return onApply;
}
const analyze = (text: string) => {
  fireEvent.change(screen.getByLabelText(/^Access log/), {
    target: { value: text },
  });
  fireEvent.click(screen.getByRole("button", { name: "Analyze traffic" }));
};

describe("API Lifecycle panel", () => {
  it("plans a sunset from the traffic and applies it to the editor", () => {
    const onApply = openPanel();
    analyze(log);
    expect(screen.getByRole("list", { name: "Operations" })).toHaveTextContent(
      "1 requests, 1 clients",
    );
    fireEvent.click(
      screen.getByRole("button", {
        name: "Plan sunset for GET /orders/{id}",
      }),
    );
    const apply = screen.getByRole("button", { name: "Apply to editor" });
    expect(apply).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Deprecation date"), {
      target: { value: "2027-03-01" },
    });
    fireEvent.change(screen.getByLabelText("Removal date"), {
      target: { value: "2027-09-01" },
    });
    expect(screen.getByLabelText("Headers to send")).toHaveTextContent(
      "Sunset: Wed, 01 Sep 2027 00:00:00 GMT",
    );
    fireEvent.click(apply);
    const applied = onApply.mock.calls[0][0] as string;
    expect(applied).toContain("deprecated: true");
    expect(applied).toContain("# Kept while the document is patched.");
    expect(screen.getByRole("status")).toHaveTextContent("deprecated");
  });

  it("explains logs it cannot read, in Russian too", () => {
    openPanel();
    analyze("hello");
    expect(screen.getByRole("alert")).toHaveTextContent("No log lines");
    act(() => setAppLanguage("ru"));
    expect(screen.getByRole("alert")).toHaveTextContent("Ни одна строка");
    act(() => setAppLanguage("en"));
  });
});
