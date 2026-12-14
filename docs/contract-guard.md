# Contract Guard

A reverse proxy built from the OpenAPI or Swagger document in the editor. It
checks live traffic against the contract.

## Using it

1. Open **Contract Guard** and choose **Build policy from document**.
2. Import a HAR recording to see what the rules would flag. This runs in the
   tab; results name fields, never their values.
3. Set the upstream origin and download `contract-guard.mjs`.
4. Run it and send traffic to `http://127.0.0.1:8787` instead of the API.

Start in report mode. Move to `GUARD_MODE=enforce` once the reports are clean.

## Configuration

| Variable           | Default     | Meaning                                     |
| ------------------ | ----------- | ------------------------------------------- |
| `GUARD_UPSTREAM`   | from export | API to forward to                           |
| `GUARD_PORT`       | `8787`      | Listening port                              |
| `GUARD_HOST`       | `127.0.0.1` | Listening address                           |
| `GUARD_MODE`       | `report`    | `enforce` rejects requests with errors      |
| `GUARD_RESPONSES`  | `report`    | `block` replaces bad responses, `off` skips |
| `GUARD_BODY_LIMIT` | `1048576`   | Largest body inspected, in bytes            |
| `GUARD_TIMEOUT_MS` | `30000`     | Upstream timeout                            |

Violations are written to stdout, one JSON object per line.

## What is checked

Documented paths and methods, canonical form of the path, parameters by their
style, required credentials (presence only), content types, JSON and
URL-encoded bodies, response statuses and JSON response bodies.

## Limits

- It is not an authentication layer or a web application firewall. If the API
  honors method-override headers, the guard still checks the method on the wire.
- `pattern` rules from your document run on request data (up to 4,096
  characters); avoid patterns that backtrack heavily.
- Paths with encoded slashes or backslashes are treated as ambiguous.
- Bodies that are compressed or over the limit cannot be inspected: enforce
  mode rejects such requests; responses are passed through.
- Multipart and XML bodies are not checked, only their content type.
- Exploded `form` object parameters and external `$ref`s are not checked.
- WebSocket upgrades are not proxied.

## Development

`src/lib/guard-runtime.ts` is shared by the replay and the proxy. After editing
it, run `node scripts/build-guard-runtime.mjs`.
