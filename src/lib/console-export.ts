import type { ConsoleConfig } from "./console-app";
import { CONSOLE_RUNTIME_SOURCE } from "./console-runtime-source";

export const CONSOLE_HTML_FILE = "admin-console.html";
export const CONSOLE_SERVER_FILE = "admin-console.mjs";

const escapeHtml = (value: string) =>
  value.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

const STYLE = `
body { font: 14px/1.5 system-ui, sans-serif; margin: 0; padding: 1rem; color: #221d45; background: #faf9ff; }
.layout { display: flex; gap: 1.5rem; align-items: flex-start; }
nav { display: flex; flex-direction: column; gap: .4rem; min-width: 12rem; }
main { flex: 1; min-width: 0; }
button { font: inherit; padding: .35rem .8rem; margin: .2rem .4rem .2rem 0; border: 1px solid #cfc8f0; border-radius: .5rem; background: #fff; cursor: pointer; }
label { display: block; margin: .4rem 0; font-weight: 600; }
input, select, textarea { display: block; font: inherit; width: 100%; max-width: 32rem; padding: .3rem; border: 1px solid #cfc8f0; border-radius: .4rem; box-sizing: border-box; }
table { border-collapse: collapse; background: #fff; max-width: 100%; display: block; overflow: auto; }
th, td { border: 1px solid #e4e0f5; padding: .3rem .6rem; text-align: left; vertical-align: top; }
pre { background: #fff; border: 1px solid #e4e0f5; border-radius: .5rem; padding: .8rem; overflow: auto; max-height: 24rem; }
[role=status] { min-height: 1.5rem; font-weight: 600; }
`;

/** The whole console as one file, with no external resources. */
export function createConsoleHtml(config: ConsoleConfig) {
  // "<" is escaped so the data cannot close its script element.
  const data = JSON.stringify(config).replace(/</g, "\\u003c");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src http: https: 'self'; base-uri 'none'; form-action 'none'">
<title>${escapeHtml(config.title)} — admin console</title>
<style>${STYLE}</style>
</head>
<body>
<div id="app"></div>
<script type="application/json" id="config">${data}</script>
<script type="module">
${CONSOLE_RUNTIME_SOURCE.replace(/<\/script/gi, "<\\/script")}
mountConsole(
  document.getElementById("app"),
  JSON.parse(document.getElementById("config").textContent),
  { fetch: (url, init) => fetch(url, init), confirm: (text) => confirm(text) },
);
</script>
</body>
</html>
`;
}

const SERVER_MAIN = `
const env = process.env;
const upstream = new URL(env.CONSOLE_UPSTREAM || UPSTREAM);
const prefix = upstream.pathname.replace(/\\/+$/, "");
const DROP = ["connection", "keep-alive", "proxy-authorization", "proxy-connection", "te", "trailer", "transfer-encoding", "upgrade", "expect", "host", "origin", "referer", "cookie", "set-cookie"];
const forwardable = (headers) => Object.fromEntries(Object.entries(headers).filter(([name]) => !DROP.includes(name) && !name.startsWith("sec-")));

const server = http.createServer((request, response) => {
  const refuse = (status, text) => {
    response.writeHead(status, { "content-type": "text/plain", connection: "close" });
    response.end(text);
  };
  const port = server.address().port;
  const hosts = ["127.0.0.1:" + port, "localhost:" + port];
  const host = request.headers.host;
  const origin = request.headers.origin;
  // Stops other sites from using this proxy, including by DNS rebinding.
  if (!hosts.includes(host) || (origin && origin !== "http://" + host) || request.headers["sec-fetch-site"] === "cross-site")
    return refuse(403, "Forbidden");
  if (request.url === "/" && request.method === "GET") {
    response.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-frame-options": "DENY" });
    return response.end(PAGE);
  }
  const path = request.url.split("?")[0];
  if (!path.startsWith("/api/") || path.includes("\\\\") || path.split("/").some((part) => /^(\\.|%2e){1,2}$/i.test(part)))
    return refuse(404, "Not found");
  const headers = forwardable(request.headers);
  headers.host = upstream.host;
  const client = upstream.protocol === "https:" ? https : http;
  const outgoing = client.request(
    { protocol: upstream.protocol, hostname: upstream.hostname.replace(/^\\[|\\]$/g, ""), port: upstream.port || undefined, method: request.method, path: prefix + request.url.slice(4), headers },
    (incoming) => {
      response.writeHead(incoming.statusCode, forwardable(incoming.headers));
      incoming.pipe(response);
    },
  );
  outgoing.setTimeout(30000, () => outgoing.destroy(new Error("timeout")));
  outgoing.on("error", () => (response.headersSent || response.destroyed ? response.destroy() : refuse(502, "The API did not answer.")));
  // A client that leaves must not keep a stream open at the API.
  response.on("close", () => {
    if (!response.writableFinished) outgoing.destroy();
  });
  request.pipe(outgoing);
});
server.listen(Number(env.CONSOLE_PORT ?? 8788), "127.0.0.1", () => {
  console.log("Admin console: http://127.0.0.1:" + server.address().port + "/ -> " + upstream.origin + prefix);
});
`;

/** Serves the console on localhost and forwards /api to the real API. */
export function createConsoleServer(config: ConsoleConfig, upstream: string) {
  const page = createConsoleHtml({ ...config, baseUrl: "/api" });
  return [
    "#!/usr/bin/env node",
    "// Admin console generated by RSSwag. Requires Node 20 or newer.",
    "// CONSOLE_UPSTREAM overrides the API, CONSOLE_PORT the port (8788).",
    'import http from "node:http";',
    'import https from "node:https";',
    `const PAGE = ${JSON.stringify(page)};`,
    `const UPSTREAM = ${JSON.stringify(upstream)};`,
    SERVER_MAIN,
  ].join("\n");
}
