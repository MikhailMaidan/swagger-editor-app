import { describe, expect, it } from "vitest";
import { parseAccessLog } from "./access-log";

const request =
  '203.0.113.7 - - [10/Oct/2026:13:55:36 +0000] "GET /users?token=s HTTP/1.1" 200 12';
const read = (line: string) => parseAccessLog(line).entries[0];

describe("access log formats", () => {
  it("reads the default format of the Nginx packages", () => {
    const entry = read(`${request} "-" "curl/8.0" "198.51.100.2, 10.0.0.1"`);
    expect(entry).toMatchObject({
      path: "/users",
      status: 200,
      client: "curl/8.0",
    });
    expect(entry.latencyMs).toBeUndefined();
  });

  it("finds the request time among extra fields", () => {
    for (const tail of ['0.250 0.200 "-"', '"-" 0.250', "0.250"])
      expect(read(`${request} "-" "curl/8.0" ${tail}`).latencyMs).toBe(250);
    expect(read(`${request} 0.250`).latencyMs).toBe(250);
  });

  it("reads Apache logs that begin with the virtual host", () => {
    expect(read(`api.example.com:443 ${request} "-" "-"`)).toMatchObject({
      path: "/users",
      client: "203.0.113.x",
    });
  });

  it("still counts lines that are not requests", () => {
    const parsed = parseAccessLog(
      `not a log line\n${request} "-" "unclosed\n${request} "-" "curl"junk`,
    );
    expect(parsed).toMatchObject({ entries: [], unreadable: 3 });
  });
});
