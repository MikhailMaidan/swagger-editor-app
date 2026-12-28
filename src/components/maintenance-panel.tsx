"use client";

import { memo, useMemo, useRef, useState } from "react";
import {
  MaintenanceError,
  maintenanceDemo,
  planMaintenance,
  type MaintenancePlan,
} from "@/lib/maintenance-engine";
import {
  importMaintenance,
  maintenanceLimits,
  maintenanceCalendar,
  maintenanceCsv,
  maintenanceReport,
  type MaintenanceSource,
} from "@/lib/maintenance-files";
import { downloadTextFile } from "@/lib/schema-download";
import type { TranslationKey } from "@/lib/translations";
import { useI18n } from "./i18n-provider";
import {
  button,
  primary,
  card,
  heading,
  hint,
  label,
  field,
  MaintenanceControls,
} from "./maintenance-controls";
import { MaintenanceResults } from "./maintenance-results";

type Project = MaintenancePlan | null;
type Notice = { key: TranslationKey; error?: boolean; row?: string };
function message(error: unknown): Notice {
  const issue =
    error instanceof MaintenanceError ? error : new MaintenanceError("file");
  return {
    key: `maint.error.${issue.code}`,
    error: true,
    row: String(issue.row),
  };
}
const formats = ["hours", "log", "har", "project"] as const;
const example =
  '{"at":"2026-01-05T08:00:00Z","counts":{"GET /orders":56,"POST /orders":7}}';
const files = {
  save: ["maintenance-plan.json", "application/json"],
  report: ["maintenance-report.json", "application/json"],
  csv: ["maintenance-windows.csv", "text/csv;charset=utf-8"],
  calendar: ["maintenance.ics", "text/calendar;charset=utf-8"],
} as const;

