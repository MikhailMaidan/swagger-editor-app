# MCP Studio

Turns the OpenAPI or Swagger document in the editor into
[Model Context Protocol](https://modelcontextprotocol.io) tools and exports a
server that lets an AI assistant call the API.

## Using it

1. Open **MCP Studio** and choose **Analyze document**. Only read-only
   operations are selected at first.
2. Check the context estimate and the warnings for each tool.
3. Set the base URL, then dry-run a call: the panel validates the arguments and
   shows the request. Nothing is sent.
4. Download `mcp-server.mjs` and the client config. Put the server's absolute
   path into the config and fill in the credential variables.

## The exported server

- Node 20 or newer, no dependencies, stdio transport.
- `MCP_BASE_URL` overrides the base URL.
- Only GET, HEAD and OPTIONS tools are offered unless `MCP_ALLOW_WRITES=true`.
- Credentials come from `MCP_AUTH_<SCHEME>_TOKEN`, `_KEY`, or `_USERNAME` and
  `_PASSWORD`.
- Arguments are validated before a request is made. Redirects are returned to
  the model, not followed. Responses are cut at 100,000 characters.

## Limits

- At most 500 operations and 2 MiB of source.
- Request bodies: JSON and URL-encoded. No multipart or file uploads.
- External `$ref`s are left open; bundle the document first.
- Callbacks and webhooks are not tools.

## Development

The panel's dry run and the exported server share `src/lib/mcp-runtime.ts`.
After editing it, run `node scripts/build-mcp-runtime.mjs`.
