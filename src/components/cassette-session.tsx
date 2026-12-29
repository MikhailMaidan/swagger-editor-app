import {
  cassetteLimits,
  type Cassette,
  type ReplayProbe,
  type ReplayDecision,
  type createReplay,
} from "@/lib/cassette-engine";
import { bar, button, card, heading, hint } from "./cassette-editor";
import { useI18n } from "./i18n-provider";

export type SessionReport = ReturnType<
  ReturnType<typeof createReplay>["report"]
>;
export function SessionResults({
  project,
  report,
  decision,
  probes,
  selected,
  inspect,
  load,
  choose,
}: {
  project: Cassette;
  report: SessionReport;
  decision: ReplayDecision | null;
  probes: ReplayProbe[];
  selected: number;
  inspect: (index: number) => void;
  load: (probe: ReplayProbe) => void;
  choose: (index: number) => void;
}) {
  const { t } = useI18n();
  const enabled = project.steps.filter((s) => s.enabled).length;
  const failed = report.calls.filter((c) => !c.passed).length;
  return (
    <section className="min-w-0 space-y-3" aria-label={t("tape.history")}>
      <div className="rounded-xl bg-slate-50 p-3">
        <div role="status" className="text-xs font-bold">
          {t("tape.progress", {
            used: String(enabled - report.unused.length),
            total: String(enabled),
            calls: String(probes.length),
            failed: String(failed),
          })}
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200">
          <div
            className="h-full rounded-full bg-violet-600"
            style={{
              width:
                (enabled
                  ? (100 * (enabled - report.unused.length)) / enabled
                  : 0) + "%",
            }}
          />
        </div>
      </div>
      {decision && (
        <>
          <h4 className="font-bold">
            {t("tape.history")} · {probes.length}/{cassetteLimits.calls}
          </h4>
          <div className="grid min-w-0 gap-3 lg:grid-cols-[minmax(10rem,1fr)_2fr]">
            <ol className="max-h-72 space-y-1 overflow-auto pr-1">
              {report.calls.map((c, i) => (
                <li key={i}>
                  <button
                    type="button"
                    className="flex w-full flex-wrap items-center justify-between gap-1 rounded-lg border border-slate-200 p-2 text-left text-xs hover:border-violet-500 aria-pressed:border-violet-600 aria-pressed:bg-violet-50"
                    aria-pressed={selected === i}
                    onClick={() => inspect(i)}
                  >
                    <span>
                      #{i + 1} {probes[i].method} →{" "}
                      {c.status ?? t(`tape.${c.outcome}`)}
                    </span>
                    <span
                      className={
                        c.passed
                          ? "font-bold text-emerald-800"
                          : "font-bold text-rose-800"
                      }
                    >
                      {t(c.passed ? "tape.pass" : "tape.fail")}
                    </span>
                  </button>
                </li>
              ))}
            </ol>
            <div className={card}>
              <div className={bar}>
                <strong>{t("tape.call", { n: String(selected + 1) })}</strong>
                <span
                  className={`rounded-lg px-2 py-1 text-xs font-bold ${decision.passed ? "bg-emerald-100 text-emerald-900" : "bg-rose-100 text-rose-900"}`}
                >
                  {t(decision.passed ? "tape.pass" : "tape.fail")}
                </span>
                {decision.step && (
                  <button
                    type="button"
                    className="text-xs font-bold text-violet-800 underline"
                    onClick={() => choose(decision.step! - 1)}
                  >
                    {t("tape.step", { n: String(decision.step) })}
                  </button>
                )}
                {decision.repeated && (
                  <span className={hint}>{t("tape.repeated")}</span>
                )}
              </div>
              <p className="break-all font-mono text-xs">
                {probes[selected].method} {probes[selected].url}
              </p>
              {decision.failedChecks.map((check) => (
                <p key={check} className="text-xs font-bold text-rose-800">
                  {t(`tape.check.${check}`, {
                    expect: String(probes[selected].expect),
                    step: String(probes[selected].step),
                  })}
                </p>
              ))}
              <div className="text-sm font-extrabold">
                {decision.status
                  ? "HTTP " + decision.status + " · " + decision.delayMs + " ms"
                  : t(`tape.${decision.outcome}`)}
              </div>
              {decision.status &&
                (decision.response ? (
                  <pre className="max-h-64 overflow-auto rounded-lg bg-slate-950 p-3 text-xs text-slate-50">
                    {JSON.stringify(JSON.parse(decision.response), null, 2)}
                  </pre>
                ) : (
                  <p className={hint}>{t("tape.emptyBody")}</p>
                ))}
              <button
                type="button"
                className={button}
                onClick={() => load(probes[selected])}
              >
                {t("tape.retry")}
              </button>
            </div>
          </div>
          <details className={card}>
            <summary className={heading}>{t("tape.why")}</summary>
            <ol className="max-h-64 space-y-1 overflow-auto">
              {decision.reasons.map((reason, i) => (
                <li key={i}>
                  <button
                    type="button"
                    className="flex w-full flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 p-2 text-left text-xs hover:bg-violet-50"
                    onClick={() => choose(i)}
                  >
                    <code className="break-all">
                      #{i + 1} {project.steps[i].method} {project.steps[i].path}
                    </code>
                    <span
                      className={
                        reason === "chosen"
                          ? "font-bold text-emerald-800"
                          : "text-slate-700"
                      }
                    >
                      {t(`tape.reason.${reason}`)}
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </details>
        </>
      )}
    </section>
  );
}