export const MaintenancePanel = memo(function MaintenancePanel({
  getSchemaText,
}: {
  getSchemaText: () => string;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [plan, setPlan] = useState<Project>(null);
  const [past, setPast] = useState<Project[]>([]);
  const [future, setFuture] = useState<Project[]>([]);
  const [selectedAt, select] = useState<number | null>(null);
  const [pinnedAt, pin] = useState<number | null>(null);
  const [source, setSource] = useState<MaintenanceSource>("hours");
  const [prefix, setPrefix] = useState("");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const token = useRef(0);
  const capture = source === "har" || source === "log";
  const analysis = useMemo(() => {
    if (!plan) return null;
    try {
      return { result: planMaintenance(plan) };
    } catch (error) {
      return { error: message(error) };
    }
  }, [plan]);
  const result = analysis?.result;
  const selected =
    result?.windows.find((w) => w.start === selectedAt) ??
    result?.ranked[0] ??
    result?.windows.find((w) => w.evidence) ??
    result?.windows[0];
  const pinned = result?.windows.find((w) => w.start === pinnedAt);
  function cancel() {
    token.current++;
    setBusy(false);
    setNotice(null);
  }
  function show(next: Project) {
    cancel();
    if (
      next?.history.hours !== plan?.history.hours ||
      next?.start !== plan?.start ||
      next?.days !== plan?.days
    ) {
      select(null);
      pin(null);
    }
    setPlan(next);
  }
  function change(next: Project) {
    setPast([...past.slice(-7), plan]);
    setFuture([]);
    show(next);
  }
  function history(back: boolean) {
    const next = back ? past.at(-1) : future[0];
    if (next === undefined) return;
    setPast(back ? past.slice(0, -1) : [...past, plan]);
    setFuture(back ? [plan, ...future] : future.slice(1));
    show(next);
  }
  function load(input: string, pasted: boolean) {
    cancel();
    try {
      const next = importMaintenance(
        input,
        source,
        capture ? getSchemaText() : "",
        prefix,
      );
      change(next);
      if (pasted) setText("");
      setNotice({ key: "maint.loaded" });
    } catch (error) {
      setNotice(message(error));
    }
  }
  async function read(file: File) {
    cancel();
    const id = token.current;
    try {
      if (file.size > maintenanceLimits[source])
        throw new MaintenanceError("limit");
      setBusy(true);
      const data = await file.text();
      if (id === token.current) load(data, false);
    } catch (error) {
      if (id === token.current) {
        cancel();
        setNotice(message(error));
      }
    }
  }
  function save(kind: keyof typeof files) {
    if (!plan || !result || !selected) return;
    cancel();
    try {
      const data =
        kind === "save"
          ? JSON.stringify(plan)
          : kind === "report"
            ? maintenanceReport(plan, result, selected, pinned)
            : kind === "csv"
              ? maintenanceCsv(result)
              : maintenanceCalendar(selected);
      const [name, mime] = files[kind];
      if (!downloadTextFile(data, name, mime))
        throw new MaintenanceError("download");
      setNotice({ key: "maint.downloaded" });
    } catch (error) {
      setNotice(message(error));
    }
  }
  return (
    <details
      className="min-w-0 rounded-2xl border border-[color:var(--color-brand-border)] bg-white"
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary className="cursor-pointer px-5 py-4 text-sm font-extrabold text-[color:var(--color-brand-navy)]">
        {t("maint.title")}
      </summary>
      {open && (
        <div className="min-w-0 space-y-4 border-t border-slate-200 p-4 text-sm text-[color:var(--color-brand-navy)]">
          <p>{t("maint.intro")}</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={primary}
              onClick={() => change(maintenanceDemo())}
            >
              {t("maint.demo")}
            </button>
            <button
              type="button"
              className={button}
              disabled={!past.length}
              onClick={() => history(true)}
            >
              {t("maint.undo")}
            </button>
            <button
              type="button"
              className={button}
              disabled={!future.length}
              onClick={() => history(false)}
            >
              {t("maint.redo")}
            </button>
            <button
              type="button"
              className={button}
              disabled={!plan && !text && !busy}
              onClick={() => {
                change(null);
                setText("");
                setPrefix("");
                setSource("hours");
              }}
            >
              {t("maint.clear")}
            </button>
          </div>
          <details className={card} open={!plan}>
            <summary className={heading}>{t("maint.import")}</summary>
            <div className="grid gap-2 sm:grid-cols-2">
              <label className={label}>
                {t("maint.source")}
                <select
                  className={field}
                  value={source}
                  onChange={(e) => {
                    cancel();
                    setSource(e.target.value as MaintenanceSource);
                  }}
                >
                  {formats.map((f) => (
                    <option key={f} value={f}>
                      {t(`maint.${f}`)}
                    </option>
                  ))}
                </select>
              </label>
              {capture && (
                <label className={label}>
                  {t("maint.prefix")}
                  <input
                    className={field}
                    placeholder="/api"
                    value={prefix}
                    onChange={(e) => {
                      cancel();
                      setPrefix(e.target.value);
                    }}
                  />
                </label>
              )}
            </div>
            <p className={hint}>
              {source === "log" && t("maint.logHelp") + " "}
              {t(
                capture
                  ? "maint.captureHelp"
                  : source === "project"
                    ? "maint.restoreHelp"
                    : "maint.hoursHelp",
              )}{" "}
              {t("maint.replace")}
            </p>
            {source === "hours" && (
              <code className="block break-all rounded-lg bg-slate-50 p-2 text-xs">
                {example}
              </code>
            )}
            <label className={label + " block"}>
              {t("maint.paste")}
              <textarea
                className={field + " font-mono text-xs"}
                value={text}
                onChange={(e) => {
                  cancel();
                  setText(e.target.value);
                }}
                rows={4}
                spellCheck={false}
              />
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                className={primary}
                disabled={!text.trim()}
                onClick={() => load(text, true)}
              >
                {t("maint.load")}
              </button>
              <label className={label}>
                {t("maint.file")}
                <input
                  type="file"
                  className="mt-1 block w-full text-xs file:mr-2 file:rounded file:bg-slate-100 file:p-2"
                  accept=".json,.har,.log,.ndjson,.jsonl,.txt"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    if (f) void read(f);
                  }}
                />
              </label>
              {busy && <span role="status">{t("maint.reading")}</span>}
            </div>
          </details>
          {notice && (
            <p
              role={notice.error ? "alert" : "status"}
              className={notice.error ? "text-sm font-bold text-red-800" : hint}
            >
              {t(notice.key, { row: notice.row ?? "" })}
            </p>
          )}
          {plan && (
            <MaintenanceControls
              plan={plan}
              change={change}
              selected={selected?.start}
            />
          )}
          {analysis?.error && (
            <p role="alert" className="text-sm font-bold text-red-800">
              {t(analysis.error.key, { row: analysis.error.row ?? "" })}
            </p>
          )}
          {plan && result && selected && (
            <>
              <MaintenanceResults
                plan={plan}
                result={result}
                selected={selected}
                pinned={pinned}
                choose={select}
                pin={pin}
                calendar={() => save("calendar")}
              />
              <div className="flex flex-wrap gap-2">
                {(["save", "report", "csv"] as const).map((kind) => (
                  <button
                    type="button"
                    key={kind}
                    className={button}
                    onClick={() => save(kind)}
                  >
                    {t(`maint.${kind}`)}
                  </button>
                ))}
              </div>
            </>
          )}
          <p className={hint}>{t("maint.privacy")}</p>
        </div>
      )}
    </details>
  );
});
