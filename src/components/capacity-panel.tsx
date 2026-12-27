"use client";

import { memo, useMemo, useRef, useState } from "react";
import {
  capacityDefaults,
  capacityDemo,
  CapacityError,
  prepareTraffic,
  type CapacityProject,
  type Arrival,
} from "@/lib/capacity-model";
import {
  capacityCsv,
  capacityHar,
  capacityOperations,
  capacityReport,
  capacityTrace,
  fileLimits,
  readCapacityProject,
} from "@/lib/capacity-files";
import { compareCapacity } from "@/lib/capacity-engine";
import { downloadTextFile } from "@/lib/schema-download";
import type { TranslationKey } from "@/lib/translations";
import { useI18n } from "./i18n-provider";
import {
  action,
  card,
  CapacityControls,
  field,
  heading,
  hint,
  primary,
} from "./capacity-controls";
import { CapacityResults } from "./capacity-results";

type Message = {
  key: TranslationKey;
  params?: Record<string, string>;
  error?: boolean;
};
function errorOf(reason: unknown): CapacityError {
  return reason instanceof CapacityError ? reason : new CapacityError("file");
}
function startingProject(operation: string): CapacityProject {
  return {
    ...capacityDefaults(),
    phases: [
      {
        operation,
        startSec: 0,
        seconds: 30,
        fromRps: 10,
        toRps: 80,
        serviceMs: 200,
      },
    ],
  };
}
export const CapacityPanel = memo(function CapacityPanel({
  getSchemaText,
}: {
  getSchemaText: () => string;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [project, setProject] = useState<CapacityProject | null>(null);
  const [past, setPast] = useState<CapacityProject[]>([]);
  const [future, setFuture] = useState<CapacityProject[]>([]);
  const [serial, setSerial] = useState(0);
  const [operations, setOperations] = useState<string[]>([]);
  const [source, setSource] = useState<keyof typeof fileLimits>("trace");
  const [prefix, setPrefix] = useState("");
  const [paste, setPaste] = useState("");
  const [loading, setLoading] = useState(false);
  const token = useRef(0);
  const [notice, setNotice] = useState<Message | null>(null);
  const simulation = useMemo(() => {
    if (!project) return null;
    try {
      return { runs: compareCapacity(project) };
    } catch (reason) {
      return { error: errorOf(reason) };
    }
  }, [project]);
  function reset() {
    token.current++;
    setLoading(false);
    setNotice(null);
  }
  function show(next: CapacityProject) {
    reset();
    setProject(next);
    setSerial((s) => s + 1);
  }
  function change(next: CapacityProject) {
    if (project) setPast([...past.slice(-9), project]);
    setFuture([]);
    show(next);
  }
  function history(back: boolean) {
    if (!project) return;
    const next = back ? past.at(-1) : future[0];
    if (!next) return;
    setPast(back ? past.slice(0, -1) : [...past, project]);
    setFuture(back ? [project, ...future] : future.slice(1));
    show(next);
  }
  function fail(reason: unknown) {
    const e = errorOf(reason);
    setNotice({
      key: `cap.error.${e.code}`,
      error: true,
      params: { row: String(e.row) },
    });
  }
  function editor() {
    reset();
    try {
      const names = capacityOperations(getSchemaText());
      setOperations(names);
      if (!project) change(startingProject(names[0]));
      setNotice({ key: "cap.catalog", params: { n: String(names.length) } });
    } catch (e) {
      fail(e);
    }
  }
  function replaceTrace(trace: Arrival[], skipped: number) {
    const next = {
      ...(project ?? capacityDefaults()),
      trace,
      phases: [],
      multiplier: 1,
    };
    prepareTraffic(next);
    change(next);
    setNotice({
      key: "cap.imported",
      params: { n: String(trace.length), skipped: String(skipped) },
    });
  }
  function load(text: string, origin: "paste" | "file") {
    reset();
    try {
      if (source === "project") {
        change(readCapacityProject(text));
        setNotice({ key: "cap.restored" });
      } else if (source === "har") {
        const { trace, skipped } = capacityHar(text, getSchemaText(), prefix);
        replaceTrace(trace, skipped);
      } else replaceTrace(capacityTrace(text), 0);
      if (origin === "paste") setPaste("");
    } catch (e) {
      fail(e);
    }
  }
  async function read(file: File) {
    reset();
    const id = token.current;
    try {
      if (file.size > fileLimits[source]) throw new CapacityError("limit");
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
  function save(kind: "project" | "report" | "csv") {
    if (!project || !simulation?.runs) return;
    reset();
    try {
      const data =
        kind === "project"
          ? JSON.stringify(project)
          : kind === "csv"
            ? capacityCsv(simulation.runs)
            : capacityReport(project, simulation.runs);
      const csv = kind === "csv";
      if (
        !downloadTextFile(
          data,
          "rsswag-capacity-" + kind + (csv ? ".csv" : ".json"),
          csv ? "text/csv;charset=utf-8" : "application/json",
        )
      )
        throw new CapacityError("download");
      setNotice({ key: "cap.downloaded" });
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
        {t("cap.title")}
      </summary>
      {open && (
        <div className="min-w-0 space-y-4 border-t border-slate-200 p-4 text-sm text-[color:var(--color-brand-navy)]">
          <p>{t("cap.intro")}</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={primary}
              onClick={() => change(capacityDemo())}
            >
              {t("cap.demo")}
            </button>
            <button
              type="button"
              className={action}
              onClick={() => change(startingProject("GET /items"))}
            >
              {t("cap.new")}
            </button>
            <button type="button" className={action} onClick={editor}>
              {t("cap.read")}
            </button>
            <button
              type="button"
              className={action}
              disabled={!past.length}
              onClick={() => history(true)}
            >
              {t("cap.undo")}
            </button>
            <button
              type="button"
              className={action}
              disabled={!future.length}
              onClick={() => history(false)}
            >
              {t("cap.redo")}
            </button>
          </div>
          <details className={card}>
            <summary className={heading}>{t("cap.import")}</summary>
            <div className="mt-3 space-y-3">
              <label className="block text-xs font-semibold">
                {t("cap.source")}
                <select
                  className={field}
                  value={source}
                  onChange={(e) => {
                    reset();
                    setSource(e.target.value as keyof typeof fileLimits);
                  }}
                >
                  {(["trace", "har", "project"] as const).map((k) => (
                    <option key={k} value={k}>
                      {t(`cap.${k}`)}
                    </option>
                  ))}
                </select>
              </label>
              {source === "har" && (
                <>
                  <p className={hint}>{t("cap.harHelp")}</p>
                  <label className="block text-xs font-semibold">
                    {t("cap.prefix")}
                    <input
                      className={field}
                      value={prefix}
                      placeholder="/api/v1"
                      onChange={(e) => {
                        reset();
                        setPrefix(e.target.value);
                      }}
                    />
                  </label>
                </>
              )}
              {source === "trace" && (
                <>
                  <p className={hint}>{t("cap.traceHelp")}</p>
                  <pre className="overflow-auto rounded-lg bg-slate-100 p-2 text-xs">
                    {
                      '{"atMs":0,"operation":"GET /items","serviceMs":125}\n{"atMs":25,"operation":"POST /orders","serviceMs":380}'
                    }
                  </pre>
                </>
              )}
              <p className={hint}>{t("cap.importHelp")}</p>
              <label className="block text-xs font-semibold">
                {t("cap.paste")}
                <textarea
                  spellCheck={false}
                  className={field + " font-mono"}
                  value={paste}
                  rows={4}
                  onChange={(e) => {
                    reset();
                    setPaste(e.target.value);
                  }}
                />
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  className={primary}
                  disabled={!paste.trim() || loading}
                  onClick={() => load(paste, "paste")}
                >
                  {t("cap.load")}
                </button>
                <label className="min-w-0 text-xs">
                  {t("cap.file")}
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
          {loading && <p role="status">{t("cap.loading")}</p>}
          {notice && (
            <p
              role={notice.error ? "alert" : "status"}
              className={notice.error ? "text-red-700" : "text-teal-800"}
            >
              {t(notice.key, notice.params)}
            </p>
          )}
          {project && (
            <>
              <CapacityControls
                project={project}
                change={change}
                operations={operations}
              />
              {simulation?.error && (
                <p role="alert" className="text-sm font-semibold text-red-700">
                  {t(`cap.error.${simulation.error.code}`, {
                    row: String(simulation.error.row),
                  })}
                </p>
              )}
              {simulation?.runs && (
                <>
                  <div className="flex flex-wrap gap-2">
                    {(["project", "report", "csv"] as const).map((k) => (
                      <button
                        type="button"
                        key={k}
                        className={action}
                        onClick={() => save(k)}
                      >
                        {t(`cap.save.${k}`)}
                      </button>
                    ))}
                  </div>
                  <CapacityResults
                    key={serial}
                    project={project}
                    runs={simulation.runs}
                    apply={(replicas) =>
                      change({
                        ...project,
                        policies: [
                          { ...project.policies[0], mode: "fixed", replicas },
                          project.policies[1],
                        ],
                      })
                    }
                  />
                </>
              )}
            </>
          )}
          <p className={hint}>{t("cap.local")}</p>
        </div>
      )}
    </details>
  );
});
