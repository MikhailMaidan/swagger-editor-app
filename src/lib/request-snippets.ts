import {
  createCurlPreview,
  createFetchPreview,
  createHttpPreview,
  type CurlParameter,
} from "./openapi";
import { formatJsonBody, isJsonMediaType } from "./request-body";
import {
  buildCookieHeaderValue,
  buildRequestUrl,
  hasSendableRequestBody,
} from "./request-url";

export type SnippetLanguage =
  | "csharp"
  | "go"
  | "httpie"
  | "java"
  | "javascript-axios"
  | "kotlin"
  | "php"
  | "powershell"
  | "python"
  | "ruby"
  | "rust"
  | "swift";

export type RequestCodeFormat = "curl" | "fetch" | "http" | SnippetLanguage;

export type RequestCodeInput = {
  contentType: string;
  method: string;
  parameters: CurlParameter[];
  path: string;
  requestBody: string;
  serverUrl: string;
};

type SnippetRequest = {
  body: string | null;
  contentType: string;
  headers: Array<[string, string]>;
  method: string;
  url: string;
};

export type RequestCodeFormatDefinition = {
  codeSampleLang: string;
  contentType: string;
  extension: string;
  fence: string;
  id: RequestCodeFormat;
  label: string;
};

export const SNIPPET_LANGUAGES: SnippetLanguage[] = [
  "python",
  "javascript-axios",
  "go",
  "java",
  "csharp",
  "php",
  "ruby",
  "rust",
  "swift",
  "kotlin",
  "powershell",
  "httpie",
];

export const REQUEST_CODE_FORMATS: Record<
  RequestCodeFormat,
  RequestCodeFormatDefinition
> = {
  csharp: {
    codeSampleLang: "C#",
    contentType: "text/x-csharp;charset=utf-8",
    extension: "cs",
    fence: "csharp",
    id: "csharp",
    label: "C# (HttpClient)",
  },
  curl: {
    codeSampleLang: "Shell",
    contentType: "text/x-shellscript;charset=utf-8",
    extension: "sh",
    fence: "bash",
    id: "curl",
    label: "cURL",
  },
  fetch: {
    codeSampleLang: "JavaScript",
    contentType: "text/javascript;charset=utf-8",
    extension: "js",
    fence: "javascript",
    id: "fetch",
    label: "Fetch",
  },
  go: {
    codeSampleLang: "Go",
    contentType: "text/x-go;charset=utf-8",
    extension: "go",
    fence: "go",
    id: "go",
    label: "Go (net/http)",
  },
  http: {
    codeSampleLang: "HTTP",
    contentType: "text/plain;charset=utf-8",
    extension: "http",
    fence: "http",
    id: "http",
    label: "HTTP",
  },
  httpie: {
    codeSampleLang: "Shell",
    contentType: "text/x-shellscript;charset=utf-8",
    extension: "sh",
    fence: "bash",
    id: "httpie",
    label: "HTTPie",
  },
  java: {
    codeSampleLang: "Java",
    contentType: "text/x-java;charset=utf-8",
    extension: "java",
    fence: "java",
    id: "java",
    label: "Java (HttpClient)",
  },
  "javascript-axios": {
    codeSampleLang: "JavaScript",
    contentType: "text/javascript;charset=utf-8",
    extension: "js",
    fence: "javascript",
    id: "javascript-axios",
    label: "JavaScript (axios)",
  },
  kotlin: {
    codeSampleLang: "Kotlin",
    contentType: "text/x-kotlin;charset=utf-8",
    extension: "kt",
    fence: "kotlin",
    id: "kotlin",
    label: "Kotlin (OkHttp)",
  },
  php: {
    codeSampleLang: "PHP",
    contentType: "text/x-php;charset=utf-8",
    extension: "php",
    fence: "php",
    id: "php",
    label: "PHP (cURL)",
  },
  powershell: {
    codeSampleLang: "PowerShell",
    contentType: "text/plain;charset=utf-8",
    extension: "ps1",
    fence: "powershell",
    id: "powershell",
    label: "PowerShell",
  },
  python: {
    codeSampleLang: "Python",
    contentType: "text/x-python;charset=utf-8",
    extension: "py",
    fence: "python",
    id: "python",
    label: "Python (requests)",
  },
  ruby: {
    codeSampleLang: "Ruby",
    contentType: "text/x-ruby;charset=utf-8",
    extension: "rb",
    fence: "ruby",
    id: "ruby",
    label: "Ruby (Net::HTTP)",
  },
  rust: {
    codeSampleLang: "Rust",
    contentType: "text/x-rust;charset=utf-8",
    extension: "rs",
    fence: "rust",
    id: "rust",
    label: "Rust (reqwest)",
  },
  swift: {
    codeSampleLang: "Swift",
    contentType: "text/x-swift;charset=utf-8",
    extension: "swift",
    fence: "swift",
    id: "swift",
    label: "Swift (URLSession)",
  },
};

