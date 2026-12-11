import { DEFAULT_SERVER_URL } from "@/lib/openapi";
import { lookup } from "node:dns/promises";
import {
  buildCookieHeaderValue,
  buildRequestUrl,
  hasSendableRequestBody,
  hasUnresolvedPathParameters,
  resolvePathParameters,
} from "@/lib/request-url";
import {
  isPrivateOrLocalHostname,
  isPublicHttpServerUrl,
} from "@/lib/server-url";
import { isBinaryContentType } from "@/lib/binary-response";
import { getByteSize } from "@/lib/text-encoding";

const DEFAULT_SERVER_HOSTNAME = new URL(DEFAULT_SERVER_URL).hostname;
const DEFAULT_REQUEST_TIMEOUT_MS = 10_000;
const MIN_REQUEST_TIMEOUT_MS = 1_000;
const MAX_REQUEST_TIMEOUT_MS = 30_000;

type RequestParameterLocation = "path" | "query" | "header" | "cookie";

type RequestParameter = {
  location: RequestParameterLocation;
  name: string;
  value: string;
};

type TryItOutPayload = {
  requireLive?: boolean;
  contentType?: string;
  method?: string;
  path?: string;
  requestParameters?: RequestParameter[];
  requestBody?: string;
  requestValues?: {
    label: string;
    value: string;
  }[];
  responseBody?: string;
  serverUrl?: string;
  status?: string;
  timeoutMs?: unknown;
};

type TryItOutResult = {
  body: string;
  /** The raw bytes, for content types that are not text, so the client can
   * save an image or PDF intact; `body` stays the decoded text. */
  bodyBase64?: string;
  durationMs: number;
  errorDetails: string | null;
  executedAt: string;
  headers: Record<string, string>;
  requestSize: number;
  responseSize: number;
  status: string;
  url: string;
};

function readString(value: unknown, fallback = "") {
  return typeof value === "string" ? value : fallback;
}

function readRequestTimeoutMs(value: unknown) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return DEFAULT_REQUEST_TIMEOUT_MS;
  }

  return Math.min(
    MAX_REQUEST_TIMEOUT_MS,
    Math.max(MIN_REQUEST_TIMEOUT_MS, Math.round(value)),
  );
}

function isRequestParameterLocation(
  value: unknown,
): value is RequestParameterLocation {
  return (
    value === "path" ||
    value === "query" ||
    value === "header" ||
    value === "cookie"
  );
}

function readRequestValues(value: unknown) {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item) => {
      if (typeof item !== "object" || item === null) {
        return null;
      }

      const record = item as Record<string, unknown>;

      return {
        label: readString(record.label),
        value: readString(record.value),
      };
    })
    .filter((item): item is { label: string; value: string } => Boolean(item));
}

function readRequestParameters(value: unknown) {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item) => {
      if (typeof item !== "object" || item === null) {
        return null;
      }

      const record = item as Record<string, unknown>;

      if (!isRequestParameterLocation(record.location)) {
        return null;
      }

      const name = readString(record.name);
      const parameterValue = readString(record.value);

      if (!name || !parameterValue) {
        return null;
      }

      return {
        location: record.location,
        name,
        value: parameterValue,
      };
    })
    .filter((item): item is RequestParameter => Boolean(item));
}

function buildTargetUrl(
  serverUrl: string,
  path: string,
  requestParameters: RequestParameter[],
) {
  const normalizedPath = resolvePathParameters(path, requestParameters);

  if (hasUnresolvedPathParameters(normalizedPath)) {
    throw new Error("Missing path parameter value.");
  }

  return buildRequestUrl(serverUrl, path, requestParameters);
}

function buildRequestHeaders(
  requestParameters: RequestParameter[],
  hasRequestBody: boolean,
  contentType: string,
) {
  const headers = new Headers();

  if (hasRequestBody) {
    headers.set("Content-Type", contentType);
  }

  requestParameters
    .filter((parameter) => parameter.location === "header")
    .forEach((parameter) => {
      headers.set(parameter.name, parameter.value);
    });

  const cookieHeader = buildCookieHeaderValue(requestParameters);

  if (cookieHeader) {
    headers.set("Cookie", cookieHeader);
  }

  return headers;
}

