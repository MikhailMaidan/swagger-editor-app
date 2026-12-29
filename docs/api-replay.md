# API replay studio

Use **Testing → API replay studio** to reproduce a sequence of JSON responses without calling an API. The studio works in memory and leaves the schema editor and REST client untouched. Save your recording and any request script before reloading.

## Try a retry sequence

1. Choose **Load order polling demo**. The playground starts with `GET /orders/42`.
2. Click **Play request** three times. The first response is HTTP 503, followed by two HTTP 200 responses with states `processing` and `ready`.
3. Review a call in **Replay history** and open **Why this response?** to see which rules matched. Select a rule to edit it. **Undo last call** frees its response for another attempt.
4. Choose **Test every enabled step**. This starts a fresh session, supplies `42` for path variables and checks each step number and status. Overlapping rules can cause this check to fail. Inspect the selected rule and adjust its position or criteria.
5. Under **Replay a test script**, choose **Record session as script** and **Save request script**. Download the Node CI runner and run `node replay-ci.mjs requests.json --all`. The five demo steps should pass.

Recording edits reset playback. Undo and redo retain up to eight edits. You can run the same script against an edited recording. **Clear studio** removes all studio state including the undo history.

## Import or create a recording

- **New recording** starts with an editable `GET /items` response. Add, duplicate, move or disable steps to build different scenarios.
- **Import editor responses** reads the current definition. It uses the existing schema mock generator for examples, representative status codes and generated JSON values. Review the order of alternative statuses before running the recording.
- **HAR · exact paths** imports JSON or empty responses in file order. For captures with multiple origins, enter an origin such as `https://api.example.test`. A prefix such as `/api` selects requests under that path and removes the prefix. Unsupported entries, invalid JSON and missing nonempty payloads are skipped. UTF-8 base64 content is supported.
- **HAR · editor path templates** also matches each request against the current definition. A capture of `/api/orders/123` can become `/orders/{id}`. Unmatched and ambiguous routes are skipped. Template matching can group several different IDs into one sequence.
- **Saved recording** restores a `recording.json` file in the versioned `rsswag-cassette-v1` format. The recording contains the rules and playback settings. Save scripts separately.

Imports discard request bodies, queries, origins, cookies and headers. Add query or JSON checks manually if needed. HAR and editor imports mask common credential fields in response JSON and optionally mask common personal fields, enabled by default. **Review recordings, scripts and exported modules before sharing.** Paths and response data can still contain private values. Saved recordings and manual entries preserve the values you supply.

## Matching

**Strict order** accepts only the next enabled step. A request matching a later step produces `order`. Other unexpected requests produce `miss`. Both leave the next response available. Once all enabled steps have played, calls produce `exhausted`.

**Match by request** ranks matching steps by the number of literal path segments, then the number of exact query and body checks. Ties play in list order. After the strongest matches are used, playback returns `exhausted` or repeats the last one if enabled. This prevents a broader rule from silently taking over.

- Use an uppercase HTTP method and a path or absolute HTTP(S) URL. Matching ignores the origin. Use unique whole-segment parameters like `/teams/{team}/orders/{id}`. A trailing slash matters.
- Query checks compare decoded keys and values, including repetitions, in any order. Enter the query without the leading `?`. An enabled empty query check requires no parameters.
- JSON checks ignore object key order and preserve array order. JSON `null` is a value distinct from an absent body. GET and HEAD requests cannot carry bodies.
- A blank response sends no body. HEAD and statuses 204, 205 and 304 require a blank response. Enable path substitution to replace a whole JSON string value like `"{{path.id}}"` with the decoded parameter as a string. Other text and property names remain unchanged.
- The studio and CI runner report configured delays without waiting. The exported client can simulate them.

## Scripts and CI

Scripts are nonempty JSON arrays. This example uses the polling demo and runs without `--all` because it exercises only three steps.

```json
[
  { "method": "GET", "url": "/orders/42", "expect": 503, "step": 1 },
  { "method": "GET", "url": "/orders/42", "expect": 200 },
  {
    "method": "GET",
    "url": "/orders/42",
    "expectBody": { "id": "42", "state": "ready" }
  },
  { "method": "GET", "url": "/orders/42", "expect": "exhausted" }
]
```

Supply optional `body` and `expectBody` as JSON values. Use `expect` for a numeric HTTP status or the literal outcome `miss`, `order` or `exhausted`. Without `expect`, any matched response passes the status check, including a 4xx or 5xx. `step` checks the one-based position in the full list. A matched response is consumed even if an assertion fails. Unknown script fields are rejected to catch typos.

Recording a session sets expectations from observed statuses, outcomes and step numbers. Review them before accepting the script, especially any expected misses. Add `expectBody` manually for payload assertions.

Run the downloaded runner with Node 20 or newer.

```sh
node replay-ci.mjs requests.json
node replay-ci.mjs requests.json --all
```

Exit code 0 indicates success, 1 indicates failed checks or incomplete coverage with `--all`, and 2 indicates invalid input or usage. Full coverage requires at least one response and every enabled step. Standard output and the downloadable report include call outcomes, failed check names, statuses, delays, use counts and unused step numbers. They omit paths, queries and bodies.

## Use in application tests

Download **Fetch and Playwright module**. The file embeds your recording and needs no runtime packages. Each client has separate playback state. Pass its fetch function into the code under test.

```js
import { createClient, openCassette } from "./replay.mjs";

const api = createClient({ delays: true });
const first = await api.fetch("/orders/42");
console.log(first.status); // 503
const next = await api.fetch("/orders/42");
console.log(await next.json()); // { id: "42", state: "processing" }
console.log(api.report());

const player = openCassette();
const request = { method: "GET", url: "/orders/42" };
player.inspect(request); // Preview without consuming
player.play(request);
player.undo();
player.reset();
```

In a Playwright test, install a handler on the intended API origin before navigating the page.

```js
const api = createClient();
await page.route("https://api.example.test/**", api.route);
```

The client rejects unmatched Fetch calls and aborts unmatched intercepted routes. It never forwards requests. Other page traffic outside the route pattern is unaffected. Invalid input and aborts before reservation consume no step. An abort during a simulated delay leaves the reserved step consumed.

## Limits and maintenance

Recordings and scripts have separate 2 MiB limits. Use up to 100 steps, 200 calls per session, 64 KiB per JSON input body, 40 nesting levels, 32 substitutions per response and delays of 0–30,000 ms. Quote large numeric identifiers to preserve precision. HAR imports accept up to 5 MiB and 5,000 entries. Editor imports support up to 500 operations.

After changing `src/lib/cassette-engine.ts` or `src/lib/cassette-client.ts`, run `node scripts/build-cassette-runtime.mjs` to regenerate the embedded runtime. Use `node scripts/build-cassette-runtime.mjs --check` to verify it and `npx vitest run cassette` to exercise the studio and exported files.
