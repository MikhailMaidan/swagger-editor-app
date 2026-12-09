import { describe, expect, it } from "vitest";
import { formatResponseHeaders } from "./response-headers";

describe("response header helpers", () => {
  it("formats response headers as a stable HTTP-style block", () => {
    expect(
      formatResponseHeaders({
        "x-request-id": "request-42",
        "content-type": "application/json",
      }),
    ).toBe("content-type: application/json\nx-request-id: request-42");
  });

  it("returns an empty string when no response headers are available", () => {
    expect(formatResponseHeaders({})).toBe("");
  });

  it("writes each of several Set-Cookie values on its own line", () => {
    expect(
      formatResponseHeaders({
        "set-cookie": "a=1; Expires=Wed, 09 Dec 2026 10:00:00 GMT\nb=2",
        "content-type": "text/plain",
      }),
    ).toBe(
      "content-type: text/plain\nset-cookie: a=1; Expires=Wed, 09 Dec 2026 10:00:00 GMT\nset-cookie: b=2",
    );
  });
});
