"use client";
import { useMemo, useRef, useState } from "react";
import {
  discoverPaths,
  funnelLimits,
  type funnelReport,
  type FunnelStep,
  type FunnelSession,
  type Outcome,
} from "@/lib/funnel-engine";
import { isCancelRequestShortcut } from "@/lib/keyboard-shortcut";
import { useI18n } from "./i18n-provider";

const button =
  "rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-bold hover:bg-violet-50 aria-pressed:border-violet-700 aria-pressed:bg-violet-100 aria-pressed:text-violet-900 disabled:opacity-40";
const field =
  "mt-1 block w-full rounded-lg border border-slate-300 bg-white p-2 text-xs";
const cell = "border-b border-slate-200 px-2 py-2 text-right tabular-nums";
const percent = (v: number | null) => (v === null ? "—" : v + "%");
function Pagination({
  page,
  size,
  setPage,
  limit = 10,
}: {
  page: number;
  size: number;
  setPage: (p: number) => void;
  limit?: number;
}) {
  const { t } = useI18n();
  if (size <= limit) return null;
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      <button
        type="button"
        className={button}
        disabled={!page}
        onClick={() => setPage(page - 1)}
      >
        {t("funnel.prev")}
      </button>
      <span>
        {page * limit + 1}–{Math.min(size, (page + 1) * limit)} / {size}
      </span>
      <button
        type="button"
        className={button}
        disabled={(page + 1) * limit >= size}
        onClick={() => setPage(page + 1)}
      >
        {t("funnel.next")}
      </button>
    </div>
  );
}

type SelectionLabel =
  | string
  | { key: "funnel.path"; n: number }
  | { key: "funnel.reached" | "funnel.lost"; n: number; name: string };