function collectResponseHeaders(headers: Headers) {
  const responseHeaders: Record<string, string> = {};

  headers.forEach((value, key) => {
    responseHeaders[key] = value;
  });

  // A response may set several cookies; as one map entry the last would
  // replace the others. Cookie dates contain commas, so join with line
  // breaks, which a header value cannot contain.
  const cookies = headers.getSetCookie();
  if (cookies.length > 0) {
    responseHeaders["set-cookie"] = cookies.join("\n");
  }

  return responseHeaders;
}

function createFallbackResult({
  method,
  path,
  requestBody,
  requestParameters,
  requestValues,
  responseBody,
  serverUrl,
  status,
}: {
  method: string;
  path: string;
  requestBody: string;
  requestParameters: RequestParameter[];
  requestValues: { label: string; value: string }[];
  responseBody: string;
  serverUrl: string;
  status: string;
}): TryItOutResult {
  const requestSnapshot = JSON.stringify({
    body: requestBody,
    method,
    path,
    values: requestValues,
  });
  const requestSize = getByteSize(requestSnapshot);

  return {
    body: responseBody,
    durationMs: 35 + Math.round(requestSize / 20),
    errorDetails: null,
    executedAt: new Date().toISOString(),
    headers: {
      "content-type": "application/json",
    },
    requestSize,
    responseSize: getByteSize(responseBody),
    status,
    url: buildRequestUrl(serverUrl, path, requestParameters),
  };
}

const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);
const MAX_REDIRECTS = 5;
// Headers Fetch drops when a redirect turns the request into a GET, and the
// credentials Node's fetch drops when a redirect changes origin.
const REQUEST_BODY_HEADERS = [
  "content-encoding",
  "content-language",
  "content-location",
  "content-type",
];
const CROSS_ORIGIN_CREDENTIAL_HEADERS = [
  "authorization",
  "cookie",
  "proxy-authorization",
];
const PRIVATE_TARGET_ERROR =
  "The request target resolves to a private or local network address.";

/** A public hostname can still resolve to a private address, so every hop
 * is checked against its DNS answers before the server connects to it. */
async function assertPublicTarget(url: string) {
  if (!isPublicHttpServerUrl(url)) throw new Error(PRIVATE_TARGET_ERROR);
  const hostname = new URL(url).hostname.replace(/^\[|\]$/g, "");
  const addresses = await lookup(hostname, { all: true, verbatim: true });
  if (
    addresses.length === 0 ||
    addresses.some(({ address }) => isPrivateOrLocalHostname(address))
  )
    throw new Error(PRIVATE_TARGET_ERROR);
}

