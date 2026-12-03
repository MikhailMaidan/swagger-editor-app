import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";
import { createCurlPreview } from "./openapi";
import { getRequestPreviewDownloadMetadata } from "./request-preview-download";
import {
  createRequestCode,
  isRequestCodeFormat,
  isSnippetLanguage,
  REQUEST_CODE_FORMATS,
  SNIPPET_LANGUAGES,
  type RequestCodeFormat,
  type RequestCodeInput,
} from "./request-snippets";

const backslash = String.fromCharCode(92);

const jsonRequest: RequestCodeInput = {
  contentType: "application/json",
  method: "post",
  parameters: [
    { location: "path", name: "id", value: "42" },
    { location: "query", name: "q", value: "a b" },
    { location: "header", name: "X-Trace", value: "t-1" },
    { location: "cookie", name: "session", value: "abc" },
  ],
  path: "/users/{id}",
  requestBody: '{\n  "name": "Ada",\n  "admin": false,\n  "team": null\n}',
  serverUrl: "https://api.example.com/",
};

const getRequest: RequestCodeInput = {
  ...jsonRequest,
  method: "GET",
  parameters: [],
  requestBody: '{"ignored":true}',
};

const rawJsonBodies = [
  '{"id":9007199254740993}',
  '{"decimal":1.234567890123456789}',
  '{"large":1e400,"small":1e-400,"signed":-0}',
  '{"value":1,"value":2}',
  String.raw`{"text":"\u0041"}`,
];