const STANDARD_METHODS = new Set([
  "DELETE",
  "GET",
  "HEAD",
  "OPTIONS",
  "PATCH",
  "POST",
  "PUT",
  "TRACE",
]);
const BODY_REQUIRED_METHODS = new Set([
  "PATCH",
  "POST",
  "PROPPATCH",
  "PUT",
  "QUERY",
  "REPORT",
]);

export function isSnippetLanguage(value: string): value is SnippetLanguage {
  return SNIPPET_LANGUAGES.includes(value as SnippetLanguage);
}

export function isRequestCodeFormat(value: string): value is RequestCodeFormat {
  return Object.prototype.hasOwnProperty.call(REQUEST_CODE_FORMATS, value);
}

function toMediaType(contentType: string) {
  return contentType.split(";", 1)[0].trim();
}

function createSnippetRequest(input: RequestCodeInput): SnippetRequest {
  const method = input.method.toUpperCase();
  const hasBody = hasSendableRequestBody(method, input.requestBody);
  const headers: Array<[string, string]> = input.parameters
    .filter((parameter) => parameter.location === "header")
    .map((parameter) => [parameter.name, parameter.value]);
  const cookieHeader = buildCookieHeaderValue(input.parameters);

  if (cookieHeader) {
    headers.push(["Cookie", cookieHeader]);
  }

  if (hasBody) {
    headers.push(["Content-Type", input.contentType]);
  }

  return {
    body: hasBody ? input.requestBody : null,
    contentType: hasBody ? input.contentType : "",
    headers,
    method,
    // Line breaks never belong in a URL and would break single-line literals.
    url: buildRequestUrl(input.serverUrl, input.path, input.parameters).replace(
      /[\r\n]+/g,
      "",
    ),
  };
}

function withoutContentType(headers: Array<[string, string]>) {
  return headers.filter(([name]) => name.toLowerCase() !== "content-type");
}

function readJsonBody(request: SnippetRequest) {
  if (request.body === null || !isJsonMediaType(request.contentType)) {
    return undefined;
  }

  try {
    const value: unknown = JSON.parse(request.body);

    // Use a native JSON value only when conversion preserves the original
    // tokens; otherwise the generators send the raw body without rewriting it.
    if (
      JSON.stringify(value, null, 2) !==
      formatJsonBody(request.contentType, request.body)
    ) {
      return undefined;
    }

    return { value };
  } catch {
    return undefined;
  }
}

/* String literal escaping per language family. */

function quoteJsonStyle(value: string) {
  return JSON.stringify(value);
}

function quoteJavaScriptKey(value: string) {
  return value === "__proto__"
    ? `[${quoteJsonStyle(value)}]`
    : quoteJsonStyle(value);
}

function toJavaScriptJsonLiteral(value: unknown) {
  // Computed keys preserve JSON data instead of setting an object's prototype.
  return JSON.stringify(value, null, 2).replace(
    /^([ \t]*)"__proto__":/gm,
    '$1["__proto__"]:',
  );
}

function quoteBraceUnicode(value: string) {
  let result = '"';

  for (const character of value) {
    const code = character.codePointAt(0) ?? 0;

    if (character === "\\" || character === '"') {
      result += `\\${character}`;
    } else if (character === "\n") {
      result += "\\n";
    } else if (character === "\r") {
      result += "\\r";
    } else if (character === "\t") {
      result += "\\t";
    } else if (code < 0x20 || code === 0x7f) {
      result += `\\u{${code.toString(16)}}`;
    } else {
      result += character;
    }
  }

  return `${result}"`;
}

