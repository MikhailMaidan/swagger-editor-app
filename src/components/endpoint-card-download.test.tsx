import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { parseOpenApiSchema } from "@/lib/openapi";
import { setAppLanguage } from "./i18n-provider";
import { EndpointCard } from "./endpoint-card";

const parsed = parseOpenApiSchema(`openapi: 3.1.0
info: { title: Downloads, version: '1' }
servers: [{ url: 'https://example.test' }]
paths:
  /item:
    get:
      responses:
        '200':
          description: OK
          content:
            application/json:
              example: { name: Ada }
        '404':
          description: Missing
          content:
            application/json:
              example: { error: missing }
`);
if (!parsed.ok) throw new Error(parsed.error);
const endpoint = parsed.value.endpoints[0];
const createDescriptor = Object.getOwnPropertyDescriptor(
  URL,
  "createObjectURL",
);
const revokeDescriptor = Object.getOwnPropertyDescriptor(
  URL,
  "revokeObjectURL",
);
const createObjectURL = vi.fn<(value: Blob | MediaSource) => string>();
const revokeObjectURL = vi.fn();
beforeEach(() => {
  createObjectURL.mockReset().mockReturnValue("blob:response-download");
  revokeObjectURL.mockReset();
  Object.defineProperty(URL, "createObjectURL", {
    configurable: true,
    value: createObjectURL,
  });
  Object.defineProperty(URL, "revokeObjectURL", {
    configurable: true,
    value: revokeObjectURL,
  });
});
afterEach(() => {
  vi.restoreAllMocks();
  for (const [key, descriptor] of [
    ["createObjectURL", createDescriptor],
    ["revokeObjectURL", revokeDescriptor],
  ] as const) {
    if (descriptor) Object.defineProperty(URL, key, descriptor);
    else Reflect.deleteProperty(URL, key);
  }
});
function readBlob(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      resolve(
        new TextDecoder("utf-8", { ignoreBOM: true }).decode(
          reader.result as ArrayBuffer,
        ),
      );
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(blob);
  });
}
const download = () =>
  screen.getByRole("button", { name: "Download response" });

describe("endpoint request snippet downloads", () => {
  it("reports unavailable or blocked downloads and retries with the selected snippet", async () => {
    const user = userEvent.setup();
    render(
      <EndpointCard
        endpoint={endpoint}
        canSaveHistory={false}
        executionMode="mock"
        mockResponseDelayMs={0}
      />,
    );
    const code = screen.getByLabelText("cURL GET /item").textContent;
    const downloadSnippet = () =>
      screen.getByRole("button", {
        name: "Download cURL snippet for GET /item",
      });
    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      value: undefined,
    });
    await user.click(downloadSnippet());
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Could not download the snippet. Try again or copy it.",
    );
    expect(screen.getByLabelText("cURL GET /item").textContent).toBe(code);
    expect(screen.getByRole("button", { name: "Copy cURL" })).toBeEnabled();

    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      value: createObjectURL,
    });
    createObjectURL.mockImplementationOnce(() => {
      throw new DOMException("Blocked", "SecurityError");
    });
    await user.click(downloadSnippet());
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Could not download the snippet",
    );
    expect(revokeObjectURL).not.toHaveBeenCalled();

    const formats = within(
      screen.getByRole("group", { name: "Request code format" }),
    );
    await user.click(formats.getByRole("button", { name: "HTTP" }));
    expect(
      screen.queryByText(/Could not download the snippet/),
    ).not.toBeInTheDocument();
    const httpCode = screen.getByLabelText("HTTP GET /item").textContent;
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});
    await user.click(
      screen.getByRole("button", {
        name: "Download HTTP snippet for GET /item",
      }),
    );
    expect(screen.getByText("Snippet download started.")).toHaveAttribute(
      "role",
      "status",
    );
    expect(click).toHaveBeenCalledTimes(1);
    expect(click.mock.contexts[0]).toMatchObject({
      download: "rsswag-get-item.http",
      href: "blob:response-download",
    });
    const blob = createObjectURL.mock.calls.at(-1)![0] as Blob;
    expect(blob.type).toBe("text/plain;charset=utf-8");
    expect(await readBlob(blob)).toBe(httpCode);
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:response-download");

    await user.click(formats.getByRole("button", { name: "Fetch" }));
    expect(
      screen.queryByText("Snippet download started."),
    ).not.toBeInTheDocument();
  });

  it("cleans up failed clicks, localizes feedback, and hides it when the request changes", async () => {
    const user = userEvent.setup();
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {
        throw new Error("click blocked");
      });
    const { rerender } = render(
      <EndpointCard
        endpoint={endpoint}
        canSaveHistory={false}
        executionMode="mock"
        mockResponseDelayMs={0}
      />,
    );
    await user.click(
      screen.getByRole("button", {
        name: "Download cURL snippet for GET /item",
      }),
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Could not download the snippet",
    );
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:response-download");
    act(() => setAppLanguage("ru"));
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Не удалось скачать сниппет",
    );
    act(() => setAppLanguage("en"));

    click.mockImplementation(() => {});
    await user.click(
      screen.getByRole("button", {
        name: "Download cURL snippet for GET /item",
      }),
    );
    expect(screen.getByText("Snippet download started.")).toBeVisible();
    expect(
      screen.queryByText(/Could not download the snippet/),
    ).not.toBeInTheDocument();
    act(() => setAppLanguage("ru"));
    expect(screen.getByText("Скачивание сниппета началось.")).toBeVisible();
    act(() => setAppLanguage("en"));

    rerender(
      <EndpointCard
        endpoint={{ ...endpoint, serverUrl: "https://staging.example.test" }}
        canSaveHistory={false}
        executionMode="mock"
        mockResponseDelayMs={0}
      />,
    );
    expect(screen.getByLabelText("cURL GET /item")).toHaveTextContent(
      "staging.example.test",
    );
    expect(
      screen.queryByText("Snippet download started."),
    ).not.toBeInTheDocument();
  });
});

