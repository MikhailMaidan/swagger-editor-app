# API Pricing Studio

Open **Design → API Pricing Studio** to estimate the monthly cost of API traffic under different plans. The studio works in browser memory and runs no API requests. It does not create invoices or collect payments.

## Try a comparison

1. Choose **Try photo API example**. The project includes two customers, two months, two meters and two pricing plans.
2. In **Compare plans**, choose **Atlas · 2026-06**. At 100% usage, Flex costs $229.20 and Growth costs $129.13. Select either plan below the chart to see the fees, covered units and tier calculations.
3. Move **Usage multiplier** to explore changes in the selected month's volume. The slider scales each meter's pooled units before allowances, rounding to whole units. It samples every 10% from 0% through 500%. The lines connect those samples. Volume discounts can cause a price drop between samples.
4. Select **Plans & tiers**, duplicate a plan and adjust its included units, fees or rates. Return to **Compare plans** to see the new option.
5. Use **Save pricing project** to keep your work. Reopen the file with **Open pricing project**. The studio keeps the last 15 project edits available for undo during the session, including ledger clears and project replacements.

## Model your API

**Read editor operations** starts a project with the current OpenAPI or Swagger title and operation templates. It leaves the editor alone. **Start with one operation** lets you work independently, even while the editor has a parse error. Both start with illustrative Flex and Growth plans.

In **Operation meters**, assign each operation to a meter. The default counts one unit for each 2xx response. You can include redirects or all HTTP statuses, and set each request's weight from 0 to 100. Zero means free. For example, assigning five units to an upload and one to a download shares a quota at a five-to-one ratio. Operations with records must keep their mapping until the records are removed. Currency selection sets the display unit for the whole project and performs no conversion.

In **Plans & tiers**, set each plan's monthly fee and minimum spend. Prices are nonnegative decimal amounts with up to two fractional digits. Each meter has an allowance and one or more rates per 1,000 units. Caps are inclusive cumulative counts **after** the allowance. The last tier is unbounded.

- **Graduated** charges each tier for the units that fall within it. With 1,500 excess units at $2 for the first 1,000 and $1 thereafter, the charge is $2.50.
- **Volume** charges every excess unit at the rate reached by the final unit. The same example costs $1.50.

The engine uses integer arithmetic and rounds each meter once to the nearest minor currency unit, with halves rounded up. It adds the monthly fee, then applies any amount needed to reach the minimum. Allowances, fees and minimums apply independently for each customer and month with at least one row. Add a zero-count record to include an idle month. Taxes, prorating and currency conversion are outside the model.

## Enter or import usage

**Usage ledger** supports manual entry, JSON arrays, newline-delimited JSON and HAR captures. For a project containing `GET /items`, paste these two lines under **JSON / NDJSON** and choose **Preview usage**.

```jsonl
{"id":"jan-01","account":"Cedar","month":"2026-01","operation":"GET /items","status":200,"count":12500}
{"id":"jan-02","account":"Cedar","month":"2026-01","operation":"GET /items","status":404,"count":20}
```

Use the exact uppercase method and path template from the project. Counts must be whole numbers from 0 through 100,000,000 and statuses from 100 through 599. Each record ID is unique across the project. Imports skip exact repeats. An invalid row or conflicting ID blocks the entire batch. Review the preview and choose **Append records**.

For **HAR capture**, set the customer, month and a unique batch ID for the file. The selected month applies to every imported request. Use the same batch ID when retrying the same file. IDs combine the batch ID and original entry position. Strip a common path prefix such as `/api/v1` if needed. Preview to see the selected origin, then choose a different origin and preview again if needed.

The matcher prefers literal paths over whole-segment parameters. Other origins, malformed entries, missing HTTP responses, unmatched routes and equally specific matches are skipped. Each accepted entry contributes one request. The ledger stores only its ID, customer, month, operation template, status and count. Raw HAR content stays in the import box until cleared, appended or closed.

## Downloads and limits

Comparison CSV and itemized JSON cover every customer and month at 100% usage regardless of the selected view. CSV contains one row per plan and customer-month. JSON includes the pricing rules, meter quantities, tiers used and totals. Monetary fields ending in `Cents` are integers. Both include customer labels. Only the project file includes the individual records. Review those labels and records before sharing files.

A project supports 200 operations, 8 meters, 6 plans, 8 tiers per meter, 5,000 usage rows and 200 distinct customer-months. The project and usage JSON limits are 4 MiB each. Editor imports use the workspace's 2 MiB transformation limit. HAR files are limited to 5 MiB and 5,000 entries. Calculations stop on totals outside the safe integer range. If only the higher simulated volumes exceed that range, the actual monthly breakdown remains available.
