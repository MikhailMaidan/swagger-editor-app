import { useEffect, useMemo, useRef, useState } from "react";
import {
  fixedSizing,
  type CapacityRun,
  type CapacityEstimate,
  type CapacitySecond,
} from "@/lib/capacity-engine";
import { capacityLimits, type CapacityProject } from "@/lib/capacity-model";
import {
  action,
  card,
  field,
  heading,
  hint,
  plans,
  primary,
} from "./capacity-controls";
import { useI18n } from "./i18n-provider";

const cell =
  "border-b border-slate-200 p-2 text-right tabular-nums whitespace-nowrap";
const percent = (v: number) => v.toFixed(2) + "%";
const cost = (cents: number) => "$" + (cents / 100).toFixed(4);
const metrics = [
  "ready",
  "arrivals",
  "peakQueue",
  "losses",
  "utilization",
] as const;
type Metric = (typeof metrics)[number];
function metricValue(s: CapacitySecond, key: Metric) {
  return key === "losses" ? s.rejected + s.timeouts : s[key];
}
function Timeline({ runs }: { runs: CapacityRun[] }) {
  const { t } = useI18n();
  const [key, setKey] = useState<Metric>("ready");
  const [second, seek] = useState(0);
  const end = runs[0].timeline.length - 1;
  const { lines, peak } = useMemo(() => {
    const values = runs.map((r) => r.timeline.map((s) => metricValue(s, key)));
    const peak = Math.max(1, ...values.flat());
    const lines = values.map((series) =>
      series
        .map(
          (v, i) =>
            (i ? "H" : "M") +
            ((i / end) * 960).toFixed(2) +
            (i ? "V" : " ") +
            (172 - (160 * v) / peak).toFixed(2),
        )
        .join(" "),
    );
    return { lines, peak };
  }, [runs, key, end]);
  const x = (second / end) * 960;
  return (
    <section
      aria-label={t("cap.timeline")}
      className="min-w-0 space-y-3 rounded-2xl bg-slate-950 p-4 text-white"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="font-bold">{t("cap.timeline")}</h4>
        <select
          aria-label={t("cap.metric")}
          className="rounded-lg bg-slate-800 p-2 text-xs"
          value={key}
          onChange={(e) => setKey(e.target.value as Metric)}
        >
          {metrics.map((m) => (
            <option key={m} value={m}>
              {t(`cap.${m}`)}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
        <span>
          0 – {Number(peak.toFixed(2))}
          {key === "utilization" ? "%" : ""}
        </span>
        {runs.map((r, i) => (
          <span key={i} className={i ? "text-teal-200" : "text-violet-300"}>
            {i ? "┄ B" : "━ A"} ·{" "}
            {Number(metricValue(r.timeline[second], key).toFixed(2))}
            {key === "utilization" ? "%" : ""}
          </span>
        ))}
      </div>
      <svg
        viewBox="0 0 960 185"
        preserveAspectRatio="none"
        className="block h-40 w-full cursor-crosshair overflow-visible"
        role="img"
        aria-label={t(`cap.${key}`)}
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          if (rect.width)
            seek(
              Math.max(
                0,
                Math.min(
                  end,
                  Math.round(((e.clientX - rect.left) / rect.width) * end),
                ),
              ),
            );
        }}
      >
        {[12, 52, 92, 132, 172].map((y) => (
          <line key={y} x1={0} x2={960} y1={y} y2={y} stroke="#334155" />
        ))}
        {lines.map((d, i) => (
          <path
            key={i}
            d={d}
            fill="none"
            stroke={i ? "#5eead4" : "#c4b5fd"}
            strokeWidth="2.5"
            vectorEffect="non-scaling-stroke"
            strokeDasharray={i ? "6 4" : undefined}
          />
        ))}
        <line x1={x} x2={x} y1={0} y2={182} stroke="white" strokeWidth="2" />
      </svg>
      <label className="block text-xs font-semibold">
        {t("cap.second", { n: String(second) })} / {end}
        <input
          type="range"
          className="mt-1 block w-full accent-teal-300"
          min={0}
          max={end}
          value={second}
          onChange={(e) => seek(Number(e.target.value))}
        />
      </label>
      <div className="grid gap-2 sm:grid-cols-2">
        {runs.map((run, i) => {
          const row = run.timeline[second];
          const loss = run.timeline.find((s) => s.timeouts + s.rejected > 0);
          return (
            <div
              className="space-y-2 rounded-xl bg-slate-800 p-3 text-xs"
              key={i}
            >
              <b className={i ? "text-teal-200" : "text-violet-300"}>
                {t("cap.plan", { plan: plans[i] })}
              </b>
              <dl className="grid grid-cols-2 gap-2">
                {(
                  [
                    "arrivals",
                    "ready",
                    "starting",
                    "target",
                    "peakQueue",
                    "queued",
                    "rejected",
                    "timeouts",
                    "utilization",
                  ] as const
                ).map((k) => (
                  <div key={k}>
                    <dt className="text-slate-300">{t(`cap.${k}`)}</dt>
                    <dd className="font-bold tabular-nums">
                      {k === "utilization" ? percent(row[k]) : row[k]}
                    </dd>
                  </div>
                ))}
              </dl>
              <button
                type="button"
                className="rounded-md bg-slate-700 px-2 py-1.5 hover:bg-slate-600 disabled:opacity-60"
                disabled={!loss}
                onClick={() => loss && seek(loss.second)}
              >
                {loss
                  ? t("cap.firstLoss", { n: String(loss.second) })
                  : t("cap.noLoss")}
              </button>
            </div>
          );
        })}
      </div>
      <p className="text-xs text-slate-300">{t("cap.timeHelp")}</p>
      {runs.map(
        (r, i) =>
          r.changes.length > 0 && (
            <details className="text-xs" key={i}>
              <summary className="cursor-pointer font-bold">
                {t("cap.changes", {
                  plan: plans[i],
                  n: String(r.changes.length),
                })}
              </summary>
              <div className="mt-2 flex max-h-36 flex-wrap gap-2 overflow-auto">
                {r.changes.map((change, j) => (
                  <button
                    key={j}
                    type="button"
                    onClick={() => seek(change.second)}
                    className="rounded bg-slate-800 p-2 hover:bg-slate-700"
                  >
                    {t("cap.second", { n: String(change.second) })} ·{" "}
                    {t(`cap.${change.kind}`)} × {change.count}
                  </button>
                ))}
              </div>
            </details>
          ),
      )}
    </section>
  );
}
function Sizing({
  project,
  apply,
}: {
  project: CapacityProject;
  apply: (n: number) => void;
}) {
  const { t } = useI18n();
  const [rows, setRows] = useState<CapacityEstimate[]>([]);
  const [working, setWorking] = useState(false);
  const token = useRef(0);
  useEffect(
    () => () => {
      token.current++;
    },
    [],
  );
  async function scan() {
    const id = ++token.current;
    const estimate = fixedSizing(project);
    const found: CapacityEstimate[] = [];
    setWorking(true);
    setRows([]);
    for (let n = 1; n <= capacityLimits.replicas; n++) {
      await new Promise((resolve) => setTimeout(resolve, 0));
      if (id !== token.current) return;
      found.push(estimate(n));
      setRows([...found]);
    }
    setWorking(false);
  }
  const best = rows.find((r) => r.passes);
  return (
    <section className={card}>
      <h4 className={heading}>{t("cap.size")}</h4>
      <p className={hint}>{t("cap.sizeHelp")}</p>
      <button
        className={primary}
        type="button"
        onClick={() => {
          if (working) {
            token.current++;
            setRows([]);
            setWorking(false);
          } else void scan();
        }}
      >
        {working ? t("cap.cancel", { n: String(rows.length) }) : t("cap.scan")}
      </button>
      {rows.length > 0 && !working && (
        <>
          <p role="status" className="text-sm font-bold">
            {best
              ? t("cap.recommend", { n: String(best.replicas) })
              : t("cap.none")}
          </p>
          {best && (
            <button
              className={action}
              type="button"
              onClick={() => apply(best.replicas)}
            >
              {t("cap.apply", { n: String(best.replicas) })}
            </button>
          )}
          <div className="max-h-64 overflow-auto">
            <table className="w-full text-xs" aria-label={t("cap.size")}>
              <thead className="sticky top-0 bg-slate-50">
                <tr>
                  {(
                    ["replicas", "p95", "losses", "cost", "verdict"] as const
                  ).map((k) => (
                    <th className={cell} key={k}>
                      {t(`cap.${k}`)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr
                    key={row.replicas}
                    className={row === best ? "bg-teal-50 font-bold" : ""}
                  >
                    <th className={cell}>{row.replicas}</th>
                    <td className={cell}>{row.p95Ms ?? "—"}</td>
                    <td className={cell}>{percent(row.lossPercent)}</td>
                    <td className={cell}>{cost(row.costCents)}</td>
                    <td className={cell}>
                      {t(row.passes ? "cap.pass" : "cap.fail")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}

function Requests({ runs }: { runs: CapacityRun[] }) {
  const { t } = useI18n();
  const [plan, setPlan] = useState(0);
  const [filter, setFilter] = useState("");
  const [op, setOp] = useState("");
  const [page, setPage] = useState(0);
  const run = runs[plan];
  function filterOperation(operation: string) {
    setOp(operation);
    setPage(0);
  }
  const rows = useMemo(
    () =>
      run.calls.filter(
        (c) => (!filter || c.result === filter) && (!op || c.operation === op),
      ),
    [run, filter, op],
  );
  return (
    <details className={card}>
      <summary className={heading}>{t("cap.inspect")}</summary>
      <div className="flex gap-2">
        {plans.map((id, i) => (
          <button
            key={id}
            className={
              action +
              " aria-pressed:border-violet-600 aria-pressed:bg-violet-50"
            }
            type="button"
            aria-pressed={i === plan}
            onClick={() => {
              setPlan(i);
              setPage(0);
            }}
          >
            {t("cap.plan", { plan: id })}
          </button>
        ))}
      </div>
      <div className="max-h-64 overflow-auto">
        <table className="w-full text-xs" aria-label={t("cap.breakdown")}>
          <thead className="sticky top-0 bg-slate-50">
            <tr>
              <th className="text-left">{t("cap.operation")}</th>
              {(
                ["requests", "p95", "rejected", "timeouts", "losses"] as const
              ).map((k) => (
                <th key={k} className={cell}>
                  {t(`cap.${k}`)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {run.operations.map((o) => (
              <tr key={o.operation}>
                <th scope="row" className="min-w-40 text-left font-mono">
                  <button
                    type="button"
                    className="rounded px-2 py-1.5 text-left break-all text-violet-800 underline underline-offset-2 hover:bg-violet-50 aria-pressed:bg-violet-100"
                    title={t("cap.filterOp")}
                    aria-pressed={op === o.operation}
                    onClick={() =>
                      filterOperation(op === o.operation ? "" : o.operation)
                    }
                  >
                    {o.operation}
                  </button>
                </th>
                <td className={cell}>{o.requests}</td>
                <td className={cell}>{o.p95Ms ?? "—"}</td>
                <td className={cell}>{o.rejected}</td>
                <td className={cell}>{o.timeouts}</td>
                <td className={cell}>{percent(o.lossPercent)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="grid gap-2 text-xs sm:grid-cols-2">
        <label className="min-w-0">
          {t("cap.filterOp")}
          <select
            className={field}
            value={op}
            onChange={(e) => filterOperation(e.target.value)}
          >
            <option value="">{t("cap.all")}</option>
            {run.operations.map((o) => (
              <option key={o.operation} value={o.operation}>
                {o.operation}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t("cap.result")}
          <select
            className={field}
            value={filter}
            onChange={(e) => {
              setFilter(e.target.value);
              setPage(0);
            }}
          >
            <option value="">{t("cap.all")}</option>
            {(["served", "rejected", "timeout"] as const).map((k) => (
              <option key={k} value={k}>
                {t(`cap.${k}`)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p aria-live="polite" className={hint}>
        {t("cap.matches", {
          n: String(rows.length),
          count: String(run.calls.length),
        })}
      </p>
      <div className="overflow-auto">
        <table className="w-full text-xs" aria-label={t("cap.inspect")}>
          <thead>
            <tr>
              {(
                [
                  "atMs",
                  "operation",
                  "serviceMs",
                  "wait",
                  "latency",
                  "result",
                ] as const
              ).map((k) => (
                <th className={cell} key={k}>
                  {t(`cap.${k}`)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.slice(20 * page, 20 * (page + 1)).map((c, i) => (
              <tr key={i}>
                <td className={cell}>{c.atMs}</td>
                <td className="min-w-36 break-all text-right font-mono">
                  {c.operation}
                </td>
                <td className={cell}>{c.serviceMs}</td>
                <td className={cell}>{c.waitMs}</td>
                <td className={cell}>{c.latencyMs ?? "—"}</td>
                <td
                  className={
                    cell +
                    " " +
                    (c.result === "served" ? "text-teal-800" : "text-red-700")
                  }
                >
                  {t(`cap.${c.result}`)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > 20 && (
        <div className="flex items-center gap-2 text-xs">
          <button
            type="button"
            className={action}
            onClick={() => setPage(page - 1)}
            disabled={!page}
          >
            {t("cap.prev")}
          </button>
          {page + 1} / {Math.ceil(rows.length / 20)}
          <button
            type="button"
            className={action}
            disabled={(page + 1) * 20 >= rows.length}
            onClick={() => setPage(page + 1)}
          >
            {t("cap.next")}
          </button>
        </div>
      )}
    </details>
  );
}

export function CapacityResults({
  runs,
  project,
  apply,
}: {
  runs: CapacityRun[];
  project: CapacityProject;
  apply: (n: number) => void;
}) {
  const { t } = useI18n();
  const [a, b] = runs.map((run) => run.summary);
  const costDifference = b.costCents - a.costCents;
  const signed = (n: number) => (n > 0 ? "+" + n : String(n));
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-extrabold">{t("cap.comparison")}</h3>
        <span className={hint}>
          {t("cap.total", {
            n: String(runs[0].calls.length),
            seconds: String(runs[0].timeline.length),
          })}
        </span>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {runs.map(({ summary: s }, i) => (
          <section
            aria-label={t("cap.plan", { plan: plans[i] })}
            key={i}
            className={
              card +
              " border-t-4 " +
              (i ? "border-t-teal-600" : "border-t-violet-600")
            }
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-bold">
                {t("cap.plan", { plan: plans[i] })} ·{" "}
                {t(`cap.${project.policies[i].mode}`)}
              </h4>
              <span
                className={
                  "rounded-full px-2 py-1 text-xs font-bold " +
                  (s.passes
                    ? "bg-teal-50 text-teal-800"
                    : "bg-orange-50 text-orange-900")
                }
              >
                {t(s.passes ? "cap.pass" : "cap.fail")}
              </span>
            </div>
            <dl className="grid grid-cols-2 gap-3">
              {(
                [
                  ["p95", s.p95Ms ?? "—", s.latencyOk],
                  ["losses", percent(s.lossPercent), s.lossOk],
                  ["served", s.served, true],
                  ["peakQueue", s.peakQueue, true],
                  ["rejected", s.rejected, true],
                  ["timeouts", s.timeouts, true],
                  ["peakReplicas", s.peakReplicas, true],
                  ["utilization", percent(s.utilization), true],
                  ["replicaSeconds", s.replicaSeconds, true],
                  ["cost", cost(s.costCents), true],
                ] as const
              ).map(([k, value, ok]) => (
                <div key={k}>
                  <dt className={hint}>{t(`cap.${k}`)}</dt>
                  <dd
                    className={
                      "text-base font-extrabold tabular-nums " +
                      (ok ? "" : "text-orange-800")
                    }
                  >
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-lg bg-slate-100 p-3 text-xs tabular-nums">
        <strong>{t("cap.difference")}</strong>
        <span>
          {t("cap.served")} <b>{signed(b.served - a.served)}</b>
        </span>
        <span>
          {t("cap.p95")}{" "}
          <b>
            {a.p95Ms === null || b.p95Ms === null
              ? "—"
              : signed(b.p95Ms - a.p95Ms)}
          </b>
        </span>
        <span>
          {t("cap.cost")}{" "}
          <b>
            {costDifference < 0 ? "−" : costDifference > 0 ? "+" : ""}
            {cost(Math.abs(costDifference))}
          </b>
        </span>
      </div>
      <p className={hint}>
        {t("cap.goalHelp", {
          latency: String(project.p95GoalMs),
          loss: String(project.lossGoalPercent),
        })}
      </p>
      <Timeline runs={runs} />
      <Requests runs={runs} />
      <Sizing project={project} apply={apply} />
    </>
  );
}