type Selection = { label: SelectionLabel; test: (s: FunnelSession) => boolean };
type Report = ReturnType<typeof funnelReport>;
export function FunnelResults({
  report,
  sessions,
  segment,
  choose,
  steps,
  onSelectPath,
}: {
  report: Report;
  sessions: FunnelSession[];
  segment: string;
  choose: (s: string) => void;
  steps: FunnelStep[];
  onSelectPath: (ops: string[]) => void;
}) {
  const { t } = useI18n();
  const [selection, setSelection] = useState<Selection | null>(null);
  const sessionButton = useRef<HTMLButtonElement>(null);
  const [view, setView] = useState<"paths" | "edges" | "sessions">("sessions");
  const [page, setPage] = useState(0);
  const subset = useMemo(
    () => (segment ? sessions.filter((s) => s.cohort === segment) : sessions),
    [sessions, segment],
  );
  const discovery = useMemo(() => discoverPaths(subset), [subset]);
  const summary =
    report.cohorts.find((c) => c.cohort === segment) ?? report.overall;
  const ms = (v: number | null) =>
    v === null ? "—" : v + " " + t("funnel.ms");
  function inspect(label: SelectionLabel, test: Selection["test"]) {
    setSelection({ label, test });
    setView("sessions");
    setPage(0);
    sessionButton.current?.focus();
  }
  const headings = [
    t("funnel.sessions"),
    t("funnel.entrants"),
    t("funnel.completed"),
    t("funnel.conversion"),
    "P50",
    "P95",
  ];
  return (
    <>
      <section aria-label={t("funnel.compare")} className="space-y-2">
        <h3 className="font-extrabold">{t("funnel.compare")}</h3>
        <p className="text-xs text-slate-600">{t("funnel.metrics")}</p>
        <div className="max-h-72 overflow-auto">
          <table aria-label={t("funnel.compare")} className="w-full text-xs">
            <thead className="sticky top-0 bg-slate-50">
              <tr>
                <th className="px-2 text-left">{t("funnel.cohort")}</th>
                {headings.map((name) => (
                  <th key={name} className={cell}>
                    {name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[{ cohort: "", ...report.overall }, ...report.cohorts].map(
                (c) => (
                  <tr
                    key={c.cohort}
                    className={segment === c.cohort ? "bg-violet-50" : ""}
                  >
                    <th className="p-1 text-left">
                      <button
                        className={button + " max-w-48 break-all"}
                        type="button"
                        aria-pressed={segment === c.cohort}
                        onClick={() => {
                          choose(c.cohort);
                          setSelection(null);
                          setPage(0);
                        }}
                      >
                        {c.cohort || t("funnel.all")}
                      </button>
                    </th>
                    <td className={cell}>{c.sessions}</td>
                    <td className={cell}>{c.entrants}</td>
                    <td className={cell}>{c.completed}</td>
                    <td className={cell + " font-bold text-violet-800"}>
                      {percent(c.conversionPercent)}
                    </td>
                    <td className={cell}>{ms(c.p50Ms)}</td>
                    <td className={cell}>{ms(c.p95Ms)}</td>
                  </tr>
                ),
              )}
            </tbody>
          </table>
        </div>
      </section>
      <section
        className="space-y-3 rounded-xl bg-slate-950 p-4 text-white"
        aria-label={t("funnel.stages")}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold">{t("funnel.stages")}</h3>
          <span className="break-all text-xs text-teal-200">
            {segment || t("funnel.all")}
          </span>
        </div>
        <p className="text-xs text-slate-300">{t("funnel.drill")}</p>
        {summary.stages.map((stage, i) => {
          const name = i + 1 + ". " + stage.operation;
          const lost = t("funnel.lost", { n: String(stage.lost) });
          const reached = t("funnel.reached", { n: String(stage.reached) });
          return (
            <div key={i} className="space-y-1 border-t border-slate-700 pt-3">
              <div className="flex flex-wrap justify-between gap-2 text-xs">
                <span className="break-all font-mono font-bold">
                  {name} · {t(`funnel.${stage.status}`)}
                </span>
                <span className="text-slate-300">
                  P50 {ms(stage.p50Ms)} · P95 {ms(stage.p95Ms)}
                </span>
              </div>
              <div className="h-3 overflow-hidden rounded bg-slate-700">
                <div
                  className="h-full rounded bg-teal-300"
                  style={{
                    width: (100 * stage.reached) / summary.sessions + "%",
                  }}
                />
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs tabular-nums">
                <button
                  type="button"
                  className="py-1 font-bold text-teal-200 underline underline-offset-2"
                  aria-label={name + " · " + reached}
                  onClick={() =>
                    inspect(
                      { key: "funnel.reached", name, n: stage.reached },
                      (s) => s.matched.length > i,
                    )
                  }
                >
                  {reached}
                </button>
                <span>{percent(stage.passPercent)}</span>
                <button
                  type="button"
                  disabled={!stage.lost}
                  className="py-1 text-amber-200 underline underline-offset-2 disabled:text-slate-400 disabled:no-underline"
                  aria-label={name + " · " + lost}
                  onClick={() =>
                    inspect(
                      { key: "funnel.lost", name, n: stage.lost },
                      (s) => s.matched.length === i,
                    )
                  }
                >
                  {lost}
                </button>
                {Object.entries(stage.losses).map(
                  ([reason, count]) =>
                    count > 0 && (
                      <span className="text-slate-300" key={reason}>
                        {t(
                          reason === "status"
                            ? "funnel.statusLoss"
                            : `funnel.${reason as Exclude<Outcome, "complete" | "status">}`,
                        )}{" "}
                        · {count}
                      </span>
                    ),
                )}
              </div>
            </div>
          );
        })}
      </section>
      <div className="space-y-3">
        <div className="flex flex-wrap gap-2">
          {(["sessions", "paths", "edges"] as const).map((key) => (
            <button
              key={key}
              ref={key === "sessions" ? sessionButton : undefined}
              type="button"
              className={button}
              aria-pressed={view === key}
              onClick={() => {
                setPage(0);
                setView(key);
              }}
            >
              {t(`funnel.${key}`)} (
              {key === "sessions" ? subset.length : discovery[key].length})
            </button>
          ))}
        </div>
        {view === "paths" && (
          <>
            <p className="text-xs text-slate-600">{t("funnel.pathsHelp")}</p>
            {discovery.paths
              .slice(page * 10, page * 10 + 10)
              .map(({ operations, sessions: count, completed }, i) => {
                const index = page * 10 + i + 1;
                const name = t("funnel.path", { n: String(index) });
                return (
                  <div
                    key={index}
                    className="space-y-2 rounded-xl border border-slate-200 p-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        className={button}
                        onClick={() =>
                          inspect(
                            { key: "funnel.path", n: index },
                            (s) =>
                              s.events.length === operations.length &&
                              s.events.every(
                                (e, j) => operations[j] === e.operation,
                              ),
                          )
                        }
                      >
                        {name} · {count}
                      </button>
                      <span>
                        {t("funnel.completed")} {completed} / {count}
                      </span>
                      <button
                        type="button"
                        className={button}
                        disabled={operations.length > funnelLimits.steps}
                        onClick={() => onSelectPath(operations)}
                      >
                        {t("funnel.use")}
                      </button>
                    </div>
                    <p className="break-all font-mono">
                      {operations.slice(0, 12).join(" → ")}
                      {operations.length > 12
                        ? " … (+" + (operations.length - 12) + ")"
                        : ""}
                    </p>
                  </div>
                );
              })}
            <Pagination
              page={page}
              size={discovery.paths.length}
              setPage={setPage}
            />
          </>
        )}
        {view === "edges" && (
          <>
            <p className="text-xs text-slate-600">{t("funnel.edgesHelp")}</p>
            <div className="overflow-auto">
              <table className="w-full text-xs" aria-label={t("funnel.edges")}>
                <thead>
                  <tr>
                    <th className="text-left">{t("funnel.edges")}</th>
                    <th className={cell}>{t("funnel.calls")}</th>
                    <th className={cell}>{t("funnel.sessions")}</th>
                    <th className={cell}>{t("funnel.failure")}</th>
                    <th className={cell}>P50</th>
                    <th className={cell}>P95</th>
                  </tr>
                </thead>
                <tbody>
                  {discovery.edges
                    .slice(page * 10, page * 10 + 10)
                    .map((edge, i) => {
                      const name = edge.from + " → " + edge.to;
                      return (
                        <tr key={i}>
                          <th className="py-1 text-left">
                            <button
                              type="button"
                              className={
                                button +
                                " min-w-32 break-all text-left font-mono"
                              }
                              onClick={() =>
                                inspect(name, (s) =>
                                  s.events.some(
                                    (e, j) =>
                                      j > 0 &&
                                      e.operation === edge.to &&
                                      s.events[j - 1].operation === edge.from,
                                  ),
                                )
                              }
                            >
                              {name}
                            </button>
                          </th>
                          <td className={cell}>{edge.count}</td>
                          <td className={cell}>{edge.sessions}</td>
                          <td className={cell}>{edge.failures}</td>
                          <td className={cell}>{ms(edge.p50Ms)}</td>
                          <td className={cell}>{ms(edge.p95Ms)}</td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
            <Pagination
              page={page}
              size={discovery.edges.length}
              setPage={setPage}
            />
          </>
        )}
        <SessionList
          key={segment}
          visible={view === "sessions"}
          sessions={subset}
          selection={selection}
          page={page}
          setPage={setPage}
          reset={() => {
            setSelection(null);
            setPage(0);
          }}
          steps={steps}
        />
      </div>
    </>
  );
}

function SessionList({
  visible,
  sessions,
  selection,
  page,
  setPage,
  reset,
  steps,
}: {
  visible: boolean;
  sessions: FunnelSession[];
  selection: Selection | null;
  page: number;
  setPage: (page: number) => void;
  reset: () => void;
  steps: FunnelStep[];
}) {
  const { t } = useI18n();
  const [search, setSearch] = useState("");
  const [outcome, setOutcome] = useState("");
  function updateSearch(value: string) {
    setSearch(value);
    setPage(0);
  }
  function selectionText(label: SelectionLabel) {
    if (typeof label === "string") return label;
    const text = t(label.key, { n: String(label.n) });
    return label.key === "funnel.path" ? text : label.name + " · " + text;
  }
  const rows = useMemo(() => {
    const q = search.toLowerCase().trim();
    return sessions.filter(
      (s) =>
        (!outcome || s.outcome === outcome) &&
        (!selection || selection.test(s)) &&
        (!q ||
          s.session.toLowerCase().includes(q) ||
          s.events.some(
            (e) =>
              e.operation.toLowerCase().includes(q) || String(e.status) === q,
          )),
    );
  }, [sessions, selection, search, outcome]);
  // Keep the cohort's filters mounted while other result views are open.
  if (!visible) return null;
  return (
    <>
      {selection && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-violet-50 p-2 text-xs">
          <span className="break-all">{selectionText(selection.label)}</span>
          <button type="button" className={button} onClick={reset}>
            {t("funnel.clear")}
          </button>
        </div>
      )}
      <div className="grid gap-2 text-xs font-semibold sm:grid-cols-2">
        <label>
          {t("funnel.search")}
          <input
            type="search"
            aria-keyshortcuts="Escape"
            title={t("common.clearSearchShortcut")}
            className={field}
            value={search}
            onChange={(e) => updateSearch(e.target.value)}
            onKeyDown={(event) => {
              if (!search || !isCancelRequestShortcut(event)) return;
              event.preventDefault();
              event.stopPropagation();
              updateSearch("");
            }}
          />
        </label>
        <label>
          {t("funnel.outcome")}
          <select
            value={outcome}
            className={field}
            onChange={(e) => {
              setOutcome(e.target.value);
              setPage(0);
            }}
          >
            <option value="">{t("funnel.allOutcomes")}</option>
            {(
              [
                "complete",
                "missing",
                "status",
                "expired",
                "interrupted",
              ] as const
            ).map((k) => (
              <option key={k} value={k}>
                {t(k === "status" ? "funnel.statusLoss" : `funnel.${k}`)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p aria-live="polite" className="text-xs">
        {t("funnel.sessions")} · {rows.length} / {sessions.length}
      </p>
      {rows.slice(page * 10, page * 10 + 10).map((s) => (
        <details
          key={JSON.stringify([s.session, s.cohort, s.part])}
          className="rounded-lg border border-slate-200 p-2 text-xs"
        >
          <summary className="cursor-pointer break-all">
            <b>
              {s.cohort} / {s.session} · #{s.part}
            </b>{" "}
            · {s.matched.length}/{steps.length} ·{" "}
            {t(
              s.outcome === "status"
                ? "funnel.statusLoss"
                : `funnel.${s.outcome}`,
            )}
          </summary>
          <Timeline session={s} />
        </details>
      ))}
      <Pagination page={page} size={rows.length} setPage={setPage} />
    </>
  );
}

function Timeline({ session }: { session: FunnelSession }) {
  const { t } = useI18n();
  const [page, setPage] = useState(0);
  const { events, matched } = session;
  return (
    <div className="mt-2 space-y-2">
      <ol>
        {events.slice(page * 40, page * 40 + 40).map((event, i) => {
          const index = page * 40 + i;
          const step = matched.indexOf(index);
          return (
            <li
              key={index}
              className={
                "flex flex-wrap items-center gap-2 rounded p-2 " +
                (step < 0
                  ? "text-slate-600"
                  : "bg-teal-50 font-bold text-teal-900")
              }
            >
              <span className="tabular-nums">
                +{event.atMs - events[0].atMs} {t("funnel.ms")}
              </span>
              <code className="break-all">{event.operation}</code>
              <span
                className={
                  event.status === 0 || event.status >= 400
                    ? "font-bold text-red-700"
                    : ""
                }
              >
                {event.status}
              </span>
              {step >= 0 && (
                <span className="ml-auto">
                  {t("funnel.step", { n: String(step + 1) })}
                </span>
              )}
            </li>
          );
        })}
      </ol>
      <Pagination
        page={page}
        size={events.length}
        setPage={setPage}
        limit={40}
      />
    </div>
  );
}
