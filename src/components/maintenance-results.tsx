import { useRef, type KeyboardEvent } from "react";
import {
  dateOnly,
  hourMs,
  metrics,
  reasons,
  stamp,
  weekdays,
  type MaintenancePlan,
  type MaintenanceResult,
  type Reason,
  type WindowChoice,
} from "@/lib/maintenance-engine";
import { button, card, heading, hint, primary } from "./maintenance-controls";
import { useI18n } from "./i18n-provider";

type Props = {
  plan: MaintenancePlan;
  result: MaintenanceResult;
  selected: WindowChoice;
  pinned?: WindowChoice;
  choose: (at: number) => void;
  pin: (at: number | null) => void;
  calendar: () => void;
};
const table =
  "w-full min-w-[28rem] text-left text-xs tabular-nums [&_th]:p-2 [&_td]:p-2 [&_tbody_tr]:border-t [&_tbody_tr]:border-slate-100";
const utc = (at: number) => stamp(at).replace("T", " ");
const reasonKey = (reason: Reason) =>
  reason === "budget"
    ? ("maint.budgetIssue" as const)
    : (`maint.${reason}` as const);
function useFormat() {
  const { language } = useI18n();
  const format = new Intl.NumberFormat(language, { maximumFractionDigits: 2 });
  return (v: number | undefined | null) => (v == null ? "—" : format.format(v));
}
function Calendar({
  result,
  choose,
  selected,
}: Pick<Props, "result" | "choose" | "selected">) {
  const { t } = useI18n();
  const fmt = useFormat();
  const cells = useRef(new Map<number, HTMLButtonElement>());
  const { windows, ranked } = result;
  const index = (selected.start - windows[0].start) / hourMs;
  const first = Math.floor(index / 168) * 168;
  const peak = ranked.at(-1)?.score ?? 0;
  const floor = ranked[0]?.score ?? 0;
  const rows = Math.min(7, Math.ceil((windows.length - first) / 24));
  function weekTarget(at: number, direction: -1 | 1) {
    const day = Math.floor(at / 24);
    const lastDay = Math.floor((windows.length - 1) / 24);
    const week = Math.floor(day / 7) + direction;
    if (week < 0 || week * 7 > lastDay) return;
    // Clamp the day first, then the hour if the final day is incomplete.
    const targetDay = Math.min(day + direction * 7, lastDay);
    return windows[Math.min(targetDay * 24 + (at % 24), windows.length - 1)];
  }
  const previousWeek = weekTarget(index, -1);
  const nextWeek = weekTarget(index, 1);
  function navigate(e: KeyboardEvent, index: number) {
    const dayStart = index - (index % 24);
    const last = windows.length - 1;
    const targets = new Map([
      ["ArrowLeft", windows[index - 1]],
      ["ArrowRight", windows[index + 1]],
      ["ArrowUp", windows[index - 24]],
      ["ArrowDown", windows[index + 24]],
      ["Home", windows[e.ctrlKey ? 0 : dayStart]],
      ["End", windows[e.ctrlKey ? last : Math.min(dayStart + 23, last)]],
      ["PageUp", weekTarget(index, -1)],
      ["PageDown", weekTarget(index, 1)],
    ]);
    if (!targets.has(e.key)) return;
    e.preventDefault();
    const next = targets.get(e.key);
    if (!next) return;
    choose(next.start);
    requestAnimationFrame(() => cells.current.get(next.start)?.focus());
  }
  function color(w: WindowChoice) {
    if (w.issues.includes("sparse")) return "bg-slate-100 text-slate-500";
    if (w.issues.length) return "bg-amber-100 text-amber-900";
    const share = (w.score! - floor) / (peak - floor || 1);
    return share < 0.25
      ? "bg-emerald-100 text-emerald-900"
      : share < 0.5
        ? "bg-emerald-300 text-emerald-950"
        : share < 0.75
          ? "bg-emerald-700 text-white"
          : "bg-emerald-900 text-white";
  }
  return (
    <section className={card} aria-label={t("maint.map")}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="font-bold">{t("maint.map")}</h4>
        {windows.length > 168 && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={button}
              disabled={!previousWeek}
              onClick={() => previousWeek && choose(previousWeek.start)}
            >
              {t("maint.prev")}
            </button>
            <button
              type="button"
              className={button}
              disabled={!nextWeek}
              onClick={() => nextWeek && choose(nextWeek.start)}
            >
              {t("maint.next")}
            </button>
          </div>
        )}
      </div>
      <div className="overflow-x-auto pb-1">
        <table
          className="w-full border-separate border-spacing-1 text-center text-xs tabular-nums"
          aria-label={t("maint.map")}
        >
          <thead>
            <tr>
              <th className="sticky left-0 z-10 bg-white text-left">
                {t("maint.date")}
              </th>
              {Array.from({ length: 24 }, (_, i) => (
                <th key={i} scope="col" className="font-medium text-slate-600">
                  {String(i).padStart(2, "0")}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: rows }, (_, day) => {
              const offset = first + day * 24;
              const at = windows[offset].start;
              return (
                <tr key={at}>
                  <th
                    scope="row"
                    className="sticky left-0 z-10 whitespace-nowrap bg-white pr-1 text-left"
                  >
                    {t(`maint.${weekdays[(new Date(at).getUTCDay() + 6) % 7]}`)}{" "}
                    {dateOnly(at).slice(5)}
                  </th>
                  {Array.from({ length: 24 }, (_, i) => {
                    const w = windows[offset + i];
                    if (!w) return <td key={i} />;
                    const name =
                      t("maint.choose", { time: utc(w.start) }) +
                      " · " +
                      t("maint.score") +
                      " " +
                      fmt(w.score) +
                      " · " +
                      (w.issues.map((r) => t(reasonKey(r))).join(", ") ||
                        t("maint.eligible"));
                    return (
                      <td key={i}>
                        <button
                          type="button"
                          className={`block h-7 w-full min-w-6 rounded font-bold focus-visible:outline-2 focus-visible:outline-indigo-800 aria-pressed:ring-2 aria-pressed:ring-violet-600 ${color(w)}`}
                          title={name}
                          aria-label={name}
                          tabIndex={w === selected ? 0 : -1}
                          aria-pressed={w === selected}
                          ref={(el) => {
                            if (el) cells.current.set(w.start, el);
                            else cells.current.delete(w.start);
                          }}
                          onClick={() => choose(w.start)}
                          onKeyDown={(e) => navigate(e, offset + i)}
                        >
                          {w.issues.includes("sparse")
                            ? "?"
                            : w.issues.length
                              ? "×"
                              : ranked[0] === w
                                ? "★"
                                : w === selected
                                  ? "●"
                                  : ""}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
        <span className="rounded bg-emerald-100 px-2 py-1 text-emerald-900">
          {t("maint.eligible")}
        </span>
        <span className="rounded bg-amber-100 px-2 py-1 text-amber-900">
          × {t("maint.issues")}
        </span>
        <span className="rounded bg-slate-100 px-2 py-1 text-slate-700">
          ? {t("maint.sparse")}
        </span>
        {ranked.length > 0 && (
          <button
            type="button"
            className="rounded p-1 text-violet-800 underline"
            onClick={() => choose(ranked[0].start)}
          >
            ★ {t("maint.best")}
          </button>
        )}
      </div>
      <p className={hint}>{t("maint.mapHelp")}</p>
    </section>
  );
}

function Details({
  plan,
  selected: w,
  pinned,
  pin,
  calendar,
  choose,
}: Omit<Props, "result">) {
  const { t, language } = useI18n();
  const fmt = useFormat();
  const e = w.evidence;
  const local = new Intl.DateTimeFormat(language, {
    timeZone: plan.zone,
    month: "short",
    day: "numeric",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZoneName: "shortOffset",
  });
  const diff =
    pinned?.score != null && w.score != null ? w.score - pinned.score : null;
  return (
    <section
      aria-label={t("maint.detail")}
      className="min-w-0 space-y-3 rounded-xl border border-violet-200 bg-violet-50/40 p-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="font-bold">{t("maint.detail")}</h4>
        <div className="flex flex-wrap gap-2">
          {w.issues.length ? (
            w.issues.map((k) => (
              <span
                key={k}
                className="rounded bg-amber-100 px-2 py-1 text-xs font-bold text-amber-900"
              >
                {t(reasonKey(k))}
              </span>
            ))
          ) : (
            <span className="rounded bg-emerald-100 px-2 py-1 text-xs font-bold text-emerald-900">
              {t("maint.eligible")}
            </span>
          )}
        </div>
      </div>
      <div aria-live="polite">
        <div className="font-mono text-sm font-bold">
          {utc(w.start)} → {utc(w.end)} UTC
        </div>
        <div className={hint}>
          {plan.zone} · {local.format(w.start)} → {local.format(w.end)}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {pinned !== w && (
          <button className={button} type="button" onClick={() => pin(w.start)}>
            {t("maint.pin")}
          </button>
        )}
        {pinned && pinned !== w && (
          <button
            type="button"
            className="text-xs font-bold text-violet-800 underline"
            onClick={() => choose(pinned.start)}
          >
            {t("maint.pinned")} · {utc(pinned.start)} UTC
          </button>
        )}
        {pinned && (
          <button className={button} type="button" onClick={() => pin(null)}>
            {t("maint.unpin")}
          </button>
        )}
        <button
          type="button"
          className={primary}
          disabled={!!w.issues.length}
          onClick={calendar}
        >
          {t("maint.calendar")}
        </button>
      </div>
      <p className={hint}>{t("maint.calendarHelp")}</p>
      {!e && <p className="font-semibold">{t("maint.noEvidence")}</p>}
      {e && (
        <p className={hint}>
          {t("maint.observations", {
            n: String(e.samples.length),
            total: String(e.possible),
          })}
        </p>
      )}
      <div className="overflow-auto rounded-lg bg-white">
        <table className={table}>
          <thead>
            <tr>
              <th>{t("maint.metricLabel")}</th>
              <th>{t("maint.selected")}</th>
              {pinned && <th>{t("maint.pinned")}</th>}
            </tr>
          </thead>
          <tbody>
            {(["requests", ...metrics] as const).map((k) => (
              <tr
                key={k}
                className={
                  k === plan.metric
                    ? "bg-violet-100 font-bold text-violet-900"
                    : ""
                }
              >
                <th scope="row">{t(`maint.${k}`)}</th>
                <td>{fmt(e?.[k])}</td>
                {pinned && <td>{fmt(pinned.evidence?.[k])}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {diff !== null && pinned !== w && (
        <p className="text-xs font-bold">
          {t("maint.change")} · {diff > 0 ? "+" : ""}
          {fmt(diff)}
        </p>
      )}
      {e && (
        <>
          <div className="overflow-auto rounded-lg bg-white">
            <table className={table} aria-label={t("maint.share")}>
              <thead>
                <tr>
                  <th>{t("maint.operation")}</th>
                  <th>{t("maint.weight")}</th>
                  <th>{t("maint.requests")}</th>
                  <th>{t("maint.share")}</th>
                </tr>
              </thead>
              <tbody>
                {plan.history.operations.map(({ name, weight }, i) => {
                  const value = e.byOperation[i] * weight;
                  return (
                    <tr key={name}>
                      <th scope="row" className="max-w-64 break-all font-mono">
                        {name}
                      </th>
                      <td>{weight || t("maint.excluded")}</td>
                      <td>{fmt(e.byOperation[i])}</td>
                      <td className="min-w-28">
                        {fmt(value)}
                        <div className="mt-1 h-1.5 rounded bg-slate-100">
                          <div
                            className="h-full rounded bg-violet-600"
                            style={{
                              width:
                                (e.mean ? (100 * value) / e.mean : 0) + "%",
                            }}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <details className={card + " bg-white"}>
            <summary className={heading}>
              {t("maint.evidence")} · {e.samples.length}
            </summary>
            <div className="overflow-auto">
              <table className={table}>
                <thead>
                  <tr>
                    <th>{t("maint.date")}</th>
                    <th>{t("maint.calls")}</th>
                    <th>{t("maint.score")}</th>
                  </tr>
                </thead>
                <tbody>
                  {e.samples.map((s) => (
                    <tr key={s.at}>
                      <th scope="row">{utc(s.at)}</th>
                      <td>{fmt(s.requests)}</td>
                      <td>{fmt(s.score)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}
    </section>
  );
}
export function MaintenanceResults(props: Props) {
  const { result, choose, selected } = props;
  const { t } = useI18n();
  const fmt = useFormat();
  return (
    <section className="min-w-0 space-y-3" aria-label={t("maint.results")}>
      <h3 className="font-extrabold">{t("maint.results")}</h3>
      <p role="status" className={hint}>
        {t("maint.counts", {
          n: String(result.ranked.length),
          total: String(result.windows.length),
        })}
      </p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {(["eligible", ...reasons] as const).map((k) => (
          <div
            key={k}
            className={`rounded-lg p-2 text-xs font-semibold ${k === "eligible" ? "bg-emerald-100 text-emerald-900" : "bg-slate-100 text-slate-700"}`}
          >
            {t(k === "eligible" ? "maint.eligible" : reasonKey(k))}
            <span className="block text-lg">
              {k === "eligible" ? result.ranked.length : result.counts[k]}
            </span>
          </div>
        ))}
      </div>
      {result.alternatives.length ? (
        <div className={card}>
          <h4 className="font-bold">{t("maint.shortlist")}</h4>
          <div className="overflow-auto">
            <table className={table} aria-label={t("maint.shortlist")}>
              <thead>
                <tr>
                  <th>{t("maint.date")}</th>
                  <th>{t("maint.score")}</th>
                  <th>{t("maint.requests")}</th>
                  <th>{t("maint.samples")}</th>
                </tr>
              </thead>
              <tbody>
                {result.alternatives.map((w) => (
                  <tr
                    key={w.start}
                    className={selected === w ? "bg-violet-50" : ""}
                  >
                    <th scope="row">
                      <button
                        type="button"
                        className="whitespace-nowrap rounded p-1 text-left font-mono text-violet-800 underline underline-offset-2"
                        aria-pressed={selected === w}
                        onClick={() => choose(w.start)}
                      >
                        {utc(w.start)}
                      </button>
                    </th>
                    <td className="font-bold">{fmt(w.score)}</td>
                    <td>{fmt(w.evidence?.requests)}</td>
                    <td>{w.evidence?.samples.length}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
          {t("maint.none")}
        </p>
      )}
      <Calendar result={result} choose={choose} selected={selected} />
      <Details {...props} />
    </section>
  );
}
