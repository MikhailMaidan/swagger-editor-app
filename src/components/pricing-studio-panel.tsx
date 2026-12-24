"use client";

import { memo, useMemo, useRef, useState } from "react";
import {
  MAX_PRICING_BYTES,
  newPricingProject,
  priceUsage,
  pricingDemo,
  PricingError,
  type PricingProject,
} from "@/lib/api-pricing";
import {
  pricingCsv,
  pricingFromEditor,
  readPricingProject,
} from "@/lib/pricing-files";
import { downloadTextFile } from "@/lib/schema-download";
import { useI18n } from "./i18n-provider";
import { button, primary } from "./pricing-controls";
import { MeterEditor, PlanEditor } from "./pricing-editors";
import { PricingComparison } from "./pricing-comparison";
import { PricingUsage } from "./pricing-usage";

const views = ["compare", "plans", "meters", "usage"] as const;
type View = (typeof views)[number];
type History = {
  current: PricingProject | null;
  past: PricingProject[];
  future: PricingProject[];
};

export const PricingStudioPanel = memo(function PricingStudioPanel({
  getSchemaText,
}: {
  getSchemaText: () => string;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [history, setHistory] = useState<History>({
    current: null,
    past: [],
    future: [],
  });
  const { current: project, past, future } = history;
  const [view, setView] = useState<View>("compare");
  const [serial, setSerial] = useState(0);
  const [error, setError] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const token = useRef(0);
  const result = useMemo(() => {
    if (!project) return null;
    try {
      return { report: priceUsage(project) };
    } catch (reason) {
      return {
        error:
          reason instanceof PricingError ? reason : new PricingError("project"),
      };
    }
  }, [project]);
  function reset() {
    token.current++;
    setError("");
  }
  function change(next: PricingProject) {
    reset();
    setHistory({
      past: project ? [...past.slice(-14), project] : [],
      current: next,
      future: [],
    });
  }
  function load(next: PricingProject) {
    change(next);
    setSerial((s) => s + 1);
    setView(next.usage.length ? "compare" : "meters");
  }
  function travel(back: boolean) {
    if (!project) return;
    reset();
    setHistory(
      back
        ? {
            past: past.slice(0, -1),
            current: past.at(-1)!,
            future: [project, ...future],
          }
        : {
            past: [...past, project],
            current: future[0],
            future: future.slice(1),
          },
    );
    setSerial((s) => s + 1);
  }
  function fail(reason: unknown) {
    setError(
      reason instanceof PricingError
        ? t(`pricing.error.${reason.code}`) + " " + reason.detail
        : t("pricing.error.file"),
    );
  }
  async function readFile(file: File) {
    reset();
    const id = token.current;
    if (file.size > MAX_PRICING_BYTES) return fail(new PricingError("limit"));
    try {
      const text = await file.text();
      if (id === token.current) load(readPricingProject(text));
    } catch (reason) {
      if (id === token.current) fail(reason);
    }
  }
  function save(kind: "project" | "report" | "csv") {
    reset();
    if (!project || !result?.report) return;
    const { report } = result;
    const text =
      kind === "csv"
        ? pricingCsv(project, report)
        : kind === "project"
          ? JSON.stringify(project)
          : JSON.stringify(
              {
                version: 1,
                title: project.title,
                currency: project.currency,
                meters: project.meters,
                plans: project.plans,
                rules: project.rules,
                ...report,
              },
              null,
              2,
            );
    const name =
      kind === "csv" ? "rsswag-pricing.csv" : `rsswag-pricing-${kind}.json`;
    if (
      !downloadTextFile(
        text,
        name,
        kind === "csv" ? "text/csv" : "application/json",
      )
    )
      setError(t("pricing.error.download"));
  }
  function switchView(v: View) {
    reset();
    setView(v);
  }
  return (
    <details
      className="min-w-0 rounded-2xl border border-[color:var(--color-brand-border)] bg-white"
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary className="cursor-pointer px-5 py-4 text-sm font-extrabold text-[color:var(--color-brand-navy)]">
        {t("pricing.title")}
      </summary>
      {open && (
        <div className="min-w-0 space-y-4 border-t border-slate-200 p-4 text-sm text-[color:var(--color-brand-navy)]">
          <p>{t("pricing.intro")}</p>
          <div className="flex flex-wrap gap-2 text-xs">
            <button
              type="button"
              className={primary}
              onClick={() => {
                reset();
                try {
                  load(pricingFromEditor(getSchemaText()));
                } catch (reason) {
                  fail(reason);
                }
              }}
            >
              {t("pricing.read")}
            </button>
            <button
              type="button"
              className={button}
              onClick={() => load(pricingDemo())}
            >
              {t("pricing.demo")}
            </button>
            <button
              type="button"
              className={button}
              onClick={() =>
                load(newPricingProject(t("pricing.untitled"), ["GET /items"]))
              }
            >
              {t("pricing.new")}
            </button>
            <button
              type="button"
              className={button}
              onClick={() => file.current?.click()}
            >
              {t("pricing.open")}
            </button>
            <input
              type="file"
              hidden
              ref={file}
              accept=".json,application/json"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (f) void readFile(f);
              }}
            />
          </div>
          <p className="text-xs text-slate-600">{t("pricing.local")}</p>
          {error && (
            <p role="alert" className="break-words text-red-700">
              {error}
            </p>
          )}
          {project && (
            <div key={serial} className="min-w-0 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="break-words text-lg font-bold">
                    {project.title}
                  </h3>
                  <p className="text-xs text-slate-600">
                    {project.currency} ·{" "}
                    {t("pricing.summary", {
                      ops: String(project.rules.length),
                      meters: String(project.meters.length),
                      plans: String(project.plans.length),
                      rows: String(project.usage.length),
                    })}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 text-xs">
                  <button
                    type="button"
                    className={button}
                    disabled={!past.length}
                    onClick={() => travel(true)}
                  >
                    {t("pricing.undo")}
                  </button>
                  <button
                    type="button"
                    className={button}
                    disabled={!future.length}
                    onClick={() => travel(false)}
                  >
                    {t("pricing.redo")}
                  </button>
                  <button
                    type="button"
                    className={button}
                    disabled={!result?.report}
                    onClick={() => save("project")}
                  >
                    {t("pricing.save")}
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3 text-xs">
                {views.map((v) => (
                  <button
                    key={v}
                    type="button"
                    aria-pressed={view === v}
                    className={view === v ? primary : button}
                    onClick={() => switchView(v)}
                  >
                    {t(`pricing.${v}`)}
                  </button>
                ))}
              </div>
              {result?.error && (
                <p
                  role="alert"
                  className="break-words rounded-lg bg-red-50 p-3 text-red-800"
                >
                  {t(`pricing.error.${result.error.code}`)}{" "}
                  {result.error.detail}
                </p>
              )}
              {view === "meters" && (
                <MeterEditor project={project} change={change} />
              )}
              {view === "plans" && (
                <PlanEditor project={project} change={change} />
              )}
              {view === "usage" && (
                <PricingUsage project={project} change={change} />
              )}
              {view === "compare" && result?.report && (
                <>
                  <PricingComparison
                    project={project}
                    report={result.report}
                    showUsage={() => switchView("usage")}
                  />
                  {project.usage.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs text-slate-600">
                        {t("pricing.exportHelp")}
                      </p>
                      <div className="flex flex-wrap gap-2 text-xs">
                        <button
                          type="button"
                          className={button}
                          onClick={() => save("csv")}
                        >
                          {t("pricing.csv")}
                        </button>
                        <button
                          type="button"
                          className={button}
                          onClick={() => save("report")}
                        >
                          {t("pricing.report")}
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      )}
    </details>
  );
});
