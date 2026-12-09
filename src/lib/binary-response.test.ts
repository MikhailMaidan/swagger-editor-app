import { describe, expect, it } from "vitest";
import { decodeBase64Bytes, isBinaryContentType } from "./binary-response";

describe("binary response helpers", () => {
  it.each([
    "image/png",
    "application/pdf",
    "application/octet-stream",
    "Application/Zip ; name=report.zip",
    "application/vnd.ms-excel",
    "application/x-protobuf",
  ])("treats %j as binary", (contentType) => {
    expect(isBinaryContentType(contentType)).toBe(true);
  });

  it.each([
    null,
    undefined,
    "",
    "nonsense",
    "text/plain",
    "text/html; charset=utf-8",
    "application/json",
    "application/problem+json",
    "application/xml",
    "image/svg+xml",
    "application/yaml",
    "application/javascript",
    "application/x-www-form-urlencoded",
    "application/x-ndjson",
    "application/octet-stream; charset=utf-8",
  ])("treats %j as text", (contentType) => {
    expect(isBinaryContentType(contentType)).toBe(false);
  });

  it("decodes base64 and rejects other text", () => {
    expect([...decodeBase64Bytes("iVBORw0KGgo=")!]).toEqual([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    ]);
    expect(decodeBase64Bytes("not base64!")).toBeNull();
  });
});