function quoteKotlin(value: string) {
  // JSON's escapes match Kotlin's except "\f", which Kotlin rejects as an
  // illegal escape (compile error), so form feeds become "\u000C". "$" would
  // start a string template. Escaped backslashes are matched first so the "f"
  // in a literal "\\f" isn't mistaken for an escape.
  return quoteJsonStyle(value).replace(/\\\\|\\f|\$/g, (match) =>
    match === "\\f" ? "\\u000C" : match === "$" ? "\\$" : match,
  );
}

function quoteRuby(value: string) {
  return quoteJsonStyle(value).replaceAll("#", "\\#");
}

function quotePhp(value: string) {
  return `'${value.replaceAll("\\", "\\\\").replaceAll("'", "\\'")}'`;
}

function quotePowerShell(value: string) {
  // PowerShell also treats the typographic quotes ‘ ’ ‚ ‛ as single quotes, so
  // a pasted "Mike’s API" would otherwise end the string early (breaking the
  // script, or running the rest of the value as code). Each is escaped by
  // doubling it, the same as the ASCII apostrophe.
  return `'${value.replace(/['‘’‚‛]/g, (quote) => quote + quote)}'`;
}

function quoteShell(value: string) {
  return `'${value.replaceAll("'", "'\\''")}'`;
}

function indentLines(text: string, indent: string) {
  return text
    .split("\n")
    .map((line, index) => (index === 0 ? line : `${indent}${line}`))
    .join("\n");
}

function toPythonLiteral(value: unknown, indent = ""): string {
  const nextIndent = `${indent}    `;

  if (value === null) {
    return "None";
  }

  if (value === true || value === false) {
    return value ? "True" : "False";
  }

  if (typeof value === "string") {
    return quoteJsonStyle(value);
  }

  if (typeof value === "number") {
    return Number.isFinite(value) ? String(value) : "None";
  }

  if (Array.isArray(value)) {
    return value.length === 0
      ? "[]"
      : `[\n${value
          .map((item) => `${nextIndent}${toPythonLiteral(item, nextIndent)},`)
          .join("\n")}\n${indent}]`;
  }

  if (typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>);

    return entries.length === 0
      ? "{}"
      : `{\n${entries
          .map(
            ([key, item]) =>
              `${nextIndent}${quoteJsonStyle(key)}: ${toPythonLiteral(item, nextIndent)},`,
          )
          .join("\n")}\n${indent}}`;
  }

  return "None";
}

/* Language generators */

function createPythonSnippet(request: SnippetRequest) {
  const json = readJsonBody(request);
  // Requests treats json=None as an absent argument, so JSON null needs data=.
  const useJson = json !== undefined && json.value !== null;
  const lines = ["import requests", "", `url = ${quoteJsonStyle(request.url)}`];
  const args = [quoteJsonStyle(request.method), "url"];

  if (request.headers.length > 0) {
    lines.push(
      "headers = {",
      ...request.headers.map(
        ([name, value]) =>
          `    ${quoteJsonStyle(name)}: ${quoteJsonStyle(value)},`,
      ),
      "}",
    );
    args.push("headers=headers");
  }

  if (request.body !== null) {
    lines.push(
      `payload = ${useJson ? toPythonLiteral(json.value) : quoteJsonStyle(request.body)}`,
    );
    // A non-ASCII str body is sent as UTF-8 by urllib3 2, but Requests 2.31
    // sizes Content-Length by characters, so the server receives a truncated
    // body (urllib3 1.x raises on non-Latin-1 text instead). UTF-8 bytes are
    // measured and sent correctly everywhere.
    args.push(
      useJson
        ? "json=payload"
        : /[^\x00-\x7f]/.test(request.body)
          ? 'data=payload.encode("utf-8")'
          : "data=payload",
    );
  }

  lines.push(
    "",
    `response = requests.request(${args.join(", ")})`,
    "",
    "print(response.status_code)",
    "print(response.text)",
  );

  return lines.join("\n");
}

function createAxiosSnippet(request: SnippetRequest) {
  const json = readJsonBody(request);
  const lines = [
    'import axios from "axios";',
    "",
    "const response = await axios.request({",
    `  method: ${quoteJsonStyle(request.method.toLowerCase())},`,
    `  url: ${quoteJsonStyle(request.url)},`,
  ];

  if (request.headers.length > 0) {
    lines.push(
      "  headers: {",
      ...request.headers.map(
        ([name, value]) =>
          `    ${quoteJavaScriptKey(name)}: ${quoteJsonStyle(value)},`,
      ),
      "  },",
    );
  }

  if (request.body !== null) {
    lines.push(
      `  data: ${
        json
          ? indentLines(toJavaScriptJsonLiteral(json.value), "  ")
          : quoteJsonStyle(request.body)
      },`,
    );
  }

  lines.push("});", "", "console.log(response.status, response.data);");

  return lines.join("\n");
}

