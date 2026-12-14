"use client";

import { memo, useRef, useState } from "react";
import { useI18n } from "./i18n-provider";
import { readTransformSource } from "@/lib/api-transform";
import { GUARD_SERVER_FILE, createGuardServerSource } from "@/lib/guard-export";
import {
  MAX_GUARD_OPERATIONS,
  compileGuardPolicy,
  type GuardCompilation,
} from "@/lib/guard-policy";
import {
  MAX_REPLAY_BYTES,
  MAX_REPLAY_ENTRIES,
  ReplayError,
  replayTraffic,
  type ReplayReport,
} from "@/lib/guard-replay";
import { downloadTextFile } from "@/lib/schema-download";
import type { TranslationKey } from "@/lib/translations";

const buttonClass =
  "rounded-lg border border-[color:var(--color-brand-border)] bg-white px-3 py-2 text-xs font-bold text-[color:var(--color-brand-navy)] hover:border-[color:var(--color-brand-purple)] disabled:cursor-not-allowed disabled:opacity-50";
const inputClass =
  "mt-1 w-full min-w-0 rounded-lg border border-[color:var(--color-brand-border)] bg-white p-2 text-xs text-[color:var(--color-brand-navy)]";
const sectionClass =
  "rounded-xl border border-[color:var(--color-brand-border)] p-4";

type Feedback = { key: TranslationKey; error: boolean };

function isHttpUrl(value: string) {
  try {
    return /^https?:$/.test(new URL(value).protocol);
  } catch {
    return false;
  }
}

