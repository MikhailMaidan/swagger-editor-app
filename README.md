# RSSwag

RSSwag is a responsive OpenAPI editor, viewer, and REST client built with
Next.js, React, TypeScript, and Tailwind CSS.

## Demo

[Open the deployed application](https://swagger-editor-app-two.vercel.app/)

## Features

- [API replay studio](docs/api-replay.md) for turning HAR captures and OpenAPI examples into editable offline responses, testing retries and polling, and exporting Fetch, Playwright and Node CI fixtures
- [API maintenance window planner](docs/api-maintenance.md) for ranking low-traffic windows from access logs, HAR captures or hourly counts, checking team availability and blackouts, comparing impact and exporting tentative calendar events
- [API response drift monitor](docs/api-response-drift.md) for comparing JSON, NDJSON and HAR batches, inspecting field distributions, and running baseline checks in CI
- [API capacity and autoscaling planner](docs/api-capacity-planner.md) for comparing fixed and adaptive replica pools, replaying synthetic or recorded traffic, inspecting queues and latency, estimating running costs, and finding the smallest pool that meets service goals
- [API conversion funnels](docs/api-conversion-funnels.md) for discovering paths in HAR and JSON event logs, comparing cohorts, measuring time between steps, and inspecting individual sessions behind drop-offs
- [API Pricing Studio](docs/api-pricing.md) for modeling usage-based plans, importing OpenAPI operations and HAR traffic, comparing monthly costs, and exporting itemized estimates
- [API routing and load-balancing studio](docs/api-routing-studio.md) with ordered method/path/header/query rules, path and header rewrites, weighted round-robin/least-active/sticky pools, shared backend capacity, manual health and passive ejection, deterministic traffic replay, interactive backend timelines, independent policy comparisons, recorded expectations, HAR/OpenAPI imports, portable projects/reports, and standalone router SDK/CI exports
- [Service reliability and failure-analysis studio](docs/service-reliability-studio.md) with shared failure domains, all/any/quorum dependency graphs, exhaustive finite-state availability, probability scenarios, conditional event importance, minimal cut sets and outage repairs, interactive architecture diagrams, recorded regressions, OpenAPI operation labels, portable projects/SVG/reports, and standalone SDK/CI exports
- [API response mutation-testing studio](docs/response-mutation-testing.md) with lossless JSON mutations, status/header/timing faults, baseline gates, survivor inspection, check-by-mutation diagnostics, detecting-assertion suggestions, pinned check-set reduction, reasoned waivers, regression budgets, OpenAPI/example imports, portable projects, value-free response reports, and shared-engine offline SDK/CI exports
- [Combinatorial test-design studio](docs/combinatorial-test-design.md) with typed input choices, optional omission, Boolean constraints, exhaustive feasibility analysis, deterministic pairwise/three-way covering arrays, pinned tests, incremental suite repair, interactive coverage inspection, OpenAPI parameter imports, portable projects, JSON/CSV/NDJSON suites, and dependency-free CI coverage verifiers
- [Decision-table automation studio](docs/decision-automation-studio.md) with typed input catalogs, reusable decision dependencies, unique/first/all/sum hit policies, rule-by-rule explanations, finite gap/overlap/shadowing analysis, weighted counterfactual searches, recorded regression cases, JSON/NDJSON context imports, portable projects/reports, and standalone SDK/HTTP-handler/OpenAPI/Node regression exports
- [API concurrency and consistency studio](docs/consistency-studio.md) with atomic register/counter/FIFO models, linearizability and sequential-consistency checks, pending-operation handling, interactive timelines and witness playback, earliest failing event prefixes, explicit HAR/NDJSON history imports, bounded cancellable search, regression expectations, portable projects/reports, and standalone checker SDK/Node regression exports
- [API data query and federation studio](docs/data-query-studio.md) with JSON/NDJSON/CSV/HAR table imports, indexed typed joins, reusable query dependencies, filters and computed columns, grouping and aggregation, array expansion, stable sort/deduplication/pagination, source-row lineage, execution plans, dataset comparisons, recorded regression cases, and standalone query SDK/Node test-runner exports
- API saga and compensation studio with dependency graphs, bounded parallel steps, typed input/output bindings, deterministic retry/deadline schedules, in-flight draining, reverse-completion compensation, uncertain-outcome reconciliation, manual compensation recovery, recorded regression cases, policy comparisons, portable projects/reports, and standalone simulator/Node regression exports
- Event-sourced API and projection studio with atomic append batches, optimistic stream revisions, legacy-event upcasters, declarative read models, independent checkpoints, visible projection failures/skips/rebuilds, historical-prefix previews and forks, replayable event logs, regression scenarios, portable projects/reports, and standalone runtime/Fetch/OpenAPI exports
- Feature-flag and progressive-rollout studio with typed configuration variants, audience segments, ordered targeting rules, prerequisite graphs, activation windows, stable SHA-256 percentage/variant bucketing, recorded decision expectations, candidate comparisons, interactive cohort planning, context NDJSON imports, portable reports/projects, and a standalone evaluator SDK
- Background-job queue and worker studio with delayed jobs, FIFO/priority scheduling, serial groups, worker leases and heartbeats, exact virtual-clock expiry, retry backoff, dead-letter recovery, interactive lifecycle timelines, recorded regression scenarios, NDJSON traffic imports, portable reports, and standalone queue/Fetch/OpenAPI exports
- API SLO and error-budget studio with availability/latency objectives, weighted rolling budgets, coverage confidence, paired burn-rate alerts, interactive replay, sampled incidents, HAR/NDJSON traffic imports, regression comparisons, portable projects/reports, a standalone monitor toolkit, and Prometheus alert exports
- JSON and YAML OpenAPI editing, large-file import confirmation, import feedback, validation, and conversion
- API design studio with form-based operation/parameter/payload/model/auth authoring, schema templates, independent OpenAPI 3.0–3.2 drafts, field-preserving updates, local undo/redo, JSON/YAML exports, portable projects, reference/change review, and guarded editor Apply/Undo
- Remote OpenAPI import from public URLs with redirect, timeout, and size safeguards
- Multi-file OpenAPI workbench with folder imports, local file editing, cross-file reference resolution, source diagnostics, circular-reference preservation, JSON/YAML bundles, restorable projects, and reversible editor application
- API gateway composer that combines independent services with route prefixes, component and operation namespaces, inherited security, rewritten local references and links, route-conflict diagnostics, reusable projects, routing inventories, and reversible OpenAPI export/application
- Traffic-to-OpenAPI studio that discovers an API from HAR captures, groups routes, infers request and response schemas, supports editable path templates and operation selection, and exports or reversibly applies an OpenAPI 3.1 draft
- API transformation workbench with reusable JSON Patch recipes, ordered step editing, source pointer browsing, guarded atomic previews, JSON/YAML variant exports, and reversible editor application
- OpenAPI three-way merge studio with Base/Ours/Theirs JSON/YAML versions, independent-change merging, explicit value/deletion/order conflicts, identity-based parameter/tag/server arrays, custom JSON resolutions, contract/reference review, restorable projects, decision reports, and guarded Apply/Undo
- API documentation localization studio with multiple language catalogs, documentation-only editing, reviewed/draft/outdated tracking, retained orphaned translations, JSON/CSV exchange, strict or source-fallback publication, localized OpenAPI and offline HTML exports, portable projects, progress reports, and guarded Apply/Undo
- Live API quality audit with coverage scoring, severity filters, endpoint navigation, JSON export, and localized Markdown sharing
- Persistent API comparison baselines with semantic breaking-change review and JSON reports
- Named local schema checkpoints with validity metadata, restore, download, and delete actions
- OpenAPI 3 and Swagger 2 data-model explorer with dependency analysis, operation usage, generated examples, and TypeScript exports
- Reusable-component registry for OpenAPI 3.0-3.2 and Swagger 2 with transitive reachability, local and external reference diagnostics, cycle detection, dependency search, Mermaid graphs, and JSON reports
- OpenAPI 3 workflow explorer with response-link resolution, runtime-expression handoffs, broken-target and cycle detection, endpoint navigation, Mermaid diagrams, and JSON reports
- Callback and webhook contract explorer with reusable-reference resolution, payload examples, receiver responses, source navigation, diagnostics, Markdown sharing, and JSON reports
- AsyncAPI event studio with independent JSON/YAML contracts, 2.x/3.x channel and message exploration, example-driven 3.1 authoring, JSON message checks, correlation tracing, parameterized addresses, local rehearsal/replay journals, portable projects, and contract/inventory/report exports
- GraphQL contract studio with SDL/introspection imports, type/dependency exploration, typed query/mutation/subscription generation, document and variable validation, bounded offline fixture execution, saved operation libraries, portable projects, request/response/report exports, and OpenAPI 3.1 HTTP contracts for existing REST tools
- Protocol Buffers and gRPC studio with local multi-file proto2/proto3 projects, dependency/type/field exploration, precise JSON validation, base64/hex binary encoding and decoding, uncompressed gRPC frame inspection, all four RPC streaming modes, reusable offline exchange rehearsals, portable projects, and advisory contract compatibility reviews
- Payload mapping studio for reusable JSON API adapters with ordered stages, field projection, aligned array mapping, type/string conversions, constants and missing-value policies, intermediate previews, optional OpenAPI input/output checks, saved regression cases, portable projects, value-free reports, and dependency-free JavaScript mapper exports
- WebSocket session studio with explicit browser connections, text/JSON/binary messages, searchable bounded transcripts, reusable send/expect/pause conversations, JSON Pointer assertions and captures, typed variables, offline fixture replay, transcript-to-test recording, portable projects, and value-free run reports
- Offline JWT and signing-key studio with token inspection, HS256/RS256/PS256/ES256 signing and verification, JWK/JWKS and PEM imports, local key generation, claim policies, reproducible regression cases, public-key project exports, and value-free reports
- API resilience lab with deterministic virtual-clock fault scenarios, bounded retries and seeded jitter, timeouts and overall deadlines, concurrency/queue limits, circuit-breaker recovery probes, policy comparisons, acceptance budgets, regression matrices, interactive attempt timelines, HAR arrival imports, and portable projects/reports
- Streaming HTTP studio with live GET/POST SSE and NDJSON, incremental UTF-8/framing parsers, explicit session headers, bounded SSE resume/reconnection, heartbeat and timeout tracking, searchable record inspection, binary wire fixtures, replay regression cases and byte-boundary sweeps, transcript-to-test recording, and portable projects/reports
- API collection studio with five pagination strategies, bounded sequential live GET traversal, editable offline page fixtures, plan regression suites, loop/origin safeguards, atomic page collection, typed identity deduplication, per-record acceptance checks, captured-page replay, searchable datasets, and JSON/NDJSON/CSV exports
- SOAP contract studio with WSDL 1.1 service/binding/operation discovery, inline XML Schema request/response templates, SOAP 1.1/1.2 HTTP bindings, namespace-aware message and fault inspection, reusable XML path assertions, offline regression suites, explicit cancellable live POST requests, captured-response cases, portable projects, and XML/cURL/inventory/report exports
- OAuth authorization studio with portable public-client profiles, issuer-checked metadata discovery, S256 PKCE popup/manual callbacks, issuer-bound redirect URIs, device authorization with bounded polling and slowdown handling, session-only Bearer/refresh tokens, explicit refresh/revocation, guarded API-auth handoff, offline lifecycle demonstrations, and reports without credentials
- HTTP cache studio with a fixed virtual clock, private/shared policy comparisons, Cache-Control and age analysis, Vary variants, conditional GET and 304 renewal, bounded stale-on-error fallback, write invalidation, LRU capacity, editable origin fixtures, HAR imports, acceptance budgets, portable projects, and reports without response values
- CORS policy studio with exact-origin policy authoring, browser-mode and credential rehearsals, request-header safelist checks, explicit preflight and actual-response fixtures, bounded preflight-cache simulation, script-visible response inspection, policy comparisons, acceptance budgets, portable projects, reports without captured values, and executable dependency-free Fetch middleware exports
- JSON-RPC and OpenRPC studio with method exploration, call/batch building, typed response-ID correlation, notification handling, bounded contract checks, editable static mocks, reusable regression cases, explicit live HTTP execution, portable projects, reports without response values, and standalone Fetch mock-handler exports
- Webhook signature and replay studio with GitHub/Stripe/Standard Webhooks HMAC-SHA256, exact UTF-8/binary payloads, session-only key slots, rotation fixtures, timestamp policies, chronological receiver simulations, bounded replay stores, reusable delivery expectations, HAR/raw-payload imports, portable projects, value-free reports and dependency-free server verification exports
- Distributed trace and latency studio with OTLP JSON imports, exact nanosecond timing, searchable span waterfalls, parent/link navigation, service dependencies and percentiles, overlap-aware exclusive timing, capture diagnostics, reusable latency/error/coverage budgets, W3C trace-context generation, portable projects, reports and standalone offline HTML viewers
- Rate-limit and quota studio with exact token-bucket/fixed-window/sliding-log models, weighted traffic, atomic global/client/route rules, bounded state, retry guidance, interactive admission inspection, policy/scenario comparisons, acceptance budgets, HAR arrivals, portable projects, reports without client/route identities and standalone Fetch middleware exports
- Authorization policy studio with role/attribute rules, deny-overrides decisions, tenant/ownership/context checks, typed JSON Pointer conditions, rule-by-rule explanations, regression expectations, policy-change comparisons, Cartesian access matrices, OpenAPI action labels, portable projects, reports without attribute values and dependency-free Fetch authorization guards
- Idempotency and duplicate-write studio with exact-body fingerprints, trusted client/route key scopes, in-flight rejection or bounded joins, completion-based retention, conflicting-key checks, unreplayable-result reservations, bounded stores/waiters, virtual-clock response timelines, regression budgets, traffic generation, portable projects/reports and standalone Fetch middleware exports
- API journey and state-machine studio with visual state/transition authoring, structural diagnostics, sequential trace conformance, OpenAPI action catalogs, HAR trace imports, shortest state/transition/status coverage paths, bidirectional behavioral inclusion checks with shortest counterexamples, reusable regression traces, portable projects/reports, standalone SVG diagrams and dependency-free runtime monitor exports
- HTTP content negotiation studio with editable response representations, media-range/parameter precedence, language filtering, content-coding preferences, explainable quality ranking, policy-change comparisons, regression expectations, Cartesian preference matrices, HAR imports, portable projects/reports and standalone server selector exports
- Resumable download and byte-range studio with binary resource revisions, exact GET/HEAD and multipart range responses, strong If-Range validators, strict packet inspection, interrupted/corrupt transfer rehearsals, version-safe reassembly, portable resume checkpoints, final SHA-256 verification, byte-coverage views and standalone Fetch server/client toolkit exports
- Local-first synchronization and CRDT studio with independent replicas, positive/negative counters, observed-remove sets, multi-value registers, immutable snapshot queues, directed partitions, duplicate/stale deliveries, convergence/conflict inspection, merge-law checks, recorded regression scenarios, portable projects/wire states and standalone replica/Fetch/OpenAPI synchronization exports
- API security posture dashboard with strict, optional, and public access analysis, scheme usage, actionable findings, operation filtering, and shareable reports
- Postman Collection 2.1 and environment exports with filtered-view scope, tag folders, request examples, authentication placeholders, and saved responses
- Postman migration studio with local collection/environment imports, scoped static variables, searchable request selection, editable paths, schema inference, authentication migration, conversion diagnostics, JSON/YAML exports, and reversible editor application
- OpenAPI slice export in JSON or YAML using endpoint filters and favorites, with transitive component retention, optional webhooks, contract previews, and reference diagnostics
- Dependency-free TypeScript Fetch client generation with typed models, request parameters and bodies, success responses, API errors, cancellation, configurable generation scope, and source download
- Self-contained offline HTML documentation with endpoint search, method filtering, light and dark themes, print styles, scoped models and security schemes, browser preview, and download
- Dependency-free Node.js mock-server generation with scoped routes, documented response selection, generated examples, required-input validation, CORS, latency controls, health metadata, and source download
- Standalone CI smoke-test export for GET/HEAD endpoints with configuration templates, runtime authentication, response contract and timing checks, JSON reports, and meaningful exit codes
- Offline HAR traffic inspector with browser capture imports, endpoint matching, undocumented-status detection, operation coverage, latency summaries, search, and aggregate JSON reports
- Manual API test-plan workbench with generated positive, negative, and boundary cases, QA results and notes, endpoint navigation, restorable JSON progress, and Markdown checklists
- API scenario runner with ordered multi-request workflows, typed variable templates, JSON Pointer response extraction, Mock/Live execution, status and timing assertions, optional response contract checks, cancellation, and portable definitions and reports
- Data-driven workflow tests with JSON/CSV case imports, isolated multi-step runs, per-case status/Mock/timing bindings, response assertions, controlled concurrency, failed-case reruns, portable projects, and JSON/JUnit reports
- Environment comparison runner with reusable GET/HEAD plans, paired baseline/candidate requests, isolated session headers, structural response and contract comparisons, latency checks, offline rehearsals, cancellation, and reports without response values
- API fixture studio with seeded test-data generation, linked datasets, sequence and constant field overrides, schema diagnostics, reusable recipes, and JSON/NDJSON/CSV exports
- API performance lab with bounded concurrent GET/HEAD workloads, warm-up phases, weighted traffic, launch-rate limits, Mock rehearsals, latency percentiles, performance budgets, baseline comparisons, cancellation, and portable JSON/CSV reports
- Stateful API sandbox with seeded resources, configurable CRUD endpoint bindings, parent-scoped routes, deterministic IDs, filtered/paginated lists, local request execution, state inspection, undo/reset, reusable projects, and record/run-log exports
- Consumer compatibility workbench with reusable client profiles, selected response-field dependencies, typed request examples, public-access requirements, candidate OpenAPI checks, consumer-specific impact summaries, and JSON/Markdown release reports
- Data redaction studio for OpenAPI examples, HAR captures, and JSON artifacts with scoped credential masking, optional consistent personal-data pseudonyms, ordered pointer rules, editable inputs, source-free rule sets, reusable projects, redacted bundles, value-free audit reports, and reversible editor application
- Local schema picker access with `Ctrl+O` or `Cmd+O`
- Schema downloads with `Ctrl+Shift+S` or `Cmd+Shift+S`
- Localized success and error feedback for schema copy, save, import, and download actions
- Saved-schema and collection export download feedback
- Request-history collection and individual export feedback with blocked-download recovery
- Generated endpoint documentation and Try It Out requests through the server
- Persisted Live/Mock execution modes with explicit or type-correct generated
  schema examples, selectable response media types, and history-safe mock runs
  with documented response headers and configurable, cancellable latency
- Schema-aware parameter controls with enum choices and preflight validation
  for numeric ranges, string lengths, and patterns
- Live advisory request-body contract checks for documented top-level types and
  required JSON properties
- Automatic response contract checks for documented statuses, media types,
  top-level body shapes, and required properties, with copyable JSON reports
- Response comparison workbench with pinned in-memory baselines, structural JSON and header diffs, status and latency changes, ignored fields, searchable change lists, and JSON reports
- Custom response assertion workbench with status, header, JSON Pointer, and timing checks, automatic Live/Mock evaluation, result filters, reusable check-set imports/exports, and value-free JSON reports
- Response data explorer with JSON Pointer navigation, nested-value search, array tables, selectable columns, row filtering, and selected JSON or spreadsheet-safe CSV downloads
- Response schema builder with multiple captured or pasted JSON examples, nested type inference, optional-field analysis, searchable field inventories, and JSON Schema / OpenAPI 3.1 component exports
- Offline Mock contract suite runner across all documented response variants,
  with visible-endpoint scope, pass/partial/fail filtering, and JSON exports
- Live request coverage dashboard that maps saved runs to operations and
  documented response variants, highlights untested or failing behavior, and
  exports privacy-safe aggregate reports
- Persistent request environments with reusable base URLs and shared headers
  across previews and Try It Out execution
- Schema-driven, session-only authentication for API keys, Bearer and Basic
  auth, OAuth 2, and OpenID Connect access tokens, with secret-safe history
- cURL, Fetch, and raw HTTP generation with snippet downloads
- Scoped request execution with `Ctrl+Enter` or `Cmd+Enter` and cancellation
  with `Escape`
- Persistent endpoint request presets for parameters, bodies, response choices,
  and timeouts
- Schema save with `Ctrl+S` or `Cmd+S`, and formatting with `Ctrl+Shift+F` or
  `Cmd+Shift+F`
- Unsaved-change indicators and leave protection for authenticated edits and
  guest drafts that are still pending or failed
- Persistent editor word wrap with `Alt+Z`
- Line navigation with `Ctrl+G` or `Cmd+G`
- In-editor schema search with selected-text prefilling via `Ctrl+F` or `Cmd+F`, plus wrapped `Enter`/`F3` navigation (`Shift` reverses direction)
- Endpoint search focus with `/` outside editable controls
- Shareable endpoint-view links that restore search, filters, favorites, and sorting
- Spreadsheet-safe CSV inventories for the currently visible endpoint view
- Persistent collapsible endpoint details with visible-endpoint bulk controls
- Persistent endpoint favorites with favorites-only filtering
- Persistent endpoint sorting by schema order, path, or HTTP method
- Natural numeric ordering for endpoint paths and saved-schema titles, so version 2 sorts before version 10
- Authentication-aware schema saving and request history
- Multiword search across request-history fields and saved-schema metadata (for example, `GET users 200` or `billing json 2.4`), combined with existing filters
- Escape clears request-history, saved-schema, HAR traffic, test-plan, and response-explorer searches while preserving other filters and keyboard focus
- Server-rendered history analytics in English and Russian
- [MCP Studio](docs/mcp-studio.md): turn the API into Model Context Protocol tools and download a dependency-free server that lets AI assistants call it, read-only unless writes are enabled
- [Contract Guard](docs/contract-guard.md): export a dependency-free reverse proxy that reports or blocks requests and responses that break the contract, and try the same rules on a HAR recording first
- [API Lifecycle](docs/api-lifecycle.md): map access logs onto the API, find undocumented and unused endpoints, and plan deprecations with standard headers, a spec patch and a client notice
- [Admin Console Builder](docs/admin-console.md): turn the API into a downloadable back office with record tables and schema-generated forms, read-only unless changes are enabled
- [Database Designer](docs/database-designer.md) maps OpenAPI and Swagger models to editable SQLite or PostgreSQL tables, visualizes relationships, and compares saved designs to generate additive migrations.

## Local Setup

Install dependencies and start the development server:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## API saga and compensation studio

Open **API saga and compensation studio** in the testing tools to rehearse a
transaction that touches several services. The studio works independently of the
OpenAPI editor, including while its document is invalid. Its operation labels
describe local attempt fixtures: no HTTP requests, database writes, real timers,
or authentication changes occur. Work stays in tab memory until downloaded.

**Load checkout saga demo** supplies nine checked cases: successful parallel
checkout, transient failure/retry, shipping failure and rollback, an uncertain
payment timeout, reconciliation of a committed payment, manual recovery of a
failed compensation, cancellation with calls in flight, uncertain compensation,
and a missing input binding. The graph shows dependencies and current forward /
compensation statuses. Select its native buttons or the step picker to inspect a
step's definition, resolved inputs, confirmed output, and recovery state.

Use **Start saga**, **Advance to next saga event**, or an absolute clock target to
inspect intermediate work. **Run saga until it stops** drains the remaining
schedule to success, rollback, attention, or reconciliation. The attempt timeline
shows forward and compensation calls against the virtual clock; the decision
journal has an event slider and selectable rows. Regression suites run in
isolated machines and do not advance the playground. **Replay selected scenario
into playground** replays that case's saved commands before further exploration.

### Workflow authoring and scheduling

Expand **Saga project source (JSON)** to edit a complete source project. Apply
valid source atomically; malformed edits retain the saved project and results.
Pending edits block execution, case switching, and downloads until applied or
discarded. The step builder stages changes into that same source for review;
staging explicitly aligns every case's fixtures and clears its old expectations.
Adding/removing steps follows this staging flow. Removing a dependency still
used by another step is rejected. The full source editor also supports changing
individual compensation timeouts/retries, scenario inputs, attempt sequences,
commands, and expectations.

A workflow has a name, `concurrency` (1–8), `deadlineMs` (1–600,000), and 1–20
steps. Each step has a unique ID, name, `dependsOn` IDs, an `effect` (`read` or
`write`), a `forward` action, and optional `compensate` action. Read steps must use
`compensate: null`. A successful write without compensation remains `retained`
when the transaction rolls back and makes the final result require attention.
Cycles, unknown dependencies, duplicate IDs, and references to non-ancestor
outputs are rejected.

Each action defines an operation label, input bindings, `timeoutMs` (1–60,000),
`attempts` (1–5), and constant `backoffMs` (0–60,000). Example action:

```json
{
  "operation": "POST /payments",
  "input": {
    "orderId": { "from": "step", "stepId": "order", "pointer": "/id" },
    "customer": { "from": "input", "pointer": "/customer" },
    "currency": { "from": "literal", "value": "EUR" }
  },
  "timeoutMs": 1000,
  "attempts": 2,
  "backoffMs": 50
}
```

Bindings preserve JSON types and use RFC 6901 pointers, including the empty
pointer for the whole value. Null is a present value; a missing binding fails
before any call is started. Forward actions can read transitive ancestors'
confirmed outputs. Compensation can also read its own forward output. Inputs are
resolved once and reused across retries; no templates, scripts, or expressions
are evaluated. Confirmed forward outputs remain available after compensation.

Ready steps launch in definition order up to the concurrency limit. Retry waits
release their worker slots, and due retries compete in the same definition order.
At a shared timestamp, all already-started calls complete in definition order
before further calls launch. A fixture ending exactly at its timeout completes
normally. Completions at the global forward deadline are processed first; any
unfinished forward work then fails the deadline. Active calls at that point become
uncertain, and unstarted/retry-waiting calls are cancelled. Compensation uses its
own attempt bounds rather than the expired forward deadline.

### Failures, compensation, and reconciliation

A known forward failure retries within its budget. Once exhausted, new forward
work stops, scheduled forward retries are cancelled, and calls already in flight
are allowed to finish. Their successful writes participate in rollback. A timeout
or fixture outcome of `unknown` is never automatically retried because a side
effect might already have occurred. Once active calls drain, any uncertain
outcome blocks compensation until explicitly reconciled.

Select the step and recovery phase. **Reconcile as committed** means the selected
operation took effect; for a forward operation, supply its confirmed JSON output
so undo bindings can resolve. **Reconcile as aborted** means no effect occurred.
The studio records your rehearsal decision; it cannot discover a real service's
result. Forward reconciliation keeps the transaction on its rollback path.

Confirmed writes compensate sequentially in reverse successful-completion order.
Known undo failures retry within their own budgets, then remain visible while
other undo operations continue. This is an explicit best-effort model: a real
workflow may need additional business constraints before undoing upstream work.
An uncertain compensation blocks further undo until its outcome is reconciled.
Use **Retry failed compensation** after an `attention` result for up to three
additional recovery cycles per step. Its per-cycle attempt count resets, but its
cumulative calls and fixture position continue. Successful read operations never
require compensation. The final `rolled-back` status describes the configured
compensations; it does not establish that external business state was restored.

### Scenarios, comparisons, and privacy

Each of up to 12 scenarios contains JSON `input`, per-step `fixtures`, ordered
`commands`, and optional `expect`. Every workflow step needs a nonempty `forward`
fixture list; compensatable steps also need a nonempty `compensate` list. Each
list has up to five attempts:

```json
{
  "stepId": "payment",
  "forward": [
    { "outcome": "failure", "durationMs": 20, "output": null },
    { "outcome": "success", "durationMs": 80, "output": { "id": "pay-1" } }
  ],
  "compensate": [{ "outcome": "success", "durationMs": 30, "output": null }]
}
```

The last fixture repeats if there are more calls than fixtures. Durations are
0–60,000 ms; success outputs, inputs, and literal values are finite JSON values
bounded to 4 KiB, 12 levels, and 512 nodes each. Failure/unknown fixture output is
discarded. Scenarios support up to 200 commands:

```json
[
  { "type": "run" },
  {
    "type": "reconcile",
    "stepId": "payment",
    "phase": "forward",
    "outcome": "committed",
    "output": { "id": "confirmed-payment" }
  },
  { "type": "run" }
]
```

Other commands are `start`, `next`, `advance` with an absolute `to`, `abort`, and
`retry-compensation` with a `stepId`. Invalid commands leave the machine unchanged.
Accepted commands, bounded call counts, a 60,000,000 ms clock, and a 4,000-event
journal keep execution finite. Cancellation interrupts asynchronous scenario
replays between commands/cases; no partial suite is published. Late imports and
unmount completions are ignored.

Expectations check exact final `status`, maximum virtual duration, retry count,
uncertain operations, and uncompensated writes. Optional `steps` assert exact
forward/compensation statuses; optional `outputs` check a JSON pointer against a
typed `value` or `missing: true`. Only successful forward steps expose outputs to
these checks. Unchecked scenarios remain distinct from passing cases. **Record
playground as checked scenario** saves its original inputs/fixtures, accepted
commands, summary budgets, and step statuses. Output-value assertions are added
explicitly in source, rather than copied implicitly from private results.

**Compare saga scheduling policies** replays the same source against candidate
concurrency and deadline values without modifying it. It shows timing, outcome,
expectation verdicts, and command errors per case. Recovery commands that become
invalid under a candidate are reported as failed cases; they do not hide the
remaining comparison results.

Projects are versioned `rsswag-saga-project` JSON, limited to 2 MiB and containing
source only; restored result/snapshot fields are ignored. Projects, private
snapshot downloads, and exported Node runners include fixture values and should
be handled accordingly. JSON reports and spreadsheet-safe CSV summaries omit
inputs, outputs, bindings, fixtures, and source. Optional detailed reports add
only value-free command summaries and decision journals. Reports retain scenario
and step identifiers, statuses, counts, and reason codes.
CSV summaries append an `error` column with the replay command error code, or an
empty cell when no command failed; existing summary columns retain their order.

### Standalone exports

**Download standalone saga simulator** produces a dependency-free ESM simulator
with the configured definition:

```js
import { createConfiguredSaga } from "./saga-simulator.mjs";
const saga = createConfiguredSaga(input, fixtures);
saga.apply({ type: "start" });
saga.apply({ type: "run" });
console.log(saga.summary()); // counts/statuses without input/output values
const privateSnapshot = saga.snapshot();
const replayableSource = saga.source();
```

`createSaga(definition, input, fixtures)` also accepts a different validated
definition. Snapshots and source are defensive copies, and arbitrary snapshots
cannot be restored as trusted execution state. Replay accepted source commands
to reconstruct a run. The export performs no networking, timers, or storage I/O;
it is a rehearsal engine rather than a durable coordinator or an exactly-once
delivery guarantee.

**Download Node saga regression runner** embeds the saved scenarios, executes them
with the same engine, writes a value-free JSON report to stdout, and exits 0 only
when at least one case exists and every case has expectations and passes. Empty
suites exit 1 with a diagnostic on stderr and retain a valid JSON report on
stdout. Run it with
`node saga-regressions.mjs`. Browser and exported runtimes are tested for parity,
including seeded schedules. The portable source is generated at development time
from the TypeScript model and scheduler; regenerate with
`node scripts/build-saga-toolkit.mjs`, or verify synchronization with its `--check`
option. No runtime code generation is used by the app.

Background: [AWS saga patterns](https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/saga-patterns.html)
and the [Azure compensating transaction pattern](https://learn.microsoft.com/en-us/azure/architecture/patterns/compensating-transaction).
Scheduling, reconciliation, limits, and best-effort rollback described above are
the studio's explicit model, rather than a claim to implement a cloud service.

## Exploring event-sourced APIs and read models

Open **Event-sourced API and projection studio** in the testing tools. It models
append-only streams and independently updated read models locally. Load the
event sourcing and recovery demo, then run all regressions: ten scenarios cover
normal updates, stale writers, append retries, legacy events, invalid batches,
projection failures, explicit skips, rebuilds, deletion and independent streams.
Existing OpenAPI/REST tools remain available, and this studio also works with
invalid editor text.

The definition contains a latest-version event catalog, optional upcaster steps,
projection rules and retained capacity. The approach follows the separation
between event history and materialized read models described in Microsoft's
[Event Sourcing pattern](https://learn.microsoft.com/en-us/azure/architecture/patterns/event-sourcing).
RSSwag implements the bounded model below without database connections or
background consumers.

Each stream begins at revision zero. An append specifies a stream, its expected
revision and one to twenty events:

```json
{
  "type": "append",
  "stream": "account-a",
  "expectedRevision": 0,
  "events": [
    {
      "id": "opened-1",
      "type": "AccountOpened",
      "version": 1,
      "payload": { "owner": "Ada" }
    },
    {
      "id": "credit-1",
      "type": "BalanceChanged",
      "version": 2,
      "payload": {
        "accountId": "account-a",
        "deltaCents": 100,
        "currency": "EUR"
      }
    }
  ]
}
```

The complete batch validates before publication. Successful events receive
contiguous global positions and per-stream revisions starting at one. A stale
expected revision, conflicting ID, partial duplicate or capacity overflow rejects
the batch without adding any events. Only an exact normalized previously
committed batch, including the original expected revision and event order, is
deduplicated; that retry can succeed after the stream has advanced. Event IDs
remain unique across the store. Appending never updates projections implicitly.

Catalog fields specify a JSON Pointer, latest type and required flag. Supported
types are string, safe integer, finite number, boolean, object, array and null.
Required absence differs from explicit null, array indexes are canonical, and
inherited properties are never read. Extra payload fields are retained. Catalog
checks validate data shape; command-side business invariants belong in the
actual service producing events.

An older event requires a complete chain of one-version upcasters. Each step
names the event type and `fromVersion`, simultaneous top-level renames, and
defaults for absent fields. Renames read the old payload, so swaps are supported;
an occupied destination not itself being renamed is a conflict. Defaults do not
overwrite explicit null. The latest contract is checked after transformation.
Stored events retain their original version and payload. The inspector shows
original and latest forms side by side.

Projection rules select an event type, entity key source, mode and operations.
Sources read a payload pointer, literal JSON value, or event metadata (`id`,
`stream`, `revision`, `position`). String and numeric keys retain their type,
so `"7"` and `7` identify different entities. Modes are `create`, `update`,
`upsert` and `delete`; create/update/delete enforce entity existence. Delete
rules have no operations. Other rules support:

- `set`: replace a field with a source value.
- `increment`: add a safe integer, with result bounded to ±1,000,000,000,000.
- `appendUnique`: append a distinct normalized JSON value to a bounded array.
- `unset`: remove a field.
- `assert`: require an integer field to fall between inclusive `min` and `max`.

Rules for an event run in definition order. All matching rules for that event
commit together or roll back together, even when they affect multiple rows.
Projection processing retains the successful prefix of a batch and stops before
the first failed position. Other projections remain independent. A failure in a
projection does not reject or remove the already committed event. The demo uses
integer cents to illustrate exact counters and a nonnegative read-model check.

Each projection tracks its consumed global position, matched-event count,
explicit skips and current failure. Lag counts unconsumed positions rather than
elapsed time, including events a projection will ignore. Processing the same
checkpoint again does not reapply consumed events. Skip is permitted only for
the current failed next position and is recorded explicitly. It can make the
read model differ from the complete history, so skip totals appear in summaries
and regression budgets even after a rebuild.

Rebuild clears the selected projection's rows, checkpoint and local skip state
and replays the full log. It intentionally encounters previously skipped failures
again. Cumulative activity counters remain. The timeline plots committed event
positions and projection checkpoints after each command; buttons, arrow keys and
the result slider inspect lag and failure changes. Command samples are not
uniform wall-clock intervals.

The playground has a single-event composer, atomic batch editor and general JSON
command composer. **Use current stream revision** prepares a fresh writer after
a conflict; an exact retry retains its original batch. The template helper seeds
required top-level catalog fields; nested fields and domain-specific identities
still need editing. Projection controls process bounded batches, rebuild, or
explicitly skip a failed event. Filter the event table by stream or search ID,
stream and type; Escape clears search. Inspect selected entity fields or download
an explicitly private read model.

Select any global position, including zero, to preview the event prefix and
rebuild independent read models. A prefix can cut inside a previously atomic
append batch; it is an exploratory event-prefix view, not a claim about an
original committed transaction boundary. Fork saves a new unchecked scenario
from that prefix without changing the playground. Load the fork into the
playground, append new events and record it to continue an independent branch.
Branches are not merged automatically.

Scenarios contain an optional initial event log, commands and an expectation.
Expectations require exact `events`/`streams`, upper bounds `maxRejected`,
`maxErrors`, `maxLag`, `maxSkipped`, and optional view assertions:

```json
{
  "events": 2,
  "streams": 1,
  "maxRejected": 0,
  "maxErrors": 0,
  "maxLag": 0,
  "maxSkipped": 0,
  "views": [
    {
      "projectionId": "balances",
      "key": "account-a",
      "field": "balanceCents",
      "value": 100
    }
  ]
}
```

Use `missing: true` instead of `value` to assert field absence. A null expectation
is unchecked. Recording the playground captures its initial log, commands and
summary budgets; add value assertions explicitly when needed. Cases can be
duplicated, edited or removed, including an empty library. Definition edits reset
the playground to avoid interpreting existing views under a changed model;
record or export it first. Scenario edits preserve the playground. Drafts validate
atomically, and cancellation preserves previous complete results and ignores
late file reads.

Portable event logs contain accepted append sources, without trusted derived
events or projection snapshots. Import verifies each batch against expected
revisions, retained ID history, capacity, upcasters and the latest catalog, then
derives positions and starts empty projections with a fresh command budget.
Duplicate or rejected source batches invalidate the import. This validation does
not prove provenance, and edited upcasters can reinterpret old events. Invalid
imports preserve current work. Source-only project exports contain definitions
and saved scenarios; unrecorded playground work needs its own log export.

Reports and CSV contain numeric summaries, scenario/projection metadata, assertion
verdicts and optionally command timelines/journals. They omit event IDs, stream
IDs, entity keys, payloads and view/assertion values. Names and configured IDs
can still be private. Projects, event logs and read-model downloads retain values;
review them before sharing.

The standalone ES module embeds only the saved definition and exports
`createEventStore(initialLog?)`, `upcastEvent(event)` and
`createEventStoreHandler(store)`:

```js
import {
  createEventStore,
  createEventStoreHandler,
} from "./event-store-toolkit.mjs";

const store = createEventStore();
store.apply({
  type: "append",
  stream: "account-a",
  expectedRevision: 0,
  events: [
    {
      id: "opened-1",
      type: "AccountOpened",
      version: 1,
      payload: { owner: "Ada" },
    },
  ],
});
store.apply({ type: "project", projectionId: "balances", limit: 100 });
console.log(store.summary(), store.view("balances"));
const log = store.exportLog();
const restored = createEventStore(log); // empty read models until processed
const handle = createEventStoreHandler(restored);
```

The Fetch handler exposes `GET /event-store/status`, `GET /event-store/events`
with exclusive `after` and bounded `limit`, `GET /event-store/views/{projectionId}`
and `POST /event-store/commands`. Commands return 200 when accepted, 409 for
semantic rejection/projection failure, 400 for invalid input, 413 for bounds or
415 for unsupported content type. Bodies are bounded to 128 KiB before applying
commands. Status responses are value-free; event/view responses can include
private data. The OpenAPI 3.1 contract downloads independently without applying
it to the editor. Authenticate/authorize before mounting the handler and provide
durable transactions externally; this toolkit is an in-memory demonstration.
It performs no outbound requests, timers or persistence and deploys nothing.
Native-module tests verify core parity for the demo and seeded mixed histories.

Limits: 500 events, 20 events per append, 300 commands per instance/case,
12 scenarios/types, 32 upcasters, 4 projections, 16 rules per projection,
8 operations per rule, 100 entities/32 fields/256 KiB rows per projection and
64 values per unique array. Event JSON is bounded to 4 KiB, depth 12/512 nodes;
configured literals/defaults to 2 KiB. Definitions: 128 KiB; projects: 2 MiB;
event logs: 4 MiB; UI downloads: 16 MiB. All controls and feedback support English
and Russian. No editor, authentication, request history or persistent storage is
changed.

## Designing feature flags and progressive rollouts

Open **Feature flags and progressive-rollout studio** in the testing tools.
Design typed API configuration and feature experiments, evaluate subject
contexts, compare candidate definitions, and inspect cohort stability without
contacting a feature service. The studio remains available when the OpenAPI
editor contains invalid text and does not modify existing REST tools.

Load the targeting and rollout demo, then run all context regressions. Four flags
across eight cases provide 32 expectations covering prerequisites, staff preview,
paid audiences, exclusions, activation boundaries, gradual admission and typed
configuration. The candidate increases checkout admission to 100%, so its impact
can be compared with the saved baseline.

A project contains an environment salt, named audience segments, flag definitions,
saved context cases, an optional candidate definition, and cohort planner
settings. Flags support boolean, string, number and JSON values. Each variant
has an ID, name, integer `weightPpm` and typed value. Variant weights sum to
1,000,000, including optional zero-weight variants. A separate off value is
returned when the flag does not serve an assignment.

Decision order is explicit:

1. The flag must be enabled and within its `[startMs, endMs)` activation window.
2. Global excluded audiences take precedence; all included audiences must match.
3. Every prerequisite must serve its required variant.
4. Ordered targeting rules check audiences, conditions and their own percentage.
   The first matching rule returns its variant. A percentage miss falls through.
5. The default percentage gate admits or excludes the subject.
6. An independent weighted bucket selects the variant for admitted subjects.

Rules bypass only the default rollout percentage, never enabled, schedule,
global audience or prerequisite gates. A prerequisite requires a served exact
variant even when its off value equals an active value. A false- or null-valued
variant still counts as a served assignment. Cycles, duplicate IDs and dangling
flag/segment/variant references are rejected before saving.

Segments require all their conditions. Conditions use JSON Pointers into the
context attributes and typed operators: `exists`, `absent`, `equal`, `notEqual`,
`in`, `contains`, `startsWith`, `greater`, `greaterOrEqual`, `less` and
`lessOrEqual`. Missing differs from `null`; `notEqual` fails on missing data.
Numbers are not coerced from strings, arrays retain order, object key order
does not affect equality, and inherited properties are never resolved.

Contexts have an exact subject key, JSON attribute object and explicit UTC
epoch-millisecond evaluation time:

```json
{
  "key": "account-42",
  "attributes": { "plan": "pro", "staff": false, "blocked": false },
  "nowMs": 2000
}
```

Subject keys identify cohorts; context case IDs/names identify regression
fixtures. Cases may intentionally share a subject key to test different times or
attributes. Targeting contexts are a common feature-flag concept, described in
the [OpenFeature evaluation-context specification](https://openfeature.dev/specification/sections/evaluation-context/).
RSSwag uses the independent model documented here and does not implement an
OpenFeature provider or its context-merging lifecycle.

Bucketing computes SHA-256 over UTF-8 JSON for:

```js
["rsswag-flags-v1", environmentSalt, flagId, flagSalt, domain, subjectKey];
```

The first four digest bytes form an unsigned big-endian integer. Its bucket is
`floor(integer * 1000000 / 4294967296)`. Admission uses domain `rollout`, weighted
allocation uses `allocation`, and targeting rules use `rule:<rule-id>`. A bucket
must be strictly below the percentage or cumulative weight boundary. Hashing
does not include attributes, names or wall-clock time. Keys and salts use their
exact bytes, without case folding or Unicode normalization.

Increasing only the default rollout percentage preserves already admitted
subjects and their variants. Changing keys, salts, flag IDs, weights/order,
targeting, schedules or dependencies can change decisions. New duplicate flags
receive their own ID and start unchecked. Remove dependencies before deleting a
prerequisite flag; use **Clear expectations for selected flag** before changing
variant IDs referenced by saved expectations.

Save or discard source drafts before selecting another flag/case, evaluating,
importing or exporting. Edits are validated atomically. An expectation maps a
flag ID to `{ "served": true, "variantId": "on", "reason": "rule" }`; `reason`
is optional, and an off expectation uses `served: false, variantId: null`.
Missing expectations are unchecked. Inspect a decision to see its typed value,
gates, prerequisite results, segment checks and ordered-rule trace, then record
it as an expectation and rerun. The matrix supports search, served/off/verdict
filters and 50-row pages; Escape clears search.

The prerequisite graph supports mouse/keyboard flag selection. The cohort planner
creates deterministic keys `prefix-1`, `prefix-2`, etc., from configurable
`count`, `prefix`, `attributes`, `nowMs` and strictly increasing integer-ppm
`stages`. `100000` ppm is 10%. It varies only the selected flag's default
percentage. Targeting may serve subjects at 0%; other gates may exclude them at
100%. Stage summaries show admission, new entrants, exits and changed variants
among retained subjects. Interactive cells and selectors inspect individual
subjects without modifying saved cases. The first stage counts every served
subject as an entrant.

Cohort counts describe a finite synthetic population, not guaranteed percentage
counts, experiment significance or conversion outcomes. Generate these subjects
as unchecked saved cases when useful, subject to the case limit. Candidate
comparison evaluates the selected flag over saved contexts and distinguishes
assignment changes, returned-value changes and reason-only changes. Both
definitions must contain the selected flag. Candidate and planner source settings
are included in project exports.

NDJSON import accepts one object per line with `id`, `name`, `key`, `attributes`
and `nowMs`. It appends unchecked cases atomically; IDs must be unique, and
current cases are preserved. Cancellation keeps prior complete outputs and
ignores delayed file reads. Collapsing the panel retains its work.

Exports include source-only versioned projects, decision CSV, compact regression
reports, candidate comparison reports and cohort assignment reports. Regression
reports may include the selected value-free trace. Reports/CSV omit subject keys,
attributes and returned/configured values; case/flag/rule/segment names or IDs,
reasons, buckets and counts remain. These metadata can still be private.
Projects retain contexts, attributes, configured values, targeting constants and
the candidate; review them before sharing.

The standalone ES module contains the saved baseline definition, including
targeting constants, salts and configured values, without subject contexts,
cases, candidate definitions or planner fixtures:

```js
import { createFlagClient } from "./flags-toolkit.mjs";

const client = createFlagClient();
const context = {
  key: "account-42",
  attributes: { plan: "pro", staff: false },
  nowMs: 2000,
};
const decision = await client.evaluate("checkout", context);
console.log(
  decision.served,
  decision.variantId,
  decision.value,
  decision.reason,
);
const allDecisions = await client.evaluateAll(context);
```

The SDK uses Web Crypto SHA-256 and no network, timers or persistent storage.
It snapshots contexts before asynchronous evaluation and returns defensive
decision/value copies. Invalid contexts and unavailable cryptography raise
explicit errors rather than silently serving a fallback. Native exported-module
tests verify decision/trace parity with the studio over all demo cases and seeded
mixed contexts. Browser hashing needs a secure context with Web Crypto support.
Feature flags govern product behavior; use the separate authorization tools for
access-control decisions.

Limits: 16 flags/segments, 8 variants/rules/prerequisites per flag, 16 conditions
per rule/segment, 200 cases, 500 synthetic subjects, 8 increasing stages, JSON
depth 12/512 nodes, 2 KiB configured/condition values, 8 KiB context attributes,
256 KiB normalized definitions, 2 MiB projects/NDJSON and 16 MiB UI downloads.
Time is explicit UTC epoch milliseconds, from zero through 4,102,531,200,000.
All work remains in tab memory; editor contents, authentication, history and
persistent storage remain unchanged. English and Russian interfaces are included.

## Rehearsing background jobs and worker queues

Open **Background-job queue and worker studio** from the testing tools. It models
asynchronous API jobs locally, independently of the editor and existing REST
tools. It never connects to a broker or runs job payloads. Load the delivery and
recovery demo, then run all queue scenarios: ten regressions exercise successful
delivery, worker crashes, stale acknowledgements, poison jobs, redrive, priority,
delays, heartbeats, serial groups, retention and cancellation.

The policy controls FIFO or priority scheduling, serial groups, retained
capacity, leases per worker, visibility timeout, retention, maximum delivery
attempts, and capped exponential retry backoff. Save or discard policy/scenario
drafts before changing context, running, importing or exporting. Invalid drafts
preserve saved work. Saving a changed policy resets the playground so existing
leases cannot silently acquire different semantics; editing a scenario preserves
the playground.

Use the playground to enqueue jobs, poll as a worker, acknowledge or reject
deliveries, extend leases, cancel jobs, advance time, redrive dead letters and
purge terminal records. The JSON command composer exposes the same operations.
Jobs have this shape (also accepted as one object per NDJSON line):

```json
{
  "id": "email-1",
  "name": "Send checkout email",
  "group": "account-42",
  "priority": 10,
  "delayMs": 0,
  "payload": { "orderId": "order-7" }
}
```

Time starts at zero and moves only through explicit `advance` commands. A job is
eligible when `availableMs <= now`. FIFO orders eligible jobs by enqueue
sequence; priority chooses the highest eligible priority with FIFO ties. Leased
jobs are never preempted. Low priorities can starve. In serial-group mode, the
oldest active job in each nonempty group blocks later jobs in that group, even
while delayed or retrying. Empty groups and other groups remain independent.
The ready count includes group-blocked jobs, so an empty poll can coexist with
ready jobs.

Polling increments cycle attempts and lifetime deliveries and issues a receipt
containing the instance ID and a monotonically increasing delivery number.
Acknowledgement, negative acknowledgement and heartbeat require both the current
worker and receipt. Old receipts cannot finish a newer delivery. A heartbeat
sets the deadline to `now + visibilityMs`, capped by retention. At the exact
deadline, expiration has already taken effect. Advancing over several deadlines
processes events chronologically; retry delays start at the actual failure time,
not the final time of the jump.

Nack or lease expiry schedules `min(maxBackoffMs, backoffMs * 2^(attempt - 1))`.
The final failed attempt moves a job to dead letters. Retention wins a tie with
lease expiry and expires queued or leased jobs. Redrive applies only to dead
letters: it refreshes retention, resets cycle attempts and places the job at the
back with new future receipts. Lifetime deliveries remain monotonic. Moving a
group head to dead letters, or redriving it, can change group order. Cancelling a
leased job does not undo external effects already performed by a worker.

Visibility leases and dead-letter recovery are common queue concepts; see the
primary explanations of [visibility timeouts](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-visibility-timeout.html)
and [dead-letter queues](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-dead-letter-queues.html).
RSSwag implements the explicit model above, without vendor protocol compatibility
or an exactly-once guarantee for external effects.

Retained IDs deduplicate identical normalized job input, including completed
jobs. Conflicting reuse is rejected without overwriting the original. Terminal
jobs still occupy capacity until purge. Purge forgets their deduplication
history, allowing reuse of an ID, but does not reset delivery numbers. Reset
starts a new playground instance so its prior receipts remain stale.

The job table supports status filters, name/ID search and Escape to clear search.
Inspect a selected job's private payload, lease and counters, or the event
journal. Timeline bars show queue occupancy and lifecycle counts after each
command. Click a bar, use arrow keys or move the regression slider to inspect
its metrics. Bars represent command samples, not uniformly spaced time
intervals. The journal retains the latest 2,000 events and reports omissions;
aggregate counters retain the complete run totals.

Record a playground history as a new regression scenario to save its commands
and observed count/rejection/retry expectation. Recording converts local receipts
to the isolated `replay` namespace while preserving stale foreign receipts.
Replay cases use `replay:1`, `replay:2`, etc. Each case starts with an empty queue
and is isolated from the playground and other cases. Expectations contain:

```json
{
  "counts": { "done": 1, "dead": 0, "leased": 0 },
  "maxRejected": 0,
  "maxRetries": 1
}
```

Listed final counts must match exactly; rejection/retry counts are upper bounds.
Unlisted final counts are unconstrained, and a `null` expectation is unchecked.
Cases can be duplicated, edited or deleted, including an empty library. NDJSON
import appends an unchecked enqueue case atomically; it does not execute jobs.
The deterministic generator appends bounded enqueue/advance traffic with
configurable count, spacing and groups. Cancellation keeps previous complete
results and ignores late file reads.

Project exports contain policy and saved source scenarios, including their
payloads. **Record the playground before exporting to preserve it**: unrecorded
playground state and derived results are excluded. Reports contain final numeric
summaries and optionally sampled timelines and journals; CSV exports the selected
scenario timeline with spreadsheet-safe cells. Reports/CSV omit payloads,
job/group/worker IDs and receipts. Scenario names/IDs, reasons, times and numeric
metrics remain, so names should still be reviewed before sharing.

The standalone ES module contains only policy metadata and exports:

```js
import { createQueue, createQueueHandler } from "./queue-toolkit.mjs";

const queue = createQueue("unique-instance-42");
queue.apply({
  type: "enqueue",
  job: {
    id: "job-1",
    name: "Email",
    group: "",
    priority: 0,
    delayMs: 0,
    payload: { task: "email" },
  },
});
const { jobs } = queue.apply({ type: "poll", worker: "worker-a", limit: 1 });
queue.apply({
  type: "ack",
  job: jobs[0].id,
  worker: "worker-a",
  receipt: jobs[0].lease.receipt,
});
console.log(queue.summary());

const handle = createQueueHandler(queue); // mount behind your own auth/routing
```

`GET /queue/status` returns a value-free summary. `POST /queue/commands` accepts
JSON commands and returns accepted decisions (200), rejected transitions (409),
invalid input (400), size/count bounds (413), or unsupported content type (415).
Bodies are bounded to 16 KiB before applying a command. Delivery responses can
contain private payloads. The matching OpenAPI 3.1 contract exports independently
without applying it to the editor. No server is started or deployed.

The module has no dependencies, timers, network or persistence. It is a bounded
in-memory demonstration, not a durable broker: supply authentication,
authorization, durable transactions and effect-level deduplication for real
deployments. Receipts fence local deliveries and are not credentials. Use a new
unique instance ID after losing state. The exported engine is tested against the
studio for every demo transition and seeded mixed-operation histories.

Limits: 100 retained jobs, 16 leases per worker, 400 commands per queue/case,
12 scenarios, 2 MiB projects/NDJSON, 100 imported jobs, and 4 KiB JSON payloads
(depth 12, 512 nodes). Retention/delay/advance spans are at most 90 days,
visibility/backoff at most one day, attempts at most ten, and virtual timestamps
at most 1,000,000,000,000 ms. UI downloads are bounded to 16 MiB. No editor,
authentication, history or persistent storage is changed. All controls and
feedback are available in English and Russian.

## Designing API SLOs and error-budget alerts

Open **API SLO and error-budget studio** from the testing tools. This independent
studio evaluates request completion metrics locally and remains available when
the OpenAPI editor contains invalid text. It does not send requests, modify the
editor, change credentials/history, or persist traffic to browser storage.

**Load SLO burn-rate comparison demo**, then **Run all SLO objectives and
scenarios** to compare three objectives across six cases: healthy traffic, a
recovered spike, ongoing failure, excluded maintenance, unknown capture coverage,
and sparse traffic. The eighteen expectations include real firing/recovery
samples, rather than treating successful execution as a passing regression.

Each objective defines:

- Availability (good HTTP status), latency (duration at or below a threshold), or
  combined status-and-latency success.
- A target percent with up to four decimal places, a rolling window in
  milliseconds, and inclusive good-status ranges.
- Optional exact service, route-label and method scopes. Empty service/route
  scopes and `*` method match any value. The OpenAPI route catalog supplies
  suggestions; it does not match concrete URLs to path templates.
- Whether complete telemetry coverage is required for a definitive outcome.
- Up to four paired burn rules, each with long/short windows, a burn threshold,
  minimum weighted volumes, and a sampled hold duration.

Save or discard draft changes before switching definitions, running, importing
or exporting. Objective duplication copies its expectations; deletion removes
only expectations referring to that objective. Scenarios can be edited,
duplicated, removed or added independently, including an empty case library.

Completion events use this shape (also accepted one object per NDJSON line):

```json
{
  "id": "request-1",
  "name": "Checkout response",
  "atMs": 1793577600000,
  "service": "store",
  "route": "/orders",
  "method": "POST",
  "status": 201,
  "latencyMs": 84.5,
  "weight": 1,
  "excluded": false
}
```

`atMs` is the integer epoch-millisecond completion time. `weight` represents
request units sharing that event's outcome; it is not a latency weight.
Explicitly excluded events and events outside the objective's scope contribute
to neither good nor total units. Offline replay accepts any input order.
Duplicate event IDs are rejected within a scenario.

For every evaluation at `t`, the window is `(t - width, t]`. A completion exactly
at the start is excluded and one at the end is included. Future completions are
ignored. The allocated bad-unit budget is `total * (1 - target)`, remaining budget
subtracts observed bad units, and burn is observed bad ratio divided by the
allowed bad ratio. Target equality is met. Targets are stored as integer parts
per million; burn threshold decisions use exact integer comparisons, including
large weights. A 100% target allocates zero errors: any bad units have infinite
burn, with no invented relative budget percentage. No eligible traffic produces
**No data**, never an implicitly healthy result.

These are **request-based objectives**, not time-weighted uptime or downtime
minutes. A capture's start/end timestamps alone do not establish complete
telemetry. The optional `{ "fromMs": ..., "toMs": ... }` coverage declaration is
an operator assertion. A window is complete only if it lies entirely inside that
interval. Required partial/unknown coverage produces **Coverage unknown**;
disabling the requirement evaluates observed traffic and still displays its
confidence. Alert windows check coverage independently of the objective window.

A burn rule has this shape:

```json
{
  "id": "fast-burn",
  "name": "Fast burn",
  "longMs": 30000,
  "shortMs": 10000,
  "burnMilli": 2000,
  "minLongUnits": 5,
  "minShortUnits": 2,
  "forMs": 4000
}
```

`burnMilli: 2000` means 2× burn. Both windows must meet the threshold and their
minimum weighted volumes. The short window cannot exceed the long window, which
cannot exceed the objective window. A qualifying sample starts a pending hold;
it fires once sampled elapsed time reaches `forMs`. No traffic, insufficient
volume, required missing coverage or a false condition resets the hold. Behavior
between samples is unknown. This follows the paired-window approach described
in [Google's SRE workbook](https://sre.google/workbook/alerting-on-slos/), with
explicit request-count and capture-confidence rules for this local simulator.

The budget chart and clickable alert timeline share an evaluation slider. Arrow
keys move between alert cells. Inspect the signed budget, confidence, rule
windows, and first 100 captured samples for the selected point. The chart clamps
negative budgets to its zero line and leaves undefined relative budgets as gaps;
the numeric inspector retains signed values. Sampled incidents group consecutive
firing evaluations: starts are first firing samples, ends are first non-firing
samples, and open incidents remain open at the final sample. These intervals do
not claim a continuously measured outage.

Scenarios define their evaluation start/end/spacing and optional expectations by
objective ID: `target` (`met`, `missed`, `no-data`, `unknown`), `maxFiringPoints`
(the sum of firing point/rule pairs) and `maxIncidents`. Missing expectations are
**Unchecked**. Record an inspected result as a starting expectation and rerun to
verify it. Compare all objectives for one scenario or the whole project; search
the comparison table and select any completed timeline. Cancellation preserves
the previous complete results.

HAR import reads HTTP(S) method, pathname, response status, total duration and
start time, deriving rounded completion times. It discards origin, credentials,
queries, headers and bodies, assigns `har-service`, and reports skipped invalid
entries. NDJSON imports validate all events atomically. Both default to unknown
coverage. The configurable deterministic generator appends a synthetic capture
with a failure interval and explicit coverage without replacing saved cases.

Export options include:

- A versioned source-only project with definitions, events, coverage and
  expectations, without derived runs or monitor state.
- A report with final metrics and sampled incidents, optionally all timeline
  points, and a spreadsheet-safe selected-timeline CSV. These omit captured event
  identities and service/route/method values; user-defined objective/scenario/rule
  names and IDs, timestamps and numeric metrics remain.
- An independent ES module for the selected objective, exporting `classifyEvent`,
  `evaluateTimeline` and `createSloMonitor`, with no dependencies or I/O. It retains
  objective metadata/scopes but contains no captured events or case fixtures.
- Prometheus alert YAML for your own classified weighted counters and coverage
  gauge. Nothing is deployed automatically.

Example use of the downloaded module:

```js
import { classifyEvent, createSloMonitor } from "./slo-toolkit.mjs";

const monitor = createSloMonitor(); // unknown coverage until explicitly declared
const completion = {
  id: "request-1",
  name: "Checkout response",
  atMs: 1793577600000,
  service: "store",
  route: "/orders",
  method: "POST",
  status: 201,
  latencyMs: 84.5,
  weight: 1,
  excluded: false,
};
console.log(classifyEvent(completion)); // good | bad | excluded | scope
monitor.record(completion);
console.log(monitor.evaluate(completion.atMs));
console.log(monitor.snapshot());
monitor.reset(); // clears retained data, sampled holds, clocks and coverage
```

The bounded monitor retains at most 5,000 events. It defensively copies inputs
and outputs, deduplicates identical retained IDs and rejects conflicting retries.
Once a time has been evaluated, new completions at or before it are refused;
evaluation clocks cannot decrease. Events older than all policy windows are
evicted during evaluation. Capacity errors do not drop retained data. Use
`assumeCompleteFromMs` at creation, or `reset(startMs)`, only with reliable
completeness evidence; an ordinary reset deliberately forgets that claim. Large
production streams can use the classifier with external counters instead of
the bounded in-memory monitor.

Prometheus rules expect `rsswag_slo_events_total{slo_id,result="good"|"bad"}`,
incremented by event weight after classification. Excluded/scope events are not
counted. Required coverage also needs `rsswag_slo_coverage_start_seconds{slo_id}`
reset on collection gaps/restarts. The rules combine both burns, volume gates,
coverage gates and the configured [`for` hold](https://prometheus.io/docs/prometheus/latest/configuration/alerting_rules/).
Prometheus [`increase`](https://prometheus.io/docs/prometheus/latest/querying/functions/#increase)
extrapolates sampled counters; scrape gaps and evaluation cadence mean its results
are not exact timestamped-replay parity. The standalone evaluator/monitor is
tested for parity with the studio's sampled event semantics.

Limits: five objectives, four rules per objective, eight scenarios, 5,000 events
per scenario, 240 evaluation points, and 90-day windows/timeline spans. Weights
are 1–1,000,000 and latency is 0–86,400,000 ms. Projects and NDJSON are bounded to
2 MiB; HAR to 5 MiB and 5,000 entries; UI report downloads to 16 MiB. All times
are UTC epoch milliseconds, with ISO UTC labels in the inspector. Projects and
traffic labels can contain private values; review them before sharing.

## Designing local-first API synchronization

Open **Testing → Local-first synchronization and CRDT studio**, load the
**offline synchronization demo**, then run all scenarios. Nine expectations
cover independent increments, add/remove races, concurrent register values,
observed conflict resolution, duplicate/stale delivery, partitions and healing,
blocked messages, and matching visible values with different causal metadata.
The studio remains available with invalid OpenAPI and sends no traffic.

A document definition contains stable actor IDs, named fields and initial
directed links. Fields support three state-based merge strategies:

- **Counter:** independent per-actor positive/negative components merge by
  maximum; the visible value is their summed difference. Repeated snapshots do
  not count increments twice.
- **Set:** additions carry causal dots. Removal discards only additions already
  observed by that replica; a concurrent new addition survives. Repeated adds
  replace the observed dots for that value. Removed dots remain represented
  by compact per-actor causal context, preventing stale-state resurrection.
- **Register:** concurrent distinct portable JSON values remain visible.
  A write after observing them resolves the observed conflict. Clear removes
  observed values, while assigning `null` stores an actual value. Equivalent
  JSON values are deduplicated in the view; causal dots remain in the wire state.

The state-based approach and convergence properties are described in
[Shapiro et al., Conflict-free Replicated Data Types](https://perso.lip6.fr/Marc.Shapiro/papers/2011/CRDTs_SSS-2011.pdf).
The causal-context/dot-store merge follows the approach presented by
[Almeida et al., Delta State Replicated Data Types](https://arxiv.org/abs/1603.01529).
This implementation exchanges **complete state snapshots**; it does not expose
delta messages or a delta anti-entropy protocol. Causal contexts must not be
trimmed or reset during a document's lifetime.

Each actor needs one durable writer. Forking an actor or reusing its ID after
losing state can lose updates and reuse dots. Detectable conflicting payloads
for the same dot are refused, but structural validation cannot prove the origin
or history of an imported snapshot. Authenticate peers and protect actor
ownership separately. Fields merge independently; cross-field business rules,
transactions, membership changes and garbage collection need application logic.
The playground reset starts a new local experiment and removes its entire
recording/queue; exported active clients must preserve their history.

Use the playground to change the selected actor's counter, assign/clear a
register, or add/remove a JSON string set member. Each replica card displays
its own values and explicit register conflicts. **Queue sender snapshot**
captures immutable state. Later edits do not change that queued message.
Deliver snapshots in any order, duplicate them under new IDs, or drop them.
A disabled directed link blocks delivery without consuming the message.

The topology and directed checkbox matrix show the currently enabled links.
**Run one network round** delivers full snapshots captured at the start of the
round across enabled links. It does not drain the explicit queue. Indirect
paths may require additional rounds; partitions can prevent convergence until
links are healed and messages are delivered again. A failed capacity/equivocation
check rolls back the whole action, including every merge in a network round.

**Complete states converged** compares canonical wire state, including causal
metadata. **Visible values match** compares projections only. These predicates
can differ. Final conflict counts count registers with more than one distinct
visible value across all replicas. The merge-law inspector checks idempotence,
commutativity and associativity for three selected snapshots. A capacity or
equivocation refusal is explicitly bounded/inconclusive. These sample checks
are not proofs for every history or a guarantee of future network delivery.

The definition editor accepts actor `{id,name}` arrays, field
`{id,name,type}` arrays and initial `{from,to}` links. Names and array ordering
do not affect wire compatibility; document ID, actor membership and field
IDs/types do. Saving validates the retained scenarios/recording, replays the
recording, and publishes the whole update atomically. Incompatible references
or snapshots leave the previous definition/runtime intact. Save/discard guards
protect draft definition and scenario edits.

Every playground action is recorded, including blocked/missing/capacity
decisions. Save that recording as an independent regression scenario. Action
examples:

```json
[
  { "type": "increment", "actor": "alpha", "field": "count", "amount": 3 },
  { "type": "assign", "actor": "beta", "field": "status", "value": "draft" },
  { "type": "send", "from": "alpha", "to": "beta" },
  { "type": "duplicate", "message": "message-1" },
  { "type": "deliver", "message": "message-2" },
  { "type": "round" }
]
```

Other actions include `clear`, `add`, `remove`, `drop`, `link` with an `enabled`
flag, and `merge` with a validated wire state. Message IDs start at `message-1`
and advance only on accepted sends/duplicates. Queueing and network-round
delivery counters are separate from action counts. Scenarios start with empty
replicas and the saved initial links. Expectations use
`{"converged":true,"maxRejected":0,"maxConflicts":0}`; counts are final upper
bounds, and `null` leaves the scenario unchecked. A resolved earlier conflict
does not count as a final conflict.

Selected runs retain complete replica state for inspection and an explicit
**Replace playground with inspected scenario result** action. Whole suites
retain only summaries and journals. Running tests does not replace the current
playground automatically. Cancellation publishes no partial run/replay and
retains previous work. The scenario library may be empty.

Export a wire snapshot from the selected actor or merge an imported compatible
snapshot into it. Imports validate the schema, known actors, component bounds,
causal context and unique dots, then record that merge action. Projects contain
the definition, recording and scenarios. Import reconstructs runtime by replay;
injected runtime/results are ignored. Queue state and causal history are
therefore restored from the recorded actions. Invalid/oversized imports do not
replace saved work. All activity stays in tab memory until exported.

The dependency-free `.mjs` toolkit includes local replicas and Fetch transport:

```js
import {
  createReplica,
  createSyncResponder,
  synchronizeReplica,
} from "./synchronization-toolkit.mjs";

const local = createReplica("alpha", restoredSnapshot); // Omit only for a new actor.
local.apply({ type: "increment", field: "count", amount: 3 });
local.apply({ type: "assign", field: "status", value: { stage: "draft" } });
saveSnapshot(local.snapshot()); // Preserve before abandoning this writer.

// Explicit network call; local edits made while waiting are preserved by merge.
await synchronizeReplica(local, "https://example.test/sync", { signal });

// Server: route/authenticate first. The adapter must atomically merge/commit.
const respond = createSyncResponder({
  read: () => storage.read(),
  transact: (update) => storage.atomicUpdate(update),
});
return respond(request);
```

`createReplica` binds local operations to its actor and returns copied snapshots
and views. It has no history-reset operation. `mergeStates`, `projectState`
and `normalizeState` are also exported. The responder supports GET and POST,
returns validated state, and calls `transact(updater)` for each merge. The
adapter must serialize updates, roll back updater failures and return the
committed state; separate reads/writes are insufficient. Known wire errors
produce 400, capacity/equivocation 409, size limits 413 and media/coding errors 415. Unexpected storage errors return a value-free 500.

`synchronizeReplica` sends a bounded JSON POST only when explicitly called.
It refuses redirects/userinfo, omits ambient credentials, disables Fetch
caching, and defaults to a 20-second deadline (up to 120 seconds). Custom
headers, Fetch and AbortSignal are supported. The reply merges into the
**current** local state after the await, preserving edits made in flight.
Malformed/oversized replies and cancellation leave local state intact.
The toolkit includes the selected definition without captured values, queued
messages or scenario fixtures. It does not implement authorization, actor
provenance, distributed storage or membership migration.

The standalone OpenAPI 3.1 contract describes GET/POST `/sync` and the selected
state structure for use with the existing editor/client tools. Runtime checks
also enforce causal invariants, UTF-8 byte limits and JSON depth/node limits
that the schema describes but cannot fully encode. No endpoint is deployed
and no editor document is replaced by these exports.

Limits: 8 actors, 12 fields, 12 scenarios, 300 actions per recording/scenario,
64 queued messages/2 MiB, 64 set dots per field, 8 register dots, 256 KiB per
wire state, 2 MiB per project, and 16 MiB reports. Register values allow 2 KiB,
depth 16 and 1024 nodes; set strings allow 120 UTF-8 bytes. Counter components
are bounded to one billion and local changes to one million in either
direction. Causal clocks are bounded to one million. No metadata is silently
evicted to make a merge fit. Projects/snapshots contain potentially private
values/identities; reports omit them, retaining scenario names/IDs, metrics
and optional action decisions. English/Russian controls and guidance are included.

## Rehearsing resumable binary downloads

Open **Testing → Resumable download and byte-range studio**, load the
**interrupted-download demo**, then run all scenarios. Eight expectations cover
normal downloads, dropped/truncated chunks, a resource revision change,
undetected-per-chunk corruption, an exhausted attempt budget, a server ignoring
Range, incorrect range/validator responses, and a zero-byte file. Rehearsals
remain available with an invalid OpenAPI document. The studio sends no traffic
and changes no editor contents, authentication, request history or stored data.

Create independent resource revisions from local binary files or the
base64/hex/UTF-8 byte editor. Every byte, including NUL, non-UTF-8 values and a
UTF-8 BOM, is preserved in binary/base64/hex form. Switching to UTF-8 refuses
invalid text rather than replacing bytes. File imports append a revision.
Each resource has a name, a concrete ASCII Content-Type (with simple unquoted
parameters), optional exact IMF-fixdate Last-Modified, range support flag and
an explicit strong-date assertion. SHA-256 and the strong `"sha256-…"` ETag are
computed from the bytes; imported digests/runtime outputs are not trusted.

Add, duplicate and remove resources/scenarios independently. A referenced
resource cannot be deleted until its scenarios are rebound or removed. One
resource remains; an empty scenario library is allowed. Save/discard guards
protect edited bytes and invalid JSON/numeric drafts before selection changes,
runs, imports or exports. Definitions/imports update atomically.

The offline probe handles GET/HEAD, Range and If-Range for the selected saved
resource. Range rules use
[RFC 9110 §14](https://www.rfc-editor.org/rfc/rfc9110.html#section-14), with
explicit tool bounds. It handles inclusive closed/open/suffix intervals, clamps
large decimal values using BigInt, skips unsatisfiable members and returns 416
when a valid nonempty-resource set has none left. Invalid/unknown/excessive
ranges fall back to full 200; empty resources ignore Range. Overlap/adjacency
is coalesced, with groups ordered by their earliest original position. HEAD
returns full metadata without a body.

[If-Range](https://www.rfc-editor.org/rfc/rfc9110.html#section-13.1.5) uses exact
strong ETag comparison. Weak tags/mismatches force a full response. Date
validators need exact date equality and the strong-date assertion, which is
off by default. Enable it only when that timestamp is a reliable strong
validator for your resource. The exported range responder processes a selected
representation after routing, authentication and ordinary HTTP preconditions.

Multi-range responses use byte-preserving multipart/byteranges framing with a
collision-checked boundary. Inspect emitted headers, wire-body length and each
part's Content-Range. Export a complete response packet or download the raw
wire body and individual part bytes as `.bin` files. The preview shows only
the first 256 bytes; downloads retain the complete data.

Captured response packets use this portable format:

```json
{
  "kind": "rsswag-range-response",
  "version": 1,
  "method": "GET",
  "status": 206,
  "headers": {
    "Content-Type": "application/octet-stream",
    "Content-Length": "3",
    "Content-Range": "bytes 0-2/10"
  },
  "base64": "AAH/"
}
```

Packet imports are independent of resource definitions. The strict inspector
supports identity-coded 200/206/416 and 200 HEAD. It checks duplicate headers,
Content-Length, inclusive interval lengths, bounds and consistent multipart
totals. Its multipart profile uses CRLF, ASCII alphanumeric/underscore/hyphen
boundaries up to 70 characters, one Content-Type/Content-Range per part, and no
preamble, epilogue or extra part headers. This bounded profile is not a general
MIME parser. A 416 may retain its error body; it never supplies resource parts.
Encoded bodies are refused because the client must operate on exact bytes.

Transfer scenarios choose an initial revision, optional replacement revision
and attempt at which the server switches. They also set chunk size, maximum
GET attempts and an editable fault schedule:

```json
[
  { "at": 2, "kind": "drop" },
  { "at": 3, "kind": "truncate" },
  { "at": 5, "kind": "wrong-validator" }
]
```

Other faults are `corrupt`, `wrong-range` and `ignore-range`. Attempts are
one-based and unique. Replays issue sequential single-range requests only for
missing intervals, carrying the current If-Range ETag. Every rejected response
leaves received bytes unchanged. A changed full representation discards earlier
fragments before accepting its bytes. A server ignoring Range can complete with
a full response. A completed transfer does not observe later version changes;
the studio checks consistency, not global freshness.

Final SHA-256 verifies the assembled bytes against the ETag. Corruption may
pass per-chunk metadata checks and fail only at completion. Outcomes are
`complete`, `exhausted` or `integrity-failed`; only complete verified bytes can
be downloaded. A digest advertised by the same origin detects inconsistency,
and does not authenticate that origin. Inspect received coverage, wire-byte
counts, rejected attempts, restarts and the searchable attempt journal.

Optional expectations use
`{"outcome":"complete","maxRejected":2,"maxRestarts":1}`. Counts are upper
bounds; `null` leaves a case unchecked. Record an inspected result as an
expectation and rerun. Selected runs retain checkpoint/output bytes. Full suites
start clean, ignore the imported checkpoint and retain summaries only, so
large resources are not duplicated across all results. Cancellation publishes
no partial matrix and preserves the previous complete results.

Run the demo's **Attempt budget leaves a checkpoint** scenario individually,
export its checkpoint, then import it and run **Uninterrupted download** to
request only the missing intervals. Checkpoints retain total size, strong ETag
and canonical base64 intervals. Imports reject overlaps and invalid bounds.
Another initial ETag/size resets old fragments and counts a restart. Imported
bytes remain untrusted until final SHA-256 verification; even a complete
checkpoint is rehashed before its bytes can be downloaded. Source edits retain
the imported checkpoint for deliberate version-change tests; a fresh project
clears it. Nothing is persisted automatically.

The dependency-free `.mjs` toolkit includes both server and client helpers:

```js
import {
  createByteRangeResponder,
  downloadBytes,
} from "./transfer-toolkit.mjs";

// Server: read bytes using your application, then route/authenticate/evaluate
// ordinary HTTP preconditions before invoking this selected-resource responder.
const respond = await createByteRangeResponder(bytes, {
  contentType: "application/octet-stream",
});
const response = respond(request); // Fetch Response, including multipart ranges.

// Node.js 22+: this explicit call sends HEAD and sequential GET requests.
const result = await downloadBytes("https://example.test/download", {
  chunkSize: 65536,
  maxAttempts: 100,
  checkpoint: previousCheckpoint, // Optional JSON checkpoint.
  signal,
  onProgress: ({ covered, total }) => console.log(covered, total),
});
if (result.outcome === "complete") consumeVerifiedBytes(result.bytes);
else saveCheckpoint(result.checkpoint);
```

The toolkit also exports `parseByteRanges`, `inspectRangeResponse` and
`normalizeCheckpoint`. Metadata defaults come from the selected saved resource;
payloads, cases, URLs and checkpoints are not embedded. The responder snapshots
supplied bytes. The client requires a successful HEAD with Content-Length and
a strong SHA-256 ETag using this toolkit's format. It refuses redirects and URL
userinfo, requests identity coding, disables Fetch caching, omits ambient
credentials, bounds response streams and retries within its attempt budget.
Explicit additional request headers and an injected Fetch function are optional.
Ordinary conditional headers are removed so the download owns Range/If-Range.
AbortSignal and a five-minute default overall deadline (configurable up to ten
minutes) bound standard Fetch operations. Callers provide routing, origin trust,
authentication, storage and any deployment-specific response headers.

Limits: 3 resources and 4 MiB of decoded bytes combined, 12 scenarios, 200 GET
attempts, 100 faults, chunks up to 1 MiB, 16 requested ranges/parts, 80 decimal
digits per range number, 4 KiB range fields, 32 response headers, 6 MiB JSON
imports/projects and 16 MiB reports. Projects/checkpoints/packets contain
potentially private bytes and metadata. Reports omit bytes, headers, ETags,
digests and resource IDs; scenario names/IDs, counts, offsets and optional
attempt decisions remain. English and Russian controls/help are included.

## Designing HTTP content negotiation

Open **Testing → Content negotiation and representation studio**, load the
**representation comparison demo**, then run all cases. The demo evaluates 12
client requests against three policies (36 checked decisions): strict language
filtering, language-agnostic selection, and media-first ranking. It covers
Russian responses, compressed-only clients, media parameters, exclusions,
unsupported types, malformed quality values and competing preferences.
The studio also works when the main OpenAPI editor is invalid.

A policy offers ordered, named representations. Each has a concrete
`Content-Type`, optional single `Content-Language`, one content coding
(`identity`, `gzip`, `br`, `deflate` or `zstd`), an enabled flag and a server
weight from 1 to 1000. Add, duplicate, edit, reorder and remove variants and
policies. New/duplicated variants start disabled. Final ties preserve variant
order. Policy duplication preserves variant IDs and copies its case expectations;
policy deletion removes only that policy's expectations. Deleting a variant
removes only expectations that selected it in that policy. One policy and one
variant per policy must remain; the case library can be empty.

Each request case contains three preference fields:

```json
{
  "accept": "application/json;version=2, text/html;q=0.8",
  "language": "ru, en;q=0.5",
  "encoding": "gzip, identity;q=0"
}
```

`null` means absent; `""` means explicitly empty. The form's **Omit** controls
preserve that distinction. Missing preferences impose no restriction. Empty
Accept or a filtered empty Accept-Language matches no typed/language-tagged
offer. A language-neutral offer remains usable regardless of language ranges.
Missing Accept-Encoding allows all codings; an empty field allows only identity.
Identity has implicit quality 1 unless explicitly weighted or excluded by
`*;q=0`. Exact coding entries override the wildcard.

Media precedence and coding defaults follow
[RFC 9110 §12.5](https://www.rfc-editor.org/rfc/rfc9110.html#section-12.5).
For each representation, Accept uses the most specific matching media range
before its quality: `application/json;q=0,*/*;q=1` excludes JSON. Parameters
must match; charset values ignore case, other parameter values retain case.
Quoted commas, semicolons and escaped quotes are preserved. `application/*+json`
has no special suffix-matching behavior. Languages use
[RFC 4647 basic filtering](https://www.rfc-editor.org/rfc/rfc4647.html#section-3.3.1)
with a hyphen boundary: `en` matches `en-US`, while `en-US` does not match `en`.

The studio explicitly defines its server policy: the most specific language
range wins; equally specific duplicate ranges use the highest quality. Product
ranking multiplies three integer qualities (0–1000) by server weight.
Media-first compares media quality first, then the product. No rounding enters
selection. Language-ignore policies neither parse nor consult Accept-Language.
These combination, precedence and tie rules are choices of this selector,
rather than a claim that HTTP mandates one universal ranking algorithm.

The decision is **200** when an offer is selected, **406** when all offers are
excluded, or **400** when a consulted field is malformed. Errors reject the
entire field. Empty comma-list members are ignored. Quality syntax permits
0–1 with up to three decimal places. Unknown coding tokens can appear in
requests; offers use the five listed codings. Language identifiers are checked
against the basic language-range syntax without registry validation. Each
decision includes Vary for Accept/Accept-Encoding and, when filtered,
Accept-Language, including on errors/refusals.

Inspect the decision table, quality bars, exclusion reasons, matching ranges
and emitted representation headers. Expectations map policy IDs to
`{"status":200,"variantId":"json-ru"}` or
`{"status":406,"variantId":null}` (400 also uses null). Missing entries remain
unchecked. Save an inspected decision as an expectation, then rerun to verify
it. Malformed field strings can deliberately be saved as 400 regression cases.
Names and searches support independent result inspection.

Policy comparisons evaluate the saved case library and flag changes to status,
variant ID, emitted Content-Type/Content-Language/Content-Encoding, or Vary.
Stable IDs do not hide changed metadata. Align variant IDs across policies
when comparing equivalent offers. These are example-based comparisons, not
proofs for every possible preference string. The Cartesian generator appends
every combination of three editable string/null lists without erasing existing
cases; repeated values are deduplicated and expectations initially stay empty.

HAR import retains only request Accept, Accept-Language and Accept-Encoding,
joining duplicate field lines with commas. It preserves absent/empty fields,
skips unusable header arrays, reports the skipped count, and imports unchecked
cases. Captured URLs, other headers, credentials, bodies, timings and responses
are discarded. Captured status alone cannot identify a selected representation.
OpenAPI integration supplies a datalist of concrete response media types;
it does not change the editor or infer language/coding variants.

Save or discard edits before switching selections, running, importing or
exporting. Invalid drafts/imports leave saved definitions and results intact.
Cancellation publishes no partial matrix and retains previous complete results.
Projects contain definitions and cases, ignoring injected results/runtime state
on import. All work lives in tab memory until exported.

The standalone `.mjs` export contains the selected policy, without captured cases:

```js
import {
  selectRequest,
  describeVariant,
  mergeNegotiationVary,
} from "./negotiation-selector.mjs";

const decision = selectRequest(request); // Fetch Request on the server
const headers = mergeNegotiationVary({ Vary: "Origin" }, decision);
if (decision.status !== 200) {
  return new Response(null, { status: decision.status, headers });
}
const variant = describeVariant(decision.variantId);
const body = await renderVariant(variant); // Caller supplies correctly encoded bytes.
for (const [name, value] of Object.entries(decision.headers)) {
  if (name !== "Vary") headers.set(name, value);
}
return new Response(body, { headers });
```

`selectRepresentation({accept,language,encoding})` also accepts explicit
string/null fields. `describeVariant` returns a copy.
`mergeNegotiationVary` preserves existing fields and `Vary: *`. The selector
does not send requests, generate bodies, compress, translate, transcode,
authenticate or route. The application must actually render the selected
representation and handle methods/status semantics. Use the Fetch adapter on
the server; browsers may manage Accept-Encoding themselves.

Limits: 5 policies, 64 variants per policy, 200 cases, 12 values per generated
dimension, 64 nonempty ranges per field, 32 parameters per member, 8 KiB per
field, and 2 MiB per project. HAR: 5 MiB and 5,000 entries. Reports: 16 MiB.
Excess cases/limits refuse the entire append/import. Projects and selector
exports retain potentially private representation/preference values. Reports
omit raw preferences, matched ranges and representation metadata; names/IDs,
status, selected variant IDs, change flags and optional numeric candidate
scores remain. No existing REST execution, authentication, history or editor
functionality is replaced.

## Modeling API journeys and stateful behavior

Open **Testing → API journey and state-machine studio**, load the
**order-journey demo**, then run **all journey traces and models**. Thirty
expectations compare an order lifecycle with a version that permits cancellation
after payment and a version that changes payment statuses and completion rules.
The demo includes successful orders, incomplete prefixes, valid error responses,
out-of-order events, read loops and an intentionally unreachable review state.
Everything runs offline and remains available with invalid OpenAPI. Existing
REST requests, authentication, history and editor contents are unchanged.

A model has an initial state, named states and enabled transitions. Each
transition matches an **exact action label and integer HTTP status** and moves
from one state to another. For example:

```json
{
  "id": "cancel-created",
  "name": "Cancel an unpaid order",
  "enabled": true,
  "from": "created",
  "to": "cancelled",
  "action": "POST /orders/{id}/cancel",
  "statuses": [200, 204]
}
```

Action labels are symbolic strings. OpenAPI can supply `METHOD /path template`
labels, but does not define the model's state changes or infer workflow order.
The model does not match URLs or interpret authentication/payload schemas during
trace evaluation. Non-2xx statuses are ordinary declared events: a modeled 409
self-loop can be a valid prefix, rather than a rejected journey.

Use the graph or selectors to edit states/transitions. Graph elements support
click, Enter and Space. Green marks the initial state; double borders mark
states in which a trace may finish; dashed transitions are disabled. Completed
states can still have outgoing transitions. Trace results highlight their
matched transitions and last known state when their model is selected.
SVG downloads contain a standalone diagram of the saved definitions.

Structural analysis reports missing initial/source/target states, overlapping
enabled action/status edges, unreachable states, nonfinishing dead ends and
models without a completion state. Only missing references and overlaps block
execution/proofs. Warnings do not invalidate a deterministic model. Analysis
shows up to 100 findings with the full count. Deleting a state retains its
transition and initial references for repair. New/duplicated transitions start
disabled, allowing edits without immediately changing executable behavior.

Saved traces contain `{action,status}` events and expected outcomes keyed by
model ID. A trace is `accepted` when all events match and its last state permits
completion, `incomplete` when all events match but completion is unavailable,
or `rejected` at its first unmatched event. Later events are not evaluated after
rejection. Invalid graphs always fail. Empty traces can be accepted when the
initial state permits completion. Missing expectations are counted as unchecked.
Run one trace against every model or run the whole regression matrix, with
progress, search, detailed observations and cancellation.

Save or discard edits before switching stored selections, running, importing or
exporting. Invalid drafts do not replace saved work. Models, states, transitions
and traces can be added, duplicated and removed within their limits; at least
one model and one state per model remain. Model duplication copies its trace
expectations; deletion removes only that model's expectation entries. An empty
trace library is allowed. Project imports ignore supplied results/runtime state.

HAR import appends a new trace in capture entry order, without claiming to infer
concurrent causality. It maps paths to exact enabled model labels first, then
to unambiguous single-segment `{parameter}` templates. Unknown actions remain
`METHOD /actual/path`, so an undocumented event cannot silently disappear into
a passing trace. Ambiguous templates reject the import atomically. Invalid or
missing-status entries are counted as skipped; origins, URL queries/fragments,
credentials, headers, bodies and timings are discarded. Review the sequence and
any skipped entries before checking conformance. More than 200 usable events
are refused atomically.

**Compare journey behavior** checks both directions between a baseline and
candidate. It preserves two observable properties: every legal prefix and the
ability to finish at that prefix. Breadth-first search explores reachable pairs
of states, ignoring state names/IDs as behavioral identities. Results distinguish
equivalent behavior, compatible expansion, restriction, changes in both
directions, invalid models and inconclusive bounded searches.

Counterexamples are shortest by event count and identify either a missing
transition or lost completion. The checker finishes a breadth-first layer before
returning an edge counterexample, so a shorter completion change is not hidden.
Each direction has a configurable pair budget; exhaustion never becomes a
compatibility claim. The default 2,000-pair budget covers all reachable pairs
within the 40-state-per-model limit. Empty counterexamples are meaningful when
initial completion differs. Save a counterexample as a regression trace with
explicit expectations for both models. Witnesses longer than the 200-event
saved-trace limit remain inspectable but cannot be added to the trace library.

**Generate journey coverage suite** builds shortest routes to reachable states,
transitions or transition/status pairs. Cases explicitly expect accepted
completions or valid incomplete prefixes. Disabled/unreachable behavior is not
counted as covered. Capped generation reports partial coverage with covered and
total objectives. Export the whole generated suite, or save individual cases
as independent regression traces. Saving a case retains the generated suite so
multiple paths can be added. Expectations for other models remain unchecked.

These are finite sequential action/status contracts. They do not prove payload,
security, timing, business invariants or correctness of parallel request order.
Models and generated suites contain your route/action labels. Reports omit
action values, retaining chosen names/IDs, state/transition IDs, statuses,
outcomes and coverage counts. Chosen metadata can itself contain private values.
Detailed observations are optional. Work stays in tab memory; export before
reloading.

**Download standalone journey monitor** exports dependency-free `.mjs` code for
the selected valid saved model, without saved trace fixtures:

```js
import { createJourneyMonitor } from "./journey-monitor.mjs";

// Create one instance per sequential workflow, not one shared by every user.
const orderJourney = createJourneyMonitor();
const observation = orderJourney.observe({
  action: "POST /orders",
  status: 201,
});
if (!observation.allowed) {
  console.error("Journey violation", observation);
}
const snapshot = orderJourney.snapshot();
```

Observe already completed events in the order your application chooses. The
monitor sends no requests and cannot roll back side effects. A rejected
observation is recorded without advancing state; later observations may recover.
This differs from checking a complete captured trace, which stops at its first
rejection. Invalid input throws before changing state/history. `snapshot()`
returns copies of the last known state, its `canFinish` flag, total observations,
cumulative `rejected` observations, dropped-history count and latest 200 journal
entries. Cumulative rejections remain visible after old entries are dropped;
`canFinish` describes the current state, not whole-history validity. `reset()`
clears state, counters and history. Runtime journals retain action labels.
Concurrency, durable storage, workflow identity and authentication remain
application responsibilities.

Limits: 5 models, 40 states and 120 transitions per model, 20 exact statuses per
transition, 30 saved traces, 200 events per saved trace, 500 generated cases,
2,000 explored state pairs per comparison direction, 2 MiB projects and 16 MiB
reports/suites. Labels are bounded to 256 UTF-8 bytes, names to 120 and IDs to 80.
HAR inputs are limited to 5 MiB and 5,000 entries.

## Rehearsing idempotency and duplicate writes

Open **Testing → Idempotency and duplicate-write studio**, load the
**duplicate-write demo**, then run **all write scenarios and policies**. Twenty
comparisons cover concurrent orders, response replay, conflicting payloads,
retention boundaries, handler failures, HTTP errors, oversized results,
waiter deadlines and capacity, client/route separation, missing keys and full
stores. All simulations are offline and remain available with invalid OpenAPI.
Authentication, REST execution, server configuration and history are unchanged.

Each policy defines a trusted client key namespace, retention after completion,
entry and waiter limits, request/response byte limits, in-flight rejection or
bounded waiting, missing-key rejection or bypass, and whether completed non-2xx
responses can be replayed. The default key scope is client/method/route/key.
Client-wide scope shares the key across routes, while the fingerprint still
includes method and route, so reusing it for another operation conflicts.
POST, PUT, PATCH and DELETE are protected; other methods bypass protection.

SHA-256 fingerprints cover a framed tuple of exact method, route label and
content type, followed by exact body bytes. Studio strings are encoded as UTF-8;
JSON whitespace and content-type changes are significant. Other headers are not
fingerprinted. Supply stable, trusted route labels and client identities that
isolate users whose responses must not be shared.

The first admitted request reserves its key before application work. Matching
duplicates either receive an in-flight refusal or wait in bounded slots.
Different fingerprints conflict. A completed cached result is replayed without
another handler execution. Retention starts at completion, includes its start
and excludes its end, and does not refresh on replay. Pending work never expires
or gets evicted. Full stores refuse new keys instead of forgetting active work.
Expired completed entries are swept on a subsequent store operation; expiry is
logical rather than an independent deletion timer.

Handler exceptions, oversized/unreadable responses and uncached non-2xx results
retain an **unreplayable** reservation until expiry. This protects against
silently executing a write again when its side effect may already have happened.
An original HTTP response is still returned when available, including an
oversized response, but later matching requests are refused. A failure in the
export's completion clock keeps an unresolved reservation without automatic
expiry. A hung handler likewise keeps its key. Expiration, instance restarts and
separate replicas can permit execution again; this is not an exactly-once or
distributed transaction guarantee.

Scenarios contain ordered arrival fixtures with `id`, `name`, `atMs`,
`durationMs`, `client`, `route`, `method`, `key`, `contentType`, `body`,
`reply: {status, body, failure}` and `expect`. The duration includes completion
of the fixture response. An empty key is missing. Expectations map policy IDs to
outcome codes; absent entries are counted as unchecked. Only an arrival that
actually invokes the handler supplies a response fixture; replayed and joined
duplicates receive the original result. This makes differing duplicate reply
fixtures useful for detecting an accidental second execution.

Events are chronological and preserve source order for tied arrivals. At the
same virtual millisecond, completions precede waiter deadlines, which precede
new arrivals. Each policy/scenario pair starts with fresh state. Budgets limit
actual handler calls (including bypass), refused arrivals and duplicate wait
time. A failed handler still counts as an execution. Zero is a real budget.

Edit policies and scenario JSON, then save or discard before changing saved
selections, running, importing or exporting. Invalid drafts do not replace
saved work. Policies/scenarios can be added, duplicated and deleted while
retaining at least one. Duplicating a policy copies its expectations; deletion
removes only that policy's expectation entries. The traffic generator replaces
only the arrival draft with repeated keys and unchecked expectations, requiring
an explicit save. Empty arrival lists are supported.

Compare one scenario or the whole matrix, with progress and cancellation.
Results show handler calls, avoided executions, refusals and checked arrivals.
The interactive timeline and outcome table support search, outcome filtering
and 100-arrival pages. Select an arrival to inspect its original or replayed
response, completion time and reservation token. Retained-state inspection
shows lifecycle metadata at the last store clock without raw keys or digests.
Cancelled operations publish no partial results.

Projects contain editable bodies, client identities, key values and routes and
may contain private data. Imported results/state are ignored. Reports omit
those captured values, response bodies, content types and fingerprints;
user-defined names/IDs, timing, status, counts, budgets and reservation tokens
remain. Per-arrival decisions are optional and summary reports omit them by
default. Work stays in tab memory; export a project before reloading.

**Download Fetch idempotency middleware** exports a dependency-free `.mjs`
module for the selected saved policy, without scenario fixtures:

```js
import { createIdempotencyMiddleware } from "./idempotency-middleware.mjs";

const protectedOrders = createIdempotencyMiddleware({
  async identify(request, context) {
    return {
      client: context.authenticatedUser.id,
      route: "/orders",
      key: request.headers.get("idempotency-key") ?? "",
    };
  },
  async handler(request, admission, context) {
    const order = await context.orders.create(await request.json());
    return Response.json(order, { status: 201 });
  },
});

// Authenticate and resolve application context before invoking the middleware.
const response = await protectedOrders(request, applicationContext);
```

The export uses modern Fetch, Web Crypto and performance clock APIs (for
example Node.js 22). It reads bounded write bodies and reconstructs admitted
requests with the same bytes, method, URL, headers and signal. Successful
replays return `Idempotency-Replayed: true` and `Cache-Control: no-store`.
Replayed headers are limited to `content-type`, `content-language`, `location`,
`etag` and `x-request-id`; cookies, content encoding and content length are
not copied. Original handler responses are returned directly.
Responses with a non-identity `Content-Encoding` are returned to the original
caller and leave an unreplayable reservation, so filtering replay headers cannot
silently change how their bytes are interpreted.

Refusals use generic bodies without request values: missing/invalid identity
returns 400, key conflicts or pending/expired waits 409, large request bodies
413, body-read timeout 408, and storage/waiter/unreplayable/clock failures 503.
Finite retention guidance is rounded up in `Retry-After`. Body I/O has a
configurable `ioTimeoutMs` (default 5,000; maximum 60,000), independent of handler
execution and duplicate wait deadlines. Response buffering delays the first
response until capture succeeds, reaches its size bound or times out; use this
for bounded write endpoints. Bypassed requests go straight to the handler.

State is in memory per middleware instance, and sharing one instance is required
for deduplication within a process. Use shared atomic storage for replicas and
durable business reconciliation where needed. The export does not perform
authentication, durable accounting or retries. Low-level
`createIdempotencyStore()` and `fingerprint(identity, bytes)` exports support
integration/testing; store clocks must be nondecreasing integer milliseconds.

Limits: 5 policies, 8 scenarios, 200 arrivals per scenario, 128 retained entries,
32 waiting duplicates per key, 1–8,192 request/cached-response bytes, 16,384-byte
fixture bodies, 8 KiB retained response-header metadata, 2 MiB projects and
16 MiB reports. Retention and arrival offsets are at most one day; duplicate
waits and fixture durations are at most 60 seconds.

## Designing and testing authorization policies

Open **Testing → Authorization policy studio**, load the **tenant-access demo**,
then run **all access cases and policies**. Its 36 expectations compare a role-only
baseline against tenant isolation and tenant/ownership policies. Cases include
cross-tenant reads, suspended users, anonymous access, missing attributes,
owner updates, MFA context, unknown actions and role type mismatches. The studio
runs entirely offline and remains available with invalid OpenAPI. It does not
change authentication, server configuration, REST requests or request history.

Policies contain enabled allow/deny rules with exact action labels. Only a whole
`*` selector matches every action; `documents:*` is an ordinary exact label.
All matching deny rules override grants regardless of order. Without a matching
grant, access is denied. A policy with no rules therefore denies every action.
All-mode rules require every condition; an empty All rule is explicitly
unconditional. Any-mode rules require at least one condition and one match.

The condition builder appends typed checks to the editable condition array.
Operands refer to `subject`, `resource` or `context` via JSON Pointer, or contain
a literal JSON value. For example, tenant equality is:

```json
{
  "operator": "equal",
  "left": { "source": "subject", "pointer": "/tenantId" },
  "right": { "source": "resource", "pointer": "/tenantId" }
}
```

Supported operators are `exists`, `absent`, `equal`, `notEqual`, `in`, `contains`,
`startsWith`, `greater`, `greaterOrEqual`, `less` and `lessOrEqual`. Existence
operators inspect only the left operand. Null is a present value. A missing
operand fails every comparison, including `notEqual`. Equality ignores object
key order but preserves array order and JSON types. Membership operates on
arrays; numeric comparisons accept only numbers. There is no type coercion,
regular expression execution, scripting or implicit wildcard traversal.
Pointers read own fields, use `~0`/`~1` escapes, and support canonical array
indexes; an empty pointer selects the root.

Author individual cases with an action, a subject object (or `null` for an
anonymous subject), resource/context objects and expected decisions keyed by
policy ID. Expectations are `allow` or `deny`; absent expectations are visibly
counted as unchecked. Save or discard drafts before switching selections,
running, importing or exporting. Invalid edits stay visible without replacing
saved work. Policies, rules and cases can be added, duplicated and removed.
Duplicating a policy copies its expectations; deleting it removes only its
expectation entries. Empty case lists can be saved and exported.

Generate every combination of subject, resource and action arrays to explore
cross-tenant and cross-role access. Generation appends independent cases with
unchecked expectations and fails atomically when the resulting project would
exceed its limits. The OpenAPI button fills the generator's action array with
`METHOD /path template` labels from the current editor. It neither changes the
editor nor infers permissions from authentication/security schemes.

Compare one case or run the full matrix, with cancellation and progress.
The first saved policy is the comparison baseline; **Use selected policy as
comparison baseline** moves a policy to that position. Results count new grants
and new denials relative to it, independently of expected outcomes. These are
changes to review, not automatic judgments about policy correctness. Search,
decision filters, changed-only filtering and 100-case pages help inspect larger
matrices. Select a case to see each rule, action match, condition outcome,
missing operand and unsupported type. Cancelled runs publish no partial results.

Project exports include fixture attributes and policy literals and may contain
private data. Runtime state and imported results are ignored. Reports omit
subject/resource/context values and action labels; user-chosen names and IDs,
counts and policy metadata remain. Detailed case IDs and decision traces are
optional. Work stays in tab memory, so export before reloading.

**Download Fetch authorization guard** creates a standalone `.mjs` module for
the selected saved policy, without case fixtures or external dependencies:

```js
import { createAuthorizationGuard } from "./authorization-guard.mjs";

const guarded = createAuthorizationGuard({
  async classify(request, applicationContext) {
    // Resolve trusted identities and resource attributes in your application.
    return {
      action: "documents:read",
      subject: applicationContext.authenticatedUser,
      resource: applicationContext.document,
      context: { mfa: applicationContext.mfaVerified },
    };
  },
  handler(request, decision, applicationContext) {
    return Response.json(applicationContext.document);
  },
});
```

Call `guarded(request, applicationContext)` after resolving the authenticated
identity and requested resource. Classification can be asynchronous. The guard
returns a generic HTTP 403 for denied access, or 503 when classification fails
or returns invalid/oversized attributes. Refusals use `Cache-Control: no-store`,
contain no decision trace, cancel unread rejected bodies and have no body for
HEAD. The guard itself does not read admitted request bodies. Application
handler failures propagate after admission. `evaluateAuthorization(input)` is
also exported for direct evaluation. No identity provider, JWT validation,
resource lookup, centralized policy distribution or audit persistence is added
by this export; those remain application responsibilities.

Limits: 5 policies, 40 rules per policy, 16 conditions and 100 exact action
selectors per rule, 200 cases, 64 KiB of combined attributes per case, 4 KiB per
literal, 256 UTF-8 bytes per action/pointer, 2 MiB per project and 16 MiB per
report. Attribute trees are bounded to 24 levels and 10,000 nodes. The exported
guard applies the same input bounds and decision semantics as the studio.

## Designing API rate limits and quotas

Open **Testing → Rate-limit and quota studio**, choose **Load quota comparison
demo**, then **Run all quota scenarios and policies**. Sixteen comparisons cover
boundary bursts, weighted demand, impossible costs, independent clients, exact
refill, bounded cardinality and idle recovery. The demo includes token-bucket,
fixed-window, exact sliding-log and combined global/client policies. Rehearsals
are entirely offline: they send no traffic, change no server configuration and
remain available when the OpenAPI editor is invalid.

Create policies containing enabled rules, each with an algorithm, key scope,
capacity and optional exact method/route selectors. Scopes can be global,
per-client, per-method/route or per-client/method/route. Route names are explicit
labels and can be application route templates; the studio does not infer route
matching or authentication. All matching rules must permit a request before any
quota is charged. A rejected request neither consumes partial quota nor reserves
new client state. Disabled or nonmatching rules leave an explicit `unmatched`
admission, detected separately by the coverage budget.

The three [rate-limiting algorithms](https://redis.io/tutorials/howtos/ratelimiting/)
use these specific model semantics:

- Fixed windows align to integer multiples of the window length from epoch zero,
  include their start and exclude their end. Adjacent windows can admit a burst
  near a boundary.
- Sliding logs count accepted weighted demand in `(now - windowMs, now]`.
  Equal-millisecond entries are coalesced, and expired cost is removed before
  evaluating a new request. This is an exact rolling log, rather than a sliding
  counter approximation.
- Token buckets start full and refill continuously at `refillTokens/refillMs`.
  Fractional credit uses integer `BigInt` arithmetic, so denials and partial
  spends do not lose fractional tokens. Idle refill stops at bucket capacity.

Each rule holds a bounded number of scoped keys. Fixed-window entries expire at
their boundary; token entries can be removed once fully replenished; sliding
entries expire once all accepted cost has left the window. Active quota debt is
never evicted to admit a new identity. Full key stores or a sliding log with 128
distinct active timestamps produce a state-capacity refusal. This is immediate
admission control, without queues, scheduled retries or fair-share guarantees.
Quota is charged at admission, even when an application handler later fails.

Traffic schedules contain `id`, `name`, `atMs`, `client`, `route`, `method`,
positive integer `cost` and an `expect` object. Expectations map policy IDs to
`allowed`, `limited`, `capacity` or `unmatched`; absent entries are unchecked.
Runs order arrivals by offset, preserving source order for ties, and start with
empty independent state for every policy/scenario pair. Use the generator for
simultaneous or spaced traffic with weighted costs and round-robin clients.
Editing/generation stays in a draft until **Save quota edits**. Invalid edits
remain visible and do not replace saved work. Deleting a policy also removes
only its expectation entries.

Compare the selected scenario or run the whole matrix. Select a comparison to
inspect its chronological admission strip, rule decisions, post-decision
remaining quota and per-client admitted demand. Filters and 100-request pages
help inspect larger schedules. A rule's `wouldAllow` is distinct from `charged`:
other rules can refuse the overall request. Capacity refusals take precedence
in the overall outcome when multiple kinds of blocking rule coexist.

Retry guidance takes the largest wait required by blocking rules, assuming no
intervening demand. It is a lower bound, not a reservation or scheduled retry.
A cost exceeding any matching rule's capacity has no finite retry; the tool
does not invent a misleading wait. Scenario budgets independently constrain
minimum admissions, quota refusals, capacity refusals, unmatched admissions and
maximum retry wait. A blank retry budget disables that check, while zero is a
real threshold. A finite retry budget fails if any refusal has no finite wait.
Runs yield between comparisons and can be cancelled without publishing partial
results.

HAR imports create a new scenario containing relative integer-millisecond
arrivals, uppercase methods and URL paths. Every imported request initially has
client `har-client`, cost one and unchecked expectations. Origins, query strings,
fragments, headers, bodies, absolute dates and observed responses are discarded.
The configured clock origin is retained; fixed-window phase can therefore differ
from the original capture. Review route templates, client grouping, weights and
expectations before comparing. Invalid entries and arrivals more than one day
after the earliest valid timestamp are skipped; more than 300 usable requests
are refused atomically.

Projects retain editable client/route labels and may contain private information.
Imports ignore supplied runtime state/results and start fresh. Reports omit
client/route values and internal scope keys, while retaining client indexes,
counts, costs, relative timing, checks and user-defined names/IDs. Per-request
rule decisions are optional; summary reports omit them by default. Metadata
chosen by the user can itself contain private values. Work stays in tab memory;
export a project before reloading.

**Download Fetch quota middleware** exports a dependency-free `.mjs` module for
the selected saved policy. Supply a trusted synchronous classifier and an
application handler. For example, this diagnostic endpoint takes a previously
resolved identity through its application context:

```js
import { createRateLimitMiddleware } from "./rate-limit-middleware.mjs";

const limited = createRateLimitMiddleware({
  identify(request, context) {
    return { client: context.tenantId, route: "/orders", cost: 1 };
  },
  handler(request, decision) {
    return Response.json({ accepted: true, outcome: decision.outcome });
  },
});

const response = await limited(new Request("https://local.example/orders"), {
  tenantId: "trusted-demo-tenant",
});
```

The middleware checks and charges every rule synchronously before asynchronous
application work can start. It returns
[HTTP 429](https://www.rfc-editor.org/rfc/rfc6585.html#section-4) for quota refusals
and 503 for bounded-state exhaustion. Finite
[Retry-After](https://www.rfc-editor.org/rfc/rfc9110.html#section-10.2.3) values
round waits up to whole seconds; impossible costs omit that header. Refusals use
`Cache-Control: no-store`, cancel unread rejected bodies and return no entity
for HEAD. Admitted request bodies are forwarded unchanged. Clocks moving
backwards are refused, and asynchronous classifiers are unsupported. Perform
asynchronous authentication first, then pass trusted identities/route context;
do not trust arbitrary client headers or raw paths as authorization.

Exported state is local to one middleware instance and resets on restart. Use a
shared atomic store to enforce one quota across replicas, and add application
authorization, CORS and durable accounting separately. The export neither
buffers bodies nor refunds admissions after handler failures. A lower-level
`createRateLimiter()` factory exposes `take(identity, nowMs)` and explicit
`reset()` for integration/testing.

Limits: 5 policies, 8 rules each, 8 scenarios, 300 requests per scenario, 128 keys
per rule, 128 distinct rolling timestamps per key, 10,000 units per request/rule,
2 MiB per project, 5 MiB/5,000 entries per HAR input and 16 MiB per report.
Offsets/window/refill periods are bounded to one day. Virtual origins range from
0 through 2100-01-01; valid processing clocks extend through the following day.

## Exploring distributed traces and latency budgets

Open **Quality → Distributed trace and latency studio**, choose **Load
distributed trace demo**, then **Evaluate all trace budgets**. Twelve spans
across five services and three traces demonstrate overlapping downstream calls,
an explicit error, events, a cross-trace link and a missing parent. All seven
demo budgets pass at exact boundaries. The studio is offline and independent of
the OpenAPI editor, including invalid input.

Import an [OpenTelemetry OTLP/HTTP JSON](https://opentelemetry.io/docs/specs/otlp/)
trace export or edit the source draft. The supported structure is
`resourceSpans[].scopeSpans[].spans[]`, with hexadecimal trace/span IDs,
numeric kind/status enums, typed `AnyValue` attributes, events and links.
Large nanosecond timestamps and int64 attributes must be decimal strings;
unsafe numeric timestamps/integers are rejected. Finite double attributes can
use JSON numbers. IDs normalize to lowercase for analysis while the original
source remains unchanged. Unknown fields are retained in source/project exports
and ignored by the analyzer. This is a bounded trace reader, not a complete
Protobuf schema validator or telemetry collector. Binary Protobuf, Jaeger,
live ingestion and automatic instrumentation are not implemented.

**Save and analyze trace edits** validates the entire project before adopting
the draft. Invalid imports/edits retain the saved capture and their text for
correction. Opening, importing, filtering and running budgets never fetch schema
URLs or contact a collector. Work stays in tab memory; export a project before
reloading. Imports discard previous analysis results and view filters.

Select a trace and inspect its waterfall. Search matches words across operation,
service, namespace, instrumentation scope and IDs; service/error filters and
100-span pages keep large captures navigable. Select a span to inspect its typed
attributes, events and links, jump to its captured parent, or follow a captured
link across traces. Service grouping includes both `service.namespace` and
`service.name`, defaulting to `unknown_service` when no string name exists.
Cross-service edges count captured parent/child relationships. Links retain
their own meaning and do not create fictitious call edges.

Timestamps stay decimal strings and arithmetic uses `BigInt`, including budget
comparisons. Elapsed time is the observed earliest start through latest end;
adding overlapping spans would double-count work. A span's exclusive time is
its duration minus the union of clipped direct-child intervals. Children
overlapping each other are counted once, and children outside their parent
contribute only their intersection. Missing parents, cycles, timing skew,
out-of-span events, unresolved links and reported dropped data receive explicit
diagnostics. Cyclic spans have unavailable exclusive time and cannot satisfy an
exclusive-time budget. These are observed timing estimates, not CPU time or a
guarantee that a partial capture contains all downstream work. Service sums can
overlap; P95 uses nearest-rank span duration. Errors count explicit OTLP ERROR
status, rather than inferring failure from HTTP attributes or child spans.

Add reusable budgets with optional exact service, operation and trace selectors
combined by AND. Metrics include maximum span duration, maximum exclusive time,
matched elapsed windows per trace, explicit errors, diagnostics and span counts.
Elapsed budgets take the maximum observed window among traces after applying
selectors. Duration thresholds accept six decimal places of milliseconds, down
to one nanosecond, and are inclusive. Counts are integers. Minimum matched-span
coverage defaults to one, so a vanished operation cannot silently pass a latency
check. Reports explain exceeded thresholds, missing coverage and unavailable
timing. Changing source/budget drafts blocks evaluation and exports until saved
or discarded; saving clears older budget results.

The [W3C Trace Context](https://www.w3.org/TR/trace-context/) workbench inspects
strict version-00 `traceparent` and bounded `tracestate` headers. New traces use
secure random nonzero IDs and clear vendor state. Child generation retains the
trace ID, creates a new span ID and sets sampled from the visible control. It
clears unknown flag bits. Vendor updates move an entry to the left and remove
whole rightmost entries when necessary to fit 32 entries/512 ASCII bytes. A
valid parent remains inspectable when tracestate is invalid, but child
generation requires that state to be corrected or cleared. Future traceparent
versions are outside this workbench's supported profile. **Use selected span
as trace context** creates headers from that span's IDs/sample flag with empty
vendor state. Headers are never applied automatically to existing API requests.

Raw OTLP, selected-span JSON, selected-trace OTLP slices and projects can contain
private attributes, events, IDs, absolute timestamps and status messages. Slices
retain matching resource/scope metadata and unknown fields; selected-span JSON
is the normalized inspection view. Context exports include raw header values.
The analysis report omits those values and retains relative timings, service
names/namespaces, diagnostic codes and budget metadata. User-defined names may
themselves contain sensitive information.

**Download offline HTML waterfall** exports every span in the selected trace,
independent of active view filters. Open the file locally to search operations,
filter services/errors, inspect timing details and print the waterfall without
network or storage access. It includes operation/service labels, relative
timings, parent indexes and diagnostic codes, while excluding raw IDs, absolute
times, attributes, events and status messages. Untrusted labels are rendered as
text. The application UI is English/Russian; standalone viewer labels are English.

Limits: 1,000 spans, 100 resource/scope groups per container, 64 attributes per
list, 50 events/links per span, 30 budgets and 2 MiB per OTLP input or project.
JSON is bounded to 100,000 nodes/depth 64 and typed attributes to 12,000 values
with bounded depth. Graph analysis handles parent chains and cycles iteratively.
Source and project byte limits apply separately; serialization overhead and
budgets also count toward the project limit.

## Verifying webhook signatures and replay policies

Open **Testing → Webhook signature and replay studio**, choose **Load webhook
security demo**, then **Rehearse all webhook deliveries**. Twelve synthetic
deliveries cover valid signatures, changed bodies and signed IDs, stale/future
timestamps, old/new key rotation, binary bodies and duplicate deliveries. The
demo uses public test secrets. This studio is entirely offline; it never sends
webhooks, opens a listener or changes the OpenAPI editor, and remains available
when the editor contains invalid input.

The supported signing profiles are
[GitHub HMAC-SHA256](https://docs.github.com/en/webhooks/using-webhooks/validating-webhook-deliveries),
[Stripe v1 HMAC-SHA256](https://github.com/stripe/stripe-node/blob/master/src/Webhooks.ts)
and [Standard Webhooks v1 HMAC-SHA256](https://github.com/standard-webhooks/standard-webhooks/blob/main/spec/standard-webhooks.md).
Verification uses Web Crypto's HMAC verification operation. Unknown signature
versions never authenticate a delivery. Standard Webhooks asymmetric `v1a`
signatures and Svix-prefixed header aliases are outside this implementation.
These are bounded signing-format profiles, rather than complete provider SDKs
or business-event validators.

Choose a key slot and paste its secret, or **Generate local test secret**.
GitHub and Stripe use the entire literal UTF-8 secret; Stripe's `whsec_` prefix
is part of that secret. Standard Webhooks decodes the Base64 portion after its
optional `whsec_` prefix. Its decoded key must be 24–64 bytes. Generated secrets
are for fixtures and do not configure a provider. Profiles explicitly allow
key slots, and disabled or unavailable slots cannot authenticate deliveries.
The signing control normally uses the selected permitted key, falling back to
the first available permitted key; enable the rotation option to include every
active permitted key for Stripe/Standard Webhooks. GitHub signs with one key.

Enter an exact UTF-8 payload or **Import original payload file as Base64**.
Original file imports retain binary bytes, CRLF, BOM and non-UTF-8 data. Changing
the representation selector does not convert the current text. The signature
covers the raw bytes without JSON parsing, formatting or decompression. Edit
the fixture signing timestamp and Standard Webhooks message ID, then **Sign
webhook delivery draft**. This updates the headers draft. Save the edits before
sequence replay or export. **Inspect webhook signature and freshness** can
check unsaved drafts, and marks older inspections stale when drafts or secrets
change. It does not consume an identity from a replay store.

Receiver profiles independently configure maximum timestamp age, future clock
skew and whether fresh authenticated time is required. Zero age/skew means an
exact boundary, rather than disabling checks. Timestamp headers must contain
canonical integer Unix seconds; duplicate Stripe timestamps are rejected.
Future-time checks are an explicit studio policy and can be stricter than a
provider SDK. Signature validity and freshness are reported separately.
GitHub signs only the body: its delivery/event headers cannot establish a
trusted event identity or freshness, and requiring signed time rejects that
profile's deliveries.
GitHub signatures have no authenticated expiry; duplicate suppression there is
limited to the configured body-identity retention window.

Each sequence run creates empty replay stores per profile, orders deliveries
by arrival offset and preserves source order for equal offsets. Only signatures
accepted by the profile's freshness requirements can reserve an identity.
Standard Webhooks can deduplicate by authenticated message ID. Any profile can
instead deduplicate by the SHA-256 digest of exact authenticated body bytes,
or explicitly disable replay checks. Body deduplication ignores unsigned
delivery headers, re-signing and key rotation, but identical bodies can also be
different legitimate business events. Retention is configurable; expired
identities are removed before the next arrival, and full stores reject new
identities without evicting live entries. This models bounded acceptance and
does not guarantee exactly-once business processing or persistence.

Save a project to retain receiver policies, key-slot metadata, raw captured
deliveries and expected accepted/rejected/duplicate/capacity outcomes. Imports
clear session secrets and previous results, ignoring injected secret/result
properties. Session secret values are never included in the studio's exports.
Projects and signed fixtures can still contain private bodies, captured headers
and signatures. Reports omit these values, signed message IDs, absolute times
and replay fingerprints; user-defined IDs/names, selected slot IDs, verdicts
and counts remain. **Forget all webhook session secrets** also cancels pending
operations and clears previous results.

HAR imports append POST text captures to the selected receiver profile without
retaining request URLs. Ambiguous headers, form parameters, compressed captures
and mismatched declared byte lengths are skipped. Captures can alter payload
bytes, so prefer original payload files when verifying actual deliveries.
Imported arrivals start at offset zero and their expectations need review.

**Download standalone webhook verifier** exports a dependency-free `.mjs`
module for the selected saved profile, without session secrets or payloads:

```js
import { createWebhookVerifier } from "./webhook-verifier.mjs";

const verify = createWebhookVerifier({
  secrets: { "standard-key": process.env.WEBHOOK_SECRET },
  timeoutMs: 5000,
});

// A verification-only diagnostic endpoint, not an event processor.
export async function POST(request) {
  const result = await verify(request); // Read original bytes before body parsing.
  if (!result.accepted) return new Response("Rejected", { status: 401 });
  return Response.json({ verified: true, bytes: result.body.length });
}
```

The verifier accepts Fetch `Request` objects, bounds raw reads and crypto waits,
responds to cancellation, and returns body bytes only after acceptance. It does
not parse or process business events, enforce routes/tenant authorization,
decompress bodies, or implement a replay store. Add a durable atomic idempotency
reservation with your application's retry/recovery rules before business
effects. Deploy through your preferred Fetch-compatible adapter in an
environment with Web Crypto. Runtime secret IDs must match the exported slots.

Limits: 8 key slots, 8 profiles, 40 deliveries, 256 KiB per decoded body, 32 KiB
of captured headers, 16 signatures per delivery, 2 MiB per project, 4 MiB per
HAR input, and 500 replay entries per profile. Virtual clock starts range from
0 through 2100-01-01; arrival offsets are 0–86,400 seconds. Exported request
timeouts are configurable from 100 to 30,000 ms. Work stays in tab memory.

## Exploring and testing JSON-RPC APIs

Open **Testing → JSON-RPC and OpenRPC studio**, choose **Load JSON-RPC lifecycle
demo**, and **Run all RPC regression cases**. Seven offline examples cover
successful calls, responses arriving out of order, numeric and string IDs,
notifications, application errors, unknown methods, duplicate responses and ID
confusion. No request is sent by loading the demo or running regression cases.
The studio works independently of the OpenAPI editor, including invalid input.

Import an [OpenRPC 1.x](https://spec.open-rpc.org/) JSON contract or edit the full
source. Unknown metadata is retained in contract/project exports. The explorer
resolves local method, content-descriptor and schema references; unresolved,
cyclic and external references are reported without fetching them. Select a
method, generate named or positional parameter samples, edit the values, and
replace or append to the request draft. Numeric builder IDs advance after each
call. Samples cover common shapes and may need editing to satisfy constraints.
Importing a contract retains the current HTTP endpoint; adopting a contract's
first absolute HTTP server URL is an explicit action.

The [JSON-RPC 2.0](https://www.jsonrpc.org/specification) inspector distinguishes
numeric, string and explicit `null` IDs, correlates batch results by typed ID
rather than position, and diagnoses missing, unknown and duplicate responses.
Calls require unique IDs within the frame. Numeric IDs must be safe integers;
fractional or unsafe numeric IDs are outside this client's supported profile.
Omitting the ID creates a notification; an explicit `null` ID is a call and
produces a warning. Notifications require an empty response entity, rather than
an empty JSON array. An empty response does not confirm application handling.
Falsy results such as `0`, `false`, `null` and empty strings remain inspectable.

Contract checks support common type, object, array, required-property, enum,
constant and size/numeric constraints, with a shared work budget. Unsupported
patterns, formats, compositions and other keywords produce a **partial check**;
unresolved schemas remain unchecked. This is a bounded advisory subset, not a
full OpenRPC meta-schema or JSON Schema validator. Regression cases can require
all supported checks to complete. Partial and unknown checks cannot satisfy
that requirement. Error payloads are checked for their JSON-RPC envelope, not
against method result schemas.

Edit static result/error fixtures by method and **Save RPC edits**, then
**Rehearse current RPC request offline**. Fixtures ignore parameter values and
never execute application code or fall back to live traffic. Unmatched calls
return `-32601`; notifications produce no response. Inspect pasted exchanges,
or save a received response and capture the snapshot as a regression case.
Recording exact result values as assertions is optional. Assertions use
zero-based request indexes, so response reordering does not change their
meaning. Cases can use current mock fixtures or a saved response, expect an
invalid exchange or an RPC error code, and check exact result values with object
key order ignored. Reports retain decisions and counts, while omitting URLs,
RPC ID values, parameters, results, error messages/data, schema instance paths
and assertion literals. Case IDs, case names and method names remain visible.

**Send live JSON-RPC POST** explicitly sends the saved frame using session-only
HTTP headers. Browser CORS must allow the API and any custom headers. Ambient
cookies, redirects, retries and HTTP caching are disabled. The live client
requires a JSON media type for nonempty responses, enforces UTF-8 and byte/time
limits, and keeps HTTP error response bodies for separate protocol inspection.
Cancel stops waiting and discards late results; the server may already have
processed the request. Headers are omitted from every export and cleared when
the endpoint origin changes or a project loads. Same-origin path changes retain
them. There is no automatic token handoff from other tools.

Use **Download standalone RPC mock handler** to export a dependency-free `.mjs`
module containing the saved method fixtures:

```js
import { createJsonRpcMockHandler } from "./rpc-mock-handler.mjs";

const rpc = createJsonRpcMockHandler({ timeoutMs: 5000 });
const response = await rpc(
  new Request("https://local.example/rpc", {
    method: "POST",
    body: JSON.stringify({
      jsonrpc: "2.0",
      method: "math.add",
      params: [1, 2],
      id: 1,
    }),
  }),
);
```

The export also provides a default `{ fetch }` worker-style handler. It checks
wire envelopes, handles parse/invalid/unknown-method errors, suppresses
notification responses and bounds request reads; it does not validate OpenRPC
schemas or implement parameter-dependent methods. Deploy it through your
preferred Fetch adapter. Add server-side authorization and CORS separately as
needed. Request/response, contract, project, POSIX cURL and mock-handler exports
can contain private values. The cURL export omits session headers. Work stays in
tab memory; export a project to retain it across reloads. Imports discard prior
inspection/regression results and cannot import executable code.

Limits: 100 methods, 40 parameters per method, 30 requests per batch, 50 method
fixtures, 30 regression cases, 256 KiB per request/response, 1 MiB per contract
and 2 MiB per project. Schema checks share 10,000 steps per exchange, depth is
bounded, and each check retains at most 50 issues. Live timeouts range from
100 to 30,000 ms. Streaming RPC, WebSocket transport, remote references,
parameter-dependent mocks and automatic retries are outside this studio's scope.

## Designing and testing browser CORS policies

Open **Testing → CORS policy studio**, choose **Load browser CORS lifecycle
demo**, then **Rehearse all CORS scenarios and policies**. The ten combinations
cover simple requests and browser modes, preflight reuse and expiration,
credentialed responses, captured-header failures, HTTP error visibility and
explicit Authorization permission. The studio is independent of the OpenAPI
editor and remains available when that editor contains an invalid document.

Edit named policies with exact allowed HTTP(S) origins, preflight methods,
allowed request header names, exposed response header names, credential
permission and Max-Age. Origins are normalized to their serialized form; paths,
queries, userinfo and fragments are rejected. `*` must be the sole origin when
used. The literal `null` explicitly permits opaque origins. An empty origin list
grants no cross-origin access. Copy policies to compare alternatives against the
same browser request sequence.

Each request case records a caller origin, exact target URL, method, Fetch mode,
ambient credential mode, application headers, relative schedule and browser
partition label. Supply separate preflight and actual-response fixtures, HTTP
statuses and delays. Status zero models a network failure; bodies for zero,
204, 205, 304 and preflights must be empty. **Save CORS edits** validates the
whole change atomically and retains invalid text for correction. Save or discard
edits before switching cases/policies, running or exporting.

By default, each fixture generates CORS metadata from the replay policy while
retaining application headers and merging Vary. This replaces any supplied
Access-Control fields. Disable that fixture's generation checkbox to inspect
captured response headers exactly, including absent or malformed permissions.
Browser-controlled application headers such as Cookie, Origin, Host and Sec-*
are reported as unsupported inputs; they are not silently dropped. Set the
ambient credential mode instead of typing Cookie. Explicit Authorization is an
application header and remains present even with credential mode omit.

The simulator implements the core HTTP CORS algorithms from the
[WHATWG Fetch Standard](https://fetch.spec.whatwg.org/#http-cors-protocol): exact
origin/credential checks, safelisted request methods and byte values, generated
OPTIONS checks, case-sensitive method grants, case-insensitive header grants,
explicit Authorization permission, and script-visible response filtering.
Credential mode include does not itself force preflight; wildcard origin and
wildcard permission/exposure semantics change for credentialed requests.
Preflights carry no Cookie or Authorization values. Set-Cookie is hidden from
scripts even when explicitly named in exposed headers. Same-origin responses
remain readable, and successful CORS checks also allow reading HTTP error
statuses. Cross-origin no-cors responses are modeled as opaque.

Successful preflights create method/header grants keyed by partition, caller
origin, exact URL and credential permission. Each policy/scenario starts with an
empty cache. The configurable Max-Age cap models an imposed browser limit; it
is not a claim about any particular browser version. Zero disables caching.
The cache uses a default five-second lifetime when Max-Age is absent/invalid,
expires grants at the exact boundary, and evicts its oldest grants at capacity.
Credentialed grants can satisfy non-credentialed requests, while the reverse
requires a new preflight. Failed CORS exchanges clear matching grants. Changing
partition labels isolates otherwise identical requests. Scheduled requests wait
for previous modeled responses; their configured delays determine network wait.

Compare readable, blocked, opaque and unsupported outcomes, actual request
attempts, preflight requests, cache reuse and modeled wait. Click a timeline row
to inspect generated request/preflight headers, server response metadata and
the status/body/headers visible to the script. Search supports multiple terms;
Escape clears it while retaining the outcome filter. Cache grants can be
inspected separately. Optional outcome, preflight and script-status expectations
plus blocked-request/preflight/wait budgets define pass/fail. A passed test may
intentionally expect a CORS refusal.

**Download Fetch CORS middleware** exports a standalone `.mjs` module containing
only the selected public policy and a `withCors` wrapper. It answers preflights,
merges Vary and replaces old CORS metadata on ordinary application responses,
preserving their HTTP status, headers and body stream. Additional handler
arguments and its invocation context are forwarded. It requires standard Fetch
Request/Response/Headers APIs; no dependency or server is installed by the studio.
For example, in a Fetch-compatible server or worker:

```js
import { withCors } from "./cors-middleware.mjs";

export default {
  fetch: withCors(async (request, env, context) => {
    return Response.json({ ok: true });
  }),
};
```

Mount a separate exported wrapper per route group when policies differ.
Credential/wildcard findings must be resolved before middleware export; broken
policies remain editable and can still be rehearsed. The exported policy and
its arrays are immutable. Handler failures remain application failures.

CORS is not server authorization. Ordinary requests from disallowed origins
still reach the wrapped application; the browser refuses response access.
Allowed-method lists govern preflights and do not prohibit simple GET/HEAD/POST
requests. Keep normal authentication, authorization and application method checks.

**Export CORS project** retains the editable fixtures, including possible private
values. **Download CORS decision report** omits URLs, origins, partition labels,
header names/values and bodies; project/case/policy names and IDs remain. No work
is persisted into browser storage, API credentials or request history. Near-limit
projects export compact JSON when indentation would exceed the import limit.

This is a bounded HTTP CORS model, not a full browser network stack. It excludes
redirect chains, cookie storage/third-party-cookie restrictions, CSP, mixed
content, CORP/ORB, service workers and browser-specific extensions. Strict input
checks expose inputs browsers would otherwise filter. Limits are 5 policies,
10 scenarios, 100 requests per scenario, 256 grants, 64 KiB per response body,
32 KiB of header data, 2 MiB per project, seven days of schedule offsets and
60 seconds per modeled response delay. Rehearsal performs no network I/O.

## Testing HTTP cache behavior

Open **Testing → HTTP cache studio** and choose **Load HTTP cache lifecycle
demo**, then **Run all cache scenarios and policies**. Ten independent
policy/scenario combinations exercise freshness and renewal, language variants,
cache-only misses, origin outages, successful write invalidation, private data,
and different shared-cache lifetimes. The studio is available even when the
OpenAPI editor contains an invalid document, and does not modify that document.

Each scenario supplies an ordered request timeline and optional origin fixtures.
Edit a request's URL, method, headers, schedule, expected decision/status and
origin response, network failure or absent fixture. A cache hit does not consume
the supplied origin fixture. An absent fixture fails if a modeled origin request
is necessary; it never triggers network traffic. **Save cache edits** validates
the project atomically. Invalid edits remain available for correction. Save or
discard edits before changing selection, running, importing or exporting.

Policies choose a private or shared cache, entry capacity, cached-body limit,
optional Last-Modified heuristic and stale-if-error support. Add a copy of a
policy and enable its **Override origin Cache-Control** setting to compare a
candidate server policy against the same request sequence. The replacement
applies to every origin fixture, including 304 responses; an empty replacement
removes Cache-Control directives. Each scenario/policy pair starts empty and
does not share representations with other pairs or the real browser cache.

The model follows the relevant rules in
[HTTP Caching (RFC 9111)](https://www.rfc-editor.org/rfc/rfc9111.html):

- Freshness prefers shared `s-maxage`, then `max-age`, then `Expires`. Age accounts
  for Date, upstream Age, response delay and resident time. Optional heuristic
  freshness uses 10% of time since Last-Modified, capped at one day.
- URL and exact `Vary` request values select representations. Missing and empty
  request fields differ. Invalid or wildcard Vary prevents storage. Changing the
  Vary field set removes obsolete variants for that URL.
- Private responses stay out of shared caches. Authorized shared requests need
  explicit permission. Request no-cache, max-age, min-fresh, max-stale and
  only-if-cached affect reuse. This model conservatively bypasses lookup and
  storage for request no-store; existing entries remain.
- ETag and Last-Modified generate conditional requests. A usable 304 merges
  metadata while retaining the stored body/status. Successful unsafe methods
  invalidate target entries and same-origin Location/Content-Location entries.

[RFC 5861 stale-if-error](https://www.rfc-editor.org/rfc/rfc5861.html) can supply
a stale representation after network errors or 500/502/503/504, within the
allowed window at response completion. The model conservatively respects
no-cache, must-revalidate and shared proxy-revalidate/s-maxage restrictions.

**Import HAR as cache project** creates a new project from up to 100 supported
HAR entries. It retains request and response headers, URLs and decoded text
bodies, including possible credentials. UTF-8 base64 content is decoded; binary
content is rejected. Missing bodies are modeled as empty text and counted in
import feedback. Inspect missing bodies before evaluating bandwidth budgets.
Unsupported methods are skipped. Client conditional headers remain intact and
therefore bypass automatic cache lookup; remove them in the editor when you
want the model to generate its own validators. A capture that starts with a
bare 304 cannot reconstruct an earlier cached body.

Compare origin request counts, body bytes, hit percentages, successful
revalidations, origin wait, errors, evictions and invalidations. Hit percentage
counts fresh/stale cache hits, including stale fallback; a 304 is recorded
separately because it contacts the origin. Origin wait includes modeled fixture
delays; body-byte metrics count decoded UTF-8 text rather than wire compression
or headers. Date fields use the modern IMF-fixdate HTTP format with GMT; invalid
dates are ignored. Click a timeline request to inspect its decision reasons, generated
conditions, effective headers/body and freshness. Expand **Stored cache entries**
to inspect the final representations and their Vary keys. Search supports
multiple terms; Escape clears the search while retaining the decision filter.

Set per-scenario minimum hit percentage and maximum origin requests, origin body
bytes and errors. Optional per-request expectations also determine pass/fail.
**Download cache decision report** excludes URLs, headers, validators, bodies
and override literals; names and IDs remain. Project and effective-response
downloads contain their actual data. Projects live only in tab memory; export
and import JSON to resume later. No credentials are copied into API auth,
request history or browser storage.

This is a bounded, sequential educational model: scheduled requests wait for
previous modeled origin responses to finish. It caches complete GET text
representations, bypasses HEAD, ranges and client preconditions, and does not
simulate background stale-while-revalidate, HEAD freshening, partial-content
assembly, cache hierarchies, request collapsing, network partitions or CDN
vendor extensions. Unknown and extension HTTP status codes pass through without
storage, even with explicit freshness directives. Qualified private/no-cache directives are conservatively
handled as unqualified directives. Duplicate/malformed Cache-Control prevents
storage; a non-cacheable replacement discards its selected older entry.

Limits: 5 policies, 10 scenarios, 100 requests per scenario, 100 stored entries,
128 KiB per response body, 32 KiB of headers and 2 MiB per project/HAR import.
Schedule offsets cover seven days, and each origin delay is at most 60 seconds.
Replay is deterministic and sends no HTTP requests.

## Obtaining API tokens with OAuth

Open **Testing → OAuth authorization studio**. It obtains API access tokens for
public clients alongside the existing manual API authentication controls. It
does not sign you into RSSwag, change your app account, or validate OpenID
Connect identities. Existing REST, streaming, SOAP, GraphQL, gRPC, and other
tools remain available. The studio also works when the OpenAPI editor is invalid;
token handoff requires a compatible scheme in a valid current document.

Start with **Run offline OAuth lifecycle demo**. Synthetic responses and a
virtual clock exercise device authorization pending, `slow_down`, successful
token issuance, and refresh-token rotation without network traffic. The token
view masks values by default, and the protocol journal shows the sequence.
Synthetic tokens cannot be copied as live access tokens or applied to API
authentication. The demonstration preserves your saved public-client profiles.

Configure a public-client profile with its exact issuer, client ID, requested
space-separated scopes, authorization/token endpoints, optional device and
revocation endpoints, and HTTP timeout. Resource and provider-specific audience
parameters are optional. Ten profiles can be saved in a portable public project.
Changes must be saved or discarded before switching or running. Saving or
changing the selected profile clears its current token session and matching
credentials previously applied by this studio.

**Fetch authorization-server metadata** uses the
[RFC 8414 discovery path](https://www.rfc-editor.org/rfc/rfc8414.html), including
issuer path segments. An optional metadata URL can select another discovery
path, such as an OpenID configuration path, on the same issuer origin. It must
return the exact configured issuer string, including any trailing slash.
Advertised client-auth methods must include `none` and advertised PKCE methods
must include `S256`. You can also paste a metadata JSON object. Returned
endpoints become pending edits for review and omitted endpoints are cleared,
so stale device/revocation URLs are not retained. Review and save before use.
Metadata never causes an authorization or token request automatically.

For authorization code with [S256 PKCE](https://www.rfc-editor.org/rfc/rfc7636.html):

1. Register the **exact displayed redirect URI**, including its issuer-bound
   `as` query parameter, with that provider's public client. Keep the default
   callback issuer check enabled when supported. Each issuer gets a distinct
   URI; use exact registration instead of wildcard redirect matching.
2. Save the profile, then choose **Authorize with PKCE popup**, or **Prepare
   PKCE authorization link** to open/copy the URL yourself. A fresh 256-bit
   state and verifier are generated with browser cryptography. The verifier
   stays in memory; only its SHA-256 challenge enters the authorization URL.
3. Complete the provider's normal browser consent/login flow. The popup has
   its opener removed before navigation. The standalone callback page clears
   its query string, has no external assets, and delivers through a
   state-bound same-origin `BroadcastChannel`. It uses no browser storage.
4. If automatic delivery is unavailable, use **Copy callback URL** on that
   page and paste the original URL into **Session-only callback URL**, then
   **Validate callback and exchange code**. The studio clears the pasted URL
   after submission. If clipboard access is denied, the callback page selects
   a read-only URL field for manual copying. A blocked popup leaves the prepared authorization link
   available for manual use.

The callback must match the original origin/path, issuer-bound query, state,
and any required `iss` value. Duplicate security parameters, implicit token
responses/fragments, mismatched issuers, expired state, and replayed codes fail
before exchange. State is valid for five minutes. Codes are consumed once and
are not automatically retried after an exchange failure. The callback page
does not reflect query credentials into its HTML, loads no third-party assets,
and sends `no-store`, `no-referrer`, and restrictive CSP headers.

The [OAuth security BCP](https://www.rfc-editor.org/rfc/rfc9700.html) recommends
issuer identification for clients using multiple authorization servers. The
studio checks a returned [`iss`](https://www.rfc-editor.org/rfc/rfc9207.html)
even when the requirement is disabled. For a legacy provider that does not
return `iss`, you may explicitly disable the requirement; keep the
issuer-specific redirect registration exact and use trusted provider/client
configuration. An issuer requirement advertised in metadata is retained when
that metadata is applied. Provider endpoint configuration remains a trust
decision; importing a profile does not authenticate a provider.

For the [device authorization grant](https://www.rfc-editor.org/rfc/rfc8628.html),
choose **Request device authorization**, verify the displayed user code on the
provider's verification page, then **Poll device authorization**. The private
device code is never displayed or exported. Polling waits before its first and
every subsequent request, uses the supplied interval or the five-second
default, and adds five seconds for each `slow_down`. Denial and terminal errors
stop the run. Network failures/timeouts stop polling and increase its delay for
manual resumption. Cancellation preserves a still-valid grant, and a cancelled
in-flight poll still reserves its interval before another attempt. Grant expiry
and a five-minute polling budget bound the run; each final request is capped to
the remaining budget. `verification_uri_complete` is ignored: the user code is
verified explicitly on the standard verification page.

Successful token responses must contain a supported Bearer access token. Values
are masked until **Reveal session token values** is selected. The view shows
granted scopes and remaining lifetime, or explicitly reports an unknown expiry.
Expired tokens cannot be handed off. **Refresh OAuth access token** is explicit;
there is no background refresh. A new refresh token replaces the old value;
omitting it retains the existing refresh token and omitting scope retains the
previously granted scope. Failed refreshes preserve the previous session values.
ID tokens and unknown response fields are ignored, and DPoP/sender-constrained
tokens are rejected.

**Revoke access token** or **Revoke refresh token** posts a
[revocation form](https://www.rfc-editor.org/rfc/rfc7009.html) and clears the
local tokens after a successful response. **Forget OAuth session credentials**
clears local session work without sending revocation traffic. Refresh and
revocation can change server state; cancelling a request cannot undo work
already performed by the server.

To use a token, select an OAuth, OpenID Connect, or HTTP Bearer scheme under
**API authentication target**, then **Use live token for selected API scheme**.
Only that existing session credential is replaced. No API call is sent by
handoff. Refresh does not update an already-applied credential automatically;
apply again when ready. Forget, successful revocation, and profile changes
remove owned credentials only while their token and credential settings still
match. Unrelated, disabled, or manually edited credentials are preserved. You
can still use the existing authentication manager to paste or clear credentials
directly; its prior behavior is unchanged.

Live metadata, device, token, refresh, and revocation requests use browser Fetch
with CORS, omitted ambient cookies, no caching, and rejected redirects. The
provider's interactive authorization page uses normal browser navigation and
its own login session. Use HTTPS; HTTP is allowed only for loopback development
hosts (`localhost`, `127.0.0.1`, and `[::1]`). Public-client requests send a client
ID without a client secret. Confidential clients, client-credentials/password/
implicit grants, arbitrary custom token-request headers, `form_post` callbacks,
OIDC login/ID-token verification, and DPoP are not implemented. Provider CORS and
public-client registration must permit the selected flow.

Profiles export only public configuration, not tokens, state, codes, device
grants, callback URLs, or verifiers. Unknown imported credential/session fields
are discarded. Profile names, client IDs, URLs/query values, scopes, and
resource/audience values are still user-provided metadata: review them before
sharing. Session reports omit credential values, authorization URLs, callback
URLs, provider error descriptions, and endpoint URLs; profile IDs/names and
known protocol event/error codes remain. Explicit clipboard actions copy a
prepared authorization URL or a usable live access token. No credentials are
written to local/session storage or RSSwag login cookies.

Work stays in tab memory. Closing the panel preserves the session and active
flow; leaving the workspace disposes requests, channels, and popup monitors.
Reloading loses token/PKCE state, so start a new flow afterward. Limits are ten
profiles, 128 KiB per project, 64 KiB per response or encoded request form,
100–30,000 ms per request, device grants up to 15 minutes, a five-minute polling
budget, and the latest 200 protocol events. OAuth flows never run merely because
the studio was opened, a profile imported, or a schema changed.

## Working with SOAP services

Open **Design → SOAP contract studio** to work with WSDL-based services alongside
the existing REST, GraphQL, gRPC, WebSocket, streaming, and collection tools. The
studio remains available when the OpenAPI editor is invalid and never changes
its contents, request history, saved environments, or login credentials. Work
stays in tab memory: closing the panel preserves it and any active task, leaving
the workspace cancels requests, and reloading clears the work. Export a project
to retain its contract, active request draft, namespace bindings, and cases.

**Load SOAP customer demo**, then **Run all SOAP response cases**. All five cases
should pass: SOAP 1.1 and 1.2 success responses, faults for both versions, and an
intentional malformed-XML rejection. The demo includes a named complex type,
an enumeration, a required attribute, and an optional field. Loading, importing,
generating, inspecting, and replaying do not send network traffic.

Paste a [WSDL 1.1](https://www.w3.org/TR/2001/NOTE-wsdl-20010315) document or use
**Import WSDL file into draft**, then **Create SOAP project from WSDL (replaces
studio work)**. This explicit action replaces only the SOAP studio project.
Malformed contracts leave the current project and draft intact. Service ports,
binding versions, operation names/actions, message references, and inline global
elements are available in the operation inventory. External WSDL/XSD imports,
includes, and redefinitions are reported and never fetched. Reference resolution
uses namespace URIs and local names rather than fixed prefix spellings.

Select an operation to generate a pending request draft; save or discard it
before another operation is selected. **Generate SOAP request template** can
include optional fields. Templates support locally resolved inline or named
simple/complex types, sequence/all groups, element references, up to three
required repeated occurrences, simple enumerations, fixed/default values,
unqualified attributes, and common simple/complex type extensions. Local element
qualification follows the containing schema. Required recursive definitions,
unsupported structures such as choices, and unresolved types stop generation
instead of silently inventing a complete request. You can edit raw XML manually
when the document/literal binding is supported.

Templates are examples, not XSD validation: all facets, business constraints,
identity constraints, and required-field/type checks are not enforced. **Check
SOAP request envelope** verifies its version, structure, and input wrapper
against the selected operation. The reader supports request/response
document/literal SOAP bindings with one selected element message part; it does
not implement RPC/encoded styles, declared SOAP binding headers, WSDL 2,
attachments/MTOM, WS-Security generation or verification, or external schema
resolution. Contract QName references and assertion paths use ASCII XML names.
Manually authored SOAP XML headers are preserved in message/project exports.

For live execution, save an absolute HTTP(S) endpoint, action, request XML, and
timeout, then **Send live SOAP request**. This performs a POST and may change the
remote service. Browser CORS must allow the endpoint and request headers. The
studio sends explicit session HTTP headers, omits browser credentials/cookies,
disables redirects and caching, and has no automatic retries. Request XML must
match the operation's SOAP version and input wrapper before traffic starts.
[SOAP 1.1](https://www.w3.org/TR/2000/NOTE-SOAP-20000508/) uses `text/xml` with a
quoted `SOAPAction`; [SOAP 1.2](https://www.w3.org/TR/soap12-part2/) uses
`application/soap+xml` with an action parameter when provided. These binding
headers are controlled by the studio. SOAP 1.2 WSDL actions are required by
default unless `soapActionRequired` is explicitly false; a required action must
be present in the contract and the saved request. UTF-8 response bodies are bounded and read
incrementally. HTTP 500 fault bodies remain available for inspection. Wrong
response media types, network failures, size limits, deadlines, and cancellation
produce localized feedback. **Cancel SOAP task** stops an active live request.

The inspector shows the original XML, a namespace-aware payload tree, and
decoded SOAP faults. SOAP 1.2 fault details include nested code/subcode values,
multiple translated reasons, role, and detail text. Tree names use `{URI}local`
notation, attributes retain their own namespace identities, and scalar text
stays a string. XML is never inserted as executable HTML. The inspector expects
one payload element inside Body, with an optional Header before Body; it is not
a general SOAP/XSD conformance validator.

Add editable response cases or **Save live SOAP response as case**. A case
records its operation, HTTP status, exact response XML, expected
success/fault/invalid outcome, and up to 20 assertions. Bind prefixes to namespace
URIs in **Assertion namespace prefixes (JSON object)**, for example
`{"c":"urn:rsswag:customers"}`. A response may use different prefixes without
breaking the checks:

```json
[
  {
    "name": "Customer ID",
    "path": "/c:GetCustomerResponse/c:customer/c:id",
    "operator": "equals",
    "expected": "0",
    "trim": true
  },
  {
    "name": "Active attribute",
    "path": "/c:GetCustomerResponse/c:customer/@active",
    "operator": "equals",
    "expected": "false",
    "trim": true
  }
]
```

Paths start at the payload element and support named child steps, one-based
per-parent sibling indexes such as `c:item[2]`, and a final attribute step such
as `@id`. Unprefixed names match no namespace. This is a bounded path grammar;
wildcards, descendant axes, arbitrary predicates, functions, and XPath execution
are unsupported. Operators are `exists`, `absent`, `equals`, `contains`, and
`count`; the last uses a nonnegative integer string. Equality/contains require a
nonempty selection and apply to every selected text value. `trim` removes outer
whitespace. Intentionally invalid-envelope cases must have an empty rules array.

Offline replay checks the SOAP version, expected outcome, documented output
wrapper for success messages, HTTP 2xx for successful payloads, and path rules.
Faults can use HTTP error statuses. **Run all SOAP response cases** runs the saved
suite without executing service logic. Cancellation preserves finished results
and marks partial suite coverage. Results distinguish outcome, wrapper, HTTP,
and path-check failures. Draft changes must be saved or discarded before
switching, importing, running, or exporting; invalid saves retain pending work.

Download original request/response XML, a POSIX-shell cURL command, the operation
inventory, a portable project, or a regression report. cURL and project exports
exclude HTTP session headers. Projects and messages can still contain endpoint
query values, SOAP XML credentials, payloads, and expected assertion values.
Reports omit endpoint URLs, message/fault values, and assertion literals, but
retain case names and operation IDs, including their namespace metadata. Review
all exports before sharing. Unsupported or unknown imported metadata and
results are discarded; failed project imports leave the existing work intact.

Limits are 512 KiB per XML document, 10,000 elements, 100 attributes per element,
depth 48, 100 discovered operations, 20 saved cases, and 2 MiB per project. Live
requests have a 100–30,000 ms deadline. Templates additionally cap recursive
expansion depth and generated element count. Inspector previews show the first
16,000 characters; message exports preserve the complete source. DTD/entity
declarations and processing instructions are rejected; declaration-like text in
CDATA/comments remains ordinary data. No contract, key, or schema URL is fetched
automatically.

## Collecting paginated APIs

Open **Testing → API collection studio**. This independent tool walks paginated
JSON APIs and assembles their records into a dataset. It remains available when
the OpenAPI editor is invalid and never changes the editor, existing request
environments, authentication, or request history. Plans, fixtures, results, and
explicit live headers stay in tab memory. Closing the panel preserves the work;
leaving the workspace cancels requests, and reloading clears it. Export a project
to retain its definitions and fixtures.

Start with **Load five-pattern pagination demo**, then **Run all offline
collection plans**. All five plans should pass, each collecting three unique
records from three pages with one duplicate. The demos cover:

| Strategy      | Continuation                                                                 | Completion                             |
| ------------- | ---------------------------------------------------------------------------- | -------------------------------------- |
| HTTP Link     | One `rel=next` target, resolved against the current URL                      | No applicable next relation            |
| JSON next URL | A relative or absolute URL at the configured JSON Pointer                    | Missing, null, or empty continuation   |
| JSON cursor   | A string or number at the configured pointer, encoded into a query parameter | Missing, null, or empty cursor         |
| Page number   | Initial page plus one for each continuation                                  | Empty page, or short page when enabled |
| Offset        | Initial offset plus the configured page size                                 | Empty page, or short page when enabled |

Set the **Items JSON Pointer** to the response array, such as `/items`, `/data`,
or an empty pointer for a root array. Configure the exact query parameter names
and page size used by the API. Page-size parameters are optional. Link/URL/cursor
plans permit empty intermediate pages while a continuation exists. Relative
links follow the [HTTP Web Linking model](https://www.rfc-editor.org/rfc/rfc8288.html);
links with an `anchor` context are ignored, and ambiguous next targets fail.

Choose a duplicate policy: keep all records, retain the first identity, replace
its value with the last occurrence while retaining its position, or fail on a
duplicate. Identity pointers are relative to each item; identities must exist
and be JSON scalars. Number `1` and string `"1"` are different identities. Set
expected collected-count and duplicate budgets, and optionally add up to 20
body assertions applied to every collected record:

```json
[
  {
    "name": "ID exists",
    "target": "body",
    "path": "/id",
    "operator": "exists",
    "expected": ""
  },
  {
    "name": "Active record",
    "target": "body",
    "path": "/active",
    "operator": "equals",
    "expected": "true"
  }
]
```

An empty dataset fails a record assertion. A run passes only when pagination
finishes and all acceptance checks pass. Numeric and assertion drafts must be
saved before running; invalid saves retain the pending edits. Each project can
hold ten plans, which can be replayed together as an offline regression suite.

For offline runs, add or edit page fixtures with request URLs, HTTP statuses,
Content-Type, optional Link headers, and exact response bodies. URLs match after
normalizing query-key order and removing fragments; query values and repeated
parameter ordering remain significant. Missing fixtures fail locally and never
fall back to network requests. Malformed bodies and error statuses can be saved
to reproduce failing responses. **Record pages as offline fixtures** copies
completed response bodies and navigation headers from a run, updating fixtures
with matching URLs. Other response headers, including cookies, are discarded.

For live collection, save an HTTP(S) initial URL and use **Collect selected plan
live**. Requests run sequentially with the configured inter-page delay, per-page
timeout, and overall deadline. Authentication uses explicit session headers; browser
[ambient credentials are omitted](https://developer.mozilla.org/en-US/docs/Web/API/Request/credentials)
and [redirects are rejected](https://developer.mozilla.org/en-US/docs/Web/API/Request/redirect).
Every continuation must stay on the initial scheme, host, and port. Browser CORS
must allow the API, the configured request headers, and expose `Link` when that
strategy is used. A response must have a successful 2xx status and JSON media
type. There are no automatic retries; error statuses stop the run.

Traversal detects repeated normalized URLs and enforces at most 100 pages,
5,000 received records (including duplicates), 512 KiB per response, 2 MiB total
response bytes, and 120 seconds. A page commits atomically: invalid identities,
malformed JSON, and overflowing pages never leave half a page in the dataset.
Cancellation or failure preserves earlier completed pages. An interrupted or
limited run fails its completion check, while its partial dataset is available
for export. Requests and stalled reads are cancelled on workspace unmount.

Inspect the page journal, acceptance checks, and searchable records. The record
selector shows the first 100 matches, and its preview shows 16,000 characters.
Downloads and clipboard include the entire collected dataset regardless of the
search filter. JSON, NDJSON, and spreadsheet-safe CSV exports are bounded to
8 MiB; CSV supports up to 200 top-level columns and serializes nested values as
JSON. Projects support 40 fixtures within a 2 MiB portable JSON file. Imports are
validated atomically and discard unknown metadata and imported results.

Projects, fixtures, datasets, and request URLs can contain sensitive values.
Session headers are never exported or saved to browser storage. Collection
reports omit request URLs, response headers/bodies, record values, and assertion
literals, but retain plan names and IDs as user-provided metadata. Review files
before sharing. This tool reads API pages; it does not provide snapshot isolation
if a remote dataset changes between requests.

## Inspecting SSE and NDJSON HTTP streams

Open **Testing → Streaming HTTP studio**. It adds streaming HTTP inspection
alongside the existing REST, WebSocket, GraphQL, gRPC, JWT and resilience tools.
The studio remains available when the OpenAPI editor contains invalid text and
does not modify its contents. Work stays in tab memory: closing the panel keeps
it and any active connection. Use **Disconnect HTTP stream** to stop traffic;
leaving the workspace disposes the stream. Reloading the page clears the work.

**Load streaming framing demo** loads five offline cases covering Unicode and
SSE heartbeats/multiline data, NDJSON objects and primitives, malformed JSON,
incomplete SSE at EOF, and a text completion sentinel. **Replay selected stream
fixture** puts the decoded records in the inspector. **Run saved stream replay
cases** checks each saved case at its chosen chunk size. **Run byte-boundary
regression sweep** checks every case with 1, 2, 3, 7, 64 and 4096-byte chunks.
All 30 demo variants should pass, including expected parser rejections. Opening
the studio, loading a demo, importing data, and replaying never open a connection.

For a live connection, enter an absolute HTTP(S) URL, choose SSE or NDJSON, select
GET or POST, configure limits, and **Save streaming connection settings** before
**Connect HTTP stream**. GET cannot have a request body. POST supports an exact
editable request body and defaults to `Content-Type: application/json` unless
you supply another explicit content type. POST is never automatically resent.
This is a browser Fetch client, without a server proxy. CORS, mixed-content and
browser network permissions still apply, including for local development APIs.

Enter explicit Authorization or other custom headers in **Session-only stream
headers**. These remain in memory and are excluded from project and report
exports. Ambient cookies are omitted, redirects are rejected, and responses are
not cached. Accept and Last-Event-ID are controlled by the studio; transport,
Cookie, Origin and similar browser-owned headers cannot be supplied. Custom
headers and resume cursors may require a server CORS preflight configuration;
the browser enforces those rules through the
[Fetch API](https://fetch.spec.whatwg.org/).

The default content-type check requires `text/event-stream` for SSE or
`application/x-ndjson`, `application/ndjson` or `application/jsonl` for NDJSON.
Disable that check explicitly only when you want to apply the chosen parser to
a response with different metadata. SSE requires HTTP 200; NDJSON accepts a
successful response. HTTP 204 terminates without reconnection. Other HTTP and
content-type failures stop without reading response payloads into the inspector.

SSE parsing supports LF, CRLF and CR line endings, one leading BOM, comments,
multiline data, named events, and persistent IDs within a response. Empty blocks
can update the resume cursor without producing records; NUL-containing IDs are
ignored. Incomplete events are discarded at EOF. Malformed UTF-8 uses replacement
characters. This follows the framing rules in the
[HTML SSE specification](https://html.spec.whatwg.org/multipage/server-sent-events.html#event-stream-interpretation).

Automatic reconnection is opt-in and restricted to GET SSE, with at most five
reconnects. It occurs after EOF or network failures, using a committed
Last-Event-ID cursor and a valid digit-only `retry` hint when available. Each
new response starts with a fresh event-ID buffer. HTTP, parsing, timeout and
configured stopping conditions are terminal. A server retry hint above 30000 ms
stops reconnection rather than shortening the server delay. Resume IDs are
encoded as UTF-8 header bytes; unsafe HTTP control characters or surrounding
whitespace stop resume instead of silently altering the cursor. **Use current
SSE cursor for next connection** explicitly copies the cursor into the settings
draft; save it before the next manual connection. Replay does not simulate
network reconnections or automatically deduplicate server events.

NDJSON accepts JSON objects, arrays and primitive values separated by LF or
CRLF, with strict UTF-8 and bounded finite/safe numbers. It rejects bare CR,
record BOMs and malformed JSON, preserving complete valid records preceding an
error regardless of transport chunk boundaries. Empty lines are ignored by
default, and a final record without a newline is accepted as a convenience.
The corresponding settings can reject empty lines and require the final
newline. The strict newline form is described by the
[NDJSON specification](https://github.com/ndjson/ndjson-spec#3-functional-specification).

Handshake, idle and total-duration limits are independent. Any incoming bytes,
including partial records and SSE comments, reset the idle timer. Optional exact
stop-data text supports streams ending with markers such as `[DONE]`. A record
limit or stop marker retains that final record and suppresses later records in
the same transport chunk. Disconnect cancels pending handshakes, reads and
reconnect waits; cancelled late responses are disposed. Session status shows
connections, raw received bytes, record count, heartbeats, cursor and termination
reason, with elapsed and first-record timing after completion.

The inspector retains at most 200 records and 256 KiB, dropping the oldest
records with a visible count. Session counters still describe the entire run.
Search across data, IDs and event types with multiple terms, filter by event
type, clear search with Escape, and select a record. The text preview shows the
first 16000 characters; copying and transcript exports preserve full retained
values. **Download stream records (NDJSON)** exports one record envelope per
line, including its format, event, ID, payload, sequence, time and connection.

Save replay cases with their raw wire input, framing, chunk size, parser
settings, expected error, record-count bounds and optional checks. UTF-8 input
is convenient for text fixtures. Select **Base64** to supply exact bytes,
including malformed UTF-8; use canonical padded Base64 without whitespace.
Cases can be added, duplicated and removed independently, with at least one
retained. Save or discard invalid drafts before changing contexts, connecting,
replaying, or exporting; failed saves/imports preserve existing work.

Checks select a zero-based index, the last record, every record, or some record
after an optional event-type filter. They support exact/substring text matching
and the existing body-only JSON Pointer assertions. Empty selections fail even
for `every`; an expected parser rejection passes only if record bounds and all
checks also pass. For example:

```json
[
  {
    "name": "Counter remains nonnegative",
    "select": "every",
    "index": 0,
    "event": "",
    "textMode": "any",
    "text": "",
    "json": [
      {
        "name": "Counter",
        "target": "body",
        "path": "/counter",
        "operator": "gte",
        "expected": "0"
      }
    ]
  }
]
```

**Create replay case from retained records** reconstructs application records
without original heartbeat/retry control lines, byte splits or response
boundaries. It records only the retained subset when older records were dropped.
An imported transcript can also become a replay case without connecting.
Regression cancellation keeps completed variants, omits unfinished variants,
and marks the coverage incomplete. Single replays yield between byte chunks
and discard cancelled output.

Projects contain saved connection settings (including URL and POST body), wire
fixtures and checks, but no session headers, transcripts or imported results.
Restoring a project clears session headers and results. Transcripts contain
record payloads and event IDs. Value-free session/replay reports omit URLs,
headers, request bodies, payloads, event IDs and expected check literals; case
and check names and internal identifiers remain user data. No stream data is
added to application login state, request history or browser storage.

Limits are 1 MiB per project/transcript, 10 replay cases, 256 KiB decoded wire
bytes per case, 64 KiB per record/line, 1000 records and 2 MiB received bytes per
session/parser, 30 session headers, and 120 seconds per live session. Replay
checks are bounded to 20 checks with 20 JSON rules each. JSON processing bounds
nesting and node counts. The interface and feedback support English and Russian.

## Comparing API resilience policies

Open **Testing → API resilience lab** to model how an API client behaves during
an outage, throttling, or slow upstream responses. The lab uses a virtual clock:
simulated seconds do not require real waiting, and no HTTP requests are sent.
It does not deploy policies, inject faults into a live service, or alter existing
request authentication, history, mock behavior, or OpenAPI text. It remains
available when the editor contains invalid text. Work stays in tab memory;
closing the panel preserves the project and results, while reloading clears them.

**Load resilience comparison demo** adds three scenarios (temporary outage,
rate limiting, and a slow service with a request burst) and three policies
(no retries, bounded retries, and retries with a circuit breaker). Choose a
scenario and **Compare policies for selected scenario**, or **Run resilience
regression matrix** to evaluate every saved scenario/policy pair. Some demo
policies intentionally fail the budgets: lower upstream pressure can come at the
cost of more rejected requests. These results describe the configured model,
not production measurements or a guarantee of real service availability.

Each scenario contains a fixed jitter seed, logical request arrivals, timed
fault windows, a default response, and acceptance budgets. Use the schedule
builder to replace the draft's arrivals with 1–200 requests at a chosen interval
and HTTP method, or edit the JSON array directly:

```json
[
  { "id": "request-1", "name": "First request", "method": "GET", "atMs": 0 },
  { "id": "request-2", "name": "Second request", "method": "GET", "atMs": 200 }
]
```

Fault windows cannot overlap. Their start is included and end excluded; a fault
is selected at the instant an upstream attempt starts, so an attempt already
running keeps its original response. Outside the windows, the default response
applies. For example, this window returns 503 for attempts starting during the
first 700 virtual milliseconds:

```json
[
  {
    "startMs": 0,
    "endMs": 700,
    "fault": {
      "kind": "http",
      "status": 503,
      "latencyMs": 40,
      "retryAfterMs": null
    }
  }
]
```

Use `kind: "network"` for a network error; its status and retry delay are ignored
and normalized to 200/null. Latency is still the time until that error occurs.
HTTP 2xx/3xx completes successfully; 4xx/5xx is an HTTP failure. The simulator
does not follow redirects, model response bodies, or create network connections.

Policies control maximum attempts (including the first), per-attempt timeout,
overall deadline, retry methods/statuses, network/timeout retry switches, fixed
or capped exponential backoff, and optional full jitter. A fixed seed produces
repeatable delays. Jitter is addressed by request position and attempt number,
so policy comparisons use the same random samples even when completion order
changes. Retry delays are whole milliseconds. POST/PATCH retries are excluded
by default and can be enabled explicitly; this is a simulation choice, not
proof that repeating a real operation is safe. The tradeoffs of retries,
timeouts and jitter are discussed in
[AWS's engineering guidance](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/).

When enabled, the server retry delay is a minimum wait, combined with backoff
using the larger value. It is not reduced by the configured maximum backoff.
Enter `retryAfterMs` as an already-resolved millisecond delay; the lab does not
parse HTTP header date strings. The wire-level header accepts delay seconds or
an HTTP date, as described in
[HTTP Retry-After semantics](https://www.rfc-editor.org/rfc/rfc9110.html#section-10.2.3).

Concurrency limits apply to active upstream attempts. Backoff releases the
slot, and ready attempts enter a bounded FIFO queue. A full queue rejects the
logical request. Overall deadlines start at request arrival and include every
queue wait, attempt and backoff. Responses must arrive strictly before the
timeout and deadline; an overall deadline wins a tie. At the same virtual time,
deadline events run before completions, which run before new arrivals/retries.
A request cannot start another attempt at its deadline. A retry delay extending
beyond the deadline ends at the deadline without another upstream attempt.

The optional circuit breaker models one shared upstream. It opens after the
configured number of consecutive network errors, timeouts, in-flight deadline
expirations, 429 responses or 5xx responses. Other responses reset that streak,
including ordinary 4xx responses. Queue expiration alone does not count as an
upstream failure. Open circuits reject ready requests without retrying them.
After the open duration, the next eligible request enters half-open recovery;
one probe is allowed at a time. A failed probe reopens the circuit, and the
configured number of successful probes closes it. Late outcomes from attempts
started before an opening cannot reset the new circuit state. Probes are driven
by request arrivals, not a background health-check timer. This is a bounded
model of the
[circuit-breaker pattern](https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker).

Save or discard scenario/policy edits before switching contexts, running, or
exporting. Invalid JSON and numeric text remain editable, while saved
definitions are retained. Scenarios and policies can be added, duplicated and
removed independently, with at least one of each retained. Any definition edit
clears previous results so an older simulation cannot appear to validate it.

The comparison table reports success rate, upstream attempt count, attempt
amplification and p95 latency. Select a row to see concurrency and queue peaks,
retries, timeouts, deadline failures and circuit activity. Acceptance budgets
check minimum success rate, maximum p95 (0 disables that check), maximum
attempts per logical request, and maximum combined circuit/queue rejections.
Limits are inclusive and checked before display rounding. Latency percentiles
use nearest rank over **all** logical request durations, including failures and
fast rejections; they are not success-only upstream latency. Amplification also
includes rejected logical requests in its denominator.

Timeline bars span arrival to completion. Search requests with multiple terms,
filter by outcome, clear search with Escape, and page through 20 requests at a
time. Select a request to inspect its attempts, accumulated queue/backoff time,
and event log alongside circuit transitions. Attempt/event previews show up to
100 rows; JSON reports contain the full completed timelines. CSV exports contain
all upstream attempts for the selected simulation, regardless of UI filters, and
protect spreadsheet formula prefixes.

**Import HAR arrival schedule** creates a new scenario using only relative
`startedDateTime` timestamps and HTTP methods. Timestamps must include a time
zone, and the schedule may span at most 120 seconds. URLs, headers, credentials,
bodies, recorded responses and other HAR data are discarded. The imported
scenario starts with a healthy default response; configure outage windows to
test the observed traffic pattern. HAR responses are not inferred as a fault
model or treated as a forecast of future behavior.

Projects contain definitions only. Restoring validates the complete project
and discards imported results. Reports contain completed simulations and their
coverage counts, numerical metrics, identifiers, user-provided names and event
timelines; no payloads, credentials or endpoint URLs are collected by the model.
Names and identifiers are still user data. Download reports as JSON, copy them,
or export the selected attempt timeline as CSV. Cancellation yields between
simulation chunks, retains completed scenario/policy pairs and marks unfinished
coverage incomplete. Cancelled file reads cannot overwrite subsequent work.

Limits are 12 scenarios, 6 policies, 200 requests per scenario, 50 fault windows,
8 attempts per request, 20 concurrent attempts, and 200 waiting attempts.
Arrival times and overall deadlines are limited to 120000 ms each; fault windows
can extend to 240000 ms. Projects are limited to 1 MiB, HAR captures to 2 MiB,
and exported JSON reports to 32 MiB. JSON processing also bounds depth and node
counts. The interface and feedback are available in English and Russian.

## Inspecting and testing JWT authentication

Open **Quality → JWT and signing-key studio**. The studio operates independently
of the OpenAPI editor, including when its text is invalid. Work stays in tab
memory; closing the panel preserves it, while reloading the page clears it.
It does not read login credentials, configure request authentication, fetch keys,
send tokens to a server, or add anything to request history or browser storage.

**Load JWT verification demo** creates a fresh RSA key pair, a signed token and
five saved cases: valid, expired, wrong audience, not yet active, and tampered.
Its fixed clock makes the checks reproducible. Use **Verify JWT signature and
claims**, then **Run JWT verification cases**; all five cases should pass,
including the expected rejections.

Paste a three-segment compact token into **Compact JWT** to inspect your own
token. **Decode JWT without verification** displays its header, claims, byte
counts and UTC timestamps. Decoded claims are explicitly untrusted; decoding
alone never produces an accepted verification result. Encrypted tokens, detached
payloads and unsupported critical or unencoded-payload extensions are rejected.
Unsigned tokens can be inspected but cannot pass signature verification.

Verification supports HS256, RS256, PS256 and ES256 using the browser's native
[Web Crypto API](https://www.w3.org/TR/webcrypto/). Each supplied key is bound to
one algorithm, and the saved policy must explicitly allow that algorithm.
Automatic selection matches supplied verification keys by algorithm and `kid`;
missing or ambiguous matches reject the token. You can select a trusted supplied
key explicitly instead. Token-header URLs and embedded keys are never treated as
trusted key sources. These checks follow the algorithm and key-selection
guidance in [JWT Best Current Practices](https://www.rfc-editor.org/rfc/rfc8725.html).

Set expected issuer, audience, subject and token type in **JWT verification
policy**; values use exact matches, and blank fields disable those requirements.
Expiration is required by default. The studio also validates registered claim
types, not-before and issued-at times, optional maximum age, and up to 300 seconds
of clock tolerance. Leave verification time blank for the current clock, or enter
Unix seconds for reproducible cases. Fractional NumericDate values are supported
as defined in [RFC 7519](https://www.rfc-editor.org/rfc/rfc7519.html).
Save or discard edits before verification, signing, changing project contexts,
or exporting. Signature and claim-policy results are shown separately: a valid
signature can still fail the policy. Acceptance describes only the supplied
keys and policy; it does not establish issuer trust or grant API access.

Generate a key locally, paste JWK/JWKS, read a key file, import unencrypted
SPKI public or PKCS8 private PEM, or provide a 32–128 byte HS256 secret in UTF-8
or base64url form. Choose a fallback algorithm for JWKs without `alg` and for
PEM imports. **Add imported JWT keys** validates candidates before adding them
atomically; failed imports preserve existing work. Asymmetric private imports
also create a public verification entry. RSA keys must be 2048–4096 bits and
ES256 keys must use P-256. Shared secrets both sign and verify; asymmetric
private entries sign and public entries verify.

Signing material is hidden until **Reveal selected signing material** is checked.
Public JWK thumbprints use [RFC 7638](https://www.rfc-editor.org/rfc/rfc7638.html).
**Forget signing keys and import material** removes private keys, shared secrets
and pending key input while retaining public verification keys. It clears the
export opt-in as well. Previously copied or downloaded material is unaffected.

Use **Create a signed test JWT** to select a signing key and edit header and
claims JSON. The build buttons explicitly populate the header from the key and
one-hour claims from the saved policy. Signing requires a matching algorithm and
key identifier, but deliberately permits expired or otherwise invalid claims
for negative tests. It places the signed token in the inspector; verification
remains a separate action. Signing drafts remain in memory and are not part of
project exports.

Save reusable cases with a name, compact token, expected accepted/rejected
outcome and optional explicit verification key. **Use current token in case**
copies the inspector token into the draft. Save or discard before switching
cases. Runs share a clock snapshot; expected rejections count as passing cases,
with findings available to check the reason. Search by multiple terms and clear
the search with Escape. Cancellation retains completed cases and marks exported
reports incomplete; native cryptographic work already in progress may finish
before cancellation takes effect. Cancelled single-operation results and late
file reads cannot overwrite subsequent work.

**Download JWT verification project** saves the current token, saved policy,
keys and cases. Ordinary project exports include only public verification keys;
private keys and HS256 secrets require the explicit **Include private and
shared-secret signing keys in exports** choice. Selected JWK downloads default
to public material, and private PEM downloads require the same opt-in. Public
JWKS downloads always contain only public verification entries. Public-only
projects can rerun asymmetric verification cases; shared-secret cases need their
key reimported. Restoring a project validates keys and discards imported results.

Projects and token downloads contain token values. Verification and case reports
omit token/claim values, expected-policy literals and all key material; case
names and internal key/case identifiers remain. Reports can be exported after
individual verification or a completed/partial case run. Clipboard actions copy
either the exact compact token or an `Authorization: Bearer …` header and show
failure feedback when blocked.

Limits are 32 KiB per compact token, 4 KiB decoded header, 16 KiB decoded claims,
1 MiB per project, and 30 key entries and 30 cases per project. JSON processing
also enforces finite numbers, safe integers, and bounded depth/node counts.
Key files are limited to 256 KiB; PEM material to 16 KiB. Native cryptography
requires a supported secure browser context. The entire studio is available in
English and Russian, and existing request-authentication tools remain available.

## Testing bidirectional APIs with WebSocket sessions

Open **Testing → WebSocket session studio**. It works independently of the
OpenAPI editor, including when the editor contains invalid text. Existing REST,
AsyncAPI, GraphQL, gRPC, and other tools remain available. The studio creates no
connection on opening, importing, loading a demo, or replaying offline.

Use **Load realtime conversation demo**, then **Replay conversation offline**
to try a complete welcome/subscribe/task/ack conversation. The demo skips an
unrelated heartbeat, captures a numeric task identifier, and preserves that type
in the acknowledgement. The example URL is a placeholder; configure your own
compatible endpoint before using live connections.

For interactive use, enter an explicit `ws://` or `wss://` URL, optional distinct
subprotocols separated by commas, and a connection timeout. **Connect WebSocket**
opens a single browser connection. Choose JSON, text, or canonical padded base64
for binary messages, then **Send WebSocket message**. JSON is checked before
sending; text preserves its literal content. A queued send does not confirm
server receipt or processing. Received text is classified as JSON when it passes
the bounded JSON parser; other text remains available verbatim. Binary messages
are represented as base64 and sent/received as bytes.

The connection status shows the negotiated subprotocol and available server-close
code, reason, and clean/unclean status. **Disconnect WebSocket** requests a normal
close. Closing the panel retains the connection and transcript; disconnect
explicitly to stop an interactive session. Leaving/unmounting the workspace
cancels work, requests socket closure, and removes listeners and timers. There
are no automatic reconnects or resends.

This uses the browser's native
[WebSocket interface](https://websockets.spec.whatwg.org/#the-websocket-interface).
Browser cookie, origin, certificate, mixed-content, and connection restrictions
apply; HTTPS pages generally need `wss://`. Arbitrary HTTP handshake headers,
handshake response inspection, raw transport frames, and
[protocol Ping/Pong controls](https://websockets.spec.whatwg.org/#ping-and-pong-frames)
are unavailable. Application heartbeat messages can be authored as normal
messages. Application-specific protocols require their own compatible message
sequences. The studio adds no server-side WebSocket proxy or remote service.

Create named conversations containing **Send**, **Expect**, and **Pause** steps.
Save each step before selecting another, switching conversations, running, or
exporting the project. Conversations support duplication, removal, and step
reordering. Save/discard guards keep incomplete step edits, variables, and replay
fixtures visible. Invalid imports and form saves retain previous saved work.

Expect steps select a message format and one receive policy: check the next
message immediately, or skip unrelated messages until a match. All skipped
messages share the step's original deadline. Optional exact/substring text
comparisons operate on text or binary base64. A text-format expectation also
accepts a JSON text message. JSON checks use the existing body assertion format:

```json
[
  {
    "name": "Task event",
    "target": "body",
    "path": "/type",
    "operator": "equals",
    "expected": "\"task\""
  }
]
```

Operators are `exists`, `absent`, `equals`, `contains`, `type`, `length`, `gte`,
and `lte`. `equals` uses JSON structural equality rather than object-key order.
An empty JSON Pointer checks the complete message; escape `/` as `~1` and `~`
as `~0`. These are explicit assertions, not full JSON Schema certification.

Capture fields from a matching JSON message with, for example,
`[{"name":"taskId","pointer":"/task/id"}]`. Captures require existing own
fields and become variables for later steps. Initial variables use a JSON
object such as `{"room":"tasks"}`. Exact JSON string placeholders like
`{"id":"{{taskId}}"}` retain a captured number, null, array, or object's type;
embedded/text substitutions accept scalar values. Substitution happens once
and does not change JSON property names. Binary payloads stay literal base64.
The step's **Substitute conversation variables** checkbox also controls
expectation text and check literals. Disable it to compare literal `{{...}}`
content. Later captures can replace earlier variables; each run starts fresh.

**Replay conversation offline** consumes saved incoming fixtures in order,
records outgoing messages locally, and advances pauses without wall-clock waits.
Fixtures use objects such as `{"format":"json","data":"{\"type\":\"welcome\"}"}`
or `text`/`binary` equivalents. Replay does not simulate server logic, verify
outgoing messages against a server, or prove live timing and behavior.
**Run live WebSocket conversation** opens a fresh connection, buffers initial
messages, executes the selected conversation, and requests closure afterward.
Disconnect any interactive session first. The first failure stops execution;
remaining steps are marked skipped. Cancellation stops pending connection,
receive, and pause waits. Messages already sent cannot be undone.

The transcript supports multiword search, Escape to clear search, direction and
format filters, message selection, and copying a selected payload into the
composer without sending it. It retains the latest 200 messages within a
256 KiB encoded-payload-text budget, reports dropped messages, and displays
the latest 50 matching entries. Previews show the first 16,000 characters.
A new session/replay replaces the previous transcript. Full retained values can
be downloaded as JSON or NDJSON; import the JSON transcript to inspect it later.

**Create conversation from transcript** records up to 40 retained messages as
send/expect steps and saves received messages as replay fixtures. Recorded steps
disable variable substitution to preserve literal content. JSON messages up to
4 KiB receive structural equality checks; larger JSON, text, and binary messages
use exact text/base64 comparison. Review dynamic identifiers and timings before
live reuse. **Use received messages as replay fixtures** updates only the saved
incoming fixture list.

Download a portable project before leaving: tab memory is the only storage.
Projects include connection configuration, initial variables, conversations, and
fixtures. Imports discard claimed connections and run results and never open a
socket. Projects/transcripts contain their configured URL, variables, or message
values as applicable. Run reports contain step names, outcomes, durations,
receive/skip counts, message sequence numbers, and error codes without URLs,
payloads, expected literals, or captured variable values. Only explicit file
downloads export this data; the studio uses no browser storage or REST history.

Limits include 64 KiB per message, 1 MiB per project, 10 conversations,
40 steps per conversation, 20 JSON checks/captures per expect step, 30 current
variables, 200 replay messages, 30-second connection/receive deadlines,
10-second pauses, and a 120-second aggregate wait budget per conversation.
Outgoing buffering is limited to 512 KiB, and live conversations have a bounded
incoming queue. JSON uses the existing depth/node limits, finite numbers, and
safe integer checks. No dependencies are added.

## Designing REST APIs with forms

Open **Design → API design studio** to author OpenAPI without editing the entire
document by hand. Start a new OpenAPI 3.1 draft, load the task-board demo, import
JSON/YAML, or explicitly capture the current editor. Captures and form saves
update an independent design draft; they never modify the main editor until you
prepare, review, and apply an update. Work survives closing the panel or invalid
main-editor text. Download a portable project before leaving the page.

The designer accepts OpenAPI 3.0, 3.1, and 3.2. Existing Swagger 2 workflows stay
available; use the upgrade tool before loading a Swagger 2 contract here. Source
imports validate before replacing work. The source textarea represents an import
source, while forms edit the active structured draft. After modifying source,
load it or discard those edits before continuing/exporting. JSON/YAML downloads
normalize formatting and do not retain source comments. Editor undo restores
the exact original text, including comments and formatting.

Choose an operation/model and a **Design form**. Forms cover API title/version/
description, appending servers, operation metadata, parameters, request/response
payloads, reusable model schemas, individual model properties, and operation
authentication. **Save form to design draft** commits the selected form. Unsaved
edits disable context changes, imports, history navigation, and exports until
saved or explicitly discarded, so switching forms cannot silently lose work.

For a new operation, choose **New operation**, enter a path and method, and save.
The studio adds a default 200 response and missing required string path parameters.
Existing inherited inline/reusable path parameters are retained. Equivalent
templated routes such as `/tasks/{id}` and `/tasks/{taskId}` are rejected, as are
duplicate method/path slots or operation IDs. Established paths, methods and
operation identifiers stay fixed to preserve links and existing operations.
New identifiers can be assigned where absent. Operation search supports Escape
to clear the query.

Metadata saves update summary, description, tags, deprecation, and the applicable
identifier only. Request/response schemas, examples, auth, callbacks, links,
servers, vendor extensions, unknown fields, path-level parameters, and sibling
methods remain in place. Appended concrete HTTP(S)/relative servers preserve
existing server order, defaults, variables and metadata; credentials, templated
new URLs, and absolute query/fragment URLs are rejected. Advanced/templated
server changes remain available in the existing raw editor.

The parameter form creates inline query/path/header/cookie parameters or updates
an existing inline schema parameter. Existing names/locations stay fixed, path
parameters remain required, and duplicate identities are rejected, including
duplicates of locally referenced reusable parameters. Parameter metadata such
as style, explode, examples, deprecation, and extensions is retained. Referenced
and content-based parameters remain read-only in this form. Path-level
parameters are displayed as a retained count rather than rewritten.

For payloads, choose request/response, status, and media type **before** editing
description, requiredness, or schema. Save to update that media type while
retaining examples, encoding, headers, links, extensions, other media types,
and other statuses. A response requires a description and a 100–599, 1XX–5XX,
or `default` status. Referenced bodies/responses/media types are not silently
detached or overwritten; edit their definitions in the existing tools. No HTTP
requests or response simulation occur in the designer.

Create reusable models under `components.schemas`. The whole-model form explicitly
saves/replaces its JSON schema. To make a focused edit, select **Model properties**:
add/update one property schema and its required flag while retaining all other
properties, required names, composition keywords, XML metadata, examples,
constraints and extensions. Names of existing models/properties stay fixed.
Property editing is available for inline object models; referenced, primitive,
and boolean models can be inspected/edited through their complete schema JSON.
Prototype-related names are handled as ordinary own JSON fields.

Each schema editor offers primitive/object/array/model-reference templates,
nullable choices, optional enum JSON, and format labels. **Build schema draft**
explicitly replaces only that form's schema text; saving remains a separate step.
Arrays can use a reusable model for items. Templates use `nullable` for 3.0 and
type unions/nullable alternatives for 3.1+. Nullable 3.0 model references use
an `anyOf` with an explicit nullable, null-only branch. Boolean schemas require
3.1 or later. Nested objects, compositions, constraints, and references can also
be authored directly in the focused schema JSON textarea.

Authentication changes use a separate form. Choose API inheritance, explicit
public access (`security: []`), or custom requirement JSON referencing declared
security schemes. AND/OR requirements and optional anonymous `{}` alternatives
are retained in JSON. Scope arrays must contain strings; non-OAuth/OIDC schemes
require empty arrays in OpenAPI 3.0. These changes leave the API's inherited
security and other operations intact. The studio does not handle tokens or
perform authentication.

**Undo draft change** and **Redo draft change** navigate up to 20 local snapshots;
history is also limited by a 4 MiB past-snapshot budget. A new edit clears redo,
and no-op saves do not add history. Undo repairs operation/model selection when
an entity disappears. Draft history is independent of **Undo API design editor
update**, which reverses the last application to the main editor.

When ready, select JSON/YAML and **Prepare API design editor preview**. Review
changed JSON pointers and operation/model/reference counts, then **Apply API
design to editor**. Apply checks that both draft and editor still match the
prepared snapshot exactly. Draft or format changes invalidate the preview;
external editor edits block stale application. Editor undo only succeeds while
the editor still equals the last applied output. Invalid editor text may be
explicitly replaced after a fresh preview, with a visible explanation. Applying
a new draft can replace prior routes; capturing the existing editor first makes
it convenient to retain and extend them.

Downloads include complete contracts or portable design projects containing the
saved draft and project name. Project import ignores claimed previews/editor
undo metadata and requires a fresh review before application. Reports include
change kinds/pointers and aggregate reference counts without examples, before/
after bodies, or schema values. The preview shows the first 16,000 characters;
the change list shows up to 200 entries, matching the existing change reporter.

Parsing and reference review are advisory, not full OpenAPI/JSON Schema
certification. Structural JSON edits and field-preserving saves follow the
[OpenAPI Operation Object](https://spec.openapis.org/oas/v3.1.0.html#operation-object)
and [OpenAPI 3.0 parameter/schema rules](https://spec.openapis.org/oas/v3.0.4.html#parameter-object).
Custom constraints, extension semantics, external references and advanced
operations should still be checked with the existing quality/reference tools
and your normal contract validation. References are never fetched automatically.

Limits are 1 MiB per contract/editor snapshot, 64 KiB per schema/security JSON,
2 MiB per project, 2,000 editable top-level operations, 1,000 reusable models,
100 inline parameters per operation, 30 servers, 20 security alternatives,
and bounded JSON depth/nodes inherited from the existing transformation parser.
No new dependencies or remote services are required.

## Building JSON API adapters with payload mappings

Open **Design → Payload mapping studio** to translate JSON between services,
normalize legacy payloads, or construct an API's destination envelope.
**Load customer mapping demo** maps an array of string-based customer records
into typed destination records, supplies a missing-country default, and adds
a second envelope stage. A saved regression case includes the expected result.
Everything runs locally; the studio never rewrites the OpenAPI editor, sends
API requests, or stores its work automatically. Download a project before
leaving the page. Work survives closing the panel and invalid editor text.

Each stage starts with an empty object, an empty array, or a copy of its input.
Stages run in the chosen order, consuming the previous stage's output. All rules
within one stage read that stage's original input. Add, edit, reorder, disable,
or remove stages/rules using the form controls. Rule search also searches source
and target paths; Escape clears it. Disabling a stage retains its configuration.
An enabled empty stage produces its selected empty shape or preserves its input.

Source and destination paths use [JSON Pointer](https://www.rfc-editor.org/rfc/rfc6901)
escaping: `/` separates fields, `~0` represents `~`, and `~1` represents `/`.
An empty pointer selects the whole document, and `/` selects an empty property
name. The studio extends pointers with a single `*` segment for an array. For
example, `/users/*/display_name` → `/customers/*/name` maps each row into the same
destination position. Source and target must both contain one wildcard or neither;
literal properties named `*`, nested wildcards, and wildcard constants are not
supported. A root-array stage can map `/*/id` → `/*/key`.

Array mapping preserves row order and length. Empty input arrays produce empty
destination arrays. Omitted object fields retain an empty row; omitted scalar
rows retain null placeholders. Rules writing to the same destination array must
use equal-length source arrays: this is positional mapping, not a key-based join.
Numeric destination segments create arrays when their parent is newly created;
explicit numeric properties on an existing object remain object fields. Sparse
writes, incompatible target shapes, and overlapping enabled rule destinations
fail atomically. The original input and recipe remain available after failures.
`__proto__` and `constructor` are treated as ordinary own JSON fields.

Conversions include copying JSON, JSON constants, string/number/integer/boolean
conversion, trimming, upper/lower casing, Unicode character/item/key counts,
joining primitive arrays, and splitting strings with a literal separator. Numeric
conversion accepts finite decimal numbers and safe integers; it rejects empty
strings, hexadecimal, Infinity, and integers that would lose precision. Boolean
conversion accepts booleans, `"true"`/`"false"`, or `1`/`0`. Null is preserved by
copying; it is not coerced to a string, number, or boolean. Splitting requires a
nonempty separator. There is no script evaluation, template execution, or custom
resolver code.

Missing values can fail the run, omit a write, or use an editable JSON default.
Null is an existing value, so it does not activate a missing default. For wildcard
rules, defaults apply to missing fields within each existing row. A missing
source collection can be omitted, but cannot be synthesized by a field default.
Constants/defaults must contain valid JSON. Rule counters show mapped writes,
omissions, and default applications. The input pointer inventory shows types and
paths without values, up to 300 entries and the first three rows of each array.

**Run payload mapping** produces the final output and intermediate stage outputs.
Select a stage to inspect or download its JSON. Previews show the first 16,000
characters; downloads include complete results within the size limit. Edits clear
previous execution and regression results so they cannot be confused with the
current recipe. Output JSON downloads contain values; the separate run/case
reports contain counters, statuses, locations, and validation keywords without
fixtures, mapped values, constants, or diagnostic parameter values. Case reports
include user-provided case names and identifiers.

Optional OpenAPI checks use an independently loaded JSON/YAML snapshot. Capture
the editor explicitly, paste/load a snapshot, or import a file. Choose input and
output schemas from OpenAPI components, Swagger 2 definitions, or operation JSON
request/response bodies. Reusable local request bodies/responses are resolved.
Direction-aware checks honor request readOnly and response writeOnly semantics.
Contract failures retain the mapped preview for diagnosis; they mark regression
cases failed. Editing a snapshot disables execution and project downloads until
it is loaded or cleared, preventing exports from silently omitting draft edits.
Malformed snapshots retain the last contract and draft.

These are advisory checks using the existing example validator, not full JSON
Schema certification. Unresolved/external references, unsupported conditional,
dependent, scope/anchor, tuple, unevaluated constraints, or unsupported formats produce partial results;
no external references are fetched. Pattern checks run only a conservative subset
of anchored regular expressions with at most one repetition and no groups,
alternation, or outside-character-class escapes. Complex patterns are skipped
and marked partial to keep local checks responsive; the original snapshot is
preserved. Supported checks still report known violations.

Save up to 30 named cases from the active input, optionally capturing its current
final output as an expectation. Edit saved inputs/expectations, explicitly load
an input into the rehearsal, or remove a case. Capturing a new expectation requires
that the current input matches the selected case. **Run all mapping cases** executes
them independently against the current recipe and contract. Expected outputs use
structural JSON equality: object-key order is ignored, array order and values are
significant. Failures in one case do not stop others. Partial/warning contract
checks remain distinguishable from passed and failed cases. Select a case result
to inspect its actual output, then export a value-free regression report.

Recipes contain stages, rules, and constants/defaults without sample payloads or
OpenAPI snapshots. Projects additionally contain the active input, contract
snapshot/bindings, and saved cases. Project restore rebuilds the contract and
discards claimed/imported results. Both formats validate before replacement;
file-read failures retain current work. Recipe imports retain existing cases and
the contract, which can be rerun against the new rules.

**Download JavaScript mapper** exports a standalone `.mjs` ES module containing
the validated recipe and the same self-contained mapping runtime used by the
studio. It needs no application or third-party imports and makes no network calls:

```js
import { mapPayload, recipe, runPayloadMapping } from "./adapter-mapper.mjs";
const output = mapPayload(input);
const { stages, steps } = runPayloadMapping(recipe, input);
```

The exported mapper performs transformations and enforces runtime bounds. OpenAPI
checks and saved-case orchestration remain studio features. Its structured errors
carry a code, stage/rule IDs, and the failing pointer without payload values.
The generated module is tested in an isolated JavaScript context for parity with
the studio, including failures, root arrays, and script-looking literal values.

Limits: 12 stages, 200 rules total, 30 cases, 256 KiB per input/literal/output,
10,000 JSON nodes, 32 nesting/pointer segments, one wildcard per path, 50,000
processing steps, 1 MiB total intermediate-output text per execution, 1 MiB per
OpenAPI snapshot, 1,000 contract bindings, and 2 MiB per project/download or
aggregate case inputs/expectations. Every case is bounded independently; batch
results keep final outputs and counters without retaining intermediate payloads.

## Exploring Protocol Buffers and gRPC contracts

Open **Design → Protocol Buffers and gRPC studio** for an independent workspace
for `.proto` APIs. **Load demo Protobuf contract** includes a shop model and
unary, client-streaming, server-streaming, and bidirectional RPCs. The studio
does not change the OpenAPI editor or contact a server; work survives closing
the panel and invalid OpenAPI edits. Download a project before leaving the page
to preserve its files, active RPC draft, and saved exchanges.

Import multiple `.proto` files or a project folder, or add relative file paths such as
`shop/models.proto` and paste their contents. Imports merge by path and replace
matching files. Folder imports retain subdirectories relative to the selected
folder and ignore non-`.proto` files. The selected source file can be edited or downloaded separately;
**Read editor into selected .proto file** explicitly copies the editor's text
into that file. Choose an entry file and **Load and validate Protobuf contract**.
Only the entry and transitively imported files are compiled. Changes disable
contract actions until successfully loaded, retaining the last contract and
saved exchanges if parsing fails. Entry-file imports resolve relative to their
origin, with project-root fallback, and cannot leave the local project. No
imports are fetched. Missing strong imports block loading; missing weak imports
are listed, but referenced types must still resolve. Cyclic file/message
dependencies are supported.

Parsing and binary conversion use the maintained, pinned
[protobuf.js library](https://github.com/protobufjs/protobuf.js). Bundled Google
types include Any, Duration, Empty, FieldMask, Struct/Value/ListValue, Timestamp,
and wrappers. Other imports must be provided locally. This workflow supports
proto2/proto3; Editions, legacy groups, and `__proto__` identifiers are rejected.
It is a bounded reflection workbench, not a replacement for protoc build checks.

Search the type inventory by name, description, field, or enum value and filter
messages/enums. Inspect field numbers, declared types, required/repeated/map
metadata, explicit/implicit presence, oneof groups, reserved names/ranges, and clickable dependencies. Type
pages show 20 entries, field pages show 30; enum and dependency details show the
first 100. Inventory downloads contain full supported metadata. Reflection JSON
exports use protobuf.js's representation, **not** a protoc FileDescriptorSet.
Original source files remain available in project exports.

The message codec generates editable JSON samples, validates payloads, and
encodes/decodes base64 or hexadecimal bytes. JSON uses field names exactly as
written in `.proto`, 64-bit integers as decimal strings (safe numeric inputs are
also accepted), enum names or int32 numbers, and canonical padded base64 bytes.
Numeric unknown proto3 enum values are retained; proto2 closed enums reject
unknown numeric JSON inputs and discard unknown enum values on the wire.
Validation catches unknown fields,
nulls, missing proto2 required fields, scalar ranges, map keys, and competing
oneof members before conversion. Omit unset fields rather than using null.
Google well-known types use their ordinary message fields, such as
`{"seconds":"1700000000","nanos":0}` for Timestamp; this is not full ProtoJSON
with RFC 3339 timestamps or expanded Any values. Maps reject prototype-related
keys. Non-finite floating-point values cannot be represented in this JSON editor.

For example, the demo `shop.GetProductRequest` can encode
`{"product_id":"9007199254740993"}` without losing integer precision. Results
include decoded JSON, byte length, base64, and hex. Proto3 implicit-default
fields may disappear during binary normalization; explicit presence is handled
by the library. Unknown wire fields are discarded, so decode/re-encode is not a
lossless archival operation. Invalid UTF-8 strings and malformed known-field
wire encodings are rejected. Samples stop recursive optional edges and select
one oneof member; recursive required messages require a manual payload.

**Decode gRPC message frames** reads complete, uncompressed message sequences
with the compression byte and four-byte big-endian length described in the
[gRPC HTTP/2 protocol](https://github.com/grpc/grpc/blob/master/doc/PROTOCOL-HTTP2.md).
Compressed messages, incomplete frames, gRPC-Web trailers, and HTTP/2 headers or
trailers are not accepted. Raw protobuf length-delimited messages are a different
format. Select the message type for the frame direction before decoding.

Choose an RPC and **Generate RPC exchange draft** to bind a named draft to that
method. Changing the method picker alone does not replace the active draft.
Request and response editors contain JSON arrays. Unary sides require exactly
one message; streaming sides accept 1–100. **Run offline RPC rehearsal** validates,
encodes, decodes, and frames both sides independently. It does not execute
server logic, authentication, transport, message scheduling, or request/response
correlation. Download the complete exchange with base64 frames, or a report
containing method/type names and byte/message counts without payload values.
Save, explicitly load, update, or remove up to 50 named exchanges. Project import
rebuilds the contract, preserves editable drafts that may need fixes, and never
trusts imported check/response results.

**Pin current Protobuf baseline**, then edit/import and load a candidate and
compare. Advisory findings cover removed types/RPCs, changed request/response or
streaming signatures, moved tags, changed declared field types/cardinality/map
keys/required/presence/oneof metadata, removed fields, and enum/field JSON renames.
Optional removals still warn about lost data; reserving their tag is distinguished
from leaving it reusable. The conservative review follows the concerns in the
[Protocol Buffers evolution guide](https://protobuf.dev/programming-guides/proto3/#updating),
but is not a full compatibility certification: wire-compatible type changes may
still be reported as risks, and custom options, extension semantics, defaults,
and previously deleted tag history require separate review. The baseline stays
in memory and is not included in project exports. Compatibility reports contain
all findings; the UI shows the first 100.

Limits keep work bounded: 40 files, 512 KiB per source, 1 MiB total source,
1,000 types, 5,000 fields and 5,000 enum entries, 500 RPCs, 24 nesting levels, 128 KiB per
JSON payload/message array, 256 KiB per binary/frame sequence, 100 frames, 5,000
validation/wire processing steps, and 2 MiB per portable project or download.
Generated samples have a shared 1,000-step budget. Result previews show the
first 16,000 characters; downloads include full results within these limits.
File reads and project restores are atomic and leave work available on failure.

## Designing and rehearsing GraphQL contracts

Open **Design → GraphQL contract studio** to work with GraphQL alongside the
existing OpenAPI tools. Load a `.graphql`, `.gql`, or `.sdl` schema, or import
introspection JSON containing `__schema` directly or under `data.__schema`.
**Load demo GraphQL contract** supplies a small shop schema and an editable
operation with variables and root fixtures. You can also paste source into the
studio, or explicitly read the main editor as a GraphQL schema if it contains
SDL. The studio never rewrites the editor, makes no network requests, and keeps
work available when OpenAPI text is invalid or the panel is closed.

Schema parsing, introspection construction, validation, variable coercion, and
offline completion use the maintained GraphQL.js 16 dependency. See the official
[GraphQL.js utilities](https://www.graphql-js.org/api-v16/utilities/) and
[execution API](https://www.graphql-js.org/api-v16/execution/) for the underlying
schema and execution rules. Loading a source validates it before replacing the
active schema. Invalid edits retain the previous schema and saved operations,
but operation actions are disabled until the edited source is loaded successfully.
Refreshing a valid schema retains the active draft/library, which must be checked
again against the new contract.

The type explorer includes objects, input objects, interfaces, unions, enums,
and scalars, including built-in scalars present in the schema. Search names,
descriptions, fields, or enum values, and filter by kind. Inspect field types,
required arguments, defaults, deprecation, OneOf input metadata, dependencies,
implemented interfaces, and clickable interface implementations. Type lists
page at 20 entries, field lists at 30, and enum details show the first 100 values.
SDL and introspection downloads provide the complete supported schema; inventory
JSON includes types, fields, arguments, defaults, descriptions, and root operations.
Original SDL text is retained on SDL export. An SDL export from introspection
reflects the metadata that was actually imported, rather than reconstructing
comments or applied custom directives absent from that snapshot.

Choose a root query, mutation, or subscription and generate an operation with
variables and fixtures. Generation explicitly replaces the current draft, uses
depth 1–4, selects up to eight nondeprecated output fields per object, skips
nested fields requiring arguments, and uses `__typename` at cycles/depth limits.
Abstract selections include up to eight possible object types and a representative
fixture for the first type. Required arguments/input fields are generated by
default; an option includes optional arguments and input fields with available
defaults. Lists and recursive inputs are bounded; OneOf inputs choose one field.
Highly branching samples stop before exceeding a shared 2,000-step generation
budget. Complex inputs can be written manually instead.

The operation editor supports aliases, fragments, multiple named operations,
variable defaults, and built-in directives. Select an operation name when the
document has more than one operation. **Validate GraphQL document and variables**
checks the complete executable document and coerces the selected operation's
JSON variables against its input types. Diagnostics distinguish document,
operation-selection, and variable issues and show available source locations.
Extra variable keys are ignored according to the execution rules and counted.
Empty or malformed JSON arrays/scalars cannot stand in for the variables object.
Changing the schema or draft clears previous check and response results.

For example, an operation against the demo schema can be written as:

```graphql
query ReadItem($id: ID!) {
  selected: item(id: $id) {
    id
    name
  }
}
```

Use variables `{"id":"1"}` and root fixtures:

```json
{
  "item": {
    "id": "1",
    "name": "Notebook"
  }
}
```

**Run offline GraphQL rehearsal** completes this selection as
`{"data":{"selected":{"id":"1","name":"Notebook"}}}`. Fixture values are
resolved by actual field name, so aliases change response keys rather than
fixture keys. GraphQL handles fragments, `@include`/`@skip`, enum/built-in scalar
completion, missing nullable values, error paths, and non-null propagation.
Interface/union fixture objects need a valid `__typename`. Fixture lookup only
uses own JSON properties and cannot call resolver functions or inherit prototype
values. Request failures prevent execution; fixture completion errors produce
a standard GraphQL response that can contain partial data or `data: null`.

This is a contract rehearsal with static JSON data. Arguments are validated,
but they do not select different fixture records, filter lists, invoke business
logic, authenticate, or apply mutation side effects. Custom scalar parsing and
serialization rules are unavailable; used custom scalar types and declared
custom directives receive notes. Custom directive behavior is not executed.
Subscriptions can be generated, validated, saved, and exported as request
payloads, but streaming transport is not simulated. Rehearsals containing
`__schema` or `__type` selections use the dedicated introspection export instead;
ordinary selections and `__typename` remain available.

Save up to 50 named operations with their variables and fixtures. Saving requires
a valid request and JSON fixtures; updating affects only the selected saved
entry. Loading explicitly replaces the active draft, while removing an entry
leaves the current draft intact. Portable projects include the schema source,
active draft, endpoint URL, and saved operations. Restoration rebuilds the schema
and requires fresh request checks, ignoring any claimed saved check/response.
Saved operations remain recoverable after schema evolution, even when they need
correction to pass the updated contract. Project state is held in memory and is
preserved across panel collapse; use downloads to keep it across page reloads.

Checked requests can be downloaded as standard JSON `query`, `operationName`,
and `variables` envelopes. Request imports accept these envelopes and retain
the current root fixtures. Offline response downloads include result values
and execution error messages. Check reports omit query text, variables, fixtures,
response values, and diagnostic messages; operation/type/directive names, source
locations, counters, and rehearsal outcomes remain.

**Download GraphQL HTTP OpenAPI contract** exports a separate OpenAPI 3.1 POST
definition for the checked query or mutation at an absolute HTTP(S) endpoint URL.
Variable definitions become JSON Schema, including input components, nullability,
lists, enums, required/defaulted variable distinctions, recursive references,
and OneOf inputs. The prepared request is included as an example. Responses use
a generic `data`/`errors` envelope; selection-specific response models, custom
scalar rules, and authentication are not represented. A response with HTTP 200
can still contain GraphQL execution errors. The export creates no gateway or
resolvers and cannot expose subscriptions as ordinary HTTP responses. Import the
download into the REST editor or combine it using the existing API gateway
composer; exporting leaves all current OpenAPI content unchanged.

Limits are 2 MiB for schema/result/artifact text, 128 KiB each for operation text
and variable JSON, 256 KiB for root fixtures, and 8 MiB for a project. Schemas
support up to 1,000 non-introspection types, 10,000 fields, names up to 256
characters, and 16 list/non-null type wrappers. Lexical nesting, AST/token counts,
fragment expansion, input depth/nodes, sample generation, and rehearsal work are
bounded. Rehearsal estimates projected work and bytes before execution and checks
the final result again; large alias/list expansions are rejected. Introspection
export includes enough wrapper depth to round-trip supported types. Projects,
requests, responses, and inventories may contain private data, documentation,
or defaults; inspect downloads before sharing them.

## Localizing API documentation

Open **Design → API documentation localization studio** to maintain documentation
for different languages without changing the API's machine contract. Capture the
editor or import an OpenAPI JSON/YAML source, then add a language tag such as
`fr`, `ru`, `pt-BR`, or `zh-Hant`. Language tags are canonicalized, and each
language has its own translation catalog and progress counters. The tool works
independently of editor validity, retains work when closed, and performs no
automatic network calls, browser-storage writes, or editor changes.

The inventory covers nonempty documentation annotations in API information,
operations and path items, parameters, request bodies, responses and headers,
schema titles/descriptions and nested properties/applicators, named example
metadata, links, callbacks, webhooks, tags, servers and server variables,
external-documentation descriptions, and supported reusable components.
Swagger 2 definitions, shared parameters/responses, and security descriptions
are included. References are preserved and never fetched; local reusable objects
are inventoried at their actual definition locations.

Routes, operation IDs, tag names, parameter/property/component names, server
URLs, references, security requirements, runtime expressions, constraints,
defaults, enums, constants, and example payload values stay unchanged. Arbitrary
extension contents and unrecognized schema keywords are excluded. Translating
`title`, `summary`, or `description` inside an example's actual payload would
change test data, so those strings are deliberately absent from the inventory.
Localization preserves document data rather than original YAML comments,
anchors, quoting, or JSON whitespace.

Search documentation, translation text, or JSON Pointer locations, filter by
section/status, and select a field. Editing a translation makes it a draft;
**Mark translation reviewed for current source** explicitly approves it.
Refreshing the source keeps every translation. A changed source string makes a
translation outdated, with the previous and current text visible together.
Removed or moved documentation locations become orphaned: they remain in
projects/catalogs and are excluded from output. Locations are JSON Pointers,
so renamed properties or reordered array entries may need manual reassignment
and review in a catalog. Exact source-text matching controls freshness; it is
not a semantic translation-quality check.

Both publication policies use only reviewed translations whose source still
matches. **Source fallback** retains original text for missing, draft, or
outdated fields. **Require all documentation fields reviewed** blocks output
downloads and application until every active field is reviewed and current.
Generate a fresh preview after any change to the source, selected language,
translation, policy, or format. JSON/YAML downloads include the full API with
only the approved documentation annotations replaced. Offline HTML reuses the
existing documentation renderer: API text uses the chosen translation language,
navigation labels use the app's English/Russian language, and the page declares
the target language. It includes the renderer's supported endpoints, models,
and security schemes rather than every inventoried annotation.

**Apply localized OpenAPI to editor** is explicit and requires the editor to
match its text at preview time. **Undo last localization application** restores
the exact previous text and is blocked if later editor edits would be erased.
The captured source stays separate from the applied output, allowing additional
language variants to be exported from the same original API.

Catalog JSON uses this format; missing active fields are included as blank
translation rows when downloading from the studio:

```json
{
  "kind": "rsswag-documentation-catalog",
  "version": 1,
  "locale": "fr",
  "translations": [
    {
      "pointer": "/info/title",
      "source": "Shop API",
      "currentSource": "Shop API",
      "text": "API de la boutique",
      "reviewed": true
    }
  ]
}
```

CSV catalogs have unique `locale,pointer,source,current_source,translation,reviewed`
columns, accept reordered columns and BOMs, and support quoted commas, quotes,
and multiline text. All rows must use one language and boolean `true`/`false`
review flags. Formula-like cells and leading apostrophes receive a protective
apostrophe on export; the importer removes that escape. JSON is preferable for
lossless exchanges with systems that rewrite spreadsheet cell escapes.
`source` is the text a translation was based on; `currentSource` /
`current_source` provides the latest text for translators. To approve a changed
translation externally, update `source` to the current text and set `reviewed`
to `true`. Current-source metadata is informational and cannot override the
freshness check against the captured API.

Catalog imports merge by canonical language and pointer. Existing nonempty
translations are kept unless **Replace matching translations on catalog
import** is enabled; unrelated rows and other languages remain untouched.
Duplicate/malformed pointers and unsupported catalog versions are rejected
atomically. Even an imported, reviewed record can only change inventoried
documentation at a matching source location. Portable projects include the
source and all catalogs; restoration recomputes inventory and requires a fresh
preview, ignoring any claimed saved output or progress. Progress reports contain
complete counters and locations/statuses without documentation or translation
values. A shared 8 MiB report budget bounds location lists fairly across languages;
`entriesTruncated` and `orphanedPointersTruncated` explicitly mark omitted detail
while counters still cover all active and orphaned records.

Sources and localized outputs are limited to 2 MiB, catalogs to 8 MiB, projects
to 16 MiB, individual translations to 64 KiB of UTF-8, active inventory and
catalogs to 5,000 fields/rows each, and projects to 20 languages. Nesting and
node counts are bounded, and output is checked again through the supported
OpenAPI reader. Catalog exports include retained orphaned rows as well as
active fields; the combined rows must fit the catalog limit. Projects contain
the complete API, and catalogs contain documentation text. Progress reports
still expose paths and names, so inspect downloads before sharing them.

## Reconciling parallel API edits

Open **Design → OpenAPI three-way merge studio** when two branches changed the
same API. Use the common starting document as **Base**, your edited document as
**Ours**, and the other edited document as **Theirs**. Paste or import JSON/YAML
versions, or capture the current editor into each slot. OpenAPI and Swagger 2
documents are supported. Source files stay in this tab; analysis makes no
requests and saves nothing automatically. The panel and captured versions stay
available while the main editor contains invalid text.

**Analyse and preview three-way merge** compares actual JSON data rather than
lines or formatting. If one side is unchanged, the other side's change wins.
Identical changes are kept once. Independent object-field additions and edits
combine recursively. Unknown fields and extensions are preserved. Deletion
versus a changed value, different scalar additions/edits, incompatible types,
and incompatible array edits become explicit conflicts. Removing an entire
object conflicts with editing one of its children. An absent property is
different from JSON `null`. The studio never inserts text conflict markers or
exports a partially resolved API.

For example, starting with `info.title: Shop` and `info.version: '1'`, changing
the title to `Our Shop` in Ours and the version to `'2'` in Theirs produces both
changes without a conflict. If both versions change `info.title` differently,
you must choose Base, Ours, Theirs, or a custom JSON string for that field.

With **Merge supported OpenAPI arrays by identity** enabled, the studio matches:

- Inline parameters by the exact pair of `in` and `name`.
- Root tag definitions by `name`.
- Server definitions by `url`, at the root and supported path-item/operation
  locations, including webhooks and reusable `components.pathItems`.

Parameter identity follows the [OpenAPI specification](https://spec.openapis.org/oas/v3.1.0.html#parameter-object).
The collection merge is a studio policy, not a specification-defined merge
algorithm. Every item must have a unique usable identity. Arrays with `$ref`
entries, duplicates, missing identities, more than 1,000 entries, or unsupported
locations remain atomic. Operation tag strings, schema arrays such as
`required`/`enum`/`oneOf`, examples, security requirements, callbacks, and other
arrays are not inferred as keyed collections. Disable the option to treat all
arrays atomically.

Changes to different keyed items combine without losing their nested content.
A one-sided reorder of common items is retained. If neither side reorders
common entries, Ours supplies the primary order and remaining entries from
Theirs are appended. Different reorders of common entries produce a separate
order conflict. A newly inserted first server can change the default target;
if only one branch changes that default its order is retained, while different
default choices require an explicit ordering decision. An ordering decision is
also required when deleting the default server conflicts with another branch's
edit to it, so restoring its definition can restore its position. Ordering conflicts show
lists of item identities. Choosing Base/Ours/Theirs changes the ordering while
retaining independently merged item contents and appending remaining items;
custom order JSON is disabled.

Search conflicts by location, kind, or decision, filter resolved/unresolved
items, and page through 20 at a time. Select a conflict to compare all three
values (each preview shows up to 16,000 characters). Pick a version, or save a
complete custom JSON value. To delete a field choose a version where it is
absent; a custom `null` inserts a real null value. Bulk actions resolve only
remaining conflicts and preserve earlier decisions. Changing a source or array
strategy clears decisions so they cannot silently apply to different data.
Changing an active custom value clears that decision until saved again.
Conflict locations escape object keys like JSON Pointer, but keyed collections
use `@item`/`@order` markers; these locations are not ordinary JSON Pointers and
cannot be used directly in a JSON Patch recipe.

Preview again after decisions change. Export/application is enabled only when
every conflict is resolved and the output is accepted by the existing OpenAPI
parser. A resolved but invalid or oversized result retains its conflict plan
for correction. Review changed document locations and the advisory summary of
added, removed, modified, potentially breaking operations, broken references,
and external references. These checks reuse the existing operation comparison
and component registry. They do not certify full OpenAPI conformance, deep
schema compatibility, or live API behavior. Reference and compatibility
findings need review even if the structural merge succeeded; external
references are not fetched.

Download a merged JSON/YAML contract, a merge project, or a JSON/Markdown
decision report. Project imports recompute conflicts and decisions rather than
trusting a saved result and require a new preview before application. Projects
require valid source documents and valid matching decisions, but may retain
unresolved conflicts or a blocked output. Contract exports normalize formatting
and do not preserve YAML comments. JSON switches to compact formatting if
indentation would exceed the output limit; oversized YAML requires a smaller
document or JSON output.

**Apply merged OpenAPI to editor** checks that the editor still matches the
content captured at preview time. Later editor edits block application until a
new preview is made. **Undo last merge application** restores the exact prior
editor text only if no subsequent editor changes occurred. Existing schema
saving, request history, other testing tools, and editing flows remain available.

Projects contain all three original sources and custom values. Decision reports
omit full source/value bodies but include source titles, field locations,
decisions, and reference findings; identity locations can include parameter
names, tag names, server URLs, or other private metadata. Review exports before
sharing. Limits are 2 MiB per source and merged output, 8 MiB per project/report,
500 conflicts, 64 KiB per custom value, and bounded depth/traversal. Document
change inventories show the first 200 changes and reference summaries the first
200 findings; these display limits do not truncate the merged contract.

## Designing and rehearsing event contracts

Open **Design → AsyncAPI event studio** to work on message-driven contracts
alongside the existing OpenAPI editor. The studio accepts JSON/YAML AsyncAPI
2.0–2.6, 3.0, and 3.1 documents and has its own source editor. Its contracts,
message inputs, and journal remain in memory until downloaded. No broker
connections, network requests, automatic storage, or OpenAPI editor changes
occur. The studio remains available when the OpenAPI editor is invalid.

Import a document or paste it into **AsyncAPI source**, then load it. Loading
checks supported versions, bounded structure, and local reference resolution
for inspection; it does not certify full AsyncAPI conformance. External,
missing, and cyclic references produce review findings without fetching.
Search operations by channel, address, message key, and operation name, or
filter by the application's send/receive direction. AsyncAPI 2.x uses the
opposite perspective: `subscribe` means the application sends, while `publish`
means it receives, as described in the official
[AsyncAPI migration guide](https://www.asyncapi.com/docs/migration/migrating-to-v3).
Multiple 2.x `message.oneOf` alternatives and 3.x channel message maps are
available as separate rehearsal variants. Explicit 3.x operation message
references must belong to the selected channel.

To author a new contract, start an empty AsyncAPI 3.1 document and open
**Add a channel from a JSON example**. Supply a unique channel identifier,
concrete address, message name, application action, and JSON example. You can
also capture a request/response JSON example from the current OpenAPI editor.
The builder adds an operation, a message, its example, and an inferred nested
schema, preserving all existing contract fields. Inference describes observed
types and required fields; it does not infer business rules. The builder
supports 3.x documents; imported 2.x documents retain their original version.
Use the studio source editor to add constraints, headers, correlation IDs,
parameters, servers, and additional message variants. Pending source edits
block checks, authoring, replay, and exports until loaded or discarded. Loading
or starting a new contract clears the current journal; export a project first
to keep it. Invalid loads preserve the active contract and its journal.

For example, this contract receives order events on a tenant-specific address:

```yaml
asyncapi: 3.1.0
info:
  title: Order event consumer
  version: "1.0.0"
defaultContentType: application/json
channels:
  orders:
    address: orders/{tenant}
    parameters:
      tenant:
        enum: [alpha, beta]
        default: alpha
    messages:
      created:
        payload:
          type: object
          properties:
            orderId: { type: integer, minimum: 1 }
          required: [orderId]
        headers:
          type: object
          properties:
            traceId: { type: string }
          required: [traceId]
        correlationId:
          location: $message.header#/traceId
        examples:
          - payload: { orderId: 7 }
            headers: { traceId: order-7 }
operations:
  consumeOrders:
    action: receive
    channel:
      $ref: "#/channels/orders"
```

Channel/message references, application actions, and correlation expressions
follow the [AsyncAPI 3.1 specification](https://www.asyncapi.com/docs/reference/specification/v3.1.0).
The studio supports `$message.header#<JSON Pointer>` and
`$message.payload#<JSON Pointer>` correlation locations with escaped pointer
segments and scalar values. Parameter values are strings; omitted values may
use documented defaults. Address parameters require nonempty values and obey
documented enum choices. Null/dynamic addresses need a concrete source
definition before rehearsal. Server details are displayed as documentation;
they are never contacted.

Choose an operation and message, load a documented example or enter JSON
payload/application headers, and check without recording or record a local
attempt. Common checks include types, required properties, additional
properties, enums, constants, numeric/string/array bounds, patterns, supported
formats, and composition. A mismatch is invalid, including multiple `oneOf`
matches. Headers and correlation are checked independently. Partial results
identify unsupported or bounded work, including traits, reply routing, Avro
and other schema formats, non-JSON content, unrecognized schema keywords or
formats, malformed constraints, recursive schemas, and arrays beyond 1,000
items. This is a bounded advisory checker rather than a complete JSON Schema
or AsyncAPI validator. Broker bindings, authentication, delivery, ordering,
acknowledgements, and real send/receive behavior are not simulated.

The local journal records both valid and invalid attempts with sequential IDs,
resolved addresses, inputs, outcomes, and extracted correlation IDs. Search by
operation, address, direction, outcome, or correlation, filter results, and
page through 20 entries at a time. **Replay locally** rechecks an earlier
envelope and appends a new attempt. **Edit inputs** loads it into the rehearsal
form; **Undo** removes the last attempt; **Clear** resets the journal. Closing
the panel preserves active work. Restoring a project recomputes every journal
check and address instead of trusting saved outcomes.

Download the original-version contract as JSON/YAML, a Markdown operation
inventory, a project with the contract and journal, a full journal, or a
rehearsal report. Contract exports preserve unknown fields and local references
but not YAML comments or formatting. Projects, full journals, and documents
can contain private values. Rehearsal reports omit payload/header values,
concrete addresses, parameter values, and correlation IDs; operation/message
keys, issue field paths, and reference pointers remain visible. Limits are
2 MiB per document/project/journal/export, 128 KiB per payload/header object,
100 channels, 200 operations, 400 message variants (100 per channel), and
200 journal entries.

## Running data-driven workflow tests

Open **Testing → Data-driven workflow tests** to run a reusable API workflow
against multiple input rows. This is useful for parameter combinations,
boundary values, and regression datasets. Existing scenarios and all other
testing tools remain available.

Read endpoint choices from the editor and add a workflow step, or import an
export from **API scenario runner**. Added steps use `{{parameterName}}`
templates where the parameter name is a valid variable. Missing case columns
are filled from documented examples; existing values are preserved. Fill any
empty required values before running. Use **Edit workflow and expectation
bindings** to change step order, request bodies, response extractions, status
expectations, timeouts, timing thresholds, and contract checks. The workflow
editor accepts the inner `ApiScenario` object; scenario file imports accept
the existing versioned scenario export.

Import or paste a JSON array of scalar variable objects:

```json
[
  { "id": 7, "wantedId": 7, "expectedStatus": "200" },
  { "id": 999, "wantedId": 999, "expectedStatus": "404" }
]
```

CSV uses unique variable names in its header row and supports quoted commas,
newlines, and escaped quotes. Cells remain strings by default. Optional scalar
inference converts canonical JSON numbers, booleans, and `null`, including
quoted cells; leading-zero IDs and unsafe integer values remain strings. JSON
can preserve types directly. Variable names match
`[A-Za-z_][A-Za-z0-9_]{0,63}`. Cases get generic labels independent of their
values. You can rename, enable, duplicate, remove, or edit each case. Switching
cases preserves pending JSON drafts; save or discard all drafts before running
or exporting. Replacing the dataset requires every column referenced by the
workflow, including templates for optional parameters; supply an empty string
to omit an optional parameter, or remove its parameter entry from the workflow.

Add a binding for a workflow step to vary expectations by row. For a step
whose ID is `step-1`, this example checks its status and the typed `/id` value:

```json
[
  {
    "stepId": "step-1",
    "statusVariable": "expectedStatus",
    "mockStatusVariable": "",
    "durationVariable": "",
    "assertions": [
      {
        "name": "Returned ID matches the case",
        "target": "body",
        "path": "/id",
        "operator": "equals",
        "expected": "",
        "valueVariable": "wantedId"
      }
    ]
  }
]
```

Blank binding variables keep the workflow defaults. `mockStatusVariable`
selects an exact documented response status; `durationVariable` provides a
0–60,000 ms threshold, with zero disabling that threshold. These overrides use
initial case values. Assertions support the existing status, header, JSON
Pointer, and duration operators. A blank `valueVariable` uses the literal
`expected` string; body `equals` parses that literal as JSON. A bound body
`equals` check keeps the case value's JSON type. Assertion expectations and
paths can also use variables extracted by **earlier** steps. A path such as
`/items/{{index}}/id` expands and escapes each pointer segment independently.
Assertions run after the workflow's status, timing, and contract checks, before
that step publishes its extracted variables. A failed check follows the
workflow's stop-on-failure setting.

Use **Validate and preview matrix batch** before execution. Preflight checks
all enabled cases and their endpoint/variable bindings before any case starts;
an invalid case can be opened directly from the error. **Mock** is the default
and uses documented examples without requests. It does not simulate different
server behavior for different inputs: the example above requires a Live API
that returns the expected body for each case, or appropriate documented Mock
variants. For negative input testing, explicitly allow missing required
query/header/cookie/body inputs. Unresolved path parameters remain blocked.

**Live** uses the existing request proxy. Methods other than GET, HEAD, and
OPTIONS require the write-method checkbox. Session headers override matching
workflow headers and apply to every step; they require a static HTTP(S) server
override without credentials, a query, or a fragment. Session headers and this
override are excluded from exported projects. Importing a project or workflow
clears them and resets execution to Mock. Requests within a case stay ordered;
each case has its own variables and extractions. Up to four cases may run in
parallel. Stop-on-case-failure prevents new cases from starting while active
cases finish. Cancellation and the total run budget abort active requests and
skip queued cases.

Search, filter, and paginate results, correct failed/error cases, and use
**Rerun prior failed/error cases only**. A rerun creates a report for just those
selected cases; it does not merge old successes into the new report. Download
the matrix project to restore the workflow, bindings, cases, and run settings,
or export its workflow for the existing scenario runner. Projects contain
case values and request examples; work stays in memory until explicitly
downloaded. Closing the panel preserves it, and leaving the workspace cancels
active work. Running a matrix never changes the OpenAPI editor.

JSON results contain per-case counts and per-step status, timing, assertion,
and contract outcomes. JUnit XML produces one testcase per workflow step,
with failure/error/skipped outcomes, and a skipped testcase for a queued case
that never started. Both exports omit case values, response bodies, request
headers, server URLs, and expanded assertion pointers. Labels, endpoint path
templates, variable names, and assertion names remain visible. Limits are
100 cases, 20 steps, 500 potential step attempts per batch, 32 columns and
64 KiB per case, 25 assertions per step, 2 MiB per imported/exported artifact,
and a 1–300 second total run budget.

## Redacting API artifacts before sharing

Open **Quality → Data redaction studio** to prepare OpenAPI definitions, HAR
captures, and JSON fixtures for sharing. Add files, paste an artifact, or capture
the current editor. Several inputs can be processed together so repeated values
receive consistent pseudonyms in a single preview. Work remains in the tab;
no requests run and no data saves automatically.

1. Select credential masking (enabled by default) and optionally common personal
   fields: email, phone, name, address, IP, and user/customer/account IDs. Choose
   **Mask values** or **Use consistent pseudonyms**. Masking preserves JSON types,
   keys, and container shape: strings become `[redacted]`, numbers `0`, booleans
   `false`, and null remains null. Container targets replace their scalar leaves.
2. Add custom rules for fields outside the automatic detector. Rules use pointer
   patterns, a chosen action, and an optional JSON replacement. Reorder or disable
   them without deleting their definitions. Save/discard replacement JSON edits
   and artifact edits before previewing or exporting. Switching selections keeps
   pending drafts.
3. **Preview redacted artifacts**, select an input to view its output, inspect
   review diagnostics, and search/paginate the change inventory. Reports record
   file identity, original pointers, categories, actions, and value types without
   copying original or replacement values.
4. Download individual redacted files, a JSON bundle containing all redacted
   outputs, or an audit report. **Download reusable rule set** includes options
   and rules without source files. Importing one replaces rules/options while
   keeping current inputs. Full projects include original inputs and should be
   handled accordingly; restoring a project replaces current studio work.
5. Optionally apply the selected OpenAPI output to the editor. Application checks
   that the editor still matches the preview's starting document. Undo restores
   that document only if later editor edits would not be overwritten. Previewing
   and downloading leave the editor intact. The studio remains available if the
   editor becomes invalid, and collapsing it preserves its state.

Automatic OpenAPI processing supports 3.0/3.1 JSON/YAML and targets inline,
parameter/header, schema, and reusable example values. Schema/property names,
operation IDs, paths, references, constraints, enums, and defaults remain intact.
Known sensitive constraint/default values, opaque extensions, and referenced or
external examples are flagged for review. External references are not fetched
or rewritten. Metadata such as descriptions and contact details is outside
automatic example processing; use explicit custom rules when needed.

HAR processing handles request/response headers and cookies, query values,
form-parameter values, request/redirect URLs, URL-valued headers, and parsed JSON
body text. JSON bodies up to 256 KiB are decoded and processed even when stored
as strings. Base64, other encoded, oversized, or non-JSON bodies remain with a
review diagnostic unless **Remove opaque HAR body text** is enabled. That option
removes the text field; capture metadata such as MIME type, encoding, sizes, and
timings remains. This is not a complete HAR validator or metadata scrubber.

HTTP(S) URL analysis removes userinfo, masks known sensitive query values, and
omits credential-bearing fragments while preserving ordinary anchors. URL-valued
query parameters are inspected to a bounded depth. Unchanged URLs remain exactly
as provided; changed ones use standard URL serialization. Templates and URLs
outside the supported parsing limits remain with a review diagnostic.

Custom rules use `~1` for slash and `~0` for tilde, `*` for one path segment, and
`**` for any depth. For example, `/**/privateNote` matches that field anywhere,
and `/rows/*/email` matches an array's email fields. These wildcard segments are
reserved; literal `*`/`**` names cannot be selected individually. HAR JSON body
rules use virtual paths such as
`/log/entries/*/response/content/text/$json/privateNote`. Audit entries retain the
actual text-field pointer and a separate pointer inside its decoded JSON.

The first matching enabled rule at a node wins, ahead of automatic processing
at that node. Parent replacements/removals stop processing below that target,
including child rules. Array removals use original indices, then compact the
output. Whole-document removal is blocked. Custom structural changes receive
review diagnostics, and outputs that fail the basic OpenAPI parser check cannot
be exported/applied as an API. That check is not complete schema validation;
review the resulting contract and use the existing quality/example tools.

Aliases are consistent within a category or custom rule, across all files in a
preview, and repeatable for the same project/source order. Numeric IDs and exact
matching numeric strings share an alias while retaining their JSON types, so
JSON IDs can stay linked to HAR query values. Different categories/rules have
separate alias groups. Pseudonyms are not encryption or irreversible
anonymization. Replacements may violate formats, enums, or other sample
constraints. Detection uses known field names rather than inspecting every
possible secret; a zero-change result or clean diagnostic list is not proof that
an artifact contains no private data. Review outputs before sharing. File names,
project names, pointers, and retained metadata may themselves be private.

Limits: 8 inputs, 1 MiB per input, 2 MiB per project/rule set/audit report, 50
custom rules, 1,000 HAR entries, shared JSON nesting/node limits, 4,096-character
walk paths, and bounded traversal/matching work. Outputs are limited to 2 MiB
per file and 4 MiB combined; bundles are limited to 6 MiB. URL analysis supports
up to 16,384 characters, 1,000 query entries, and four nested URL levels. Audit
lists retain up to 500 changes and 100 diagnostics (errors take priority) while
total counts include omitted entries. Output previews show 16,000 characters;
downloads include complete results within export limits. Failed additions and
imports preserve current work and multi-file additions are atomic. Closing or
reloading the tab loses studio state unless exported.

## Checking changes against API consumers

Open **Quality → Consumer compatibility workbench** to record the API behavior
each client depends on and assess a candidate definition against those needs.
For example, a web client may require `/profile/name` while a mobile client only
uses `/id`; changing the name's type can affect the web client while the mobile
client's tracked requirements still pass. This complements whole-API comparison
with an explicit inventory of client dependencies.

1. Add named consumers and **Capture current editor as reference**. Select an
   operation, response variant, concrete status code, and the fields used by the
   client. Add the dependency to that consumer. The reference is a captured
   snapshot; refresh it explicitly when needed. Saved dependencies remain
   independent of subsequent editor changes.
2. Review the dependency's field expectations and public-access requirement.
   Captured types, requiredness, and scalar enum values are editable JSON:

   ```json
   [{ "pointer": "/profile/name", "types": ["string"], "required": true }]
   ```

   An empty pointer means the response root; `/*` selects every existing array
   item, as in `/items/*/sku`. `~1` and `~0` escape slash and tilde property names.
   Literal `*` property names are not supported. `required: true` requires the
   entire property chain to stay present and non-null; array checks allow empty
   arrays. An empty `types` array accepts any type. Missing optional fields with
   unknown behavior are reported for review rather than assumed compatible.

3. Optionally supply a typed request example with `parameters` and an optional
   `body`. Parameter locations are `path`, `query`, `header`, or `cookie`; header
   names match without case sensitivity. Use a body's `mediaType` and JSON
   `value`. For example:

   ```json
   {
     "parameters": [{ "name": "id", "location": "path", "value": 1 }],
     "body": { "mediaType": "application/json", "value": { "name": "Ada" } }
   }
   ```

   These are schema examples, not serialized HTTP requests. They are never sent.
   A blank example skips request checks. Save/discard JSON edits before checking
   or exporting; switching consumers/dependencies preserves pending edits.

4. Check the current editor, paste a candidate, or import a JSON/YAML file.
   Inspect each consumer's outcome, filter/search dependency findings, and
   download the complete JSON impact report or Markdown release review checklist.
   A dependency/consumer can be excluded without deleting it.
5. Download the consumer project to retain profiles, expectations, and request
   examples. Restore it later to replace current profiles atomically. Failed
   imports/checks preserve current work; collapsing the panel preserves state.
   Work is not stored automatically and is lost on tab reload unless exported.

The analysis checks method/path presence, documented response status/media,
required nested fields, response type widening, scalar enum expansion, and loss
of a public authentication alternative. Integer responses are acceptable to a
number consumer. Response status ranges/defaults and media wildcards can fulfill
concrete requirements, with exact declarations taking priority. Local references
and `allOf` intersections are supported; OpenAPI 3.0 nullability and 3.1 schema
reference siblings follow their respective semantics. See the
[OpenAPI specification](https://spec.openapis.org/oas/v3.1.0.html) and
[JSON Schema object rules](https://json-schema.org/understanding-json-schema/reference/object)
for the underlying field/requiredness definitions.

Request examples check effective path/operation parameters, newly required
parameters/bodies, request media, and supported nested value constraints.
Undocumented supplied parameters require review, since removal from a definition
does not prove a server rejects them. Authentication credentials and parameter
serialization are not verified. Regex patterns, unions/conditional schemas,
custom dialects, dynamic/anchored references, unresolved references, and other
unsupported constructs are not certified. Path-item references with structural
siblings also require review; normalize them before checking. Supported source documents are
OpenAPI 3.0/3.1 with the standard dialects; bundle external references or upgrade
Swagger 2 with the existing tools first.

**Compatible** means the tracked requirements passed the bounded, supported
checks. **Affected by breaking changes** means a tracked expectation is no longer
documented/guaranteed or a saved request example violates a checked constraint.
**Needs review** means the analysis cannot prove compatibility. **Not checked**
covers excluded dependencies and consumers with no active dependencies. This is
not a complete OpenAPI validator or evidence of actual deployed server behavior;
review findings and use the existing runtime tools before releasing changes.

Limits: 20 consumers, 100 total dependencies, 1,000 total tracked fields, 64 KiB
per request example, 2 MiB per input/project/JSON report, and shared JSON nesting
and node limits. Reference inventory shows up to 200 fields and 10 levels; reports
display up to 20 findings per dependency, prioritizing breaks, with omitted counts.
Reports/checklists omit request bodies, parameter values, and allowed enum values;
consumer names, paths, pointers, and field names remain. Projects include supplied
data values. Review exports before sharing. No editor changes, API requests, or
automatic persistence occur.

## Rehearsing stateful API workflows

Open **Testing → Stateful API sandbox** to model a service whose records change
between requests. The sandbox runs entirely in the tab, with no network requests,
server process, authentication, or automatic storage. It does not alter the
editor, existing Mock mode, or other request runners.

1. Use the included task service or add resources with a unique key, an ID field,
   an integer/string ID type, and a JSON array of seed records. Every seed needs
   a unique ID within its resource. Resource renames update their bindings.
2. Configure endpoint bindings manually, or **Read endpoints from editor** and
   add selected operations to a resource. Imported choices capture method/path
   only; review the action, ID parameter, and parent scope yourself. Bindings
   remain available if the editor changes or becomes invalid.
3. **Validate and start/restart sandbox** validates the entire configuration
   before replacing the running state. Unsaved settings disable execution and
   exports; discard them to continue the previous run. Failed validation/import
   preserves the running state. Restart/reset clears the request log.
4. Send concrete local requests: `POST /tasks` with `{"title":"Ship release"}`
   creates ID 2, `PATCH /tasks/2` with `{"done":true}` updates it, and
   `GET /tasks/2` reads the updated record. Inspect the response and resource
   state, undo requests, or reset to the original seeds.
5. Download the reusable project (configuration and seeds), all current records,
   or the last 20 request log entries. **Use current records as seeds and restart**
   makes a new starting point for future runs and project exports. Restore a
   project to replace the configuration and start from its seeds.

GET/HEAD bindings list or read records; POST creates (201), PUT replaces (200),
PATCH updates top-level fields (200), and DELETE removes (204). HEAD returns no
body. PATCH replaces nested values as whole fields and retains nulls; it is not
JSON Merge Patch. PUT retains identity and parent fields while replacing other
fields. IDs cannot be changed. Creates can provide an ID or generate increasing
integers / `sandbox-N` strings. Generated IDs are deterministic and are not
reused after deletion during a run. Conflicts, malformed bodies, unknown routes,
and capacity failures leave records and ID counters unchanged.
String IDs are limited to 256 characters and cannot be `.`/`..` or contain
control characters, so they remain addressable through concrete paths.

List routes support exact scalar query filters, repeated values as alternatives
within a field, and AND across fields. `_offset` and `_limit` are reserved for
pagination (defaults 0/100; maximum limit 500); response headers include total
matching records and pagination settings. Missing/null/object/array fields do
not match scalar filters. Lists preserve insertion order.

For a nested route such as `/teams/{teamId}/tasks/{id}`, use ID parameter `id`
and parent scope `{"teamId":"team"}`. Requests only see records with a scalar
`team` field matching that path value. Creates inject absent parent fields as
strings; existing numeric/boolean fields can match their string representations.
Conflicting body scopes are rejected. Every template parameter must map to the
ID or a distinct parent field. IDs remain unique across the whole resource,
including different parents. Parent existence and cascading deletes are not
enforced. Static segments take priority over less specific parameter bindings;
equally specific overlapping routes for the same method block startup.

This tool models CRUD behavior, not full OpenAPI validation, custom business
logic, response wrappers, or a listening HTTP server. Paths use complete static
or `{parameter}` segments; trailing slashes, dot segments, and percent-encoded
binding templates are rejected. Concrete request IDs may be percent-encoded.
It does not enforce API security or request/response schemas. Keep using the
existing contract checks, scenario runner, and mock-server export for those
workflows.

Limits: 10 resources, 100 bindings, 500 records per resource, 2,000 records total,
512 KiB of compact state, 64 KiB request bodies, 1 MiB project/export files, and
the shared JSON nesting/node limits. The last 20 requests retain undo snapshots,
including reads and failures; undo removes the latest entry. Previews show the
first 16,000 characters; downloads retain complete data within export limits.
Collapsing the panel preserves state, but closing/reloading the tab does not.
Projects and record exports contain data values. Logs omit bodies and record
values but include request paths, which may contain private IDs/query values.
Review exported files before sharing.

## Composing an API gateway contract

Open **Design → API gateway composer** to combine independent OpenAPI services.
Add JSON/YAML files, paste definitions, or capture the current editor. Give each
service a unique namespace and an optional static route prefix such as
`/billing`. Include/exclude and reorder services, or edit their source documents
inside the composer. Source edits must be validated or discarded before
composition/export; switching services preserves pending edits.

Set the gateway API title, version, and HTTP(S) server URL, then preview the
composition. Primary operations use this gateway URL, while the routing
inventory records each original path and its effective upstream server URLs.
This feature designs the contract; it does **not** configure or deploy an actual
gateway. Configure matching routes before using the generated API against one.

The composer namespaces reusable components, operation IDs, tags, webhook names,
and security scheme requirements. It rewrites structural local references,
response links, and explicit discriminator mappings while leaving example
payloads untouched. Each operation receives its service's effective security
requirements, including public overrides and optional-auth alternatives.
Links targeting primary gateway operations inherit the gateway server too.
Callback/webhook operations retain their own server configuration and inherited
service settings. Service info and root extensions remain available in
`x-gateway-services`. Extension values are opaque and require manual review.
These transformations follow the relevant
[OpenAPI object definitions](https://spec.openapis.org/oas/v3.1.0.html).

Overlapping paths (including equivalent parameter templates), duplicate IDs or
namespaces, broken references, and incompatible versions block API export and
application. A path is owned by one service, even if another service would add
a different HTTP method; resolve this with a prefix or source edit. Sources
must use the same OpenAPI 3.0 or 3.1 family and compatible JSON Schema dialect
(the standard OAS 3.1 dialect or JSON Schema 2020-12; custom dialects are blocked).
External references must first be bundled with the existing multi-file tool.
Path-item references must be expanded explicitly; schema IDs, anchors,
dynamic/recursive references, and implicit discriminator mappings require
normalization before composition. This is not a complete OpenAPI validator;
review the resulting contract and custom extensions before publishing.

Search/paginate the routing inventory, inspect service-specific diagnostics,
download JSON/YAML or a JSON routing report, and save/restore the complete
composition project. Projects include original definitions, settings, and
examples; imports and previews stay in memory and perform no network requests.
Exports can contain private values from the source documents and URLs, so
review them before sharing. Up to 8 services, 1 MiB per source, 1.5 MiB combined
source text, 1,000 operation declarations, and 2 MiB per project/output are
supported, with additional nesting/node limits and up to 200 visible diagnostics.
Errors take priority in the diagnostic list. Failed imports preserve current
work and multi-file additions are atomic.

Applying a composition explicitly replaces the editor document after checking
that it still matches the preview's starting document. Undo restores that
document only if doing so would not overwrite later edits. The composer remains
available when the editor is invalid, and collapsing it preserves its state.

## Migrating a Postman collection

Open **Design → Postman migration studio**, then import or paste a
[Postman Collection v2.1](https://schema.postman.com/collection/json/v2.1.0/draft-04/collection.json).
The studio works even while the editor contains an invalid document.

1. Optionally import a Postman environment under **Variables and environment**.
   JSON string overrides take priority over enabled environment values, then
   request, folder, and collection variables. Supply a fallback HTTP(S) server
   for relative URLs or an unresolved leading base-URL variable.
2. Search and select requests. Nested folder names become tags. Standalone
   `:id` and `{{id}}` path segments become `{id}` parameters; other static
   variables are substituted. Path overrides can combine concrete URLs into a
   shared route. Server origins remain attached to individual operations.
3. Generate the draft and review its operation inventory and diagnostics.
   Matching method/path requests merge their bodies, statuses, servers, and
   authentication alternatives. Conflicting parameter names, unsupported
   methods, and unresolved URLs block export until corrected or deselected.
4. Copy/download JSON or YAML, or explicitly apply the draft to replace the
   editor document. Application checks that the editor has not changed since
   generation; Undo restores the previous document only if subsequent edits
   would not be overwritten. The imported collection and configuration remain
   available when the panel is collapsed or the editor changes.

The converter handles raw JSON/text/XML, URL-encoded forms, multipart fields,
binary upload schemas, GraphQL request envelopes, and saved response bodies.
Repeated query/form fields become arrays. JSON sample shapes are combined
without turning observed values into enums; required-property inference is
optional, and query/header parameters and request bodies stay optional.
Basic, Bearer, Digest, and API-key helpers become security schemes without
copying credential values. Inherited auth and explicit `noauth` are respected.
Other helpers are flagged for manual configuration and marked
`x-postman-auth-review-required`. This is a draft inferred from examples, not
a verified contract or a complete Postman runtime migration: scripts, tests,
dynamic/vault variables, cookies, saved response headers, file contents, and
protocol settings are not translated. GraphQL query semantics are not inferred.

All conversion is local to the tab and nothing runs or saves automatically.
Examples are excluded by default; the opt-in includes resolved query/header
and raw request/response body values. Auth helper credentials, Authorization/
Cookie headers, URL userinfo, and file paths are excluded. This does not scrub
arbitrary secrets from source URLs, names, descriptions, or opt-in examples;
review exported documents before sharing. Limits include 5 MiB per import,
500 requests, 100,000 input nodes, 48 nesting levels, bounded variable expansion
and JSON inference, and 2 MiB per generated document. Up to 200 diagnostics are
displayed, prioritizing errors. Importing a new collection clears imported
environment values and manual overrides; failed imports preserve current work.

## Measuring API performance

Open **API performance lab** in the Testing tools to run a repeatable workload
against read endpoints and inspect latency, failures, and throughput.

1. Add individual GET/HEAD operations or **Add visible benchmark endpoints**.
   Existing endpoint filters control the bulk selection; write operations are
   excluded. You can add an operation more than once to test different literal
   parameters. Give each case a name, traffic weight, and expected statuses such
   as `200,204`, `2xx`, or `any`. Reorder or remove cases as needed.
2. Configure measured requests, warm-up requests, concurrency, maximum launches
   per second, per-request timeout, and overall time limit. Cases follow weighted
   round robin; a case with weight 2 appears twice per schedule cycle. Warm-up
   finishes before measurement starts, and each phase restarts the schedule.
   Short runs may not visit every case. The rate is a launch ceiling, not a
   guarantee of achieved throughput. There are no catch-up bursts.
3. Rehearse with **Run Mock benchmark**. Choose a documented response and delay
   for each case to exercise status failures, timeouts, and budgets offline.
   Mock runs ignore credentials and request parameters, send no network traffic,
   and measure simulated browser delays and local processing. They do not
   measure the performance of a deployed API.
4. To measure a service you are authorized to test, select **Live**, provide a
   public HTTP(S) base URL, and choose **Run Live benchmark**. The target replaces
   schema servers and must omit credentials, query strings, and fragments.
   Optional session headers are a JSON object and override case headers by name.
   Changing the target clears them. Requests use the existing server proxy and
   its destination and response-size safeguards; they are not added to history.
   All cases and required parameters are checked before the first request.
5. Inspect the latency chart, per-case metrics, and filterable sample table.
   Configure maximum p95 latency and failure percentage, plus optional minimum
   throughput. Unexpected HTTP statuses, timeouts, and transport failures count
   as failures. You can stop after a configured number of measured failures.
   **Stop benchmark**, the time limit, and the failure limit stop scheduling and
   cancel active client requests. Partial results remain inspectable and
   exportable, and enabled budgets are marked incomplete for partial runs.
6. **Pin benchmark as baseline** and run again to compare p95, mean latency,
   failure rate, and throughput. Import a previously exported report as a
   baseline to compare across sessions. Different modes, workload settings,
   recorded cases, or incomplete runs are flagged. Target URLs, parameter values,
   and credentials are absent from reports, so matching report settings cannot
   establish equivalent inputs or network conditions.
7. Download or copy the JSON report, or download all sample metadata as CSV.
   CSV includes measured and warm-up samples, a zero-based row index, and a
   one-based request sequence number; spreadsheet formula prefixes are escaped.
   Download the workload plan to reuse it. Importing a plan replaces the current
   configuration, resets execution to Mock, and clears session headers. Report
   imports only change the baseline; malformed imports preserve existing work.

Latency uses the browser's monotonic clock from dispatch until completion,
including proxy and network overhead. Proxy-reported timing is a separate sample
field. All completed measured attempts, including HTTP failures, timeouts, and
network errors, contribute to latency and throughput; cancelled attempts and
warm-up requests do not. Percentiles use nearest rank. Throughput divides
completed attempts by the window from the first measured dispatch through the
last completion or stop; per-case throughput uses that same window. No samples
or a zero-length window yield unavailable metrics where appropriate. Small
samples are descriptive checks, not a service-capacity estimate. Browser timer
throttling, background tabs, client load, and the proxy affect measurements;
keep the tab active and compare equivalent conditions.

Limits: 10 cases, weights 1–10, 200 total requests including up to 20 warm-up
requests, 5 concurrent requests, 10 launches/second, 1–30 second request
timeouts, and a configurable 1–120 second run limit. Plans and reports are
limited to 2 MiB. Mock delays support 0–5 seconds. Timing limits depend on
browser scheduling and cannot stop work already being processed by a server.
Plans include target URLs and literal request inputs; use session headers for
credentials when possible. Reports omit targets, parameters, response bodies,
and headers but retain operation names and paths. Nothing runs or persists
automatically. Plans, reports, and baselines survive closing the panel and
invalid editor text, and the lab never modifies the API document.

## Generating linked API test data

Open **API fixture studio** in the Testing tools to build repeatable datasets for
frontend development, demos, and automated tests without making API requests.

1. Choose **Use current editor as fixture source**. The studio captures an
   independent JSON/YAML snapshot and discovers component models, Swagger 2
   definitions, and JSON request/response schemas from ordinary path operations.
   Local references are resolved; external references are never fetched.
2. Choose a schema and **Add fixture dataset**. Give each dataset a unique export
   name and row count. Request mode omits read-only fields; response mode omits
   write-only fields. Model mode includes both. Turn off optional properties to
   generate minimal records, subject to required fields and object constraints.
3. Add **Field overrides** for top-level object properties. A sequence can create
   numeric IDs or strings such as `USR-1`; a JSON constant sets a specific value.
   A dataset reference copies a scalar field from another dataset, cycling through
   its rows. For example, generate `users.id` with a sequence, then reference it
   from `orders.userId`. Parents are generated before their dependents even when
   listed later in the recipe. Missing keys, null/object/array references, and
   dependency cycles stop generation with an actionable error.
4. Set a seed and choose **Generate fixtures**. The same source, recipe, and
   generator version produce the same rows. Adding or reordering unrelated
   datasets does not change an existing dataset's random stream. Large runs
   yield periodically and can be cancelled; cancelled runs publish no partial
   results. Changing the recipe clears the previous results.
5. Review row counts and diagnostics, and page through the JSON preview. Export
   one dataset as a JSON array, NDJSON, or spreadsheet-safe CSV, or all datasets
   as a JSON object keyed by dataset name. CSV includes a zero-based row index,
   uses JSON cells for nested values, and supports up to 64 columns. Previews
   show ten rows at a time and shorten very large values; exports contain all
   rows, including those with diagnostics.
6. **Download fixture recipe** to reuse the configuration. Importing a recipe
   replaces the current configuration, while an invalid import preserves it.
   Recipes contain schema pointers and field overrides, including constants;
   they omit the source document and generated rows. Capture a compatible schema
   before generating. Nothing is persisted automatically or written to the
   editor. Captured sources and recipes remain available while the current
   editor contains incomplete or invalid text.

The generator supports primitive types, enum/const values, object properties,
local references, common schema compositions, numeric ranges and multiples,
string lengths, bounded arrays, and UUID/email/URI/date/date-time/IP formats.
Examples and defaults are not sampled. Generation is intentionally bounded and
does not solve arbitrary JSON Schema constraints: complex compositions may
produce invalid rows, patterns require review, recursive references become
null, and unsupported keywords or unresolved references produce diagnostics.
Every row is checked against the original schema with the app's existing
validator, which itself supports a subset of JSON Schema. A row may count as
both invalid and needing review. Diagnostics are advisory; inspect the output
before using it as a conformant fixture.

Limits are 10 datasets, 500 rows per dataset, 2,000 rows total, 64 overrides per
dataset, 50 items per nested array, 100 properties per generated object, 4,096
characters per generated string, and 12 levels of generated nesting. Source and
recipe files are limited to 2 MiB, source discovery to 500 schemas, displayed
diagnostics to 200, and generated data and individual exports to 8 MiB. Additional
parsing, generation, and validation budgets stop excessive processing. Sequence
values are rounded to six decimal places. Enum/const values and overrides may
contain sensitive data; review exported data and recipes before sharing them.

## Comparing API environments

Open **Environment comparison runner** in the Testing tools to check whether two
deployments behave alike for the same requests. For example, compare an existing
release at `https://api.example.com/v1` with a candidate deployment at
`https://staging.example.com/v1` before changing client traffic.

1. Use **Add comparison case** to select a documented GET or HEAD operation, or
   **Add visible GET/HEAD endpoints** to use the current endpoint view. Bulk add
   excludes operations already in the plan and fills up to the 20-case limit.
   Duplicate a case to exercise different parameters; reorder or remove cases as
   needed. POST, PUT, PATCH, DELETE, OPTIONS, and TRACE cannot be imported or run.
2. Set case parameters. The same values go to both targets; repeated query keys
   are supported and blank values are omitted. Path values use the existing
   request builder's encoding. Case parameters are literal values, not variable
   templates. The **View comparison endpoint** action opens the existing endpoint
   tools without changing the schema.
3. Start with **Mock** to rehearse locally using the two selected documented
   response variants. Mock needs no URLs, credentials, or required request values,
   sends no requests, and suppresses bodies for HEAD/204/304 responses. Choose
   different variants to exercise mismatch reporting. Mock is not verification of
   a deployment or its performance.
4. Select **Live**, then enter baseline and candidate base URLs. Both override the
   schema's root and operation servers. Base path prefixes are retained, so a
   server ending in `/v1` and an operation `/users` requests `/v1/users`. Use public
   HTTP(S) URLs without user information, query strings, or fragments. The existing
   proxy validates public targets, does not follow redirects, and enforces response limits;
   Live execution cannot silently fall back to a mock response.
5. If needed, open **Session headers for each target** and supply separate JSON
   objects such as `{"Authorization":"Bearer …"}`. Names are case insensitive
   when overriding case headers. These headers are in-memory only and are excluded
   from both definition and report exports. Existing workspace authentication and
   request-environment headers are not automatically forwarded. Editing a target
   URL clears that target's headers; a successful plan import clears both sets and
   switches execution back to Mock. Cookie parameters use the existing request
   builder, which produces the outgoing Cookie header when present.
6. Configure comparison rules, then explicitly choose **Run Live comparison**.
   The entire plan is checked against the current schema and required parameters
   for both targets before the first request. Cases execute in order, baseline
   first and candidate second, with at most one request in flight. Each request
   has its own 1–30 second timeout. There are no automatic retries. A failed
   baseline request skips the candidate for that case; a candidate failure retains
   baseline metadata. Later cases continue unless **Stop after the first
   non-matching case** is selected. **Cancel environment comparison** remains
   available when the panel is closed, aborts the active request, and prevents
   further requests. Leaving the component also cancels an active run.

By default the runner compares status, body, and headers, ignoring `date`,
`x-request-id`, and `server-timing`. Header names are case insensitive. JSON objects
are compared structurally regardless of key order; arrays retain their ordering.
For changing timestamps or IDs, list JSON Pointers such as `/updatedAt` or
`/metadata/requestId` in **Ignored body JSON Pointers**, one per line. Each excludes
that subtree during structural comparison. Escape `/` as `~1` and `~` as `~0` in
property names. There are no wildcards, and the root cannot be ignored. Non-JSON
bodies and JSON containing unsafe numeric values are compared as text, where JSON
Pointer exclusions do not apply.

Optional contract checks inspect each response independently against the schema
captured when the run starts: documented status, content type, top-level body type,
and required fields. They are the existing advisory checks, not full recursive
JSON Schema validation. Ignoring response differences or disabling header
comparison does not disable these checks. The **Allowed candidate slowdown** is
an absolute millisecond increase over the baseline sample; zero disables it and
an increase equal to the allowance passes. Sequential single samples can be noisy;
this is a regression signal, not a load test or performance benchmark.

Results show statuses, byte counts, durations, the candidate-minus-baseline timing
delta, contract pass/fail/skip counts, and changed field paths. Filter by result or
search by method, path, status, and outcome. **Matched** means all enabled checks
agree within their scope; identical documented error responses can also match.
Known differences, failed contract checks, or excessive slowdown produce
**Different**. An incomplete comparison without an observed mismatch produces
**Inconclusive**, which does not pass the overall run. Comparison limits are 500
differences, 20,000 structural visits, and 60 levels of nesting; difference paths
longer than 2,048 characters are omitted and mark the comparison as limited.
Requests are limited to 1 MiB response bodies and 128 KiB response headers in the
runner. Limits and request failures never count as a successful match.

Export a plan as `rsswag-environment-plan.json` to keep its URLs, literal case
parameters, mock selections, and comparison rules. Definitions are versioned and
validated on file/paste import; failed imports preserve the current plan. Review
literal parameters and URLs before sharing, and use session headers for secrets.
Exports of `rsswag-environment-report.json` include the plan name, run timestamps,
Mock/Live mode, rules, and results. They exclude target URLs, request parameters,
session headers, raw responses, and before/after response values. Operation paths,
field names, and other metadata can still be sensitive. Reports with cancellation
or request errors can be exported as well. Use individual endpoint tools for
separate inspection of response values.

Plans, session credentials, and results stay in tab memory and are not added to
request history or browser storage. Closing the panel or temporarily making the
main schema invalid preserves the plan; editing its configuration invalidates old
results. Export work before leaving. A run uses a snapshot of the plan and schema;
rerun after changing the API definition. The main editor is never modified by this
tool. Limits are 20 cases, 64 parameters per case, 64 ignored paths/headers, and
2 MiB per definition; each target's session headers are limited to 64 KiB.

## Creating API variants with transformation recipes

Open **API transformation workbench** in the Design tools to derive a variant
from an existing OpenAPI 3 or Swagger 2 definition. A recipe can update metadata,
switch root servers, copy response definitions, reorganize components, or exclude
operations from a particular variant. No API requests are sent.

1. Choose **Use current editor as source** to capture a valid definition. The
   recipe runs against this snapshot, so later editor changes cannot silently
   change its input. Capturing again refreshes the source and preserves the steps.
2. Add a step or use the version/root-server starters. Select an operation, enter
   its target JSON Pointer, and provide a JSON value or source pointer as needed.
   Steps can be reordered, duplicated, edited, and removed. The root-server
   starter is available for OpenAPI 3; Swagger 2 recipes can edit `host`,
   `basePath`, and `schemes` directly. Nested server overrides remain in effect.
3. Use **Browse source JSON Pointers** to search the captured document and fill
   the selected step's target or source. The browser shows the document before
   recipe execution; paths introduced by earlier steps can be entered manually.
4. Choose **Preview transformation**. Steps run in order on an independent copy.
   A failed step stops the recipe, identifies its position, and leaves the editor
   untouched. The final result must pass the editor's existing structural checks.
5. Review the changed paths and the transformed definition. Copy or download the
   result as JSON/YAML, or explicitly **Apply transformation to editor**. If the
   editor has changed since capture, application stops: recapture and preview
   again. **Undo transformation application** restores the exact previous text,
   provided no subsequent editor changes would be overwritten.

Recipes use the standard [JSON Patch format (RFC 6902)](https://www.rfc-editor.org/rfc/rfc6902):
an ordered JSON array with `add`, `remove`, `replace`, `copy`, `move`, and `test`
operations. Import a `.json`/`.jsonpatch` file or paste a recipe, and export recipes
independently of their source documents. A successful import replaces the current
steps; a failed import preserves them. For example:

```json
[
  { "op": "test", "path": "/info/version", "value": "1.0.0" },
  { "op": "replace", "path": "/info/version", "value": "2.0.0" },
  {
    "op": "add",
    "path": "/servers",
    "value": [{ "url": "https://staging.example.com/v2" }]
  },
  {
    "op": "add",
    "path": "/info/description",
    "value": "Staging variant"
  }
]
```

`test` guards assumptions such as an expected version; object key order does not
affect equality, while array order and value types do. `add` sets an object member
or inserts an array item, but requires an existing parent. `replace` and `remove`
require an existing target. `copy` creates an independent value. `move` removes
its source before inserting, so array target indices refer to the array after
removal; moving a value into its own descendant is rejected. Use `/-` to append
to an array. There are no wildcard or recursive selectors.

Pointers follow [JSON Pointer (RFC 6901)](https://www.rfc-editor.org/rfc/rfc6901).
Escape `/` in a key as `~1` and `~` as `~0`: the GET operation on `/users/{id}` is
`/paths/~1users~1{id}/get`. An empty pointer addresses the whole document, while
`/` addresses a property with an empty name. URI fragments such as `#/info` are
not patch pointers. Values must be JSON: strings need quotes, and `null`, arrays,
objects, numbers, and booleans retain their types.

The workbench does not rewrite `$ref` values, operation links, security names, or
discriminator mappings when their targets move. Structural acceptance is not full
OpenAPI validation; review the resulting API with the component registry, quality
audit, and other existing tools. Array changes use compact summaries in the change
list; inspect the full definition to review their contents. JSON/YAML is serialized
again, so comments, anchors, and original formatting are not preserved in output.
Undo preserves the original text exactly.

Source snapshots, recipe edits, and one level of undo stay in tab memory, including
when the panel is closed or the main editor temporarily becomes invalid. Export
recipes and definitions before leaving. Applying a result uses normal editor
draft/save behavior. Sources and recipe values may contain credentials or private
examples; exports retain these values, so review them before sharing.

Processing limits are 2 MiB for each input/recipe and the compact intermediate
document, 100 steps, 50,000 JSON nodes, and 64 levels of nesting. YAML aliases are
bounded and cycles are rejected; non-finite and unsafe integer values are rejected
to avoid silently changing data. Formatted output is limited to 8 MiB. The pointer
browser shows the first 50 search matches, the change list the first 200 changes,
and the text preview the first 50,000 characters; exports contain the full result.

## Discovering an API from traffic

Open **Traffic-to-OpenAPI studio** in the Design tools to create a definition
for an API that does not yet have an OpenAPI document. Export a HAR capture from
your browser's Network panel, then import the `.har` / `.json` file or paste its
JSON. Capture response bodies where your browser supports it; a HAR without body
content can still describe observed routes, parameters, statuses, and media types.
The studio is available even when the main editor is empty or invalid.

1. Select the **API origin** to exclude unrelated hosts in the browser capture.
2. Optionally set **Move path prefix into server URL** to `/api/v1`, for example.
   Only requests at that prefix or below it are selected. The generated server
   becomes `https://your-host/api/v1`, and operation paths omit that prefix.
3. Review the suggested routes. Numeric and UUID path segments become `{id}`, then
   `{id2}`, and so on. Turn suggestions off to start from literal paths, or edit
   whole segments to meaningful names such as `/users/{userId}/orders/{orderId}`.
   Suggestions can include fixed numeric segments such as years, so review them.
4. Search, include, or exclude routes. Search matches methods, edited path templates,
   captured paths, and observed HTTP statuses, so `GET /users/12 404` can find a
   grouped route. Bulk selection acts on all search matches, across pages.
   Routes assigned the same method and path template are merged.
   Different parameter names for the same path shape are rejected, including
   across methods. Literal segments must still match the observed source paths.
5. Set the API title and version, then choose **Generate OpenAPI draft**. Preview,
   copy, or download JSON/YAML, or explicitly apply it to the main editor.

For example, observations of `GET /api/users/12` and `GET /api/users/34` can become
one `GET /users/{userId}` operation on a server ending in `/api`. Responses such as
`{"id":12,"name":"Ada"}` and `{"id":34,"enabled":true}` produce properties for
`id`, `name`, and `enabled`, with their observed types. Captured values are not
copied into examples, defaults, or enums.

Generation combines JSON request bodies for body-capable methods, JSON response
bodies by status and media type, path parameters, and query parameters. Repeated
query keys become arrays with form/explode serialization. Boolean and safe numeric
query values suggest corresponding types; empty values, leading-zero numbers, and
unsafe integers remain strings. The URL query is authoritative; HAR `queryString`
is used when the URL contains no query. JSON media types with a `+json` suffix,
UTF-8 base64 response content, nested arrays, nullable fields, and mixed types are
supported. Empty arrays do not erase item shapes observed in other samples.

Fields and request bodies are optional by default. **Mark fields present in every
observation as required** enables intersection-based inference; path parameters
are always required. This is a draft of observed behavior, not a complete contract:
review types, required fields, authentication, formats, ranges, errors, and routes
that were not exercised. No authentication scheme or security requirement is
inferred from captured credentials. Header and cookie parameters are not inferred.

Missing or invalid JSON bodies, unsupported encodings, and inference limits produce
warnings and broad schemas rather than guessed structures. Requests reporting a
positive body size without captured `postData` also retain their Content-Type with
a broad schema and a warning; a Content-Type header alone does not imply that a
request had a body. Non-JSON media types
are retained; text types use a string schema and other content uses an unconstrained
schema. Form and multipart fields are not inferred. HEAD, 204, and 304 responses
have no generated body. Entries with network-failure status `0`, unsupported
methods, invalid URLs, or invalid response statuses are skipped with warnings.
Warnings describe the whole imported capture, including excluded routes.

Processing is entirely local and sends no API requests. Normalized observations
keep body shapes and query types, but discard body values, query values, URL
credentials, fragments, headers, cookies, and unrelated HAR metadata. Hostnames,
literal paths, and property/parameter names are retained and may themselves be
sensitive; review the generated document before sharing it. Imported captures and
route edits stay in this tab's memory and are not automatically saved to storage
or request history. Export the generated document before leaving the page.

Importing a new capture replaces the discovery draft only after a successful
parse; failed imports preserve it. Changing origin, prefix, or grouping resets
route edits and selections. Changes to generation settings invalidate old output.
**Apply discovered API to editor** explicitly replaces the main document using
its normal draft/save behavior. **Undo discovered API application** restores the
previous editor text only if it has not changed since application. Undo is one
level, held in memory, and replaced by the next application. Closing the panel or
temporarily invalidating the main editor preserves the discovery work.

Limits are 5 MiB per HAR import, 1,000 entries, 500 discovered routes per scope,
128 distinct query parameters per entry, and 10 MiB per generated document.
Each JSON body is limited to 1 MiB, 20,000 nodes, and 64 nesting levels; inference
uses at most 100,000 body nodes across the capture. Up to 25 routes per page,
10 distinct source paths per route, 100 warnings, and 50,000 preview characters
are displayed; full generated definitions are copied/downloaded.

## Working with multi-file definitions

Open **Multi-file OpenAPI workbench** in the Design tools to work with an API
split across local YAML and JSON files. Import a folder to retain its directory
structure, or select individual definition files. Folder imports include only
`.json`, `.yaml`, and `.yml` files. The workbench is also available while the main
editor contains an invalid draft.

For example, import a folder containing:

```text
api/openapi.yaml
api/paths/users.yaml
api/schemas/User.yaml
```

Select `api/openapi.yaml` as **Root API document**. It might contain:

```yaml
openapi: 3.1.0
info:
  title: Modular API
  version: "1.0"
paths:
  /users:
    $ref: ./paths/users.yaml
```

The `api/paths/users.yaml` file can refer to a sibling schema folder:

```yaml
get:
  summary: List users
  responses:
    "200":
      description: Users
      content:
        application/json:
          schema:
            type: array
            items:
              $ref: ../schemas/User.yaml
```

Create missing files with **New file path** and **Create project file**, or use
**Copy editor into project file** to take a snapshot of the current editor.
Select a file to edit its source. These edits affect the in-memory project;
they do not write back to disk or automatically change the main editor.
Paths are case-sensitive. Matching imports are rejected unless **Replace matching
files on import or add** is enabled. Failed imports preserve the existing project.

**Build reference bundle** resolves local and relative-file `$ref` values,
JSON Pointer fragments, operation links, and explicit discriminator mappings.
Click a diagnostic or reference-map entry to focus its source text. Search and
resolution filters help inspect larger projects; unused files are listed separately.
File or root changes clear the previous result so an outdated bundle cannot be
applied accidentally. Every imported file must be parseable before a bundle is
produced, including unused files.

Relative references use the referring file's directory, following the
[OpenAPI rules for relative references](https://spec.openapis.org/oas/v3.1.0.html#relative-references-in-uris).
URI-encoded filenames, escaped JSON Pointer keys, and array indexes are supported.
Existing root components retain their identities. Referenced external fragments
are copied into a collision-free `x-rsswag-bundled` extension and referenced
internally. Repeated targets are reused and cycles stay as references. The root
document's fields and reference siblings are retained; example payloads, defaults,
enums, and extension data are not mistaken for schema references. YAML comments
and formatting remain in project files but are not retained in serialized bundles.
The endpoint viewer follows local Path Item references and bounded reference chains,
so bundled operations work with the existing request tools.

Preview the result and copy or download a JSON/YAML bundle. **Apply bundle to
editor** explicitly replaces the main document and uses its normal draft/save
behavior. **Undo bundle application** restores the previous editor text only if
it has not changed since application. The undo snapshot stays in memory and is
replaced by the next application; export a backup if you need longer-term recovery.

Use **Download project JSON** or **Copy project JSON** to preserve all files,
including unfinished drafts, for a future session. Restoring a project replaces
the workbench without applying anything to the editor. Project files and the undo
snapshot survive panel closing and temporary editor errors but are not persisted
automatically. Exports include full source contents, so they can contain sensitive
examples or literal credentials already present in those files.

The bundler supports OpenAPI 3.0–3.2 and Swagger 2.0 documents with JSON Pointer
references. It performs no network requests or full OpenAPI conformance validation.
Remote references, paths escaping the project, named anchors, custom schema
dialects, schema resource identifiers (`$id` or legacy `id`), and dynamic/recursive
references block bundling instead of producing a document with altered resolution
semantics. Discriminators need explicit mappings. Relative external example values
and relocated relative server/documentation URLs need inline values or absolute URLs;
absolute external example URLs are preserved without fetching their contents.

Limits are 50 files, 2 MiB per file, 8 MiB total source, 16 MiB serialized output or
project import, 1,000 embedded fragments, and 5,000 processed references. Parsing
also limits YAML aliases, nesting to 80 levels, and nodes to 100,000 per file;
bundling processes at most 200,000 nodes. Duplicate keys, cyclic YAML aliases,
non-finite numbers, and integers outside JavaScript's safe range are rejected.
The preview shows up to 50,000 characters; exports contain the complete output.

## Running API scenarios

Open **API scenario runner** in the workspace's Testing tools to build and run
an ordered workflow from the current document. Add up to 20 endpoint steps,
edit their inputs, duplicate or reorder them, and rehearse the complete sequence
with **Run Mock scenario**. Each step has its own documented Mock response,
expected status codes (`200, 201`), status class (`2xx`), or `any`, request timeout,
optional maximum response duration, and optional response contract checks.
Contract checks cover documented status, media type, top-level body shape, and
required properties; a partial result means some checks could not be evaluated.

For example, a user lifecycle scenario can:

1. Call `POST /users` with a request body template such as
   `{"name":"{{name}}","enabled":"{{enabled}}"}`.
2. Extract the response's `/id` JSON Pointer into the variable `userId`.
3. Call `GET /users/{id}` with the `id` path parameter set to `{{userId}}`.
4. Optionally add a `DELETE /users/{id}` step using the same variable.

Set the starting **Session variables (JSON object)** to, for example:

```json
{
  "name": "Ada",
  "enabled": true,
  "token": "your-session-token"
}
```

Use `{{name}}` in parameter values, a server URL override, or request body strings.
An entire JSON string placeholder preserves the variable's scalar type: the
example body sends `enabled` as a boolean. Placeholders inside longer strings
are interpolated with JSON escaping. Variable names use letters, digits, and
underscores, starting with a letter or underscore. Values may be strings,
finite safe numbers, booleans, or null; objects and arrays cannot be variables.
JSON Pointer extraction supports array indexes and escaped keys (`~0` for `~`
and `~1` for `/`); an empty pointer selects the root value.

Configure authentication explicitly with a header parameter such as
`Authorization: Bearer {{token}}`, or the API's query/cookie parameter.
The runner does not automatically copy workspace authentication, environments,
or endpoint request presets. A blank server override uses that endpoint's
documented server. Every step must still match a unique operation in the current
schema before any requests start. A run uses the schema available when it starts.

**Mock rehearsal** uses documented or generated example responses locally,
makes no network requests, and reports zero duration. It verifies the chain and
checks against those examples; it does not simulate server state or measure
performance. **Live requests** sends real requests through the application server,
including POST, PUT, PATCH, and DELETE. Live targets must use public HTTP(S)
addresses; private DNS results and URLs containing credentials, queries, or
fragments are rejected. Put query values in step parameters. Redirects are
reported without following them, and network failures never become Mock results.
As with Try It Out, GET and HEAD do not send request bodies.

Steps execute sequentially. Extracted variables become available only after all
checks and extractions for that step pass. If a step fails, its declared output
variables are cleared so later steps cannot reuse stale values. By default the
run stops at the first unsuccessful step; disable that option to continue with
independent steps. **Cancel scenario** aborts the active request and skips the
remaining steps. Cancellation does not undo requests already received by the API.

Definitions can be copied, downloaded, or imported as versioned JSON. Importing
replaces the current draft and initializes declared session variables to empty
strings; it never runs requests. Invalid imports leave the draft intact. Exports
include authored request templates and variable names, but omit session values
and captured responses. Keep secrets in session variables: literal secrets typed
into a request template would be included in its definition export. Result reports
contain operation paths, outcomes, statuses, durations, issue codes, contract
results, and extracted variable names, without request/response bodies or headers.

The scenario and its session variables stay in memory across panel closing and
temporary schema errors. Export the definition before leaving the page; nothing
is saved to browser storage or request history. Each run starts with the session
variables again, without reusing values captured by an earlier run. Limits are
20 steps, 64 variables, 64 parameters and 10 extractions per step, a 1–30 second
step timeout, 2 MiB definition imports, and 1 MiB Live response bodies. JSON
extraction also respects the response explorer's depth and node limits.

## Planning and tracking API tests

Open **API test-plan workbench** to generate a manual checklist from the current
OpenAPI or Swagger document. It includes a happy path for each operation, missing
required parameters and bodies, enum choices, numeric boundaries, string-length
boundaries, manual pattern reviews, and omitted top-level required body properties.
Start with a working request in Try It Out, apply the suggested change, review
the complete contract, and record **Pending**, **Passed**, **Failed**, or **Blocked**
with up to 1,000 characters of notes. The workbench never executes requests.

Use endpoint scope, search, test-intent and QA-result filters to organize work.
Each case links to its endpoint. JSON and Markdown exports include the entire
selected endpoint scope, irrespective of table filters or pagination. JSON can be
imported to merge matching case results in the selected endpoint scope; unknown,
out-of-scope, or changed cases are counted
and ignored. Invalid imports leave results intact. Imports and result resets can
be undone. Progress stays in memory across panel closing and temporary schema
errors; export JSON before leaving the page to preserve it.

Case identities include normalized input constraints and documented response
codes, so changes to those details produce fresh pending cases. Descriptions,
examples, server addresses, and parameter order do not affect identity. Results
remain manual observations: response body or security changes require a review
and, when appropriate, a result reset. Exports include suggested values and notes,
which can contain sensitive data; no credentials or request history are collected.

The planner supports up to 1,000 cases and skips operations whose constraint
identity exceeds 4,096 characters or whose path exceeds 1,024 characters. String
boundary suggestions cover lengths 0–256; numeric suggestions use finite bounds
inside the safe integer range. Each suggestion targets one rule, not every
constraint simultaneously. Exclusive bounds, formats, nested body rules, complex
schema composition, and exhaustive enum combinations are not generated. Pattern
expressions are displayed for manual review and are never executed. JSON imports
are limited to 16 MiB and 1,000 cases.
JSON exports exceeding the import limit ask you to narrow the endpoint scope.

## Inspecting browser traffic

Use **HAR traffic inspector** to import a `.har` or `.json` file, or paste HAR JSON.
You can [export a HAR capture from Chrome DevTools](https://developer.chrome.com/docs/devtools/network/reference#save-as-har).
Imports support up to 5 MiB and 5,000 entries. Invalid and non-HTTP entries are
counted as skipped; a failed import preserves the previous capture.

Select all endpoints or the current endpoint view, optionally choose a captured
origin, and strip a path prefix such as `/api`. Matching uses the HTTP method and
path, with whole-segment placeholders such as `/users/{id}`. Static routes take
priority and equally specific matches are marked ambiguous. Trailing slashes are
significant; embedded placeholders such as `{id}.json` are not supported. Schema
server URLs are not automatically applied to matching.

Review unmatched requests, undocumented response statuses, HTTP/network failures,
and observed operations. Exact response codes, status ranges, and `default` are
supported; response bodies are not validated. Status 0 and HTTP 400–599 count as
failures. Average, nearest-rank P95, and maximum use known nonnegative HAR total
durations. Search traffic, filter outcomes, sort by duration, and navigate from
the operation coverage table to the corresponding endpoint.

No requests are replayed or stored in history. The inspector retains only request
methods, origins, paths, statuses, and durations in memory; it discards URL
credentials, query values, headers, cookies, and bodies after import. Paths and
origins may still contain identifying values and are visible locally until the
capture is cleared or the page is closed. The capture also survives temporarily
invalid or empty schemas while editing. Copy/download reports include only
aggregates and schema operation paths, never captured URLs or payload values.
Reports reflect endpoint scope, origin, and prefix settings; traffic table search,
sorting, pagination, and result filters do not narrow the report.

## Exporting part of an API

Use the endpoint search, tags, method filters, or favorites to choose operations,
then open **API slice exporter** in the workspace. Its **Current view** scope
exports those operations; **All endpoints** exports the complete operation list.
Choose JSON or YAML, review the preview and component counts, then copy or
download the contract. The editor document stays unchanged.

The export preserves source metadata, server URLs, shared path parameters, and
authentication requirements. Unused reusable components are removed while
transitive and circular dependencies are retained. Webhooks can be included
explicitly. Polymorphic schemas, schema resource IDs, and references to whole
component containers retain all components conservatively.

Missing local references and referenced path items block export and are listed
in the review notes. External references remain external, and links to excluded
operations are flagged for review. JSON/YAML serialization does not preserve
source comments or formatting. The original specification version is retained,
including Swagger 2 reusable definitions.

## Building a schema from response examples

Open **Response schema builder** inside an endpoint. Use **Capture current
response** after a Live or Mock run, or paste a JSON example and select **Add
JSON example**. Each capture is a snapshot; subsequent runs and clearing the
displayed response do not replace the samples. Remove individual examples to
refine the schema, or clear them to start again. Samples survive closing the
builder, but remain only in memory and are lost when the endpoint is unmounted
(for example, by endpoint filtering) or the page is closed.

The builder merges nested object properties and all observed array items.
Properties missing from any observed object at the same location become
optional. Explicit nulls produce nullable type unions; integer and fractional
observations combine as `number`. Empty arrays have unconstrained items until
other examples provide evidence. The field inventory shows schema paths, types,
and the number of objects containing each property; search and pagination only
affect that inventory, not the exported schema.

Review the inferred draft and choose whether consistently present fields should
be required and whether additional object properties are allowed. Examples
cannot establish formats, enums, bounds, or business rules. No examples or
literal response values are embedded in exports, but field names are retained.
Choose **JSON Schema 2020-12** for a standalone schema or **OpenAPI 3.1 component
(YAML)** for a `components.schemas` fragment. The YAML is intended for OpenAPI
3.1 and is not a complete API document. Copy or download the result for review;
the builder never modifies the editor or sends requests.

Limits are 10 samples, 1 MiB per sample, 2 MiB combined, 20,000 JSON values
combined, and 64 nesting levels. Malformed JSON and unsafe numeric values are
rejected without discarding existing examples. Previews are limited to 12,000
characters; exports contain the full schema.

## Comparing endpoint responses

Run an endpoint with **Try It Out**, then select **Pin response baseline** in
**Response comparison** below its response. Run it again to inspect added,
removed, and changed JSON fields, response headers, and status. Latency and body
size are shown separately; changes to those metrics do not count as content
differences. Both Live and Mock responses can be compared.

**Comparison settings** can exclude volatile JSON fields using one JSON Pointer
per line, such as `/timestamp` or `/items/0/id`, and header names separated by
commas. Date, request ID, and server timing headers are ignored by default.
Object-key order and JSON formatting do not affect structural comparisons;
arrays are compared by index. Non-JSON bodies are compared as text.

Filter the change list by area, change type, or path. Copy and download actions
export all detected changes, with value previews excluded by default. Enable
**Include value previews in report** to share them; standard authentication and
cookie header values remain redacted. Container changes show their size instead
of embedding entire objects or arrays.

Clearing a displayed response keeps the baseline for the next request. Baselines
are not stored in request history, local storage, or the database, and are lost
when their endpoint leaves the filtered view or the page closes. Bodies over
1 MiB and comparisons exceeding the depth, value, or change limits are explicitly
marked partial.

## Checking custom response expectations

Open **Response assertions** inside an endpoint to add status, header, JSON, or
timing checks before or after running a request. Checks automatically evaluate
the currently displayed Live or Mock response and reevaluate after each run or
rule edit. Filter results to investigate failed checks or evaluation errors.
Schema-driven response contract checks and response comparisons remain available.

For example, require status `200`, a `content-type` header containing
`application/json`, `/items` to have JSON type `array`, and response time to be
at most `1000` milliseconds. JSON checks support existence, absence, structural
equality, text containment, type, length, and numeric bounds. Body equality
expects a JSON literal (use `"ready"` for a string); header equality and text
containment use plain text. JSON equality ignores object-key order and preserves
array order. Length counts array items or Unicode code points in strings.

Paths use JSON Pointer syntax: `/items/0/id`, with `~1` for `/` and `~0` for `~`
inside property names. An empty path selects the entire body. Missing fields
differ from JSON `null`; an absence check cannot pass on an unreadable body.
Header names are case-insensitive, and header values are trimmed. Numeric
checks do not coerce JSON strings to numbers.

**Import and export checks** copies or downloads a versioned JSON check set.
Paste a saved set and choose **Append imported checks** to add it without
replacing existing checks. Sets contain the names and expected values you enter.
Assertion reports include endpoint method/path, Live/Mock source, counts, and
numbered outcomes for all checks, regardless of the active filter. They omit
response data, check names, and expected values; keep the corresponding check
set with its report.

Checks stay in memory and survive response clearing and endpoint collapsing.
Export them before filtering the endpoint out or closing the page. There is no
automatic request execution or storage in history, local storage, or the database.
Each endpoint supports 50 checks; imports are limited to 2 MiB. JSON evaluation
is limited to 1 MiB, 20,000 values, and 64 nesting levels. Nonfinite numbers and
integers outside JavaScript's safe range produce evaluation errors. Header,
status, and timing checks remain usable when body checks cannot be evaluated.

## Exporting smoke tests for CI

Open **CI smoke-test exporter** to generate a dependency-free Node.js 20+ runner
for the current endpoint view or all endpoints. Only GET and HEAD operations
are included. Choose whether to include deprecated operations, check JSON
shapes, or enforce a response-time budget, then download the runner and its
configuration template. The inventory lists required input placeholders and
documented authentication requirements. Generation does not execute requests.

Set `baseUrl` in the configuration, including any API path prefix, and fill
required parameter placeholders. Configuration entries are keyed by operation,
for example `GET /users/{id}`, with `enabled` and a `parameters` object containing
`path`, `query`, `header`, and `cookie` string maps. Optional parameters can also
be added. Set `enabled` to `false` to skip an operation. Parameter values are
URL-encoded; examples and saved editor credentials are never embedded.

Set `RSSWAG_SMOKE_CONFIG` to the downloaded configuration file path. Optionally
override its base URL with `RSSWAG_BASE_URL` and provide authentication headers
through `RSSWAG_HEADERS_JSON`. Header overrides are case-insensitive; empty
per-operation header placeholders inherit shared headers. For example, in
PowerShell (substitute your downloaded filenames):

```powershell
$env:RSSWAG_SMOKE_CONFIG = './rsswag-my-api-smoke-config.json'
$env:RSSWAG_BASE_URL = 'http://localhost:4010'
node ./rsswag-my-api-smoke-tests.mjs > smoke-report.json
```

The runner issues requests sequentially, does not follow redirects, and requires
documented 2xx responses. It checks documented media types and, when enabled,
JSON validity, recognized top-level types, and required top-level properties.
Exact statuses take precedence over status ranges and `default`. HEAD, 204, and
205 responses omit content checks. This is a smoke test, not complete JSON Schema
validation. The optional timing budget includes response-body reading. Requests
have bounded timeouts and a 1 MiB response-body limit.

Reports contain operation method/path, timing, status, check outcomes, and summary
counts; they omit response bodies, header values, parameter values, and resolved
request URLs. Exit code `0` requires at least one passed test and no failed or
blocked tests. Missing required inputs are blocked, unknown operation keys reject
the configuration, and an empty or entirely skipped suite exits unsuccessfully.
Authentication failures remain failures even if an error response is documented.

## Exploring response data

After a Live or Mock request, open **Response data explorer** beneath the response.
Browse direct children, use the breadcrumb buttons to return to a parent, or enter
a JSON Pointer such as `/items/0/id`. An empty pointer selects the root; use `~1`
for `/` and `~0` for `~` inside keys. Copy the selected pointer for use in custom
response assertions or comparison ignore settings.

Search spans the whole response, matching paths, keys, and scalar values without
case sensitivity. All whitespace-separated search terms must match the same
value. A type filter narrows the results. Copy or download any selected value as
JSON; previews longer than 8,000 characters are shortened, while exports remain
complete. The original response display and download are unchanged.

Select an array and switch **Array display** to **Table**. Arrays of objects use
the union of their direct property names as columns. Primitive, mixed, and
empty-object arrays use a single Value column. Choose columns, filter rows across
the selected columns, or open an individual row for deeper exploration. Both
navigation and tables paginate at 25 entries per page.

**Download filtered CSV** exports every matching row, including other pages,
using the selected columns and original zero-based row indices. Nested values
are serialized as JSON. Missing fields become empty cells; JSON null is written
as `null`. CSV preserves quoted newlines, removes null characters, and prefixes
formula-like string cells and column names with an apostrophe. Numeric cells
remain numeric. Downloads contain the selected response values.

Exploration is local and starts when the panel opens. No response data is added
to persistent storage or history. Closing the explorer or changing the response
body resets its navigation and filters. JSON is limited to 1 MiB, 20,000 values,
and 64 nesting levels. Nonfinite numbers and integers outside JavaScript's safe
range block exploration to avoid rounded exports. Tables allow at most 5,000 rows
and 64 columns; larger arrays can still be browsed and exported as selected JSON
within the overall explorer limits.

## Database Setup

The application supports Supabase persistence and falls back to secure,
server-readable cookies during local development.

1. Create a Supabase project.
2. Run [supabase/schema.sql](./supabase/schema.sql) in the Supabase SQL editor.
3. Copy `.env.example` to `.env.local` and provide `SUPABASE_URL` and the
   server-only `SUPABASE_SECRET_KEY`.
4. Add the same variables to the Vercel project for Production and Preview.

Never expose `SUPABASE_SECRET_KEY` through a `NEXT_PUBLIC_` variable. An
older revision of `.env.example` mistakenly documented the project URL as
`NEXT_PUBLIC_SUPABASE_URL`; the app still reads that name as a fallback so
deployments configured against it keep working, but `SUPABASE_URL` is the
correct name going forward.

## Quality Checks

```bash
npm run format:check
npm run lint
npm run test
npm run coverage
npm run build
```

Vitest enforces at least 80% coverage for statements, branches, functions,
and lines. Husky runs formatting and lint checks before each commit.

## Author

[Mikhail Maidan](https://github.com/MikhailMaidan) - responsible for everything.

Built for the [RS School React final task](https://github.com/rolling-scopes-school/tasks/blob/master/react/modules/tasks/final.md).
