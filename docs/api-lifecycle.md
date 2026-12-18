# API Lifecycle

Maps real traffic onto the document in the editor and helps retire operations.

## Using it

1. Open **API Lifecycle** and import an access log.
2. Read the operations: traffic, errors, latency, clients and trend, and
   whether each one is in use, quiet for a week, or without traffic.
3. Check the undocumented endpoints: routes that answer but are not described.
4. Choose **Plan sunset**, enter the dates, then apply the change to the
   editor or download the overlay, the notice and the client list.

## Log formats

- Nginx and Apache common or combined format, including Apache's virtual-host
  prefix. Extra fields after the user agent, such as
  `"$http_x_forwarded_for"`, are accepted. A number in the first extra field, or
  a decimal in the last one, is read as `$request_time` in seconds.
- JSON lines with `time`/`timestamp`, `method`, `path`/`uri` (or `request`),
  `status`, and optionally `request_time` or `duration_ms`, `client_id`,
  `user_agent`, `remote_addr`.

A client is identified by its client id, else its user agent, else its masked
address. Query strings are discarded.

## Headers

`Deprecation` follows RFC 9745 and `Sunset` follows RFC 8594. Configure your
server or gateway to send them; the app does not send them for you.

## Limits

- 20 MiB and 200,000 lines per analysis.
- "No traffic" means none in this log. Use at least a month that covers
  periodic jobs before removing anything.