function createGoSnippet(request: SnippetRequest) {
  const hasBody = request.body !== null;
  const bodyLiteral =
    request.body !== null && !/[`\r]/.test(request.body)
      ? `\`${request.body}\``
      : quoteJsonStyle(request.body ?? "");
  const imports = ['"fmt"', '"io"', '"net/http"'];

  if (hasBody) {
    imports.push('"strings"');
  }

  const lines = [
    "package main",
    "",
    "import (",
    ...imports.map((item) => `\t${item}`),
    ")",
    "",
    "func main() {",
  ];

  if (hasBody) {
    lines.push(`\tbody := strings.NewReader(${bodyLiteral})`);
  }

  lines.push(
    `\treq, err := http.NewRequest(${quoteJsonStyle(request.method)}, ${quoteJsonStyle(request.url)}, ${hasBody ? "body" : "nil"})`,
    "\tif err != nil {",
    "\t\tpanic(err)",
    "\t}",
    ...request.headers.map(([name, value]) =>
      // net/http never writes a Host entry from req.Header on client requests
      // (Request.Write derives it from req.Host, falling back to the URL).
      name.toLowerCase() === "host"
        ? `\treq.Host = ${quoteJsonStyle(value)}`
        : `\treq.Header.Set(${quoteJsonStyle(name)}, ${quoteJsonStyle(value)})`,
    ),
    "",
    "\tres, err := http.DefaultClient.Do(req)",
    "\tif err != nil {",
    "\t\tpanic(err)",
    "\t}",
    "\tdefer res.Body.Close()",
    "",
    "\tdata, err := io.ReadAll(res.Body)",
    "\tif err != nil {",
    "\t\tpanic(err)",
    "\t}",
    "",
    "\tfmt.Println(res.StatusCode)",
    "\tfmt.Println(string(data))",
    "}",
  );

  return lines.join("\n");
}

// java.net.http.HttpRequest.Builder#header throws IllegalArgumentException
// ("restricted header name") for these; JDK 11 rejects all nine, later JDKs
// still reject the first five. The client sets the transport ones itself.
const JAVA_RESTRICTED_HEADERS = new Set([
  "connection",
  "content-length",
  "expect",
  "host",
  "upgrade",
  "date",
  "from",
  "via",
  "warning",
]);

function createJavaSnippet(request: SnippetRequest) {
  const publisher =
    request.body !== null
      ? `HttpRequest.BodyPublishers.ofString(${quoteJsonStyle(request.body)})`
      : "HttpRequest.BodyPublishers.noBody()";

  return [
    "import java.net.URI;",
    "import java.net.http.HttpClient;",
    "import java.net.http.HttpRequest;",
    "import java.net.http.HttpResponse;",
    "",
    "public class Main {",
    "    public static void main(String[] args) throws Exception {",
    "        HttpRequest request = HttpRequest.newBuilder()",
    `            .uri(URI.create(${quoteJsonStyle(request.url)}))`,
    ...request.headers.map(([name, value]) =>
      JAVA_RESTRICTED_HEADERS.has(name.toLowerCase())
        ? `            // Omitted ${quoteJsonStyle(name)}: Java's HttpClient rejects this restricted header.`
        : `            .header(${quoteJsonStyle(name)}, ${quoteJsonStyle(value)})`,
    ),
    `            .method(${quoteJsonStyle(request.method)}, ${publisher})`,
    "            .build();",
    "",
    "        HttpResponse<String> response = HttpClient.newHttpClient()",
    "            .send(request, HttpResponse.BodyHandlers.ofString());",
    "",
    "        System.out.println(response.statusCode());",
    "        System.out.println(response.body());",
    "    }",
    "}",
  ].join("\n");
}

// HttpRequestMessage.Headers.TryAddWithoutValidation returns false (and the
// header is silently not sent) for these content headers; .NET only accepts
// them on HttpContent.Headers. Content-Type is set by StringContent itself.
const CSHARP_CONTENT_HEADERS = new Set([
  "allow",
  "content-disposition",
  "content-encoding",
  "content-language",
  "content-length",
  "content-location",
  "content-md5",
  "content-range",
  "expires",
  "last-modified",
]);

function createCSharpSnippet(request: SnippetRequest) {
  const headers = withoutContentType(request.headers);
  const isContentHeader = ([name]: [string, string]) =>
    CSHARP_CONTENT_HEADERS.has(name.toLowerCase());
  const lines = [
    "using System;",
    "using System.Net.Http;",
    "using System.Text;",
    "",
    "using var client = new HttpClient();",
    `using var request = new HttpRequestMessage(new HttpMethod(${quoteJsonStyle(request.method)}), ${quoteJsonStyle(request.url)});`,
    ...headers
      .filter((header) => !isContentHeader(header))
      .map(
        ([name, value]) =>
          `request.Headers.TryAddWithoutValidation(${quoteJsonStyle(name)}, ${quoteJsonStyle(value)});`,
      ),
  ];

  if (request.body !== null) {
    lines.push(
      `request.Content = new StringContent(${quoteJsonStyle(request.body)}, Encoding.UTF8, ${quoteJsonStyle(toMediaType(request.contentType))});`,
    );

    // StringContent takes only the bare type. Other parameters matter too, such
    // as an API version (v=2.0) or a multipart boundary.
    if (/;\s*(?!charset\s*=)[^;\s]/i.test(request.contentType)) {
      lines.push(
        `request.Content.Headers.ContentType = System.Net.Http.Headers.MediaTypeHeaderValue.Parse(${quoteJsonStyle(request.contentType)});`,
      );
    }
  }

  for (const [name, value] of headers.filter(isContentHeader)) {
    if (name.toLowerCase() === "content-length") {
      lines.push(
        `// Omitted ${quoteJsonStyle(name)}: HttpClient computes it from the body.`,
      );
    } else if (request.body === null) {
      lines.push(
        `// Omitted ${quoteJsonStyle(name)}: HttpClient sends content headers only with a request body.`,
      );
    } else {
      lines.push(
        `request.Content.Headers.TryAddWithoutValidation(${quoteJsonStyle(name)}, ${quoteJsonStyle(value)});`,
      );
    }
  }

  lines.push(
    "",
    "using var response = await client.SendAsync(request);",
    "Console.WriteLine((int)response.StatusCode);",
    "Console.WriteLine(await response.Content.ReadAsStringAsync());",
  );

  return lines.join("\n");
}

function createPhpSnippet(request: SnippetRequest) {
  const lines = [
    "<?php",
    "",
    "$curl = curl_init();",
    "",
    "curl_setopt_array($curl, [",
    `    CURLOPT_URL => ${quotePhp(request.url)},`,
    `    CURLOPT_CUSTOMREQUEST => ${quotePhp(request.method)},`,
    // CUSTOMREQUEST only renames the method; for HEAD, libcurl would still
    // wait for the body Content-Length announces and hang. NOBODY doesn't.
    ...(request.method === "HEAD" ? ["    CURLOPT_NOBODY => true,"] : []),
    "    CURLOPT_RETURNTRANSFER => true,",
  ];

  if (request.headers.length > 0) {
    lines.push(
      "    CURLOPT_HTTPHEADER => [",
      ...request.headers.map(
        ([name, value]) => `        ${quotePhp(`${name}: ${value}`)},`,
      ),
      "    ],",
    );
  }

  if (request.body !== null) {
    lines.push(`    CURLOPT_POSTFIELDS => ${quotePhp(request.body)},`);
  }

  lines.push(
    "]);",
    "",
    "$response = curl_exec($curl);",
    "$status = curl_getinfo($curl, CURLINFO_HTTP_CODE);",
    "curl_close($curl);",
    "",
    "echo $status . PHP_EOL . $response . PHP_EOL;",
  );

  return lines.join("\n");
}

function createRubySnippet(request: SnippetRequest) {
  const className = STANDARD_METHODS.has(request.method)
    ? `Net::HTTP::${request.method.charAt(0)}${request.method.slice(1).toLowerCase()}`
    : "";
  const lines = [
    'require "net/http"',
    'require "uri"',
    "",
    `uri = URI(${quoteRuby(request.url)})`,
    className
      ? `request = ${className}.new(uri)`
      : `request = Net::HTTPGenericRequest.new(${quoteRuby(request.method)}, ${request.body !== null}, true, uri)`,
    ...request.headers.map(
      ([name, value]) => `request[${quoteRuby(name)}] = ${quoteRuby(value)}`,
    ),
  ];

  if (request.body !== null) {
    lines.push(`request.body = ${quoteRuby(request.body)}`);
  }

  lines.push(
    "",
    'response = Net::HTTP.start(uri.hostname, uri.port, use_ssl: uri.scheme == "https") do |http|',
    "  http.request(request)",
    "end",
    "",
    "puts response.code",
    "puts response.body",
  );

  return lines.join("\n");
}

function createRustSnippet(request: SnippetRequest) {
  const method = STANDARD_METHODS.has(request.method)
    ? `Method::${request.method}`
    : `Method::from_bytes(${quoteBraceUnicode(request.method)}.as_bytes())?`;
  const lines = [
    "use reqwest::blocking::Client;",
    "use reqwest::Method;",
    "",
    "fn main() -> Result<(), Box<dyn std::error::Error>> {",
    "    let response = Client::new()",
    `        .request(${method}, ${quoteBraceUnicode(request.url)})`,
    ...request.headers.map(
      ([name, value]) =>
        `        .header(${quoteBraceUnicode(name)}, ${quoteBraceUnicode(value)})`,
    ),
  ];

  if (request.body !== null) {
    lines.push(`        .body(${quoteBraceUnicode(request.body)})`);
  }

  lines.push(
    "        .send()?;",
    "",
    '    println!("{}", response.status());',
    '    println!("{}", response.text()?);',
    "",
    "    Ok(())",
    "}",
  );

  return lines.join("\n");
}

function createSwiftSnippet(request: SnippetRequest) {
  const lines = [
    "import Foundation",
    "",
    `var request = URLRequest(url: URL(string: ${quoteBraceUnicode(request.url)})!)`,
    `request.httpMethod = ${quoteBraceUnicode(request.method)}`,
    ...request.headers.map(
      ([name, value]) =>
        `request.setValue(${quoteBraceUnicode(value)}, forHTTPHeaderField: ${quoteBraceUnicode(name)})`,
    ),
  ];

  if (request.body !== null) {
    lines.push(
      `request.httpBody = Data(${quoteBraceUnicode(request.body)}.utf8)`,
    );
  }

  lines.push(
    "",
    "let (data, response) = try await URLSession.shared.data(for: request)",
    "",
    "if let httpResponse = response as? HTTPURLResponse {",
    "    print(httpResponse.statusCode)",
    "}",
    "print(String(decoding: data, as: UTF8.self))",
  );

  return lines.join("\n");
}

function createKotlinSnippet(request: SnippetRequest) {
  const needsEmptyBody =
    request.body === null && BODY_REQUIRED_METHODS.has(request.method);
  const imports = ["import okhttp3.OkHttpClient", "import okhttp3.Request"];

  if (request.body !== null) {
    imports.unshift("import okhttp3.MediaType.Companion.toMediaType");
  }

  if (request.body !== null || needsEmptyBody) {
    imports.push("import okhttp3.RequestBody.Companion.toRequestBody");
  }

  const lines = [
    ...imports,
    "",
    "fun main() {",
    "    val client = OkHttpClient()",
  ];

  if (request.body !== null) {
    lines.push(
      `    val body = ${quoteKotlin(request.body)}.toRequestBody(${quoteKotlin(request.contentType)}.toMediaType())`,
    );
  } else if (needsEmptyBody) {
    // OkHttp requires a body object for these methods, even when empty.
    lines.push('    val body = "".toRequestBody()');
  }

  lines.push(
    "    val request = Request.Builder()",
    `        .url(${quoteKotlin(request.url)})`,
    `        .method(${quoteKotlin(request.method)}, ${request.body !== null || needsEmptyBody ? "body" : "null"})`,
    ...withoutContentType(request.headers).map(
      ([name, value]) =>
        `        .header(${quoteKotlin(name)}, ${quoteKotlin(value)})`,
    ),
    "        .build()",
    "",
    "    client.newCall(request).execute().use { response ->",
    "        println(response.code)",
    "        println(response.body?.string())",
    "    }",
    "}",
  );

  return lines.join("\n");
}

function createPowerShellSnippet(request: SnippetRequest) {
  // PowerShell rejects duplicate hashtable keys, including casing variants.
  const headersByName = new Map<string, [string, string]>();
  for (const header of withoutContentType(request.headers)) {
    headersByName.set(header[0].toLowerCase(), header);
  }
  const cookie = headersByName.get("cookie")?.[1];
  headersByName.delete("cookie");
  const headers = [...headersByName.values()];
  const lines: string[] = [];
  const args = [
    `-Uri ${quotePowerShell(request.url)}`,
    `-Method ${quotePowerShell(request.method)}`,
  ];

  if (headers.length > 0) {
    lines.push(
      "$headers = @{",
      ...headers.map(
        ([name, value]) =>
          `    ${quotePowerShell(name)} = ${quotePowerShell(value)}`,
      ),
      "}",
    );
    args.push("-Headers $headers");
  }

  if (cookie) {
    // Windows PowerShell replaces a Cookie header with its session's cookies,
    // so the request would silently go out without it. SetCookies separates
    // cookies with commas, which a cookie value may not contain unencoded.
    lines.push(
      "$session = New-Object Microsoft.PowerShell.Commands.WebRequestSession",
      `$session.Cookies.SetCookies(${quotePowerShell(request.url)}, ${quotePowerShell(cookie.replace(/,/g, "%2C").split(/;\s*/).join(","))})`,
    );
    args.push("-WebSession $session");
  }

  if (request.body !== null) {
    lines.push(`$body = ${quotePowerShell(request.body)}`);
    // Windows PowerShell 5.1 encodes a string -Body as ISO-8859-1 unless the
    // content type names a charset, turning e.g. Cyrillic into "?". UTF-8
    // bytes are sent unchanged by every PowerShell version.
    const sendUtf8Bytes =
      /[^\x00-\x7f]/.test(request.body) &&
      !/;\s*charset\s*=/i.test(request.contentType);
    args.push(
      `-ContentType ${quotePowerShell(request.contentType)}`,
      sendUtf8Bytes
        ? "-Body ([System.Text.Encoding]::UTF8.GetBytes($body))"
        : "-Body $body",
    );
  }

  if (lines.length > 0) {
    lines.push("");
  }

  lines.push(
    `$response = Invoke-WebRequest ${args.join(" ")} -UseBasicParsing`,
    "$response.StatusCode",
    "$response.Content",
  );

  return lines.join("\n");
}

function createHttpieSnippet(request: SnippetRequest) {
  const parts = ["http"];

  if (request.body !== null) {
    parts.push(`--raw ${quoteShell(request.body)}`);
  }

  const methodArgument = /^[A-Za-z0-9_-]+$/.test(request.method)
    ? request.method
    : quoteShell(request.method);
  parts.push(methodArgument, quoteShell(request.url));

  for (const [name, value] of request.headers) {
    // HTTPie removes a header written as `Name:`; `Name;` sends it empty.
    // `Name:@path` reads the value from a local file, so a value that starts
    // with "@" (e.g. a handle like "@mike") would silently send that file's
    // contents instead; `\@` makes HTTPie treat the "@" literally.
    const literalValue = value.startsWith("@") ? `\\${value}` : value;
    parts.push(quoteShell(value ? `${name}:${literalValue}` : `${name};`));
  }

  return parts.join(" \\\n  ");
}

const SNIPPET_GENERATORS: Record<
  SnippetLanguage,
  (request: SnippetRequest) => string
> = {
  csharp: createCSharpSnippet,
  go: createGoSnippet,
  httpie: createHttpieSnippet,
  java: createJavaSnippet,
  "javascript-axios": createAxiosSnippet,
  kotlin: createKotlinSnippet,
  php: createPhpSnippet,
  powershell: createPowerShellSnippet,
  python: createPythonSnippet,
  ruby: createRubySnippet,
  rust: createRustSnippet,
  swift: createSwiftSnippet,
};

export function createRequestCode(
  format: RequestCodeFormat,
  input: RequestCodeInput,
) {
  if (format === "curl" || format === "fetch" || format === "http") {
    const create =
      format === "curl"
        ? createCurlPreview
        : format === "fetch"
          ? createFetchPreview
          : createHttpPreview;

    return create(
      input.method,
      input.path,
      hasSendableRequestBody(input.method, input.requestBody),
      input.serverUrl,
      input.parameters,
      input.requestBody,
      input.contentType,
    );
  }

  return SNIPPET_GENERATORS[format](createSnippetRequest(input));
}
