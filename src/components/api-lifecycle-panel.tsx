"use client";

import { memo, useRef, useState } from "react";
import { useI18n } from "./i18n-provider";
import { MAX_LOG_BYTES, MAX_LOG_LINES, parseAccessLog } from "@/lib/access-log";
import {
  readTransformSource,
  serializeTransformation,
} from "@/lib/api-transform";
import {
  applyOverlay,
  parseOverlay,
  serializeOverlay,
} from "@/lib/openapi-overlay";
import { downloadTextFile } from "@/lib/schema-download";
import {
  SunsetError,
  brownouts,
  clientsCsv,
  sunsetHeaders,
  sunsetNotice,
  sunsetOverlay,
  type SunsetInput,
} from "@/lib/sunset-plan";
import type { TranslationKey } from "@/lib/translations";
import {
  analyzeUsage,
  readiness,
  type OperationUsage,
  type UsageReport,
} from "@/lib/usage-analysis";

const buttonClass =
  "rounded-lg border border-[color:var(--color-brand-border)] bg-white px-3 py-2 text-xs font-bold text-[color:var(--color-brand-navy)] hover:border-[color:var(--color-brand-purple)] disabled:cursor-not-allowed disabled:opacity-50";
const inputClass =
  "mt-1 w-full min-w-0 rounded-lg border border-[color:var(--color-brand-border)] bg-white p-2 text-xs text-[color:var(--color-brand-navy)]";
const sectionClass =
  "rounded-xl border border-[color:var(--color-brand-border)] p-4";

type Feedback = { key: TranslationKey; error: boolean };
type Analysis = { report: UsageReport; unreadable: number; truncated: boolean };
type Form = Pick<SunsetInput, "deprecation" | "sunset" | "successor" | "docs">;

const EMPTY_FORM: Form = {
  deprecation: "",
  sunset: "",
  successor: "",
  docs: "",
};
const day = (time: number) => new Date(time).toISOString().slice(0, 10);