async function executeServerRequest({
  contentType,
  method,
  path,
  requestBody,
  requestParameters,
  serverUrl,
  timeoutMs,
  strictSignal,
}: {
  contentType: string;
  method: string;
  path: string;
  requestBody: string;
  requestParameters: RequestParameter[];
  serverUrl: string;
  timeoutMs: number;
  strictSignal?: AbortSignal;
}): Promise<TryItOutResult> {
  const normalizedMethod = method.toUpperCase();
  const hasRequestBody = hasSendableRequestBody(method, requestBody);
  const targetUrl = buildTargetUrl(serverUrl, path, requestParameters);
  const startedAt = Date.now();
  const signal = strictSignal ?? AbortSignal.timeout(timeoutMs);
  const headers = buildRequestHeaders(
    requestParameters,
    hasRequestBody,
    contentType,
  );
  let url = targetUrl;
  // fetch refuses URLs with a user name and password, so send them the way
  // curl does with the same URL: as HTTP Basic authentication. An explicit
  // Authorization header wins. Live scenario targets reject such URLs.
  const target = new URL(targetUrl);
  if (!strictSignal && (target.username || target.password)) {
    if (!headers.has("authorization")) {
      const credentials = `${decodeURIComponent(target.username)}:${decodeURIComponent(target.password)}`;
      headers.set(
        "Authorization",
        `Basic ${Buffer.from(credentials, "utf8").toString("base64")}`,
      );
    }
    target.username = "";
    target.password = "";
    url = target.href;
  }
  const reportedUrl = url;
  let currentMethod = normalizedMethod;
  let currentBody = hasRequestBody ? requestBody : undefined;
  let response!: Response;
  // Redirects are followed by hand so each hop is re-checked: an automatic
  // follow could be sent from a public host to e.g. a metadata address.
  // Live scenario requests keep their existing behaviour of not following.
  for (let redirects = 0; ; redirects++) {
    if (!strictSignal) await assertPublicTarget(url);
    response = await fetch(url, {
      body: currentBody,
      cache: "no-store",
      headers,
      method: currentMethod,
      signal,
      redirect: "manual",
    });
    const location = response.headers.get("location");
    if (strictSignal || !REDIRECT_STATUSES.has(response.status) || !location)
      break;
    if (redirects === MAX_REDIRECTS) throw new Error("Too many redirects.");
    void response.body?.cancel().catch(() => {});
    const next = new URL(location, url);
    if (next.protocol !== "http:" && next.protocol !== "https:")
      throw new Error("The redirect target is not an HTTP URL.");
    // Fetch's redirect rules: 301/302 after POST and 303 become GET.
    if (
      ((response.status === 301 || response.status === 302) &&
        currentMethod === "POST") ||
      (response.status === 303 &&
        currentMethod !== "GET" &&
        currentMethod !== "HEAD")
    ) {
      currentMethod = "GET";
      currentBody = undefined;
      for (const name of REQUEST_BODY_HEADERS) headers.delete(name);
    }
    if (next.origin !== new URL(url).origin)
      for (const name of CROSS_ORIGIN_CREDENTIAL_HEADERS) headers.delete(name);
    url = next.href;
  }
  let bodyBase64: string | undefined;
  let bodySize: number | undefined;
  let body: string;
  if (strictSignal) {
    body = await readScenarioResponse(response);
  } else {
    const bytes = await response.arrayBuffer();
    body = responseDecoder(response).decode(bytes);
    // An empty body (HEAD, 204, 304) has nothing to save, whatever its type.
    if (
      bytes.byteLength > 0 &&
      isBinaryContentType(response.headers.get("content-type"))
    ) {
      bodyBase64 = Buffer.from(bytes).toString("base64");
      bodySize = bytes.byteLength;
    }
  }
  const requestSnapshot = JSON.stringify({
    body: hasRequestBody ? requestBody : "",
    method: normalizedMethod,
    targetUrl,
  });

  return {
    body,
    ...(bodyBase64 === undefined ? {} : { bodyBase64 }),
    durationMs: Math.max(1, Date.now() - startedAt),
    errorDetails: response.ok
      ? null
      : `${response.status} ${response.statusText}`.trim(),
    executedAt: new Date().toISOString(),
    headers: collectResponseHeaders(response.headers),
    requestSize: getByteSize(requestSnapshot),
    // Decoding binary turns stray bytes into 3-byte U+FFFD characters, so
    // the decoded text's size would overstate it.
    responseSize: bodySize ?? getByteSize(body),
    status: String(response.status),
    url: reportedUrl,
  };
}

/** Decodes with the charset the response declares, such as windows-1251;
 * response.text() always assumes UTF-8. Unknown charsets fall back to it. */
function responseDecoder(response: Response) {
  const charset = /;\s*charset\s*=\s*"?([^";\s]+)/i.exec(
    response.headers.get("content-type") ?? "",
  )?.[1];
  try {
    return new TextDecoder(charset ?? "utf-8");
  } catch {
    return new TextDecoder();
  }
}

