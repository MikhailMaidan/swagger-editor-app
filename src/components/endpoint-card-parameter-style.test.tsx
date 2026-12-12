import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { parseOpenApiSchema } from "@/lib/openapi";
import { EndpointCard } from "./endpoint-card";

it("sends array and object parameters the way their style says", async () => {
  const parsed = parseOpenApiSchema(`openapi: 3.0.3
info: { title: Styles, version: '1' }
servers: [{ url: 'https://api.example.com' }]
paths:
  /items/{ids}:
    get:
      parameters:
        - name: ids
          in: path
          required: true
          schema: { type: array, items: { type: integer } }
          example: [7, 8]
        - name: tag
          in: query
          schema: { type: array, items: { type: string } }
          example: [new, sale]
        - name: filter
          in: query
          style: deepObject
          explode: true
          schema: { type: object }
          example: { size: M }
      responses:
        '200': { description: OK }
`);
  if (!parsed.ok) throw new Error(parsed.error);

  const user = userEvent.setup();
  const fetchMock = vi
    .spyOn(globalThis, "fetch")
    .mockResolvedValue(new Response(null, { status: 400 }));
  const consoleError = vi.spyOn(console, "error");

  try {
    render(
      <EndpointCard
        canSaveHistory={false}
        endpoint={parsed.value.endpoints[0]}
        executionMode="live"
        mockResponseDelayMs={0}
      />,
    );
    const url =
      "https://api.example.com/items/7%2C8?tag=new&tag=sale&filter%5Bsize%5D=M";
    expect(screen.getAllByText(url, { exact: false }).length).toBeGreaterThan(
      0,
    );

    await user.click(screen.getByRole("button", { name: "Try It Out" }));
    const request = fetchMock.mock.calls.find(
      ([target]) => target === "/api/try-it-out",
    );
    expect(JSON.parse(String(request?.[1]?.body)).requestParameters).toEqual([
      { location: "path", name: "ids", value: "7,8" },
      { location: "query", name: "tag", value: "new" },
      { location: "query", name: "tag", value: "sale" },
      { location: "query", name: "filter[size]", value: "M" },
    ]);
    // Both "tag" rows are listed, without React complaining about their keys.
    expect(await screen.findAllByText(/tag: (new|sale)$/)).toHaveLength(2);
    expect(consoleError).not.toHaveBeenCalled();
  } finally {
    consoleError.mockRestore();
    fetchMock.mockRestore();
  }
});
