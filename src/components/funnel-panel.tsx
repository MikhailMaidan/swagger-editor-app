"use client";

import { memo, useMemo, useRef, useState } from "react";
import {
  funnelLimits,
  funnelReport,
  funnelStatuses,
  matchFunnel,
  type FunnelProject,
  type FunnelStep,
} from "@/lib/funnel-engine";
import {
  addEditorOperations,
  createFunnel,
  funnelCsv,
  funnelDemo,
  FunnelError,
  importFunnelHar,
  maxFunnelBytes,
  maxFunnelProjectBytes,
  parseFunnelEvents,
  readFunnelProject,
  writeFunnelProject,
} from "@/lib/funnel-files";
import { downloadTextFile } from "@/lib/schema-download";
import type { TranslationKey } from "@/lib/translations";
import { useI18n } from "./i18n-provider";
import { FunnelResults } from "./funnel-results";

const button =
  "rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold hover:border-violet-500 disabled:opacity-40";
const primary =
  "rounded-lg bg-violet-700 px-3 py-2 text-xs font-bold text-white hover:bg-violet-800 disabled:opacity-40";
const field =
  "block mt-1 min-w-0 w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs";
const label = "min-w-0 text-xs font-semibold";

function FunnelEditor({
  project,
  change,
}: {
  project: FunnelProject;
  change: (p: FunnelProject) => void;
}) {
  const { t } = useI18n();
  const { steps } = project;
  const operations = useMemo(
    () =>
      [
        ...new Set([
          ...project.catalog,
          ...project.events.map((e) => e.operation),
        ]),
      ].sort(),
    [project.events, project.catalog],
  );
  function update(index: number, step: FunnelStep) {
    change({
      ...project,
      steps: steps.map((old, i) => (i === index ? step : old)),
    });
  }
  function move(index: number, offset: number) {
    const next = [...steps];
    next.splice(index + offset, 0, ...next.splice(index, 1));
    change({ ...project, steps: next });
  }
  return (
    <section className="space-y-3" aria-label={t("funnel.define")}>
      <h3 className="font-extrabold">{t("funnel.define")}</h3>
      <div className="grid gap-2 sm:grid-cols-3">
        <label className={label}>
          {t("funnel.mode")}
          <select
            className={field}
            value={project.mode}
            onChange={(e) =>
              change({
                ...project,
                mode: e.target.value as FunnelProject["mode"],
              })
            }
          >
            <option value="ordered">{t("funnel.ordered")}</option>
            <option value="adjacent">{t("funnel.adjacent")}</option>
          </select>
        </label>
        {(["windowMs", "idleMs"] as const).map((k) => (
          <label className={label} key={k}>
            {t(`funnel.${k}`)}
            <input
              className={field}
              type="number"
              min={0}
              max={funnelLimits.ms}
              value={project[k]}
              onChange={(e) => {
                const value = Number(e.target.value);
                if (
                  Number.isInteger(value) &&
                  value >= 0 &&
                  value <= funnelLimits.ms
                )
                  change({ ...project, [k]: value });
              }}
            />
          </label>
        ))}
      </div>
      <p className="text-xs text-slate-600">{t("funnel.settings")}</p>
      <ol className="space-y-2">
        {steps.map((step, i) => {
          const params = { n: String(i + 1) };
          return (
            <li
              key={i}
              className="flex flex-wrap items-center gap-2 rounded-xl bg-slate-50 p-2"
            >
              <span className="grid size-6 place-items-center rounded-full bg-violet-100 text-xs font-bold text-violet-800">
                {i + 1}
              </span>
              <select
                className={field + " mt-0 flex-1 basis-40 font-mono"}
                aria-label={t("funnel.operation", params)}
                value={step.operation}
                onChange={(e) =>
                  update(i, { ...step, operation: e.target.value })
                }
              >
                {operations.map((op) => (
                  <option key={op} value={op}>
                    {op}
                  </option>
                ))}
              </select>
              <select
                className={field + " mt-0 w-auto"}
                aria-label={t("funnel.status", params)}
                value={step.status}
                onChange={(e) =>
                  update(i, {
                    ...step,
                    status: e.target.value as FunnelStep["status"],
                  })
                }
              >
                {funnelStatuses.map((status) => (
                  <option key={status} value={status}>
                    {t(`funnel.${status}`)}
                  </option>
                ))}
              </select>
              <div className="flex gap-1">
                <button
                  type="button"
                  className={button}
                  disabled={!i}
                  aria-label={t("funnel.up", params)}
                  onClick={() => move(i, -1)}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className={button}
                  disabled={i === steps.length - 1}
                  aria-label={t("funnel.down", params)}
                  onClick={() => move(i, 1)}
                >
                  ↓
                </button>
                <button
                  type="button"
                  className={button}
                  disabled={steps.length === 1}
                  aria-label={t("funnel.remove", params)}
                  onClick={() =>
                    change({
                      ...project,
                      steps: steps.filter((_, j) => i !== j),
                    })
                  }
                >
                  ×
                </button>
              </div>
            </li>
          );
        })}
      </ol>
      <button
        type="button"
        className={button}
        disabled={steps.length >= funnelLimits.steps}
        onClick={() =>
          change({
            ...project,
            steps: [
              ...steps,
              {
                operation:
                  operations.find(
                    (op) => !steps.some((s) => s.operation === op),
                  ) ?? operations[0],
                status: "2xx",
              },
            ],
          })
        }
      >
        {t("funnel.add")}
      </button>
    </section>
  );
}

