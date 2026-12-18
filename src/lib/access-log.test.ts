import { describe, expect, it } from "vitest";
import { parseAccessLog } from "./access-log";
import { sunsetHeaders } from "./sunset-plan";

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

describe("JSON access logs", () => {
  const line = (fields: object) =>
    read(
      JSON.stringify({
        time: "2026-10-10T13:55:36Z",
        method: "GET",
        path: "/users",
        status: "200",
        ...fields,
      }),
    );

  it("does not treat the empty-value dash as a client name", () => {
    expect(line({ client_id: "-", user_agent: "curl/8.0" }).client).toBe(
      "curl/8.0",
    );
    expect(line({ user_agent: "-", remote_addr: "203.0.113.7" }).client).toBe(
      "203.0.113.x",
    );
  });

  it("reads epoch times written as strings, such as Nginx $msec", () => {
    for (const time of ["1798934400.250", 1798934400.25, "1798934400250"])
      expect(line({ time }).time).toBe(1798934400250);
    expect(line({ time: undefined, msec: "1798934400.250" }).time).toBe(
      1798934400250,
    );
  });
});

describe("sunset headers", () => {
  it("percent-encodes characters a header cannot carry", () => {
    const headers = sunsetHeaders({
      method: "GET",
      path: "/users",
      deprecation: "2027-01-01",
      sunset: "2027-06-01",
      successor: "/v2/пользователи",
      docs: "https://example.com/a%20b?x=é",
    });
    expect(headers[2]).toBe(
      'Link: <https://example.com/a%20b?x=%C3%A9>; rel="deprecation"; type="text/html", </v2/%D0%BF%D0%BE%D0%BB%D1%8C%D0%B7%D0%BE%D0%B2%D0%B0%D1%82%D0%B5%D0%BB%D0%B8>; rel="successor-version"',
    );
  });
});
