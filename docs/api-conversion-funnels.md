# API conversion funnels

Open **Quality → API conversion funnels** and choose **Load checkout demo**.
The sample contains 24 Web visits and 24 Mobile visits. Select **Mobile**
and click the lost count at the payment step. Open a session to inspect
the calls, highlighted steps and timing. Set **First to last step (ms)** to
zero to see which sessions finish when the 20-second limit is removed.
Undo restores the limit.

A funnel answers a question such as “Of the sessions that viewed a product,
how many successfully created an order and paid?” It measures the calls you
supply. A missing call can also reflect an incomplete capture.

## Import events

Under **Import traffic or restore a project**, paste a JSON array or one
event per line, or choose a local file. Try this NDJSON sample.

```jsonl
{"cohort":"Web","session":"s1","atMs":0,"operation":"GET /cart","status":200}
{"cohort":"Web","session":"s1","atMs":800,"operation":"POST /orders","status":201}
{"cohort":"Mobile","session":"s2","atMs":100,"operation":"GET /cart","status":200}
{"cohort":"Mobile","session":"s2","atMs":650,"operation":"POST /orders","status":503}
{"cohort":"Mobile","session":"s3","atMs":900,"operation":"GET /cart","status":200}
{"cohort":"Mobile","session":"s3","atMs":1500,"operation":"POST /orders","status":201}
```

With the suggested two steps and 2xx statuses, Web converts 1 of 1 and
Mobile converts 1 of 2. Inspect the second step's lost count to find
the 503. Change its status to **Any status** to measure attempts instead.

- Use anonymous `session` IDs and stable, case-sensitive `operation` labels.
  To compare with the editor, use the uppercase method, one space and
  the OpenAPI path template, such as `GET /users/{id}`.
- `atMs` is a non-negative safe integer. Use one consistent clock within
  each session. Relative and epoch milliseconds both work. `status` is an
  integer from 100 through 599 or 0 for network failure.
- `cohort` is optional and defaults to the field beside the input format.
  The session, operation and cohort labels allow 160, 256 and 64 UTF-16
  code units respectively. Empty labels, surrounding whitespace and
  control characters are rejected. Extra fields are discarded.
- The first session suggests its first five operations, each requiring 2xx.
  **Append calls** keeps existing settings and combines matching cohort
  and session IDs. Duplicate calls are retained. Use distinct cohorts to
  compare releases or platforms. Imports replace the analysis by default.
  Failed imports leave the current project intact.

## Import a HAR capture

Open the API schema in the editor, choose **HAR + editor OpenAPI**, enter a
cohort and optionally strip a deployment prefix such as `/api/v1`. Match
requests by method and path across all hosts. Use captures scoped to your
service. The shared HAR matcher favors more literal path segments over
whole-segment placeholders. Invalid, ambiguous and unmatched entries are
counted and skipped. At least one uniquely matched call is required.

Each HAR page reference maps to a generated session ID. Entries without a
page reference share one group. A page is only an approximation of a visit.
For sessions spanning pages or a different grouping, import explicit events.
Use ISO start times with seconds and a time zone. Times are stored in
milliseconds relative to the first retained call in that file. Appending
another HAR assigns new IDs. Only the generated IDs, cohort, method and
template, relative times and statuses enter the project.

**Include editor operations** adds method and path labels to step menus,
including endpoints absent from the sample. The catalog is a snapshot.
The editor stays untouched, and editing the schema later does not change
the current funnel.

## Interpret the results

Sessions are grouped by cohort and ID, then sorted by start time, preserving
input order for ties. A gap strictly greater than the inactivity limit starts
a new numbered visit. The default is 30 minutes. Zero disables splitting.

1. Add, reorder or remove up to 12 steps. Each step accepts a particular
   status class, any status, network failure, or 4xx/5xx/network failure.
2. Ordered matching allows intervening calls. Consecutive matching requires
   adjacent calls in the imported event stream. Either mode can start at
   any call. A single event cannot fill two steps.
3. The window is inclusive from the first matched call to the last.
   Zero disables it. Retries can start a fresh match. Each visit contributes
   once, using its longest matched prefix. Ties use the earliest finish
   with the most recent eligible preceding matches.
4. Conversion divides completions by sessions reaching step one. A dash
   means there is no denominator or timing sample. Bars use all sessions
   in the selected cohort. Each step percentage uses the prior step's
   count, or all sessions for step one.
5. P50 and P95 use nearest ranks. The cohort table uses first-to-last
   elapsed times for completions. Step delays use starts of consecutive
   matched steps for sessions reaching that step. These include time
   between calls and are not server processing times.

Select a reached or lost count to inspect matching sessions. Loss labels
describe the next expected step after the highlighted prefix. A required
operation may be absent, return a different status, fall outside the time
window, or be interrupted by a different operation in consecutive mode.

**Observed paths** groups complete operation sequences irrespective of
status. Use a path of up to 12 calls to replace the current steps with
any-status steps. **Transitions** counts every adjacent pair including
retries, counts distinct visits, and measures start-to-start delays.
Failures refer to the second call. Select a path or transition to see the
underlying sessions. Search by session ID, operation or status and expand
a row to see all calls relative to that visit's start.

## Save and share

Analysis runs in tab memory. Undo and redo retain up to ten changes,
including replaced projects. Save before reloading. Projects retain all
normalized events, session labels, operation catalog, steps and timing
settings. Restoring recomputes results. JSON reports and spreadsheet-safe
stage CSVs include all cohorts and overall statistics regardless of the
current view. An empty cohort in the CSV marks the overall rows. Aggregate
exports omit individual sessions and events. Review operation and cohort
labels before sharing.

Traffic files are limited to 5 MiB, with up to 5,000 HAR entries or 50,000
NDJSON lines. HAR matching accepts schemas with up to 1,000 endpoints.
Projects allow 16 MiB, 10,000 calls, 250 distinct operations including
the catalog, 32 cohorts and time limits up to 30 days each.