async function readScenarioResponse(response: Response) {
  const reader = response.body?.getReader();
  if (!reader) return "";
  const decoder = responseDecoder(response);
  let size = 0;
  let text = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 1024 * 1024) {
        await reader.cancel();
        throw new Error("response-limit");
      }
      text += decoder.decode(value, { stream: true });
    }
    return text + decoder.decode();
  } finally {
    reader.releaseLock();
  }
}

async function validateScenarioTarget(serverUrl: string) {
  if (!isPublicHttpServerUrl(serverUrl)) return false;
  const url = new URL(serverUrl);
  if (
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    isPrivateOrLocalHostname(url.hostname.replace(/\.$/, ""))
  )
    return false;
  const hostname = url.hostname.replace(/^\[|\]$/g, "");
  const addresses = await lookup(hostname, { all: true, verbatim: true });
  return (
    addresses.length > 0 &&
    addresses.every(({ address }) => !isPrivateOrLocalHostname(address))
  );
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Unable to execute request.";
}

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as TryItOutPayload;
    const contentType = readString(payload.contentType, "application/json");
    const method = readString(payload.method, "GET");
    const path = readString(payload.path, "/");
    const requestBody = readString(payload.requestBody);
    const requestParameters = readRequestParameters(payload.requestParameters);
    const requestValues = readRequestValues(payload.requestValues);
    const responseBody = readString(payload.responseBody, "{}");
    const serverUrl = readString(payload.serverUrl);
    const status = readString(payload.status, "200");
    const timeoutMs = readRequestTimeoutMs(payload.timeoutMs);
    if (payload.requireLive === true) {
      if (
        getByteSize(JSON.stringify(payload)) > 2 * 1024 * 1024 ||
        !/^(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)$/.test(method) ||
        !path.startsWith("/") ||
        /[?#\\]/.test(path) ||
        requestParameters.some(
          (parameter) =>
            parameter.location === "header" &&
            /^(host|connection|content-length|transfer-encoding|upgrade)$/i.test(
              parameter.name,
            ),
        )
      ) {
        return Response.json(
          { error: "Invalid live request." },
          { status: 400 },
        );
      }
      const signal = AbortSignal.any([
        request.signal,
        AbortSignal.timeout(timeoutMs),
      ]);
      try {
        if (!(await validateScenarioTarget(serverUrl)))
          return Response.json(
            { error: "Invalid live target." },
            { status: 400 },
          );
        const result = await executeServerRequest({
          contentType,
          method,
          path,
          requestBody,
          requestParameters,
          serverUrl,
          timeoutMs,
          strictSignal: signal,
        });
        return Response.json(result);
      } catch (error) {
        const errorCode =
          error instanceof Error && error.message === "response-limit"
            ? "response-limit"
            : signal.aborted
              ? "timeout"
              : "network";
        return Response.json({
          body: "",
          status: "0",
          durationMs: 0,
          headers: {},
          errorCode,
        });
      }
    }
    const fallbackResult = createFallbackResult({
      method,
      path,
      requestBody,
      requestParameters,
      requestValues,
      responseBody,
      serverUrl,
      status,
    });

    if (
      isPublicHttpServerUrl(serverUrl) &&
      new URL(serverUrl).hostname !== DEFAULT_SERVER_HOSTNAME
    ) {
      try {
        const serverResult = await executeServerRequest({
          contentType,
          method,
          path,
          requestBody,
          requestParameters,
          serverUrl,
          timeoutMs,
        });

        return Response.json(serverResult);
      } catch (error) {
        const errorDetails = getErrorMessage(error);

        return Response.json({
          ...fallbackResult,
          body: JSON.stringify({ error: errorDetails }, null, 2),
          errorDetails,
          responseSize: getByteSize(errorDetails),
          status: "0",
        });
      }
    }

    return Response.json(fallbackResult);
  } catch {
    return Response.json(
      {
        error: "Invalid request payload.",
      },
      {
        status: 400,
      },
    );
  }
}
