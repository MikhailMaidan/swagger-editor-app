# API response drift monitor

A response can still satisfy its schema even after a deployment starts sending
mostly null discounts, fewer items per order or unexpectedly large totals.
Open **Quality → API response drift monitor** to compare two sets of observations
locally. The monitor makes no API requests and never changes your editor.

## Try it

1. Choose **Load order drift demo**. The two releases include orders and a health
   check. Select **Alerts** and search for `discount`.
2. Inspect the field. The null share rises from 10% to 60% while presence stays
   at 100%. Search for `quantity` to see a property disappearing from some items.
3. Change **Alert rules** to explore a different tolerance. Select a row to
   inspect its types, proportions and quantiles. **Exclude this field** silences
   just that group and path. Descendants remain independent. Excluded signals
   stay in the report. Use **Excluded** to restore a field or clear every
   exclusion in the rules.
4. Use **Swap batches** to reverse the comparison, or **Use candidate as next
   baseline** to start a new release cycle. Replacing batches keeps exclusions
   for keys still in either batch. Undo and redo cover the last eight project
   changes. Save a project before leaving the page.

## Supply your own samples

Import the baseline, then the candidate. Choose a file or paste text.
Each import replaces the selected side only. Failed imports preserve both
profiles. Use comparable traffic windows, client populations and request mixes.

- **JSON array** treats each element as a separate body. For instance,
  `[{"items":[1,2]},{"items":[]}]` contains two responses. Wrap a response
  that is itself an array in another array.
- **NDJSON** accepts one complete JSON body per nonblank line. Both plain
  formats use the group `batch`.
- **Grouped NDJSON** matches exact labels. Use one record per line, as below.
- **HAR** reads the editor's current OpenAPI definition and matches all hosts
  by method and path. Optionally strip a path prefix such as `/v1`. Use
  the same definition when importing both captures. A group combines the
  method, path template and HTTP status. The monitor attempts to parse JSON
  text and base64-encoded UTF-8 JSON bodies regardless of media type.
  Check skipped counts for missing bodies, invalid entries, zero status,
  unsupported encoding, ambiguous paths and unmatched routes.

```jsonl
{"group":"GET /orders/{id} · 200","body":{"items":[{"sku":"A"}]}}
{"group":"GET /orders/{id} · 404","body":{"error":"missing"}}
```

## Interpret the results

Status counts follow the selected response group and field search. Each button
shows how many fields it would reveal. The verdict and exports always cover
the full comparison.

The root is `$`. Object keys use quoted brackets. Each `[*]` pools all
elements at that array level. A longer list contributes more item observations.
Presence means the fraction of eligible parent **objects** containing the key.
A missing parent contributes no child observations. Null share uses present
values, blank share uses strings after trimming whitespace and true share
uses booleans. The type mix compares non-null JSON type proportions using
half the sum of absolute differences (total variation distance).

The default limits are 15 percentage points for rates and type mix, and 30%
for numeric, string-length and array-length median or p95 changes. Comparisons
are strictly above the limits. Quantiles use nearest rank, string lengths count
Unicode code points and relative changes use the absolute baseline as the
denominator. Moving away from zero always exceeds the relative limit.

Structural rules cover added and removed paths (including entire groups)
and new non-null types. Unchecked rules produce review items. A change can
still alert under a different rule such as type mix. By default, the minimum
is five eligible parents or root/item observations on each available side.
For a missing branch the monitor checks the nearest available parent on the
other side. A completely absent group uses the observed side only.
Rows below that minimum are marked as small samples. Individual metrics also
require enough observations on both sides for their own denominators.
A pass needs at least one comparable, included row and no active alerts.
Check small samples and skipped traffic even when the result passes.

These are descriptive checks. They cannot establish statistical significance,
detect every distribution change or compare arbitrary string contents.
In particular, replacing one string with another of the same length and
blank status is invisible.

## Reuse a baseline

**Save drift project** downloads aggregate profiles, rules and exclusions
for restoration in the monitor. JSON reports include all rows and their
statistics. CSV summarizes field counts and findings. Filters affect only
the display. These files omit response bodies and string values, but group
labels, property names and numerical summaries may contain sensitive data.
Inspect exports before sharing. No profile is saved automatically.

**Download Node checker** embeds the baseline, rules and exclusion keys.
Run it with Node.js 20+ against a new candidate file. No packages or network
are required. A HAR baseline needs grouped NDJSON matching its labels.

```sh
node drift.mjs json candidate.json > report.json
node drift.mjs ndjson candidate.ndjson
node drift.mjs grouped responses.jsonl
```

The checker emits the verdict, counts and rows as JSON. Exit code 0 means
pass, 1 means alerts or insufficient data, and 2 means an input error.
Regenerate the checker source after changing the shared TypeScript engine
with `node scripts/build-drift-runtime.mjs`. Add `--check` to detect staleness.

## Limits

- 5 MiB per batch, 16 MiB per project, 10,000 responses, 50,000 NDJSON lines.
- 5,000 HAR entries and up to 1,000 editor operations for HAR matching.
- 1,000 group/path pairs, 200,000 visited values and 24 levels below the root
  per batch. Group names allow 200 UTF-16 units and rendered paths allow 512.
- Standard JavaScript JSON parsing applies. Duplicate keys keep their last
  value. Non-finite numbers and unsafe integers are rejected after parsing.
  Quote large identifiers to avoid precision loss.