describe("endpoint response downloads", () => {
  it.each([
    ["Application/YAML; charset=utf-8", "name: Ada\n", "yaml", "name: Ada\n"],
    [
      "application/x-ndjson; charset=utf-8",
      '{"id":1}\n{"id":2}\n',
      "ndjson",
      '{"id":1}\n{"id":2}\n',
    ],
    [
      "application/vnd.oai.openapi+yaml",
      "openapi: 3.1.0\n",
      "yaml",
      "openapi: 3.1.0\n",
    ],
    [
      "application/json",
      '{"id":9007199254740993,"decimal":1.234567890123456789,"large":1e400,"small":1e-400,"signed":-0}',
      "json",
      '{\n  "id": 9007199254740993,\n  "decimal": 1.234567890123456789,\n  "large": 1e400,\n  "small": 1e-400,\n  "signed": -0\n}',
    ],
    [
      "application/json; charset=utf-8",
      '\uFEFF{"id":9007199254740993,"text":"\uFEFFvalue"}',
      "json",
      '{\n  "id": 9007199254740993,\n  "text": "\uFEFFvalue"\n}',
    ],
    [
      "application/problem+json",
      String.raw`{"value":1,"value":2,"text":"\u0041\n"}`,
      "json",
      String.raw`{
  "value": 1,
  "value": 2,
  "text": "\u0041\n"
}`,
    ],
  ])(
    "displays, copies, and downloads %s without changing its values",
    async (contentType, body, extension, displayedBody) => {
      const user = userEvent.setup();
      const copy = vi
        .spyOn(navigator.clipboard, "writeText")
        .mockResolvedValue();
      vi.spyOn(globalThis, "fetch").mockResolvedValue(
        Response.json({
          body,
          status: "200",
          headers: { "content-type": contentType },
          durationMs: 1,
          requestSize: 0,
          responseSize: body.length,
          url: "https://example.test/item",
          errorDetails: null,
        }),
      );
      const click = vi
        .spyOn(HTMLAnchorElement.prototype, "click")
        .mockImplementation(() => {});
      render(
        <EndpointCard
          endpoint={endpoint}
          canSaveHistory={false}
          executionMode="live"
          mockResponseDelayMs={0}
        />,
      );
      await user.click(screen.getByRole("button", { name: "Try It Out" }));
      const responseBody = await screen.findByLabelText("Response body");
      expect(responseBody.textContent).toBe(displayedBody);
      await user.click(
        screen.getByRole("button", { name: "Copy response body" }),
      );
      expect(copy).toHaveBeenCalledWith(displayedBody);
      await user.click(download());
      expect(click).toHaveBeenCalledTimes(1);
      expect(click.mock.contexts[0]).toMatchObject({
        download: `rsswag-response-200.${extension}`,
        href: "blob:response-download",
      });
      const blob = createObjectURL.mock.calls.at(-1)![0] as Blob;
      expect(blob.type).toBe(contentType.toLowerCase());
      expect(await readBlob(blob)).toBe(body);
      expect(screen.getByText("Response download started.")).toBeVisible();
    },
  );

  it("reports unavailable or blocked downloads, preserves the response, and retries with the original bytes", async () => {
    const user = userEvent.setup();
    const body = '  {"name":"Ada"}\n';
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      Response.json({
        body,
        status: "200",
        headers: { "content-type": "application/json" },
        durationMs: 1,
        requestSize: 0,
        responseSize: body.length,
        url: "https://example.test/item",
        errorDetails: null,
      }),
    );
    render(
      <EndpointCard
        endpoint={endpoint}
        canSaveHistory={false}
        executionMode="live"
        mockResponseDelayMs={0}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Try It Out" }));
    await screen.findByLabelText("Response body");
    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      value: undefined,
    });
    await user.click(download());
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Could not download the response",
    );
    expect(screen.getByLabelText("Response body")).toHaveTextContent("Ada");
    expect(
      screen.getByRole("button", { name: "Copy response body" }),
    ).toBeEnabled();

    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      value: createObjectURL,
    });
    createObjectURL.mockImplementationOnce(() => {
      throw new DOMException("Blocked", "SecurityError");
    });
    await user.click(download());
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Could not download the response",
    );
    expect(revokeObjectURL).not.toHaveBeenCalled();

    const click = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});
    revokeObjectURL.mockImplementationOnce(() => {
      throw new Error("cleanup unavailable");
    });
    await user.click(download());
    expect(screen.getByText("Response download started.")).toBeVisible();
    expect(
      screen.queryByText(/Could not download the response/),
    ).not.toBeInTheDocument();
    expect(click).toHaveBeenCalledTimes(1);
    expect(click.mock.contexts[0]).toMatchObject({
      download: "rsswag-response-200.json",
      href: "blob:response-download",
    });
    const blob = createObjectURL.mock.calls.at(-1)![0] as Blob;
    expect(blob.type).toBe("application/json");
    expect(await readBlob(blob)).toBe(body);
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:response-download");
  });

  it("downloads the original bytes of a binary response", async () => {
    const user = userEvent.setup();
    const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      Response.json({
        body: new TextDecoder().decode(new Uint8Array(png)),
        bodyBase64: "iVBORw0KGgo=",
        status: "200",
        headers: { "content-type": "image/png" },
        durationMs: 1,
        requestSize: 0,
        responseSize: 8,
        url: "https://example.test/item",
        errorDetails: null,
      }),
    );
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});
    render(
      <EndpointCard
        endpoint={endpoint}
        canSaveHistory={false}
        executionMode="live"
        mockResponseDelayMs={0}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Try It Out" }));
    expect(await screen.findByLabelText("Response body")).toHaveTextContent(
      "Binary response, 8 B.",
    );
    await user.click(download());
    expect(click.mock.contexts[0]).toMatchObject({
      download: "rsswag-response-200.png",
    });
    const blob = createObjectURL.mock.calls.at(-1)![0] as Blob;
    expect(blob.type).toBe("image/png");
    expect([...new Uint8Array(await blob.arrayBuffer())]).toEqual(png);
  });

  it("clears feedback for an older response downloaded while the next request is pending", async () => {
    const user = userEvent.setup();
    const payload = {
      body: '{"name":"Ada"}',
      status: "200",
      headers: { "content-type": "application/json" },
      durationMs: 1,
      requestSize: 0,
      responseSize: 14,
      url: "https://example.test/item",
      errorDetails: null,
    };
    let finish!: (response: Response) => void;
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(Response.json(payload))
      .mockImplementationOnce(
        () =>
          new Promise<Response>((resolve) => {
            finish = resolve;
          }),
      );
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    render(
      <EndpointCard
        endpoint={endpoint}
        canSaveHistory={false}
        executionMode="live"
        mockResponseDelayMs={0}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Try It Out" }));
    expect(await screen.findByLabelText("Response body")).toHaveTextContent(
      "Ada",
    );
    await user.click(screen.getByRole("button", { name: "Try It Out" }));
    await user.click(download());
    expect(screen.getByText("Response download started.")).toBeVisible();
    await act(async () =>
      finish(Response.json({ ...payload, body: '{"name":"Grace"}' })),
    );
    expect(screen.getByLabelText("Response body")).toHaveTextContent("Grace");
    expect(
      screen.queryByText("Response download started."),
    ).not.toBeInTheDocument();
  });

  it("cleans up failed clicks, localizes feedback, and clears messages for subsequent or cleared responses", async () => {
    const user = userEvent.setup();
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementationOnce(() => {
        throw new Error("click blocked");
      });
    render(
      <EndpointCard
        endpoint={endpoint}
        canSaveHistory={false}
        executionMode="mock"
        mockResponseDelayMs={0}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Generate Mock" }));
    await user.click(
      await screen.findByRole("button", { name: "Download response" }),
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Could not download the response",
    );
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:response-download");
    act(() => setAppLanguage("ru"));
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Не удалось скачать ответ",
    );
    act(() => setAppLanguage("en"));
    click.mockImplementation(() => {});
    await user.click(download());
    expect(screen.getByText("Response download started.")).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Generate Mock" }));
    await screen.findByRole("button", { name: "Download response" });
    expect(
      screen.queryByText("Response download started."),
    ).not.toBeInTheDocument();
    await user.click(download());
    await user.click(screen.getByRole("button", { name: "Clear response" }));
    expect(
      screen.queryByText("Response download started."),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Generate Mock" }));
    await user.click(
      await screen.findByRole("button", { name: "Download response" }),
    );
    await user.selectOptions(
      screen.getByLabelText("Mock response status"),
      "404",
    );
    expect(
      screen.queryByText("Response download started."),
    ).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Response body")).not.toBeInTheDocument();
  });
});
