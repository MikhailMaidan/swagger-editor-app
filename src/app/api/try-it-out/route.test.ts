import { lookup } from "node:dns/promises";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

vi.mock("node:dns/promises", () => {
  const lookup = vi.fn();
  return { lookup, default: { lookup } };
});

beforeEach(() => {
  // Public hostnames resolve to a public address unless a test says otherwise.
  vi.mocked(lookup).mockReset();
  vi.mocked(lookup).mockResolvedValue([
    { address: "93.184.216.34", family: 4 },
  ] as never);
});

describe("try-it-out route", () => {
  it("returns a mock response with request analytics", async () => {
    const response = await POST(
      new Request("http://localhost/api/try-it-out", {
        body: JSON.stringify({
          method: "POST",
          path: "/users/{id}",
          requestBody: JSON.stringify({ name: "Mikhail" }),
          requestValues: [{ label: "Path: id", value: "42" }],
          responseBody: JSON.stringify({ id: "42", name: "Mikhail" }),
          status: "200",
        }),
        method: "POST",
      }),
    );
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data).toMatchObject({
      body: '{"id":"42","name":"Mikhail"}',
      headers: {
        "content-type": "application/json",
      },
      status: "200",
    });
    expect(data.requestSize).toBeGreaterThan(0);
    expect(data.responseSize).toBeGreaterThan(0);
    expect(data.durationMs).toBeGreaterThan(0);
  });

  it("rejects broken payloads", async () => {
    const response = await POST(
      new Request("http://localhost/api/try-it-out", {
        body: "not-json",
        method: "POST",
      }),
    );

    expect(response.status).toBe(400);
  });

  it("keeps the fallback response when path parameters are missing", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");
    try {
      const response = await POST(
        new Request("http://localhost/api/try-it-out", {
          body: JSON.stringify({
            method: "GET",
            path: "/users/{id}",
            responseBody: "fallback response",
            serverUrl: "https://example.com",
            status: "200",
          }),
          method: "POST",
        }),
      );
      const data = await response.json();

      expect(fetchMock).not.toHaveBeenCalled();
      expect(data).toMatchObject({
        errorDetails: "Missing path parameter value.",
        status: "0",
      });
    } finally {
      fetchMock.mockRestore();
    }
  });

  it("executes a server-side request when a server url is provided", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ id: 42 }), {
        headers: {
          "Content-Type": "application/json",
          "X-Demo": "server",
        },
        status: 200,
      }),
    );

    try {
      const response = await POST(
        new Request("http://localhost/api/try-it-out", {
          body: JSON.stringify({
            method: "GET",
            path: "/users/{id}",
            requestParameters: [
              { location: "path", name: "id", value: "42" },
              { location: "query", name: "search", value: "alex" },
              { location: "header", name: "X-Trace-Id", value: "trace-1" },
            ],
            responseBody: "fallback",
            serverUrl: "https://example.com",
            status: "200",
          }),
          method: "POST",
        }),
      );
      const data = await response.json();
      const fetchOptions = fetchMock.mock.calls[0][1] as RequestInit;
      const requestHeaders = fetchOptions.headers as Headers;

      expect(fetchMock).toHaveBeenCalledWith(
        "https://example.com/users/42?search=alex",
        expect.objectContaining({
          cache: "no-store",
          method: "GET",
        }),
      );
      expect(requestHeaders.get("X-Trace-Id")).toBe("trace-1");
      expect(data).toMatchObject({
        body: '{"id":42}',
        errorDetails: null,
        headers: {
          "content-type": "application/json",
          "x-demo": "server",
        },
        status: "200",
        url: "https://example.com/users/42?search=alex",
      });
      expect(data.requestSize).toBeGreaterThan(0);
      expect(data.responseSize).toBeGreaterThan(0);
    } finally {
      fetchMock.mockRestore();
    }
  });

  it("bounds custom request timeouts and defaults invalid values", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async () => new Response("{}", { status: 200 }));
    const timeoutSpy = vi.spyOn(AbortSignal, "timeout");

    function createRequest(timeoutMs: unknown) {
      return new Request("http://localhost/api/try-it-out", {
        body: JSON.stringify({
          method: "GET",
          path: "/users",
          responseBody: "fallback",
          serverUrl: "https://example.com",
          status: "200",
          timeoutMs,
        }),
        method: "POST",
      });
    }

    try {
      await POST(createRequest(90_000));
      await POST(createRequest(250));
      await POST(createRequest("slow"));

      expect(timeoutSpy.mock.calls.map(([timeoutMs]) => timeoutMs)).toEqual([
        30_000, 1_000, 10_000,
      ]);
    } finally {
      timeoutSpy.mockRestore();
      fetchMock.mockRestore();
    }
  });

  it("sends the endpoint's declared content type instead of always assuming JSON", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response("<ok/>", { status: 200 }));

    try {
      await POST(
        new Request("http://localhost/api/try-it-out", {
          body: JSON.stringify({
            contentType: "application/xml",
            method: "POST",
            path: "/users",
            requestBody: "<user><name>Mikhail</name></user>",
            responseBody: "fallback",
            serverUrl: "https://example.com",
            status: "200",
          }),
          method: "POST",
        }),
      );

      const fetchOptions = fetchMock.mock.calls[0][1] as RequestInit;
      const requestHeaders = fetchOptions.headers as Headers;

      expect(requestHeaders.get("Content-Type")).toBe("application/xml");
      expect(fetchOptions.body).toBe("<user><name>Mikhail</name></user>");
    } finally {
      fetchMock.mockRestore();
    }
  });

  it("defaults to application/json when no content type is declared", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response("{}", { status: 200 }));

    try {
      await POST(
        new Request("http://localhost/api/try-it-out", {
          body: JSON.stringify({
            method: "POST",
            path: "/users",
            requestBody: '{"name":"Mikhail"}',
            responseBody: "fallback",
            serverUrl: "https://example.com",
            status: "200",
          }),
          method: "POST",
        }),
      );

      const fetchOptions = fetchMock.mock.calls[0][1] as RequestInit;
      const requestHeaders = fetchOptions.headers as Headers;

      expect(requestHeaders.get("Content-Type")).toBe("application/json");
    } finally {
      fetchMock.mockRestore();
    }
  });

  it("executes a real request against a lookalike hostname instead of mistaking it for the demo placeholder", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response("{}", { status: 200 }));

    try {
      await POST(
        new Request("http://localhost/api/try-it-out", {
          body: JSON.stringify({
            method: "GET",
            path: "/users",
            responseBody: "fallback",
            serverUrl: "https://backend-api.example.com.br",
            status: "200",
          }),
          method: "POST",
        }),
      );

      expect(fetchMock).toHaveBeenCalledWith(
        "https://backend-api.example.com.br/users",
        expect.anything(),
      );
    } finally {
      fetchMock.mockRestore();
    }
  });

  it("allows public hostnames that begin like private IPv6 ranges", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response("{}", { status: 200 }));

    try {
      await POST(
        new Request("http://localhost/api/try-it-out", {
          body: JSON.stringify({
            method: "GET",
            path: "/users",
            responseBody: "fallback",
            serverUrl: "https://fca.example.com",
            status: "200",
          }),
          method: "POST",
        }),
      );

      expect(fetchMock).toHaveBeenCalledWith(
        "https://fca.example.com/users",
        expect.any(Object),
      );
    } finally {
      fetchMock.mockRestore();
    }
  });

  it("skips the network call for the exact demo placeholder host", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");

    try {
      const response = await POST(
        new Request("http://localhost/api/try-it-out", {
          body: JSON.stringify({
            method: "GET",
            path: "/users",
            responseBody: "fallback",
            serverUrl: "https://api.example.com",
            status: "200",
          }),
          method: "POST",
        }),
      );
      const data = await response.json();

      expect(fetchMock).not.toHaveBeenCalled();
      expect(data).toMatchObject({ body: "fallback" });
    } finally {
      fetchMock.mockRestore();
    }
  });

  it("blocks requests to private and local network addresses", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");

    try {
      for (const serverUrl of [
        "http://localhost:8080",
        "http://127.0.0.1",
        "http://169.254.169.254/latest/meta-data",
        "http://10.0.0.5",
        "http://192.168.1.1",
        "http://172.16.0.1",
      ]) {
        const response = await POST(
          new Request("http://localhost/api/try-it-out", {
            body: JSON.stringify({
              method: "GET",
              path: "/",
              responseBody: "fallback",
              serverUrl,
              status: "200",
            }),
            method: "POST",
          }),
        );
        const data = await response.json();

        expect(data).toMatchObject({ body: "fallback" });
      }

      expect(fetchMock).not.toHaveBeenCalled();
    } finally {
      fetchMock.mockRestore();
    }
  });

  it("percent-encodes query string spaces the same way the cURL preview does", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response("{}", { status: 200 }));

    try {
      await POST(
        new Request("http://localhost/api/try-it-out", {
          body: JSON.stringify({
            method: "GET",
            path: "/users",
            requestParameters: [
              { location: "query", name: "search", value: "Alex Smith" },
            ],
            responseBody: "fallback",
            serverUrl: "https://example.com",
            status: "200",
          }),
          method: "POST",
        }),
      );

      expect(fetchMock).toHaveBeenCalledWith(
        "https://example.com/users?search=Alex%20Smith",
        expect.anything(),
      );
    } finally {
      fetchMock.mockRestore();
    }
  });

  it("reports the substituted target url when the upstream request throws", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockRejectedValue(new Error("fetch failed"));

    try {
      const response = await POST(
        new Request("http://localhost/api/try-it-out", {
          body: JSON.stringify({
            method: "GET",
            path: "/users/{id}",
            requestParameters: [
              { location: "path", name: "id", value: "42" },
              { location: "query", name: "search", value: "alex" },
            ],
            responseBody: "fallback",
            serverUrl: "https://example.com",
            status: "200",
          }),
          method: "POST",
        }),
      );
      const data = await response.json();

      expect(data).toMatchObject({
        errorDetails: "fetch failed",
        status: "0",
        url: "https://example.com/users/42?search=alex",
      });
    } finally {
      fetchMock.mockRestore();
    }
  });

  it("returns external API errors inside the response data", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("User not found", {
        status: 404,
        statusText: "Not Found",
      }),
    );

    try {
      const response = await POST(
        new Request("http://localhost/api/try-it-out", {
          body: JSON.stringify({
            method: "GET",
            path: "/users/404",
            serverUrl: "https://example.com",
          }),
          method: "POST",
        }),
      );
      const data = await response.json();

      expect(data).toMatchObject({
        body: "User not found",
        errorDetails: "404 Not Found",
        status: "404",
        url: "https://example.com/users/404",
      });
    } finally {
      fetchMock.mockRestore();
    }
  });
  describe("server-side request forgery protection", () => {
    const send = (body: Record<string, unknown>) =>
      POST(
        new Request("http://localhost/api/try-it-out", {
          body: JSON.stringify({
            method: "GET",
            path: "/start",
            responseBody: "fallback",
            serverUrl: "https://public.example.com",
            status: "200",
            ...body,
          }),
          method: "POST",
        }),
      ).then((response) => response.json());
    const redirect = (location: string, status = 302) =>
      new Response(null, { headers: { location }, status });

    it("refuses a public hostname whose DNS answer is a private address", async () => {
      vi.mocked(lookup).mockResolvedValue([
        { address: "127.0.0.1", family: 4 },
      ] as never);
      const fetchMock = vi.spyOn(globalThis, "fetch");

      try {
        const data = await send({ serverUrl: "https://127.0.0.1.nip.io" });

        expect(fetchMock).not.toHaveBeenCalled();
        expect(data).toMatchObject({
          errorDetails:
            "The request target resolves to a private or local network address.",
          status: "0",
        });
      } finally {
        fetchMock.mockRestore();
      }
    });

    it("does not follow a redirect to a private address such as cloud metadata", async () => {
      const fetchMock = vi
        .spyOn(globalThis, "fetch")
        .mockResolvedValueOnce(
          redirect("http://169.254.169.254/latest/meta-data/"),
        );

      try {
        const data = await send({});

        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(fetchMock.mock.calls[0][1]).toMatchObject({
          redirect: "manual",
        });
        expect(data).toMatchObject({
          errorDetails:
            "The request target resolves to a private or local network address.",
          status: "0",
        });
      } finally {
        fetchMock.mockRestore();
      }
    });

    it("still follows redirects between public hosts with Fetch's method rules", async () => {
      const fetchMock = vi
        .spyOn(globalThis, "fetch")
        .mockResolvedValueOnce(redirect("/moved", 307))
        .mockResolvedValueOnce(redirect("https://other.example.org/done", 303))
        .mockResolvedValueOnce(new Response('{"ok":true}', { status: 200 }));

      try {
        const data = await send({
          method: "POST",
          requestBody: '{"a":1}',
          requestParameters: [
            { location: "header", name: "Authorization", value: "Bearer t" },
          ],
        });
        const calls = fetchMock.mock.calls.map(([url, init]) => ({
          url,
          method: (init as RequestInit).method,
          body: (init as RequestInit).body,
        }));

        expect(calls).toEqual([
          {
            url: "https://public.example.com/start",
            method: "POST",
            body: '{"a":1}',
          },
          // 307 keeps the method and body.
          {
            url: "https://public.example.com/moved",
            method: "POST",
            body: '{"a":1}',
          },
          // 303 becomes a GET without a body.
          {
            url: "https://other.example.org/done",
            method: "GET",
            body: undefined,
          },
        ]);
        const finalHeaders = (fetchMock.mock.calls[2][1] as RequestInit)
          .headers as Headers;
        expect(finalHeaders.get("authorization")).toBeNull();
        expect(finalHeaders.get("content-type")).toBeNull();
        expect(vi.mocked(lookup)).toHaveBeenCalledTimes(3);
        expect(data).toMatchObject({ body: '{"ok":true}', status: "200" });
      } finally {
        fetchMock.mockRestore();
      }
    });

    it("sends credentials from the server URL as Basic authentication", async () => {
      const fetchMock = vi
        .spyOn(globalThis, "fetch")
        .mockResolvedValue(new Response("{}", { status: 200 }));

      try {
        const data = await send({
          serverUrl: "https://alice:s3cr%40t@public.example.com",
        });
        const [url, init] = fetchMock.mock.calls[0];
        const headers = (init as RequestInit).headers as Headers;

        expect(url).toBe("https://public.example.com/start");
        expect(headers.get("authorization")).toBe(
          `Basic ${Buffer.from("alice:s3cr@t").toString("base64")}`,
        );
        expect(data.url).toBe("https://public.example.com/start");

        await send({
          serverUrl: "https://alice:s3cret@public.example.com",
          requestParameters: [
            { location: "header", name: "Authorization", value: "Bearer t" },
          ],
        });
        const explicit = (fetchMock.mock.calls[1][1] as RequestInit)
          .headers as Headers;
        expect(explicit.get("authorization")).toBe("Bearer t");
      } finally {
        fetchMock.mockRestore();
      }
    });

    it("decodes response bodies in the charset they declare", async () => {
      // "Привет" in windows-1251, as older APIs still send it.
      const cyrillic = new Uint8Array([0xcf, 0xf0, 0xe8, 0xe2, 0xe5, 0xf2]);
      const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(
        async (_url, init) =>
          new Response(cyrillic, {
            headers: {
              "content-type":
                (init as RequestInit).method === "GET"
                  ? 'text/plain; charset="windows-1251"'
                  : "text/plain; charset=no-such-charset",
            },
          }),
      );

      try {
        expect((await send({})).body).toBe("Привет");
        // An unknown charset is read as UTF-8, as before.
        expect((await send({ method: "POST" })).body).toBe("\uFFFD".repeat(6));
      } finally {
        fetchMock.mockRestore();
      }
    });

    it("returns the original bytes of a binary response", async () => {
      // A PNG signature: 0x89 and 0x0d 0x0a are not text in any charset.
      const png = new Uint8Array([
        0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
      ]);
      const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(
        async (_url, init) =>
          new Response(png, {
            headers: {
              "content-type":
                (init as RequestInit).method === "GET"
                  ? "image/png"
                  : "application/json",
            },
          }),
      );

      try {
        const binary = await send({});
        expect(binary.bodyBase64).toBe("iVBORw0KGgo=");
        expect(binary.responseSize).toBe(8);
        // The text stays as before for checks that read it.
        expect(binary.body).toBe(new TextDecoder().decode(png));

        const text = await send({ method: "POST" });
        expect(text).not.toHaveProperty("bodyBase64");

        // A body-less response, such as a HEAD, is not a binary download.
        fetchMock.mockImplementation(
          async () =>
            new Response(null, {
              headers: { "content-type": "image/png" },
              status: 304,
            }),
        );
        expect(await send({})).not.toHaveProperty("bodyBase64");
      } finally {
        fetchMock.mockRestore();
      }
    });

    it("keeps every cookie a response sets", async () => {
      const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
        new Response("{}", {
          headers: [
            ["set-cookie", "a=1; Expires=Wed, 09 Dec 2026 10:00:00 GMT"],
            ["set-cookie", "b=2; Path=/"],
          ],
        }),
      );

      try {
        expect((await send({})).headers["set-cookie"]).toBe(
          "a=1; Expires=Wed, 09 Dec 2026 10:00:00 GMT\nb=2; Path=/",
        );
      } finally {
        fetchMock.mockRestore();
      }
    });

    it("stops after five redirects", async () => {
      const fetchMock = vi
        .spyOn(globalThis, "fetch")
        .mockImplementation(async () => redirect("/again"));

      try {
        const data = await send({});

        expect(fetchMock).toHaveBeenCalledTimes(6);
        expect(data).toMatchObject({
          errorDetails: "Too many redirects.",
          status: "0",
        });
      } finally {
        fetchMock.mockRestore();
      }
    });
  });
});