type Source = "events" | "har" | "project";
type NoticeMessage = { key: TranslationKey; params?: Record<string, string> };
type Notice = NoticeMessage & { error: boolean; detail?: NoticeMessage };
export const FunnelPanel = memo(function FunnelPanel({
  getSchemaText,
}: {
  getSchemaText: () => string;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [source, setSource] = useState<Source>("events");
  const [cohort, setCohort] = useState("A");
  const [prefix, setPrefix] = useState("");
  const [draft, setDraft] = useState("");
  const [append, setAppend] = useState(false);
  const [project, setProject] = useState<FunnelProject | null>(null);
  const [history, setHistory] = useState<FunnelProject[]>([]);
  const [future, setFuture] = useState<FunnelProject[]>([]);
  const [serial, setSerial] = useState(0);
  const [notice, setNotice] = useState<Notice | null>(null);
  const token = useRef(0);
  const [loading, setLoading] = useState(false);
  const [segment, setSegment] = useState("");
  const analysis = useMemo(() => {
    if (!project) return null;
    const sessions = matchFunnel(project);
    return { sessions, report: funnelReport(sessions, project) };
  }, [project]);
  function reset() {
    token.current++;
    setLoading(false);
    setNotice(null);
  }
  function show(next: FunnelProject) {
    reset();
    setProject(next);
    setSerial((s) => s + 1);
    if (!next.events.some((e) => e.cohort === segment)) setSegment("");
  }
  function change(next: FunnelProject) {
    if (project) setHistory([...history.slice(-9), project]);
    setFuture([]);
    show(next);
  }
  function fail(e: unknown) {
    const issue = e instanceof FunnelError ? e : new FunnelError("file");
    setNotice({
      error: true,
      key: `funnel.error.${issue.code}`,
      detail: issue.row
        ? { key: "funnel.row", params: { row: String(issue.row) } }
        : undefined,
    });
  }
  function load(text: string, origin: "file" | "paste") {
    reset();
    try {
      const previous = append && project ? project : undefined;
      if (source === "project") {
        change(readFunnelProject(text));
        setSegment("");
        setNotice({ error: false, key: "funnel.restored" });
      } else {
        const har =
          source === "har"
            ? importFunnelHar(
                text,
                getSchemaText(),
                cohort,
                prefix,
                previous?.events,
              )
            : null;
        const events = har?.events ?? parseFunnelEvents(text, cohort);
        change(createFunnel(events, previous));
        setSegment("");
        setNotice({
          error: false,
          key: "funnel.loaded",
          params: { n: String(events.length) },
          detail: har
            ? {
                key: "funnel.skipped",
                params: {
                  invalid: String(har.invalid),
                  unmatched: String(har.unmatched),
                  ambiguous: String(har.ambiguous),
                },
              }
            : undefined,
        });
      }
      if (origin === "paste") setDraft("");
    } catch (e) {
      fail(e);
    }
  }
  async function read(file: File) {
    reset();
    const id = token.current;
    try {
      if (
        file.size >
        (source === "project" ? maxFunnelProjectBytes : maxFunnelBytes)
      )
        throw new FunnelError("limit");
      setLoading(true);
      const text = await file.text();
      if (id === token.current) load(text, "file");
    } catch (e) {
      if (id === token.current) {
        setLoading(false);
        fail(e);
      }
    }
  }
  function save(kind: "project" | "csv" | "report") {
    if (!project || !analysis) return;
    reset();
    try {
      const data =
        kind === "project"
          ? writeFunnelProject(project)
          : kind === "report"
            ? JSON.stringify(analysis.report, null, 2)
            : funnelCsv(analysis.report);
      if (
        !downloadTextFile(
          data,
          "rsswag-funnel-" + kind + (kind === "csv" ? ".csv" : ".json"),
          kind === "csv" ? "text/csv;charset=utf-8" : "application/json",
        )
      )
        throw new FunnelError("download");
      setNotice({ error: false, key: "funnel.saved" });
    } catch (e) {
      fail(e);
    }
  }
  return (
    <details
      className="min-w-0 rounded-2xl border border-[color:var(--color-brand-border)] bg-white"
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary className="cursor-pointer px-5 py-4 text-sm font-extrabold text-[color:var(--color-brand-navy)]">
        {t("funnel.title")}
      </summary>
      {open && (
        <div className="min-w-0 space-y-4 border-t border-slate-200 p-4 text-sm text-[color:var(--color-brand-navy)]">
          <p>{t("funnel.intro")}</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={primary}
              onClick={() => {
                change(funnelDemo());
                setSegment("");
              }}
            >
              {t("funnel.demo")}
            </button>
            <button
              type="button"
              className={button}
              disabled={!history.length}
              onClick={() => {
                if (project && history.length) {
                  setFuture([project, ...future]);
                  setHistory(history.slice(0, -1));
                  show(history[history.length - 1]);
                }
              }}
            >
              {t("funnel.undo")}
            </button>
            <button
              type="button"
              className={button}
              disabled={!future.length}
              onClick={() => {
                if (project && future.length) {
                  setHistory([...history, project]);
                  setFuture(future.slice(1));
                  show(future[0]);
                }
              }}
            >
              {t("funnel.redo")}
            </button>
          </div>
          <details className="rounded-xl border border-slate-200 p-3">
            <summary className="cursor-pointer font-bold">
              {t("funnel.import")}
            </summary>
            <div className="mt-3 space-y-3">
              <div className="grid gap-2 sm:grid-cols-3">
                <label className={label}>
                  {t("funnel.source")}
                  <select
                    className={field}
                    value={source}
                    onChange={(e) => {
                      reset();
                      setSource(e.target.value as Source);
                    }}
                  >
                    {(["events", "har", "project"] as const).map((key) => (
                      <option key={key} value={key}>
                        {t(`funnel.${key}`)}
                      </option>
                    ))}
                  </select>
                </label>
                {source !== "project" && (
                  <label className={label}>
                    {t("funnel.defaultCohort")}
                    <input
                      className={field}
                      maxLength={64}
                      value={cohort}
                      onChange={(e) => {
                        reset();
                        setCohort(e.target.value);
                      }}
                    />
                  </label>
                )}
                {source === "har" && (
                  <label className={label}>
                    {t("funnel.prefix")}
                    <input
                      className={field}
                      placeholder="/api/v1"
                      value={prefix}
                      onChange={(e) => {
                        reset();
                        setPrefix(e.target.value);
                      }}
                    />
                  </label>
                )}
              </div>
              {source === "events" && (
                <>
                  <p className="text-xs">{t("funnel.format")}</p>
                  <pre className="overflow-auto rounded-lg bg-slate-100 p-2 text-xs">
                    {
                      '{"session":"s1","atMs":0,"operation":"GET /cart","status":200}\n{"session":"s1","atMs":750,"operation":"POST /orders","status":201}'
                    }
                  </pre>
                </>
              )}
              {source === "har" && (
                <p className="text-xs">{t("funnel.harHelp")}</p>
              )}
              <p className="text-xs text-slate-600">{t("funnel.limits")}</p>
              {source !== "project" && project && (
                <label className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={append}
                    onChange={(e) => {
                      reset();
                      setAppend(e.target.checked);
                    }}
                  />
                  {t("funnel.append")}
                </label>
              )}
              <label className="block text-xs font-semibold">
                {t("funnel.paste")}
                <textarea
                  className={field + " font-mono"}
                  rows={4}
                  value={draft}
                  spellCheck={false}
                  onChange={(e) => {
                    reset();
                    setDraft(e.target.value);
                  }}
                />
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  className={primary}
                  type="button"
                  disabled={!draft.trim() || loading}
                  onClick={() => load(draft, "paste")}
                >
                  {t("funnel.load")}
                </button>
                <label className="min-w-0 text-xs">
                  {t("funnel.file")}
                  <input
                    type="file"
                    className="block max-w-full"
                    accept=".har,.json,.ndjson,.jsonl"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = "";
                      if (file) void read(file);
                    }}
                  />
                </label>
              </div>
            </div>
          </details>
          {loading && <p role="status">{t("funnel.loading")}</p>}
          {notice && (
            <p
              role={notice.error ? "alert" : "status"}
              className={notice.error ? "text-red-700" : "text-emerald-800"}
            >
              {t(notice.key, notice.params)}
              {notice.detail &&
                " " + t(notice.detail.key, notice.detail.params)}
            </p>
          )}
          {project && analysis && (
            <>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className={button}
                  onClick={() => {
                    reset();
                    try {
                      const next = addEditorOperations(
                        project,
                        getSchemaText(),
                      );
                      change(next);
                      setNotice({
                        error: false,
                        key: "funnel.catalog",
                        params: { n: String(next.catalog.length) },
                      });
                    } catch (e) {
                      fail(e);
                    }
                  }}
                >
                  {t("funnel.read")}
                </button>
                {(["project", "report", "csv"] as const).map((kind) => (
                  <button
                    type="button"
                    key={kind}
                    className={button}
                    onClick={() => save(kind)}
                  >
                    {t(`funnel.save.${kind}`)}
                  </button>
                ))}
              </div>
              <p className="text-xs text-slate-600">{t("funnel.privacy")}</p>
              <FunnelEditor project={project} change={change} />
              <FunnelResults
                key={serial}
                segment={segment}
                choose={setSegment}
                {...analysis}
                steps={project.steps}
                onSelectPath={(operations) =>
                  change({
                    ...project,
                    steps: operations.map((operation) => ({
                      operation,
                      status: "any",
                    })),
                  })
                }
              />
            </>
          )}
        </div>
      )}
    </details>
  );
});
