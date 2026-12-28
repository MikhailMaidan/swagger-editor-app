# API maintenance window planner

Open **Quality → API maintenance window planner** to estimate how many
requests might arrive during a planned outage. Compare possible start times,
inspect the traffic behind each estimate and export a tentative event.
All calculations run in the browser. The planner reads the editor only when
matching captured requests. It sends no requests and changes no schedules.

## Try the demo

1. Choose **Load store maintenance demo**. The synthetic store has six weeks of
   traffic, a recurring gap in the capture, an overnight settlement spike and
   a Saturday blackout. Its search starts next Monday.
2. The shortlist begins with the lowest eligible impact. **Pin for comparison**,
   then inspect another start on the calendar. Arrow keys move one hour
   horizontally and one day vertically. Page Up and Page Down change weeks.
   Home and End jump to the first and last start of the current UTC day.
   Ctrl+Home and Ctrl+End do the same across the entire search period.
   The last start leaves enough time for the full maintenance window.
   If the final week is shorter, the calendar uses its last day and keeps the
   selected UTC hour when the window fits. Compare the scores and check which
   operations contribute most to the mean.
3. Switch **Rank by weighted impact** from **Mean** to **Worst case**.
   A quiet hour with one unusually busy week may move down the ranking.
   Choose **Show best window** to jump to the current recommendation.
4. Open **Team availability and blackouts**. Set a team zone, choose shifts or
   block the selected interval with **Add blackout**. A blackout can start or
   end between hours. Use undo and redo to revisit the last eight plan edits.
5. Save your plan before leaving the page. Reloading clears the session.

## Bring your own traffic

Importing data replaces the current plan. A failed import keeps the previous
plan. You can paste the input or select a local file.

**Hourly counts** gives the most control over coverage. Use NDJSON with one
row per observed hour. Times must include seconds and a zone and align to
whole UTC hours. Use nonnegative integer counts up to 100,000,000 per
operation per hour. Duplicate hours are rejected even with different offsets.

```jsonl
{"at":"2026-01-05T08:00:00Z","counts":{"GET /orders":240,"POST /orders":19}}
{"at":"2026-01-05T09:00:00Z","counts":{"GET /orders":95}}
{"at":"2026-01-05T10:00:00Z","counts":{}}
```

Every supplied hour represents full coverage of the operations in the file.
An omitted operation within that hour counts as zero. An empty counts object
records an observed hour with no traffic. Leave out the entire row when
coverage is unknown. Supply at least one operation label somewhere in the file.

**Access logs** supports Apache and Nginx common or combined logs and JSON
lines recognized by API Lifecycle. Use explicit time zones or epoch timestamps.
For example, with the default editor schema, paste the following line.

```jsonl
{
  "time": "2026-01-05T08:12:00Z",
  "method": "GET",
  "path": "/users/42",
  "status": 200
}
```

**HAR** uses request start times. Both capture formats match method and
path across all hosts against the current OpenAPI definition. Optionally strip
a gateway path prefix such as `/api`. Whole-segment path parameters are
supported. The most specific template wins. Ambiguous, untimed, malformed or
unmatched entries are skipped. All matched attempts count regardless of status.

Only hours containing matched traffic are observed in these two modes. Check
the coverage summary. Browser captures can cover only part of an hour or a
small fraction of your traffic. Partial captures can understate impact. Use
hourly counts from complete monitoring data when possible.

## Interpret the calendar

- The search starts at midnight UTC after the history ends, on the chosen date.
  The entire duration must fit within the 1–28 day horizon. Starts are hourly.
  Durations are 1–12 hours. The heatmap shows one week at a time.
- For each start, look back at windows beginning on the same **UTC weekday
  and hour**. A window crossing midnight or a week boundary is included only
  when all consecutive hours were observed. Missing hours never become zeros.
  **Minimum past windows** determines how many complete samples are needed.
- Team availability is checked separately in the browser's selected time
  zone at each quarter-hour, including daylight-saving transitions. Equal
  shift endpoints allow the whole day. For an overnight shift, enable both
  local weekdays. For example, Friday 22 to Saturday 02 requires both days.
  Blackouts use UTC. A window ending exactly at a blackout start is allowed.
- Each sample's impact is the sum of operation counts multiplied by their
  weights. For example, 100 reads at weight 1 and 10 writes at weight 5 give
  110 requests and 150 impact points. A zero weight excludes the operation
  from impact and request totals. Its observed volume stays visible.
- The ranking metric uses the mean, nearest-rank 90th percentile or maximum
  of **whole-window impacts**. The optional limit is inclusive and uses that
  metric. Equal scores favor a lower worst case, then the earlier start.
  The shortlist takes the best remaining non-overlapping start until it has
  five options or runs out. Individual issue counts can overlap.
- Green cells are eligible. Darker shades have higher scores. The star marks
  the best start. Amber crosses indicate restrictions and question marks
  indicate insufficient evidence. Inspect any cell to see every applicable
  reason. Pinning compares two starts under the same rules. Changing the
  search period or replacing the history clears the selection and pin.

The estimates describe historical traffic. They do not account for future
growth, one-off events, changes in client behavior or daylight-saving shifts
in traffic patterns. The figures estimate arrivals during the window.
Actual failures depend on how you handle those requests. Review staffing, dependencies
and the historical samples before committing to a time.

## Files and limits

- **Save maintenance plan** downloads hourly aggregates, operation labels,
  weights, availability and blackout rules. Restore via **Saved maintenance
  plan**. Selection, pins, drafts and undo history are session-only.
- **Download planning report** includes the rules, coverage, shortlist,
  selected and pinned estimates, and all candidate scores in JSON.
  **Download all starts (CSV)** includes rejected starts and reason codes.
- **Download tentative event (.ics)** is available for eligible starts only.
  The file contains UTC times, a generic title and estimated request count.
  It has no attendee list or alarms. Import it into a calendar yourself.
- Saved plans omit raw capture records, headers and bodies. Review operation
  labels, volumes and schedules before sharing any file.
- Limits are 26 weeks of history within 2000–2099, 50 operation labels of up
  to 200 characters, 500 editor operations, 20 blackouts, 8 MiB for projects,
  hourly data and logs, 10,000 hourly input lines, 20,000 access log records,
  and 5 MiB or 5,000 entries for HAR.
