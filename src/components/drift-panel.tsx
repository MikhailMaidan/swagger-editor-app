"use client";

import { memo, useMemo, useRef, useState } from "react";
import {
  batchProfile,
  compareDrift,
  driftBytes,
  DriftError,
  emptyDrift,
  fieldKey,
  type DriftFormat,
  type DriftProject,
} from "@/lib/drift-engine";
import {
  driftCsv,
  driftDemo,
  harProfile,
  limits,
  projectBytes,
  readDriftProject,
} from "@/lib/drift-files";
import { driftRunner } from "@/lib/drift-runner";
import { downloadTextFile } from "@/lib/schema-download";
import type { TranslationKey } from "@/lib/translations";
import { useI18n } from "./i18n-provider";
import { action, card, DriftResults, field, hint } from "./drift-results";

type Source = DriftFormat | "project" | "har";
type Side = "baseline" | "candidate";
type Message = {
  key: TranslationKey;
  error?: boolean;
  params?: Record<string, string>;
};
const primary =
  "rounded-lg bg-violet-700 px-3 py-2 text-xs font-bold text-white hover:bg-violet-800 disabled:opacity-40";
const sides = ["baseline", "candidate"] as const;
const sources = ["json", "ndjson", "grouped", "har", "project"] as const;
const metrics = ["minimum", "points", "percent"] as const;