export const ApiLifecyclePanel = memo(function ApiLifecyclePanel({
  getSchemaText,
  onApply,
}: {
  getSchemaText: () => string;
  onApply: (text: string) => void;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [log, setLog] = useState("");
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [planned, setPlanned] = useState("");
  const [form, setForm] = useState<Form>(EMPTY_FORM);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  // A file that finishes reading late must not replace newer input.
  const generation = useRef(0);

  const fail = (key: TranslationKey) => setFeedback({ key, error: true });
  const usage = analysis?.report.operations.find((item) => item.id === planned);

  function changeLog(text: string) {
    generation.current++;
    setLog(text);
    setAnalysis(null);
    setFeedback(null);
  }

  async function readFile(file: File) {
    changeLog("");
    const token = generation.current;
    if (file.size > MAX_LOG_BYTES) return fail("lifecycle.error.limit");
    try {
      const text = await file.text();
      if (token === generation.current) setLog(text);
    } catch {
      if (token === generation.current) fail("lifecycle.error.read");
    }
  }

  function analyze() {
    setAnalysis(null);
    setPlanned("");
    setFeedback(null);
    if (log.length > MAX_LOG_BYTES) return fail("lifecycle.error.limit");
    const parsed = parseAccessLog(log);
    if (!parsed.entries.length) return fail("lifecycle.error.empty");
    try {
      const { document } = readTransformSource(getSchemaText(), {
        readOnly: true,
      });
      setAnalysis({
        report: analyzeUsage(document, parsed.entries),
        unreadable: parsed.unreadable,
        truncated: parsed.truncated,
      });
    } catch {
      fail("lifecycle.error.source");
    }
  }

  const input = (operation: OperationUsage): SunsetInput => ({
    ...form,
    method: operation.method,
    path: operation.path,
  });

  let headers: string[] = [];
  let problem: TranslationKey | null = null;
  if (usage) {
    try {
      headers = sunsetHeaders(input(usage));
    } catch (error) {
      problem = `lifecycle.error.${error instanceof SunsetError ? error.code : "date"}`;
    }
  }

  function download(text: string, name: string, type: string) {
    const ok = downloadTextFile(text, name, type);
    setFeedback({
      key: ok ? "lifecycle.downloaded" : "lifecycle.error.download",
      error: !ok,
    });
  }

  function withOverlay(apply: boolean) {
    if (!usage) return;
    setFeedback(null);
    try {
      const source = readTransformSource(getSchemaText());
      const overlay = sunsetOverlay(source.document, input(usage));
      if (!apply)
        return download(
          serializeOverlay(overlay, "yaml"),
          "sunset-overlay.yaml",
          "application/yaml",
        );
      const preview = applyOverlay(
        source,
        parseOverlay(serializeOverlay(overlay, "json")),
      );
      onApply(serializeTransformation(preview, source.format));
      setFeedback({ key: "lifecycle.applied", error: false });
    } catch (error) {
      fail(
        error instanceof SunsetError
          ? `lifecycle.error.${error.code}`
          : "lifecycle.error.apply",
      );
    }
  }

  const report = analysis?.report;
  const windows = usage && !problem ? brownouts(input(usage)) : [];

  return (
    <details
      className="rounded-2xl border border-[color:var(--color-brand-border)] bg-white"
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary className="cursor-pointer px-5 py-4 text-sm font-extrabold text-[color:var(--color-brand-navy)]">
        {t("lifecycle.title")}
      </summary>
      {open && (
        <div className="space-y-4 px-5 pb-5 text-xs text-[color:var(--color-brand-navy)]">
          <p className="text-[color:var(--color-brand-muted)]">
            {t("lifecycle.description")}
          </p>
          <p>{t("lifecycle.privacy")}</p>
          <label className="block font-bold">
            {t("lifecycle.file")}
            <input
              className={inputClass}
              type="file"
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (file) void readFile(file);
              }}
            />
          </label>
          <label className="block font-bold">
            {t("lifecycle.log")}
            <textarea
              className={`${inputClass} h-32 font-mono`}
              spellCheck={false}
              value={log}
              onChange={(event) => changeLog(event.target.value)}
            />
          </label>
          <button
            className={buttonClass}
            disabled={!log.trim()}
            type="button"
            onClick={analyze}
          >
            {t("lifecycle.analyze")}
          </button>
          {feedback && (
            <p
              className={feedback.error ? "text-red-700" : "text-green-700"}
              role={feedback.error ? "alert" : "status"}
            >
              {t(feedback.key)}
            </p>
          )}
          {analysis && report && (
            <>
              <p className="font-bold">
                {t("lifecycle.summary", {
                  requests: String(report.requests),
                  days: String(report.days),
                  from: day(report.from),
                  to: day(report.to),
                  unreadable: String(analysis.unreadable),
                })}
              </p>
              {analysis.truncated && (
                <p className="text-amber-700">
                  {t("lifecycle.truncated", { count: String(MAX_LOG_LINES) })}
                </p>
              )}
              {report.days < 30 && (
                <p className="text-amber-700">{t("lifecycle.short")}</p>
              )}
              <ul
                aria-label={t("lifecycle.operations")}
                className="max-h-96 space-y-2 overflow-auto"
              >
                {report.operations.map((item) => (
                  <li className={sectionClass} key={item.id}>
                    <p className="break-all">
                      <strong>{item.id}</strong> ·{" "}
                      {t(`lifecycle.status.${readiness(item, report)}`)}
                      {item.deprecated &&
                        ` · ${t("lifecycle.deprecated")} ${item.sunset}`}
                    </p>
                    <p>
                      {t("lifecycle.row", {
                        count: String(item.count),
                        clients: String(item.clients.length),
                        client: String(item.clientErrors),
                        server: String(item.serverErrors),
                      })}
                      {item.p50 !== undefined &&
                        ` · ${t("lifecycle.latency", {
                          p50: String(Math.round(item.p50)),
                          p95: String(Math.round(item.p95 ?? 0)),
                        })}`}
                      {item.trend !== undefined &&
                        ` · ${t("lifecycle.trend", {
                          trend: `${item.trend > 0 ? "+" : ""}${item.trend}`,
                        })}`}
                    </p>
                    <button
                      aria-label={t("lifecycle.plan", { operation: item.id })}
                      className={`${buttonClass} mt-2`}
                      type="button"
                      onClick={() => {
                        setPlanned(item.id);
                        setForm(EMPTY_FORM);
                        setFeedback(null);
                      }}
                    >
                      {t("lifecycle.planAction")}
                    </button>
                  </li>
                ))}
              </ul>

              {usage && (
                <section className={sectionClass}>
                  <h3 className="font-bold">
                    {t("lifecycle.plan", { operation: usage.id })}
                  </h3>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {(
                      [
                        ["deprecation", "lifecycle.deprecationDate", "date"],
                        ["sunset", "lifecycle.sunsetDate", "date"],
                        ["successor", "lifecycle.successor", "text"],
                        ["docs", "lifecycle.docs", "text"],
                      ] as const
                    ).map(([field, label, type]) => (
                      <label className="mt-2 block font-bold" key={field}>
                        {t(label)}
                        <input
                          className={inputClass}
                          type={type}
                          value={form[field]}
                          onChange={(event) => {
                            setForm({ ...form, [field]: event.target.value });
                            setFeedback(null);
                          }}
                        />
                      </label>
                    ))}
                  </div>
                  <p className="mt-2">
                    {t("lifecycle.clients", {
                      count: String(usage.clients.length),
                    })}
                  </p>
                  {problem ? (
                    <p className="mt-2 text-amber-700">{t(problem)}</p>
                  ) : (
                    <>
                      <p className="mt-2 font-bold">{t("lifecycle.headers")}</p>
                      <pre
                        aria-label={t("lifecycle.headers")}
                        className="mt-1 overflow-auto rounded-lg bg-slate-50 p-3 font-mono"
                      >
                        {headers.join("\n")}
                      </pre>
                      {windows.length > 0 && (
                        <>
                          <p className="mt-2 font-bold">
                            {t("lifecycle.brownouts")}
                          </p>
                          <ul>
                            {windows.map((window) => (
                              <li key={window.date}>
                                {t("lifecycle.brownout", {
                                  date: window.date,
                                  hours: String(window.hours),
                                })}
                              </li>
                            ))}
                          </ul>
                        </>
                      )}
                    </>
                  )}
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      className={buttonClass}
                      disabled={problem !== null}
                      type="button"
                      onClick={() => withOverlay(true)}
                    >
                      {t("lifecycle.apply")}
                    </button>
                    <button
                      className={buttonClass}
                      disabled={problem !== null}
                      type="button"
                      onClick={() => withOverlay(false)}
                    >
                      {t("lifecycle.downloadOverlay")}
                    </button>
                    <button
                      className={buttonClass}
                      disabled={problem !== null}
                      type="button"
                      onClick={() =>
                        download(
                          sunsetNotice(input(usage), usage),
                          "sunset-notice.md",
                          "text/markdown",
                        )
                      }
                    >
                      {t("lifecycle.downloadNotice")}
                    </button>
                    <button
                      className={buttonClass}
                      disabled={!usage.clients.length}
                      type="button"
                      onClick={() =>
                        download(
                          clientsCsv(usage),
                          "sunset-clients.csv",
                          "text/csv",
                        )
                      }
                    >
                      {t("lifecycle.downloadClients")}
                    </button>
                  </div>
                </section>
              )}

              {report.shadow.length > 0 && (
                <section className={sectionClass}>
                  <h3 className="font-bold">
                    {t("lifecycle.shadow", {
                      count: String(report.shadow.length),
                    })}
                  </h3>
                  <ul className="mt-2 max-h-60 overflow-auto">
                    {report.shadow.map((item) => (
                      <li className="break-all" key={item.route}>
                        <code>{item.route}</code> × {item.count}
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              {report.noise > 0 && (
                <p>{t("lifecycle.noise", { count: String(report.noise) })}</p>
              )}
            </>
          )}
        </div>
      )}
    </details>
  );
});
