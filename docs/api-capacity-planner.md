# API capacity and autoscaling planner

Open **Quality → API capacity and autoscaling planner**. The planner replays a
workload in this browser tab. It does not contact a server, provision
replicas or change the OpenAPI document.

## Try a flash sale

1. Choose **Load flash sale demo**. A steady catalog stream overlaps an order
   ramp and a second catalog burst. Both plans receive the same 4,538 calls.
2. Choose **Lost calls** on the timeline. Use the first-loss button for A
   to jump to second 24. Under **Inspect operations and requests**, filter
   by operation or outcome to distinguish queue timeouts from rejections.
3. Open the scaling events for B. Pick a launch and its corresponding
   readiness event to inspect startup delay. Try increasing **Startup time**
   or reducing **Scale-down delay**, then undo those edits.
4. Choose **Test 32 pool sizes**. Apply the smallest passing fixed pool to
   plan A. Compare it with B under the same goals. Undo returns to the
   original plan.

These are reproducible results for the supplied simulation. The example
uses four slots per replica, an 800 ms P95 limit and a 5% loss limit.

| Plan                                  | Served | P95 latency | Billed replica-seconds | Meets goals |
| ------------------------------------- | -----: | ----------: | ---------------------: | ----------- |
| A, two fixed replicas                 |  2,574 |    1,796 ms |                    184 | No          |
| B, adaptive with a two-second startup |  4,538 |      537 ms |                    529 | Yes         |
| A after sizing, seven fixed replicas  |  4,538 |      300 ms |                    644 | Yes         |

The simulated interval is 92 seconds, including drain time. The cost estimate
uses the hourly price you set for each replica. The model assumes uniform
service slots, no shared downstream bottleneck and no change in service
times under load. Treat the results as planning estimates. Validate the
chosen configuration with measurements in your own environment.

## Build a workload

**New capacity plan** starts with one editable traffic phase.
**Read capacity operations from editor** loads operation labels into the
phase menus. On an empty planner it also creates a ramp for the first
operation. On an existing plan it leaves all traffic and policies intact.
You can type a custom operation label or select a suggestion.

Under **Traffic phases**, set the first second, duration, initial and final
requests per second, and service time. Phases may overlap. For each second
the planner rounds a linear interpolation of the two rates to the nearest
integer, then applies the traffic multiplier. A one-second phase uses the
initial rate. Calls are evenly spaced within a second, rounded down to
whole milliseconds. Gaps between phases stay idle.

### Recorded calls

Paste a JSON array or NDJSON, or select a local file. Use anonymous operation
names, relative timestamps and whole milliseconds. Here is a short burst.

```jsonl
{"atMs":0,"operation":"GET /items","serviceMs":150}
{"atMs":0,"operation":"GET /items","serviceMs":150}
{"atMs":15,"operation":"POST /orders","serviceMs":400}
```

Each call needs an arrival between 0 and 899,999 ms and service time between
1 and 60,000 ms. Operation names allow 1 to 256 UTF-16 units with no control
characters or surrounding whitespace. Extra fields are dropped. Invalid
records reject the import. Keep input to 50,000 lines or fewer.

For **HAR with editor OpenAPI**, open the relevant API definition and set
a path prefix to strip if needed, such as `/v1`. The matcher compares HTTP
methods and paths across all hosts. Scope the capture to your service.
A unique match supplies the operation template. The earliest retained
timestamp becomes zero. Elapsed times are rounded up to at least 1 ms.
Missing or invalid timings, durations over one minute, invalid entries,
ambiguous paths and unmatched calls are skipped and counted. At least one
call must remain. Traffic spanning over 900 seconds is rejected.

HAR elapsed time can include network and server queue delays. Feeding it
back as service time may overstate demand. For better estimates use measured
processing times in JSON or NDJSON. Recorded response codes do not decide
the simulated outcomes.

Traffic imports replace all prior calls and phases, reset the multiplier to
one and keep pool settings. You can then add overlapping synthetic phases.
The multiplier repeats recorded calls at their original timestamps. Equal
timestamps retain input order with recorded calls first, followed by phases
in their displayed order.

## Read the comparison

Each plan starts with its minimum or fixed replica count ready. Every call
uses one slot for its service time. Queued calls have FIFO priority over
new arrivals. A call may start exactly at its wait deadline. A request that
waits longer times out. A full queue rejects new arrivals immediately.
Setting queue capacity or maximum wait to zero disables waiting.

- **P95 latency** uses the nearest rank of successful calls, including their
  wait. Rejected and timed-out calls contribute to the loss rate. Both limits
  are inclusive and evaluated before rounding. No successful calls means the
  latency goal fails.
- **Timeline** shows per-second data. Use the slider or click the plot to
  compare A and B. Losses are attributed to the arrival second. Queue depth
  is sampled at the end of each second after boundary completions and before
  scaling. Peak depth also includes shorter spikes.
- **Utilization** divides total occupied slot time by available ready slot
  time. Each ready or starting replica is billed per second. The common
  replay horizon includes the entire scheduled traffic duration plus the
  configured maximum wait and the longest service time rounded up together
  to whole seconds. The estimate excludes provider minimums and other charges.

### Adaptive policy

At each sample, the planner adds the service milliseconds of all calls
offered over the previous interval, including rejected calls, to the work
still waiting in the queue. The extra weight on backlog helps the pool
catch up. It uses the known service times in this simulation.

```text
work per replica = interval in ms × slots × target utilization / 100
target = ceil((offered service ms + queued service ms) / work per replica)
```

The target is clamped between the minimum and maximum. Pending launches
count toward it. A startup delay of zero makes new replicas available at
the sample. Otherwise launches become ready after the configured delay.
When the target remains below ready capacity for the scale-down delay
with no pending launches, a sample can retire replicas. The model pools
active work across replicas and always retains enough slots to finish it.
A sustained low target can release further capacity on later samples.

The fixed-size scan tests every count from 1 through 32. The smallest
passing count only applies to this exact traffic, queue and goals. A scan
can be stopped, and editing the project invalidates its results.

## Bounds and sharing

Up to 24 phases, 100 distinct active operations, 20,000 simulated calls
after multiplication and 900 traffic seconds are allowed. File limits are
18 MiB for JSON or NDJSON and 5 MiB for HAR. HAR supports 5,000 entries.
The editor catalog supports up to 1,000 operations.

The last ten edits can be undone in memory. Save a project before
reloading. It includes both policies, settings, phases and normalized call
timings. Restoring recomputes results. JSON reports include settings, policy
decisions, operation labels and aggregate metrics. CSV exports contain both
per-second timelines. Neither export includes raw HAR data. Review names
and timing information before sharing.
