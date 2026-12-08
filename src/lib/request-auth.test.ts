import { describe, expect, it } from "vitest";
import type { SecuritySchemeSummary } from "./openapi";
import {
  REDACTED_AUTH_VALUE,
  createAuthRequestParameters,
  isAuthRequestParameter,
  mergeRequestAuthentication,
  redactAuthQueryFromUrl,
  type RequestAuthValues,
} from "./request-auth";

function createScheme(
  name: string,
  overrides: Partial<SecuritySchemeSummary>,
): SecuritySchemeSummary {
  return {
    bearerFormat: "",
    description: "",
    location: "",
    name,
    parameterName: "",
    scheme: "",
    type: "unsupported",
    ...overrides,
  };
}

function createCredential(overrides: Partial<RequestAuthValues[string]> = {}) {
  return {
    enabled: true,
    password: "",
    token: "",
    username: "",
    ...overrides,
  };
}

describe("request authentication", () => {
  it("creates API key, bearer, OAuth, and UTF-8 basic parameters", () => {
    const schemes = [
      createScheme("queryKey", {
        location: "query",
        parameterName: "api_key",
        type: "apiKey",
      }),
      createScheme("cookieKey", {
        location: "cookie",
        parameterName: "session_key",
        type: "apiKey",
      }),
      createScheme("bearerAuth", { scheme: "bearer", type: "http" }),
      createScheme("oauth", { type: "oauth2" }),
      createScheme("basicAuth", { scheme: "basic", type: "http" }),
    ];
    const credentials: RequestAuthValues = {
      basicAuth: createCredential({ password: "пароль", username: "mila" }),
      bearerAuth: createCredential({ token: "bearer-token" }),
      cookieKey: createCredential({ token: "cookie-token" }),
      oauth: createCredential({ token: "oauth-token" }),
      queryKey: createCredential({ token: "query-token" }),
    };

    expect(
      createAuthRequestParameters(
        schemes,
        credentials,
        schemes.map((scheme) => scheme.name),
      ),
    ).toEqual([
      { location: "query", name: "api_key", value: "query-token" },
      { location: "cookie", name: "session_key", value: "cookie-token" },
      {
        location: "header",
        name: "Authorization",
        value: "Bearer bearer-token",
      },
      {
        location: "header",
        name: "Authorization",
        value: "Bearer oauth-token",
      },
      {
        location: "header",
        name: "Authorization",
        value: `Basic ${btoa(
          String.fromCharCode(...new TextEncoder().encode("mila:пароль")),
        )}`,
      },
    ]);
  });

  it.each(["", " \t"])(
    "uses password-only Basic credentials with username %j when selecting an alternative",
    (username) => {
      const schemes = [
        createScheme("basicAuth", { scheme: "basic", type: "http" }),
        createScheme("bearerAuth", { scheme: "bearer", type: "http" }),
      ];

      expect(
        createAuthRequestParameters(
          schemes,
          {
            basicAuth: createCredential({ username, password: "secret" }),
            bearerAuth: createCredential({ token: "fallback" }),
          },
          ["basicAuth", "bearerAuth"],
          [["basicAuth"], ["bearerAuth"]],
        ),
      ).toEqual([
        {
          location: "header",
          name: "Authorization",
          value: "Basic OnNlY3JldA==",
        },
      ]);
    },
  );

  it.each([
    { enabled: false, password: "secret" },
    { enabled: true, password: "" },
  ])("ignores disabled or empty Basic credentials: %j", (credential) => {
    expect(
      createAuthRequestParameters(
        [createScheme("basicAuth", { scheme: "basic", type: "http" })],
        { basicAuth: createCredential(credential) },
        ["basicAuth"],
      ),
    ).toEqual([]);
  });

  it("selects a fully configured security alternative", () => {
    const schemes = [
      createScheme("headerKey", {
        location: "header",
        parameterName: "X-API-Key",
        type: "apiKey",
      }),
      createScheme("bearerAuth", { scheme: "bearer", type: "http" }),
    ];

    expect(
      createAuthRequestParameters(
        schemes,
        {
          bearerAuth: createCredential({ token: "ready" }),
          headerKey: createCredential({ enabled: false, token: "ignored" }),
        },
        ["headerKey", "bearerAuth"],
        [["headerKey"], ["bearerAuth"]],
      ),
    ).toEqual([
      {
        location: "header",
        name: "Authorization",
        value: "Bearer ready",
      },
    ]);
  });

  it("keeps endpoint values above auth and auth above environment defaults", () => {
    const authParameters = [
      {
        location: "header" as const,
        name: "Authorization",
        value: "Bearer auth-token",
      },
      {
        location: "header" as const,
        name: "X-API-Key",
        value: "auth-key",
      },
    ];
    const result = mergeRequestAuthentication(
      [
        { location: "header", name: "x-api-key", value: "manual-key" },
        { location: "query", name: "page", value: "2" },
      ],
      [
        {
          enabled: true,
          id: "authorization",
          name: "authorization",
          value: "Bearer environment-token",
        },
        {
          enabled: true,
          id: "trace",
          name: "X-Trace-Id",
          value: "trace-1",
        },
      ],
      authParameters,
    );

    expect(result).toEqual([
      { location: "header", name: "Authorization", value: "Bearer auth-token" },
      { location: "header", name: "X-Trace-Id", value: "trace-1" },
      { location: "header", name: "x-api-key", value: "manual-key" },
      { location: "query", name: "page", value: "2" },
    ]);
    expect(isAuthRequestParameter(result[0], authParameters)).toBe(true);
    expect(isAuthRequestParameter(result[1], authParameters)).toBe(false);
  });

  it("redacts query credentials without changing the live parameter", () => {
    const authParameters = [
      { location: "query" as const, name: "api_key", value: "top-secret" },
    ];
    const redactedUrl = redactAuthQueryFromUrl(
      "https://api.example.com/reports?page=2&api_key=top-secret",
      authParameters,
    );

    expect(redactedUrl).toContain(
      `api_key=${encodeURIComponent(REDACTED_AUTH_VALUE)}`,
    );
    expect(redactedUrl).not.toContain("top-secret");
    expect(authParameters[0].value).toBe("top-secret");
  });

  it.each([
    "/api/reports",
    "../reports",
    "reports",
    "",
    "//api.example.com/reports",
    "https://api.example.com/reports",
  ])("redacts query credentials in the URL reference %j", (prefix) => {
    const authParameters = [
      { location: "query" as const, name: "api_key", value: "top-secret" },
    ];
    const redactedUrl = redactAuthQueryFromUrl(
      `${prefix}?page=2&api_key=top-secret#details`,
      authParameters,
    );

    expect(redactedUrl).toBe(
      `${prefix}?page=2&api_key=${encodeURIComponent(REDACTED_AUTH_VALUE)}#details`,
    );
    expect(authParameters[0].value).toBe("top-secret");
  });

  it("redacts every occurrence of encoded query names and preserves other values and fragments", () => {
    const redactedUrl = redactAuthQueryFromUrl(
      "/reports?%61pi_key=first-secret&search=a%26b&api_key=second-secret#details?tab=2",
      [{ location: "query", name: "api_key", value: "first-secret" }],
    );
    const url = new URL(redactedUrl, "https://example.test");

    expect(url.searchParams.getAll("api_key")).toEqual([REDACTED_AUTH_VALUE]);
    expect(url.searchParams.get("search")).toBe("a&b");
    expect(url.hash).toBe("#details?tab=2");
    expect(redactedUrl).not.toContain("first-secret");
    expect(redactedUrl).not.toContain("second-secret");
  });

  it.each([
    [
      "https://alice:s3cret@api.example.com/users?page=1",
      "https://[configured]@api.example.com/users?page=1",
    ],
    ["//alice@api.example.com/users", "//[configured]@api.example.com/users"],
    [
      "https://a:p@ss@api.example.com/x",
      "https://[configured]@api.example.com/x",
    ],
    ["https://api.example.com/users/a@b", "https://api.example.com/users/a@b"],
    ["https://api.example.com/x?to=a@b", "https://api.example.com/x?to=a@b"],
  ])("redacts credentials written into the URL: %s", (url, expected) => {
    expect(redactAuthQueryFromUrl(url, [])).toBe(expected);
  });

  it.each([
    "/reports",
    "/reports#details?api_key=fragment-text",
    "/reports?search=api_key%3Dtext#details",
    "/reports??api_key=plain-text",
    "https://api.example.com/reports?search=a%20b#details",
  ])("keeps a URL without query credentials unchanged: %s", (url) => {
    expect(
      redactAuthQueryFromUrl(url, [
        { location: "query", name: "api_key", value: "top-secret" },
      ]),
    ).toBe(url);
  });
});