export const DriftPanel = memo(function DriftPanel({
  getSchemaText,
}: {
  getSchemaText: () => string;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [project, setProject] = useState(emptyDrift);
  const [past, setPast] = useState<DriftProject[]>([]);
  const [future, setFuture] = useState<DriftProject[]>([]);
  const [version, setVersion] = useState(0);
  const [source, setSource] = useState<Source>("json");
  const [side, setSide] = useState<Side>("baseline");
  const [prefix, setPrefix] = useState("");
  const [text, setText] = useState("");
  const [notice, setNotice] = useState<Message | null>(null);
  const [reading, setReading] = useState(false);
  const token = useRef(0);
  const { baseline, candidate, policy, ignored } = project;
  const invalid = metrics.some(
    (k) =>
      !Number.isInteger(policy[k]) ||
      policy[k] < limits[k][0] ||
      policy[k] > limits[k][1],
  );
  const result = useMemo(
    () =>
      baseline && candidate && !invalid
        ? compareDrift(baseline, candidate, policy, ignored)
        : null,
    [baseline, candidate, invalid, policy, ignored],
  );

  function cancel() {
    token.current++;
    setReading(false);
    setNotice(null);
  }
  function display(next: DriftProject) {
    cancel();
    if (next.baseline !== baseline || next.candidate !== candidate) {
      setVersion((n) => n + 1);
      setSide(next.baseline ? "candidate" : "baseline");
    }
    setProject(next);
  }
  function change(next: DriftProject) {
    setPast([...past.slice(-7), project]);
    setFuture([]);
    display(next);
  }
  function history(back: boolean) {
    const next = back ? past.at(-1) : future[0];
    if (!next) return;
    setPast(back ? past.slice(0, -1) : [...past, project]);
    setFuture(back ? [project, ...future] : future.slice(1));
    display(next);
  }
  function failure(reason: unknown) {
    cancel();
    const error =
      reason instanceof DriftError ? reason : new DriftError("file");
    setNotice({
      key: `drift.error.${error.code}`,
      error: true,
      params: { n: String(error.line) },
    });
  }
  function replace(next: DriftProject) {
    const keys = new Set(
      [...(next.baseline?.fields ?? []), ...(next.candidate?.fields ?? [])].map(
        fieldKey,
      ),
    );
    change({ ...next, ignored: ignored.filter((key) => keys.has(key)) });
  }
  function load(input: string, pasted: boolean) {
    try {
      if (source === "project") {
        change(readDriftProject(input));
        setNotice({ key: "drift.restored" });
      } else {
        const profile =
          source === "har"
            ? harProfile(input, getSchemaText(), prefix)
            : batchProfile(input, source);
        replace({ ...project, [side]: profile });
        setNotice({
          key: "drift.loaded",
          params: { side: t(`drift.${side}`) },
        });
      }
      if (pasted) setText("");
    } catch (error) {
      failure(error);
    }
  }
  async function read(file: File) {
    cancel();
    const id = token.current;
    try {
      if (file.size > (source === "project" ? projectBytes : driftBytes))
        throw new DriftError("limit");
      setReading(true);
      const data = await file.text();
      if (id === token.current) load(data, false);
    } catch (error) {
      if (id === token.current) failure(error);
    }
  }
  function save(kind: "save" | "report" | "csv" | "runner") {
    cancel();
    try {
      const data =
        kind === "save"
          ? JSON.stringify(project)
          : kind === "runner"
            ? driftRunner(project)
            : kind === "csv"
              ? driftCsv(result!.rows)
              : JSON.stringify(
                  { format: "rsswag-drift-report-v1", policy, ...result },
                  null,
                  2,
                );
      const name = {
        save: "drift-project.json",
        report: "drift-report.json",
        runner: "drift.mjs",
        csv: "drift-fields.csv",
      }[kind];
      if (
        !downloadTextFile(
          data,
          name,
          kind === "runner"
            ? "text/javascript;charset=utf-8"
            : kind === "csv"
              ? "text/csv;charset=utf-8"
              : "application/json",
        )
      )
        throw new DriftError("download");
      setNotice({ key: "drift.downloaded" });
    } catch (error) {
      failure(error);
    }
  }
  const hasData = !!(baseline || candidate);
  return (
    <details
      className="min-w-0 rounded-2xl border border-[color:var(--color-brand-border)] bg-white"
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary className="cursor-pointer px-5 py-4 text-sm font-extrabold text-[color:var(--color-brand-navy)]">
        {t("drift.title")}
      </summary>
      {open && (
        <div className="min-w-0 space-y-4 border-t border-slate-200 p-4 text-sm text-[color:var(--color-brand-navy)]">
          <p>{t("drift.intro")}</p>
          <div className="flex flex-wrap gap-2">
            <button
              className={primary}
              type="button"
              onClick={() => change(driftDemo())}
            >
              {t("drift.demo")}
            </button>
            <button
              className={action}
              type="button"
              disabled={!past.length}
              onClick={() => history(true)}
            >
              {t("drift.undo")}
            </button>
            <button
              className={action}
              type="button"
              disabled={!future.length}
              onClick={() => history(false)}
            >
              {t("drift.redo")}
            </button>
            <button
              className={action}
              type="button"
              onClick={() => {
                change(emptyDrift());
                setText("");
                setPrefix("");
                setSide("baseline");
                setSource("json");
              }}
            >
              {t("drift.reset")}
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {sides.map((k) => {
              const p = project[k];
              return (
                <div
                  className={`rounded-xl border p-3 ${k === "baseline" ? "border-indigo-200 bg-indigo-50 text-indigo-950" : "border-teal-200 bg-teal-50 text-teal-950"}`}
                  key={k}
                >
                  <h3 className="font-bold">{t(`drift.${k}`)}</h3>
                  <p className="mt-1 text-xs">
                    {p
                      ? t("drift.summary", {
                          n: String(p.samples),
                          fields: String(p.fields.length),
                          groups: String(
                            new Set(p.fields.map((f) => f.group)).size,
                          ),
                        })
                      : t("drift.empty")}
                  </p>
                  {!!p?.skipped && (
                    <p className="mt-1 text-xs font-bold text-amber-900">
                      {t("drift.skipped", { n: String(p.skipped) })}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
          {candidate && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className={action}
                onClick={() =>
                  change({
                    ...project,
                    baseline: candidate,
                    candidate: baseline,
                  })
                }
              >
                {t("drift.swap")}
              </button>
              <button
                type="button"
                className={action}
                onClick={() =>
                  replace({ ...project, baseline: candidate, candidate: null })
                }
              >
                {t("drift.promote")}
              </button>
            </div>
          )}
          <details className={card} open={!baseline || !candidate}>
            <summary className="cursor-pointer font-bold">
              {t("drift.import")}
            </summary>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="min-w-0 text-xs font-bold">
                {t("drift.format")}
                <select
                  className={field}
                  value={source}
                  onChange={(e) => {
                    cancel();
                    setSource(e.target.value as Source);
                  }}
                >
                  {sources.map((k) => (
                    <option key={k} value={k}>
                      {t(`drift.${k}`)}
                    </option>
                  ))}
                </select>
              </label>
              {source !== "project" && (
                <label className="text-xs font-bold">
                  {t("drift.target")}
                  <select
                    className={field}
                    value={side}
                    onChange={(e) => {
                      cancel();
                      setSide(e.target.value as Side);
                    }}
                  >
                    {sides.map((k) => (
                      <option key={k} value={k}>
                        {t(`drift.${k}`)}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>
            <p className={hint}>{t(`drift.${source}Help`)}</p>
            {source === "har" && (
              <label className="block text-xs font-bold">
                {t("drift.prefix")}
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
            <label className="block text-xs font-bold">
              {t("drift.paste")}
              <textarea
                className={field + " font-mono text-xs"}
                rows={4}
                spellCheck={false}
                value={text}
                onChange={(e) => {
                  cancel();
                  setText(e.target.value);
                }}
              />
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                className={primary}
                disabled={!text.trim()}
                onClick={() => load(text, true)}
              >
                {t("drift.load")}
              </button>
              <label className="min-w-0 text-xs font-bold">
                {t("drift.file")}
                <input
                  className="mt-1 block w-full text-xs file:mr-2 file:rounded file:bg-slate-100 file:p-2"
                  type="file"
                  accept=".har,.json,.jsonl,.ndjson,.txt"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (file) void read(file);
                  }}
                />
              </label>
              {reading && <span role="status">{t("drift.loading")}</span>}
            </div>
          </details>
          {notice && (
            <p
              role={notice.error ? "alert" : "status"}
              className={notice.error ? "text-sm font-bold text-red-800" : hint}
            >
              {t(notice.key, notice.params)}
            </p>
          )}
          {hasData && (
            <>
              <details className={card}>
                <summary className="cursor-pointer font-bold">
                  {t("drift.rules")}
                </summary>
                <div className="grid gap-2 sm:grid-cols-3">
                  {metrics.map((k) => (
                    <label key={k} className="min-w-0 text-xs font-bold">
                      {t(`drift.${k}`)} ({limits[k].join("–")})
                      <input
                        className={field}
                        type="number"
                        min={limits[k][0]}
                        max={limits[k][1]}
                        step="1"
                        required
                        value={Number.isFinite(policy[k]) ? policy[k] : ""}
                        onChange={(e) =>
                          change({
                            ...project,
                            policy: {
                              ...policy,
                              [k]: e.currentTarget.valueAsNumber,
                            },
                          })
                        }
                      />
                    </label>
                  ))}
                </div>
                <div className="flex flex-wrap gap-3">
                  {(["failAdded", "failRemoved", "failNewType"] as const).map(
                    (k) => (
                      <label
                        className="flex items-center gap-2 text-xs font-semibold"
                        key={k}
                      >
                        <input
                          type="checkbox"
                          checked={policy[k]}
                          onChange={(e) =>
                            change({
                              ...project,
                              policy: { ...policy, [k]: e.target.checked },
                            })
                          }
                        />
                        {t(`drift.${k}`)}
                      </label>
                    ),
                  )}
                </div>
                <p className={hint}>{t("drift.ruleHelp")}</p>
                <p className={hint}>{t("drift.minimumHelp")}</p>
                {!!ignored.length && (
                  <button
                    className={action}
                    type="button"
                    onClick={() => change({ ...project, ignored: [] })}
                  >
                    {t("drift.includeAll", { n: String(ignored.length) })}
                  </button>
                )}
              </details>
              {invalid ? (
                <p role="alert" className="text-red-800">
                  {t("drift.invalid")}
                </p>
              ) : result ? (
                <DriftResults
                  key={version}
                  result={result}
                  toggle={(key) =>
                    change({
                      ...project,
                      ignored: ignored.includes(key)
                        ? ignored.filter((v) => v !== key)
                        : [...ignored, key],
                    })
                  }
                />
              ) : (
                <p className={hint}>{t("drift.waiting")}</p>
              )}
              <div className="flex flex-wrap gap-2">
                {(["save", "report", "csv", "runner"] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    className={action}
                    disabled={
                      invalid ||
                      (k === "runner" ? !baseline : k !== "save" && !result)
                    }
                    onClick={() => save(k)}
                  >
                    {t(`drift.${k}`)}
                  </button>
                ))}
              </div>
              {baseline && <p className={hint}>{t("drift.ci")}</p>}
            </>
          )}
          <p className={hint}>{t("drift.local")}</p>
        </div>
      )}
    </details>
  );
});
