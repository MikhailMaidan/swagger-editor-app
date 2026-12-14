import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { setAppLanguage } from "./i18n-provider";
import { ContractGuardPanel } from "./contract-guard-panel";

const schema = `openapi: 3.0.3
info: { title: Shop, version: '1' }
servers: [{ url: 'https://shop.test/api' }]
paths:
  /orders/{id}:
    get:
      parameters:
        - { name: id, in: path, required: true, schema: { type: integer } }
      responses: { '200': { description: OK } }
`;

function openPanel(text = schema) {
  render(<ContractGuardPanel getSchemaText={() => text} />);
  const details = screen.getByText("Contract Guard").closest("details")!;
  act(() => {
    details.open = true;
    fireEvent(details, new Event("toggle"));
  });
  fireEvent.click(
    screen.getByRole("button", { name: "Build policy from document" }),
  );
}

describe("Contract Guard panel", () => {
  it("shows what enforce mode would block in a recording", () => {
    openPanel();
    expect(screen.getByLabelText("Upstream API origin")).toHaveValue(
      "https://shop.test",
    );
    fireEvent.change(screen.getByLabelText("HAR recording (JSON)"), {
      target: {
        value: JSON.stringify({
          log: {
            entries: [
              {
                request: {
                  method: "GET",
                  url: "https://shop.test/api/orders/abc",
                },
                response: { status: 404 },
              },
            ],
          },
        }),
      },
    });
    fireEvent.click(screen.getByRole("button", { name: "Check traffic" }));
    expect(screen.getByRole("status")).toHaveTextContent(
      "1 requests checked, 0 skipped. Enforce mode would block 1.",
    );
    const findings = screen.getByRole("list", { name: "Findings" });
    expect(findings).toHaveTextContent("path.id must be integer");
    expect(findings).toHaveTextContent("404 is not documented");

    fireEvent.change(screen.getByLabelText("HAR recording (JSON)"), {
      target: { value: "nope" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Check traffic" }));
    expect(screen.getByRole("alert")).toHaveTextContent("not a HAR recording");
    act(() => setAppLanguage("ru"));
    expect(screen.getByRole("alert")).toHaveTextContent("не запись HAR");
    act(() => setAppLanguage("en"));
  });

  it("needs an absolute upstream to export", () => {
    openPanel();
    const download = screen.getByRole("button", { name: "Download proxy" });
    expect(download).toBeEnabled();
    fireEvent.change(screen.getByLabelText("Upstream API origin"), {
      target: { value: "shop" },
    });
    expect(download).toBeDisabled();
  });
});
