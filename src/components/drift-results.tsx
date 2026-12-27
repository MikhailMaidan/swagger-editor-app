import { useMemo, useState } from "react";
import { createDriftParentLookup } from "@/lib/drift-files";
import {
  kinds,
  measures,
  rates,
  ratio,
  statuses,
  type DriftRow,
  type DriftStatus,
  type Observation,
  type compareDrift,
} from "@/lib/drift-engine";
import { useI18n } from "./i18n-provider";

export const action =
  "rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 hover:border-violet-600 disabled:cursor-not-allowed disabled:opacity-40";
export const field =
  "mt-1 block w-full min-w-0 rounded-lg border border-slate-300 bg-white p-2 text-sm font-normal text-slate-900 invalid:border-red-500";
export const card = "min-w-0 space-y-3 rounded-xl border border-slate-200 p-3";
export const hint = "text-xs leading-relaxed text-slate-600";
const colors = {
  alert: "bg-rose-100 text-rose-900",
  review: "bg-amber-100 text-amber-900",
  low: "bg-sky-100 text-sky-900",
  stable: "bg-emerald-100 text-emerald-900",
  ignored: "bg-slate-100 text-slate-700",
};
type Comparison = ReturnType<typeof compareDrift>;
function types(f?: Observation) {
  return f
    ? kinds
        .filter((k) => f.counts[k])
        .map((k) => k + " × " + f.counts[k])
        .join(", ")
    : "—";
}
function Signals({ row }: { row: DriftRow }) {
  const { t } = useI18n();
  return (
    <>
      {row.signals
        .map((s) =>
          s.kind === "shift"
            ? t(`drift.${s.measure}`) + " " + s.quantile
            : t(`drift.${s.kind}`),
        )
        .join(" · ") || "—"}
    </>
  );
}
function RateBar({
  data,
  baseline,
}: {
  data: [number, number];
  baseline: boolean;
}) {
  const [n, d] = data;
  if (!d) return <>—</>;
  const width = (n * 100) / d;
  return (
    <div className="space-y-1 tabular-nums">
      <div>
        {Number(width.toFixed(2))}%{" "}
        <span className="text-slate-500">
          ({n}/{d})
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
        <div
          className={baseline ? "h-full bg-indigo-600" : "h-full bg-teal-600"}
          style={{ width: width + "%" }}
        />
      </div>
    </div>
  );
}
function FieldDetails({
  row,
  rows,
  toggle,
}: {
  row: DriftRow;
  rows: DriftRow[];
  toggle: (key: string) => void;
}) {
  const { t } = useI18n();
  const observations = [row.before, row.after];
  const parentCount = useMemo(() => createDriftParentLookup(rows), [rows]);
  return (
    <section className={card} aria-label={t("drift.details")}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 break-all">
          <p className={hint}>{row.group}</p>
          <h4 className="font-mono font-bold">{row.label}</h4>
        </div>
        <button
          type="button"
          className={action}
          onClick={() => toggle(row.key)}
        >
          {t(row.status === "ignored" ? "drift.include" : "drift.ignore")}
        </button>
      </div>
      <p className="text-xs">
        <span
          className={`mr-2 rounded px-2 py-1 font-bold ${colors[row.status]}`}
        >
          {t(`drift.${row.status}`)}
        </span>
        <Signals row={row} />
      </p>
      <div className="overflow-auto">
        <table className="w-full min-w-96 table-fixed text-left text-xs [&_td]:p-2 [&_th]:p-2">
          <thead>
            <tr>
              <th>{t("drift.distribution")}</th>
              <th className="text-indigo-800">{t("drift.baseline")}</th>
              <th className="text-teal-800">{t("drift.candidate")}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">{t("drift.types")}</th>
              <td>{types(row.before)}</td>
              <td>{types(row.after)}</td>
            </tr>
            {rates.map(
              (k) =>
                observations.some((f) => f && ratio(f, k)[1]) && (
                  <tr key={k}>
                    <th scope="row">{t(`drift.${k}`)}</th>
                    {observations.map((f, i) => (
                      <td key={i}>
                        {f ? (
                          <RateBar data={ratio(f, k)} baseline={!i} />
                        ) : k === "presence" ? (
                          <RateBar
                            data={[0, parentCount(row, i ? "after" : "before")]}
                            baseline={!i}
                          />
                        ) : (
                          "—"
                        )}
                      </td>
                    ))}
                  </tr>
                ),
            )}
          </tbody>
        </table>
        {measures.some((m) => observations.some((f) => f?.stats[m])) && (
          <table className="mt-3 w-full min-w-96 text-left text-xs tabular-nums [&_td]:p-2 [&_th]:p-2">
            <thead className="bg-slate-50">
              <tr>
                <th>{t("drift.distribution")}</th>
                <th>{t("drift.min")}</th>
                <th>p50</th>
                <th>p95</th>
                <th>{t("drift.max")}</th>
              </tr>
            </thead>
            <tbody>
              {measures.flatMap((m) =>
                observations.map((f, i) => {
                  const stats = f?.stats[m];
                  return (
                    stats && (
                      <tr key={m + i}>
                        <th scope="row">
                          {t(`drift.${m}`)} ·{" "}
                          <span
                            className={i ? "text-teal-800" : "text-indigo-800"}
                          >
                            {t(i ? "drift.candidate" : "drift.baseline")}
                          </span>
                        </th>
                        <td>{stats.min}</td>
                        <td>{stats.p50}</td>
                        <td>{stats.p95}</td>
                        <td>{stats.max}</td>
                      </tr>
                    )
                  );
                }),
              )}
            </tbody>
          </table>
        )}
      </div>
      <p className={hint}>{t("drift.detailHelp")}</p>
    </section>
  );
}
const pageSize = 15;
export function DriftResults({
  result,
  toggle,
}: {
  result: Comparison;
  toggle: (key: string) => void;
}) {
  const { t } = useI18n();
  const [filter, setFilter] = useState<DriftStatus | "all">("all");
  const [group, setGroup] = useState("");
  const [query, setQuery] = useState("");
  const [selected, select] = useState("");
  const [page, setPage] = useState(0);
  const { rows, verdict } = result;
  const groups = [...new Set(rows.map((r) => r.group))].sort();
  const search = query.toLowerCase().trim();
  const scoped = rows.filter(
    (r) =>
      (!group || r.group === group) && r.label.toLowerCase().includes(search),
  );
  // Count before filtering by status so each button shows what it would reveal.
  const counts: Partial<Record<DriftStatus, number>> = {};
  for (const { status } of scoped) counts[status] = (counts[status] ?? 0) + 1;
  const matches =
    filter === "all" ? scoped : scoped.filter((r) => r.status === filter);
  // Rule changes and exclusions can move the inspected field to another page.
  const selectedIndex = matches.findIndex((r) => r.key === selected);
  const currentPage =
    selectedIndex >= 0
      ? Math.floor(selectedIndex / pageSize)
      : Math.min(page, Math.max(0, Math.ceil(matches.length / pageSize) - 1));
  const start = currentPage * pageSize;
  const visible = matches.slice(start, start + pageSize);
  const active = matches[selectedIndex] ?? visible[0];
  function jump(next = 0) {
    setPage(next);
    select("");
  }
  return (
    <section className="space-y-3" aria-label={t("drift.comparison")}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-extrabold">{t("drift.comparison")}</h3>
        <strong
          role="status"
          className={`rounded-lg px-3 py-2 ${colors[verdict === "pass" ? "stable" : verdict === "fail" ? "alert" : "review"]}`}
        >
          {t(`drift.${verdict}`)}
        </strong>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
        {(["all", ...statuses] as const).map((k) => (
          <button
            type="button"
            key={k}
            className={`rounded-lg p-2 text-left text-xs font-bold aria-pressed:ring-2 aria-pressed:ring-violet-600 ${k === "all" ? "bg-violet-50" : colors[k]}`}
            aria-pressed={filter === k}
            onClick={() => {
              setFilter(k);
              jump();
            }}
          >
            {t(`drift.${k}`)}{" "}
            <span className="block text-lg">
              {k === "all" ? scoped.length : (counts[k] ?? 0)}
            </span>
          </button>
        ))}
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="min-w-0 text-xs font-bold">
          {t("drift.group")}
          <select
            className={field}
            value={group}
            onChange={(e) => {
              setGroup(e.target.value);
              jump();
            }}
          >
            <option value="">{t("drift.allGroups")}</option>
            {groups.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs font-bold">
          {t("drift.search")}
          <input
            className={field}
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              jump();
            }}
          />
        </label>
      </div>
      {active ? (
        <div className="grid min-w-0 items-start gap-3 2xl:grid-cols-2">
          <div className="min-w-0 space-y-2">
            <div className="max-h-96 overflow-auto rounded-xl border border-slate-200">
              <table
                aria-label={t("drift.all")}
                className="w-full min-w-96 text-left text-xs [&_td]:p-2 [&_th]:p-2"
              >
                <thead className="sticky top-0 bg-slate-100">
                  <tr>
                    <th>{t("drift.path")}</th>
                    <th>{t("drift.status")}</th>
                    <th>{t("drift.changes")}</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((r) => (
                    <tr
                      key={r.key}
                      className={
                        r === active
                          ? "bg-violet-50"
                          : "border-t border-slate-100"
                      }
                    >
                      <th scope="row" className="max-w-72 break-all">
                        <button
                          type="button"
                          className="text-left text-violet-800"
                          aria-pressed={r === active}
                          aria-label={
                            r.group +
                            " · " +
                            t("drift.inspect", { path: r.label })
                          }
                          onClick={() => select(r.key)}
                        >
                          <span className={hint}>{r.group}</span>
                          <code className="block underline underline-offset-2">
                            {r.label}
                          </code>
                        </button>
                      </th>
                      <td>
                        <span
                          className={`inline-block rounded p-1 font-bold ${colors[r.status]}`}
                        >
                          {t(`drift.${r.status}`)}
                        </span>
                      </td>
                      <td>
                        <Signals row={r} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <button
                type="button"
                className={action}
                disabled={!start}
                onClick={() => jump(currentPage - 1)}
              >
                {t("drift.previous")}
              </button>
              <span>
                {t("drift.page", {
                  start: String(start + 1),
                  end: String(start + visible.length),
                  n: String(matches.length),
                })}
              </span>
              <button
                type="button"
                className={action}
                disabled={start + visible.length === matches.length}
                onClick={() => jump(currentPage + 1)}
              >
                {t("drift.next")}
              </button>
            </div>
          </div>
          <FieldDetails
            row={active}
            rows={rows}
            toggle={(key) => {
              select(key);
              toggle(key);
            }}
          />
        </div>
      ) : (
        <p className={hint}>{t("drift.noMatch")}</p>
      )}
    </section>
  );
}