describe("request snippets", () => {
  it("defines metadata for every format and recognizes language ids", () => {
    for (const format of Object.keys(REQUEST_CODE_FORMATS)) {
      expect(
        REQUEST_CODE_FORMATS[format as keyof typeof REQUEST_CODE_FORMATS].id,
      ).toBe(format);
    }

    expect(SNIPPET_LANGUAGES).toHaveLength(12);
    expect(isSnippetLanguage("python")).toBe(true);
    expect(isSnippetLanguage("curl")).toBe(false);
    expect(isRequestCodeFormat("curl")).toBe(true);
    expect(isRequestCodeFormat("toString")).toBe(false);
    expect(
      getRequestPreviewDownloadMetadata("python", "GET", "/users/{id}"),
    ).toEqual({
      contentType: "text/x-python;charset=utf-8",
      fileName: "rsswag-get-users-id.py",
    });
    expect(
      getRequestPreviewDownloadMetadata("http", "GET", "/users/{id}"),
    ).toEqual({
      contentType: "text/plain;charset=utf-8",
      fileName: "rsswag-get-users-id.http",
    });
  });

  it("keeps the existing cURL, fetch, and HTTP previews unchanged", () => {
    expect(createRequestCode("curl", jsonRequest)).toBe(
      createCurlPreview(
        "post",
        "/users/{id}",
        true,
        "https://api.example.com/",
        jsonRequest.parameters,
        jsonRequest.requestBody,
        "application/json",
      ),
    );
  });

  it("generates Python with native JSON literals", () => {
    expect(createRequestCode("python", jsonRequest)).toBe(
      [
        "import requests",
        "",
        'url = "https://api.example.com/users/42?q=a%20b"',
        "headers = {",
        '    "X-Trace": "t-1",',
        '    "Cookie": "session=abc",',
        '    "Content-Type": "application/json",',
        "}",
        "payload = {",
        '    "name": "Ada",',
        '    "admin": False,',
        '    "team": None,',
        "}",
        "",
        'response = requests.request("POST", url, headers=headers, json=payload)',
        "",
        "print(response.status_code)",
        "print(response.text)",
      ].join("\n"),
    );
    expect(createRequestCode("python", getRequest)).not.toContain("payload");
    expect(
      createRequestCode("python", {
        ...jsonRequest,
        contentType: "text/plain",
        requestBody: "hi",
      }),
    ).toContain(
      'payload = "hi"\n\nresponse = requests.request("POST", url, headers=headers, data=payload)',
    );
  });

  it("sends top-level JSON null as raw data instead of the absent Requests JSON argument", () => {
    const code = createRequestCode("python", {
      ...jsonRequest,
      requestBody: "null",
    });
    expect(code).toContain('payload = "null"');
    expect(code).toContain(
      'response = requests.request("POST", url, headers=headers, data=payload)',
    );
    expect(code).toContain('"Content-Type": "application/json"');
    expect(code).not.toContain("json=payload");
  });

  it.each([
    ["false", "False"],
    ["0", "0"],
    ['""', '""'],
  ])("keeps the Python JSON argument for the scalar %s", (body, literal) => {
    const code = createRequestCode("python", {
      ...jsonRequest,
      requestBody: body,
    });
    expect(code).toContain(`payload = ${literal}`);
    expect(code).toContain(
      'response = requests.request("POST", url, headers=headers, json=payload)',
    );
  });

  it("preserves raw request body whitespace across generated client snippets", () => {
    const body = " \tfirst line\r\nsecond line\n ";
    const input = {
      ...jsonRequest,
      contentType: "text/plain",
      requestBody: body,
    };
    expect(createRequestCode("javascript-axios", input)).toContain(
      `data: ${JSON.stringify(body)},`,
    );
    expect(createRequestCode("go", input)).toContain(
      `strings.NewReader(${JSON.stringify(body)})`,
    );
    expect(createRequestCode("httpie", input)).toContain(`--raw '${body}'`);
  });

  it.each(rawJsonBodies)(
    "keeps the original Python payload when JSON conversion would alter %s",
    (body) => {
      const code = createRequestCode("python", {
        ...jsonRequest,
        requestBody: body,
      });
      expect(code).toContain(`payload = ${JSON.stringify(body)}`);
      expect(code).toContain("data=payload");
      expect(code).not.toContain("json=payload");
      expect(code).toContain('"Content-Type": "application/json"');
    },
  );

  it.each(rawJsonBodies)(
    "sends the original Axios payload when JSON conversion would alter %s",
    async (body) => {
      const code = createRequestCode("javascript-axios", {
        ...jsonRequest,
        requestBody: body,
      });
      let sent: { data: unknown; headers: Record<string, string> } | undefined;
      await runInNewContext(
        `(async () => { ${code.replace('import axios from "axios";', "")} })()`,
        {
          axios: {
            request: async (config: NonNullable<typeof sent>) => {
              sent = config;
              return { status: 200, data: null };
            },
          },
          console: { log: () => {} },
        },
        { timeout: 1000 },
      );
      expect(sent?.data).toBe(body);
      expect(sent?.headers["Content-Type"]).toBe("application/json");
    },
  );

  it("generates axios and Go requests", () => {
    expect(createRequestCode("javascript-axios", jsonRequest)).toBe(
      [
        'import axios from "axios";',
        "",
        "const response = await axios.request({",
        '  method: "post",',
        '  url: "https://api.example.com/users/42?q=a%20b",',
        "  headers: {",
        '    "X-Trace": "t-1",',
        '    "Cookie": "session=abc",',
        '    "Content-Type": "application/json",',
        "  },",
        "  data: {",
        '    "name": "Ada",',
        '    "admin": false,',
        '    "team": null',
        "  },",
        "});",
        "",
        "console.log(response.status, response.data);",
      ].join("\n"),
    );

    const go = createRequestCode("go", jsonRequest);

    expect(go).toContain('\t"strings"\n)');
    expect(go).toContain(
      `\tbody := strings.NewReader(\`${jsonRequest.requestBody}\`)`,
    );
    expect(go).toContain(
      '\treq, err := http.NewRequest("POST", "https://api.example.com/users/42?q=a%20b", body)',
    );
    expect(go).toContain('\treq.Header.Set("Cookie", "session=abc")');
    expect(createRequestCode("go", getRequest)).toContain(
      'http.NewRequest("GET", "https://api.example.com/users/{id}", nil)',
    );
    expect(
      createRequestCode("go", { ...jsonRequest, requestBody: "has `tick`" }),
    ).toContain('strings.NewReader("has `tick`")');
  });

  it("preserves special JSON and header keys when the generated Axios snippet executes", async () => {
    const payload = JSON.parse(
      '{"__proto__":{"inherited":true},"nested":{"__proto__":null},"items":[{"__proto__":"kept"}]}',
    );
    payload.text = '"__proto__": remains text';
    const requestBody = JSON.stringify(payload);
    const code = createRequestCode("javascript-axios", {
      ...jsonRequest,
      requestBody,
      parameters: [
        ...jsonRequest.parameters,
        { location: "header", name: "__proto__", value: "header-value" },
      ],
    });
    let sent: { data: unknown; headers: Record<string, string> } | undefined;
    await runInNewContext(
      `(async () => { ${code.replace('import axios from "axios";', "")} })()`,
      {
        axios: {
          request: async (config: NonNullable<typeof sent>) => {
            sent = config;
            return { status: 200, data: null };
          },
        },
        console: { log: () => {} },
      },
      { timeout: 1000 },
    );
    expect(sent).toBeDefined();
    expect(JSON.stringify(sent!.data)).toBe(requestBody);
    expect(Object.hasOwn(sent!.headers, "__proto__")).toBe(true);
    expect(sent!.headers.__proto__).toBe("header-value");
    expect(sent!.headers["Content-Type"]).toBe("application/json");
  });

  it("stops HTTPie reading a header value that starts with @ from a local file", () => {
    // `Name:@path` is HTTPie's header-from-file syntax; `\@` keeps it literal.
    const code = createRequestCode("httpie", {
      ...jsonRequest,
      parameters: [
        { location: "header", name: "X-User", value: "@mike" },
        { location: "header", name: "X-Email", value: "a@b.com" },
      ],
    });

    expect(code).toContain(`'X-User:\\@mike'`);
    expect(code).not.toContain(`'X-User:@mike'`);
    // Only a leading "@" can form the file separator; later ones are literal.
    expect(code).toContain(`'X-Email:a@b.com'`);
  });

  it("omits headers that Java's HttpClient rejects as restricted", () => {
    // HttpRequest.Builder#header throws "restricted header name" for these,
    // so emitting them made the generated program crash before sending.
    const code = createRequestCode("java", {
      ...jsonRequest,
      parameters: [
        { location: "header", name: "Host", value: "api.example.com" },
        { location: "header", name: "connection", value: "close" },
        { location: "header", name: "Expect", value: "100-continue" },
        { location: "header", name: "X-Trace-Id", value: "abc" },
      ],
    });

    expect(code).not.toContain(`.header("Host"`);
    expect(code).not.toContain(`.header("connection"`);
    expect(code).not.toContain(`.header("Expect"`);
    expect(code).toContain(
      `// Omitted "Host": Java's HttpClient rejects this restricted header.`,
    );
    expect(code).toContain(`.header("X-Trace-Id", "abc")`);
    expect(code).toContain(`.header("Content-Type", "application/json")`);
  });

  it("sets CURLOPT_NOBODY for PHP HEAD requests so libcurl doesn't wait for a body", () => {
    const head = createRequestCode("php", {
      ...getRequest,
      method: "head",
    });

    expect(head).toContain(
      "    CURLOPT_CUSTOMREQUEST => 'HEAD',\n    CURLOPT_NOBODY => true,\n",
    );
    expect(createRequestCode("php", getRequest)).not.toContain(
      "CURLOPT_NOBODY",
    );
  });

  it("sends non-ASCII PowerShell bodies as UTF-8 bytes unless a charset is declared", () => {
    // Windows PowerShell 5.1 sent "привет" as "??????" for a charset-less type.
    const input = {
      ...jsonRequest,
      parameters: [],
      requestBody: '{"name":"привет"}',
    };
    const bytes = "-Body ([System.Text.Encoding]::UTF8.GetBytes($body))";

    expect(createRequestCode("powershell", input)).toContain(
      `-ContentType 'application/json' ${bytes}`,
    );
    // A declared charset is honored by PowerShell, so the string stays.
    const declared = createRequestCode("powershell", {
      ...input,
      contentType: "application/json; Charset=UTF-8",
    });
    expect(declared).toContain("-Body $body ");
    expect(declared).not.toContain("GetBytes");
    // ASCII bodies are unaffected.
    expect(
      createRequestCode("powershell", { ...input, requestBody: '{"a":1}' }),
    ).not.toContain("GetBytes");
  });

  it("sends non-ASCII Python raw bodies as UTF-8 bytes so they aren't truncated", () => {
    // Requests sized a str body's Content-Length in characters while sending
    // UTF-8 bytes, so the server read only part of "привет".
    const code = createRequestCode("python", {
      ...jsonRequest,
      contentType: "text/plain",
      parameters: [],
      requestBody: "привет",
    });

    expect(code).toContain(`payload = "привет"`);
    expect(code).toContain(`data=payload.encode("utf-8")`);

    // ASCII bodies and JSON bodies keep their existing, simpler form.
    const ascii = createRequestCode("python", {
      ...jsonRequest,
      contentType: "text/plain",
      parameters: [],
      requestBody: "hello",
    });
    expect(ascii).toContain(
      `requests.request("POST", url, headers=headers, data=payload)`,
    );
    const json = createRequestCode("python", {
      ...jsonRequest,
      requestBody: '{\n  "name": "Ада"\n}',
    });
    expect(json).toContain("json=payload");
    expect(json).not.toContain(".encode(");
  });

  it("writes form feeds as \\u000C in Kotlin, which has no \\f escape", () => {
    const code = createRequestCode("kotlin", {
      ...jsonRequest,
      contentType: "text/plain",
      parameters: [],
      // A form feed, a literal backslash followed by "f", and a template "$".
      requestBody: "page1\fpage2 C:\\files $total",
    });

    expect(code).toContain(
      `val body = "page1\\u000Cpage2 C:\\\\files \\$total".toRequestBody(`,
    );
    expect(code).not.toMatch(/(^|[^\\])(\\\\)*\\f/);
  });

  it("sets the Go request's Host field because net/http ignores a Host header entry", () => {
    const code = createRequestCode("go", {
      ...jsonRequest,
      parameters: [
        { location: "header", name: "host", value: "tenant.example.com" },
        { location: "header", name: "X-Trace-Id", value: "abc" },
      ],
    });

    expect(code).toContain(`\treq.Host = "tenant.example.com"\n`);
    expect(code).not.toContain(`req.Header.Set("host"`);
    expect(code).toContain(`\treq.Header.Set("X-Trace-Id", "abc")\n`);
    // The override must come after req is created and before it is sent.
    expect(code.indexOf("req.Host =")).toBeGreaterThan(
      code.indexOf("req, err := http.NewRequest("),
    );
    expect(code.indexOf("req.Host =")).toBeLessThan(
      code.indexOf("http.DefaultClient.Do(req)"),
    );
  });

  it("adds C# content headers to the request content, where .NET accepts them", () => {
    // request.Headers.TryAddWithoutValidation returns false for content
    // headers, so they used to be silently dropped from the sent request.
    const parameters = [
      { location: "header" as const, name: "Content-Language", value: "en" },
      { location: "header" as const, name: "expires", value: "0" },
      { location: "header" as const, name: "Content-Length", value: "99" },
      { location: "header" as const, name: "X-Trace-Id", value: "abc" },
    ];
    const code = createRequestCode("csharp", { ...jsonRequest, parameters });

    expect(code).not.toContain(
      `request.Headers.TryAddWithoutValidation("Content-Language"`,
    );
    expect(code).not.toContain(`TryAddWithoutValidation("Content-Length"`);
    expect(code).toContain(
      `request.Headers.TryAddWithoutValidation("X-Trace-Id", "abc");`,
    );
    const contentLine = code.indexOf("request.Content = new StringContent(");
    const languageLine = code.indexOf(
      `request.Content.Headers.TryAddWithoutValidation("Content-Language", "en");`,
    );
    expect(contentLine).toBeGreaterThan(-1);
    expect(languageLine).toBeGreaterThan(contentLine);
    expect(code).toContain(
      `request.Content.Headers.TryAddWithoutValidation("expires", "0");`,
    );
    expect(code).toContain(
      `// Omitted "Content-Length": HttpClient computes it from the body.`,
    );

    const bodiless = createRequestCode("csharp", {
      ...jsonRequest,
      method: "get",
      requestBody: "",
      parameters,
    });
    expect(bodiless).not.toContain("request.Content");
    expect(bodiless).toContain(
      `// Omitted "Content-Language": HttpClient sends content headers only with a request body.`,
    );
  });

  it("escapes typographic single quotes that PowerShell treats as delimiters", () => {
    // ‘ ’ ‚ ‛ close a PowerShell single-quoted string just like ', so leaving
    // them undoubled broke the script and let the rest of a value run as code.
    const code = createRequestCode("powershell", {
      ...jsonRequest,
      contentType: "text/plain",
      parameters: [
        { location: "header", name: "X-Owner", value: "Mike’s API" },
      ],
      requestBody: "a‘b’c‚d‛e'f’; Write-Output INJECTED",
    });

    expect(code).toContain(`'X-Owner' = 'Mike’’s API'`);
    expect(code).toContain(
      `$body = 'a‘‘b’’c‚‚d‛‛e''f’’; Write-Output INJECTED'`,
    );
  });

  it("escapes language-specific interpolation and quoting", () => {
    const tricky: RequestCodeInput = {
      ...jsonRequest,
      contentType: "text/plain",
      parameters: [{ location: "header", name: "X-Empty", value: "" }],
      requestBody: `it's $cost #{tag} ${backslash}n\u0001`,
    };

    expect(createRequestCode("kotlin", tricky)).toContain(
      `val body = "it's \\$cost #{tag} ${backslash}${backslash}n${backslash}u0001".toRequestBody("text/plain".toMediaType())`,
    );
    expect(createRequestCode("ruby", tricky)).toContain(
      `request.body = "it's $cost \\#{tag} ${backslash}${backslash}n${backslash}u0001"`,
    );
    expect(createRequestCode("php", tricky)).toContain(
      `CURLOPT_POSTFIELDS => 'it${backslash}'s $cost #{tag} ${backslash}${backslash}n\u0001',`,
    );
    expect(createRequestCode("powershell", tricky)).toContain(
      `$body = 'it''s $cost #{tag} ${backslash}n\u0001'`,
    );
    expect(createRequestCode("rust", tricky)).toContain(
      `.body("it's $cost #{tag} ${backslash}${backslash}n${backslash}u{1}")`,
    );
    expect(createRequestCode("swift", tricky)).toContain(
      `request.httpBody = Data("it's $cost #{tag} ${backslash}${backslash}n${backslash}u{1}".utf8)`,
    );
    expect(createRequestCode("httpie", tricky)).toBe(
      [
        "http",
        `--raw 'it'\\''s $cost #{tag} ${backslash}n\u0001'`,
        "POST",
        "'https://api.example.com/users/{id}'",
        "'X-Empty;'",
        "'Content-Type:text/plain'",
      ].join(" \\\n  "),
    );
  });

  it.each(["X-Trace", "x-trace"])(
    "keeps the last PowerShell header value when X-Trace is repeated as %s",
    (lastName) => {
      const code = createRequestCode("powershell", {
        ...getRequest,
        parameters: [
          { location: "header", name: "X-Trace", value: "old-value" },
          { location: "header", name: lastName, value: "new-value" },
        ],
      });
      expect(code).toContain(`'${lastName}' = 'new-value'`);
      expect(code).not.toContain("old-value");
      expect(code).toContain("-Headers $headers");
    },
  );

  it("replaces a manual PowerShell Cookie header with the generated cookie parameters", () => {
    const code = createRequestCode("powershell", {
      ...getRequest,
      parameters: [
        { location: "header", name: "cookie", value: "stale=old" },
        { location: "cookie", name: "session", value: "a b" },
      ],
    });
    expect(code).toContain("'session=a%20b')");
    expect(code).not.toContain("stale=old");
  });

  it("sends PowerShell cookies through a web session, which replaces the header", () => {
    // Windows PowerShell 5.1 drops a Cookie header without any error.
    const code = createRequestCode("powershell", {
      ...getRequest,
      parameters: [
        { location: "cookie", name: "sid", value: "a;b" },
        { location: "cookie", name: "theme", value: "dark" },
      ],
    });
    expect(code).not.toContain("'Cookie'");
    expect(code).toContain(
      "$session.Cookies.SetCookies('https://api.example.com/users/{id}', 'sid=a%3Bb,theme=dark')\n",
    );
    expect(code).toContain("-WebSession $session");
    expect(
      createRequestCode("powershell", {
        ...getRequest,
        parameters: [
          { location: "header", name: "Cookie", value: "a=1,2; b=3" },
        ],
      }),
    ).toContain("'a=1%2C2,b=3')");
    expect(createRequestCode("powershell", getRequest)).not.toContain(
      "$session",
    );
  });

  it("sends each header once, as Try it out does, in every sample", () => {
    const input: RequestCodeInput = {
      ...jsonRequest,
      parameters: [
        { location: "header", name: "content-type", value: "text/plain" },
        { location: "header", name: "cookie", value: "stale=old" },
        { location: "cookie", name: "session", value: "abc" },
      ],
    };
    for (const format of Object.keys(
      REQUEST_CODE_FORMATS,
    ) as RequestCodeFormat[]) {
      const code = createRequestCode(format, input);
      expect(code, format).toContain("text/plain");
      expect(code, format).not.toContain("application/json");
      expect(code.split("session=abc"), format).toHaveLength(2);
      expect(code, format).not.toContain("stale=old");
    }
  });

  it("passes content types the way each client expects", () => {
    const csharp = createRequestCode("csharp", jsonRequest);

    expect(csharp).not.toContain('TryAddWithoutValidation("Content-Type"');
    expect(csharp).toContain('Encoding.UTF8, "application/json");');
    expect(
      createRequestCode("csharp", {
        ...jsonRequest,
        contentType: "application/json; charset=utf-8",
      }),
    ).toContain('Encoding.UTF8, "application/json");');
    // StringContent drops parameters, so they need the full header value.
    expect(csharp).not.toContain("MediaTypeHeaderValue");
    for (const [contentType, kept] of [
      ["application/json; charset=utf-8", false],
      ["application/json; v=2.0", true],
      ["application/json; charset=utf-8; v=2.0", true],
      ["multipart/form-data;boundary=abc", true],
    ] as const) {
      expect(
        createRequestCode("csharp", { ...jsonRequest, contentType }).includes(
          `MediaTypeHeaderValue.Parse("${contentType}");`,
        ),
        contentType,
      ).toBe(kept);
    }
    expect(createRequestCode("powershell", jsonRequest)).toContain(
      "-ContentType 'application/json' -Body $body -UseBasicParsing",
    );
    expect(createRequestCode("kotlin", jsonRequest)).not.toContain(
      '.header("Content-Type"',
    );
    expect(createRequestCode("java", jsonRequest)).toContain(
      '.header("Content-Type", "application/json")',
    );
  });

  it.each([
    ["X$TRACE", '"X\\$TRACE"', "'X$TRACE'"],
    ["X`TRACE`", '"X\\`TRACE\\`"', "'X`TRACE`'"],
  ])(
    "keeps the custom method %s literal in shell snippets",
    (method, curlMethod, httpieMethod) => {
      const input = { ...getRequest, method };
      expect(createRequestCode("curl", input)).toContain(
        `curl -X ${curlMethod} `,
      );
      expect(createRequestCode("httpie", input)).toContain(
        `\n  ${httpieMethod} `,
      );
    },
  );

  it("handles bodiless and non-standard methods", () => {
    const emptyPost = { ...jsonRequest, requestBody: "" };

    expect(createRequestCode("kotlin", emptyPost)).toContain(
      'val body = "".toRequestBody()',
    );
    expect(createRequestCode("kotlin", getRequest)).toContain(
      '.method("GET", null)',
    );
    expect(createRequestCode("java", getRequest)).toContain(
      "HttpRequest.BodyPublishers.noBody()",
    );
    expect(createRequestCode("ruby", emptyPost)).toContain(
      "request = Net::HTTP::Post.new(uri)",
    );

    const custom = { ...jsonRequest, method: "propfind" };

    expect(createRequestCode("ruby", custom)).toContain(
      'Net::HTTPGenericRequest.new("PROPFIND", true, true, uri)',
    );
    expect(createRequestCode("rust", custom)).toContain(
      'Method::from_bytes("PROPFIND".as_bytes())?',
    );
    expect(createRequestCode("rust", jsonRequest)).toContain(
      ".request(Method::POST, ",
    );
  });

  it.each(["post", "PUT", "PATCH", "proppatch", "REPORT", "query"])(
    "supplies the required empty Kotlin body for %s",
    (method) => {
      const code = createRequestCode("kotlin", {
        ...jsonRequest,
        method,
        requestBody: "",
      });

      expect(code).toContain(
        "import okhttp3.RequestBody.Companion.toRequestBody",
      );
      expect(code).toContain('val body = "".toRequestBody()');
      expect(code).toContain(`.method("${method.toUpperCase()}", body)`);
      expect(code).not.toContain("toMediaType");
    },
  );
});