export const ContractGuardPanel = memo(function ContractGuardPanel({
  getSchemaText,
}: {
  getSchemaText: () => string;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [compiled, setCompiled] = useState<GuardCompilation | null>(null);
  const [har, setHar] = useState("");
  const [host, setHost] = useState("");
  const [upstream, setUpstream] = useState("");
  const [report, setReport] = useState<ReplayReport | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  // A file that finishes reading late must not replace newer input.
  const generation = useRef(0);

  function fail(key: TranslationKey) {
    setFeedback({ key, error: true });
  }

  function analyze() {
    setCompiled(null);
    setReport(null);
    setFeedback(null);
    try {
      const next = compileGuardPolicy(
        readTransformSource(getSchemaText(), { readOnly: true }).document,
      );
      if (!next.policy.operations.length) return fail("guard.error.empty");
      setCompiled(next);
      setUpstream(next.upstream);
    } catch {
      fail("guard.error.source");
    }
  }

  async function readFile(file: File) {
    const token = ++generation.current;
    setReport(null);
    setFeedback(null);
    if (file.size > MAX_REPLAY_BYTES) return fail("guard.error.limit");
    try {
      const text = await file.text();
      if (token === generation.current) setHar(text);
    } catch {
      if (token === generation.current) fail("guard.error.read");
    }
  }

  function run() {
    if (!compiled) return;
    setReport(null);
    setFeedback(null);
    try {
      setReport(replayTraffic(compiled.policy, har, host));
    } catch (error) {
      fail(
        error instanceof ReplayError && error.message === "limit"
          ? "guard.error.limit"
          : "guard.error.format",
      );
    }
  }

  function download() {
    if (!compiled) return;
    const ok = downloadTextFile(
      createGuardServerSource(compiled.policy, upstream),
      GUARD_SERVER_FILE,
      "text/javascript",
    );
    setFeedback({
      key: ok ? "guard.downloaded" : "guard.error.download",
      error: !ok,
    });
  }

  return (
    <details
      className="rounded-2xl border border-[color:var(--color-brand-border)] bg-white"
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary className="cursor-pointer px-5 py-4 text-sm font-extrabold text-[color:var(--color-brand-navy)]">
        {t("guard.title")}
      </summary>
      {open && (
        <div className="space-y-4 px-5 pb-5 text-xs text-[color:var(--color-brand-navy)]">
          <p className="text-[color:var(--color-brand-muted)]">
            {t("guard.description")}
          </p>
          <button className={buttonClass} type="button" onClick={analyze}>
            {t("guard.analyze")}
          </button>
          {feedback && (
            <p
              className={feedback.error ? "text-red-700" : "text-green-700"}
              role={feedback.error ? "alert" : "status"}
            >
              {t(feedback.key)}
            </p>
          )}
          {compiled && (
            <>
              <p className="font-bold">
                {t("guard.summary", {
                  count: String(compiled.policy.operations.length),
                })}
              </p>
              {compiled.gaps.map((gap) => (
                <p className="text-amber-700" key={gap}>
                  {t(`guard.gap.${gap}`, {
                    count: String(MAX_GUARD_OPERATIONS),
                  })}
                </p>
              ))}

              <section className={sectionClass}>
                <h3 className="font-bold">{t("guard.replay")}</h3>
                <p className="mt-1 text-[color:var(--color-brand-muted)]">
                  {t("guard.privacy")}
                </p>
                <label className="mt-2 block font-bold">
                  {t("guard.file")}
                  <input
                    accept=".har,.json,application/json"
                    className={inputClass}
                    type="file"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      event.target.value = "";
                      if (file) void readFile(file);
                    }}
                  />
                </label>
                <label className="mt-2 block font-bold">
                  {t("guard.har")}
                  <textarea
                    className={`${inputClass} h-28 font-mono`}
                    spellCheck={false}
                    value={har}
                    onChange={(event) => {
                      generation.current++;
                      setHar(event.target.value);
                      setReport(null);
                    }}
                  />
                </label>
                <label className="mt-2 block font-bold">
                  {t("guard.host")}
                  <input
                    className={inputClass}
                    value={host}
                    onChange={(event) => {
                      setHost(event.target.value);
                      setReport(null);
                    }}
                  />
                </label>
                <button
                  className={`${buttonClass} mt-2`}
                  disabled={!har.trim()}
                  type="button"
                  onClick={run}
                >
                  {t("guard.run")}
                </button>
                {report && (
                  <div className="mt-3">
                    <p className="font-bold" role="status">
                      {t("guard.result", {
                        checked: String(report.checked),
                        skipped: String(report.skipped),
                        blocked: String(report.blocked),
                      })}
                    </p>
                    {report.truncated && (
                      <p className="text-amber-700">
                        {t("guard.truncated", {
                          count: String(MAX_REPLAY_ENTRIES),
                        })}
                      </p>
                    )}
                    {report.findings.length === 0 ? (
                      report.checked > 0 && <p>{t("guard.clean")}</p>
                    ) : (
                      <ul
                        aria-label={t("guard.findings")}
                        className="mt-2 max-h-96 space-y-1 overflow-auto"
                      >
                        {report.findings.map((item, index) => (
                          <li className="break-all" key={index}>
                            <strong>{item.operation}</strong> ·{" "}
                            {t(`guard.phase.${item.phase}`)} ·{" "}
                            {t(`guard.severity.${item.severity}`)} ·{" "}
                            <code>
                              {item.at} {item.message}
                            </code>{" "}
                            {t("guard.times", { count: String(item.count) })}
                          </li>
                        ))}
                      </ul>
                    )}
                    {report.unused.length > 0 && (
                      <details className="mt-2">
                        <summary className="cursor-pointer font-bold">
                          {t("guard.unused", {
                            count: String(report.unused.length),
                          })}
                        </summary>
                        <ul>
                          {report.unused.map((name) => (
                            <li key={name}>{name}</li>
                          ))}
                        </ul>
                      </details>
                    )}
                  </div>
                )}
              </section>

              <section className={sectionClass}>
                <h3 className="font-bold">{t("guard.export")}</h3>
                <p className="mt-1">{t("guard.exportNote")}</p>
                <label className="mt-2 block font-bold">
                  {t("guard.upstream")}
                  <input
                    className={inputClass}
                    value={upstream}
                    onChange={(event) => {
                      setUpstream(event.target.value);
                      setFeedback(null);
                    }}
                  />
                </label>
                {!isHttpUrl(upstream) && (
                  <p className="text-red-700">{t("guard.error.upstream")}</p>
                )}
                <p className="mt-2">
                  {t("guard.command")}: <code>node {GUARD_SERVER_FILE}</code>
                </p>
                <button
                  className={`${buttonClass} mt-2`}
                  disabled={!isHttpUrl(upstream)}
                  type="button"
                  onClick={download}
                >
                  {t("guard.download")}
                </button>
              </section>
            </>
          )}
        </div>
      )}
    </details>
  );
});
