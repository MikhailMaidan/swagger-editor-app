import {
  cassetteLimits,
  cassetteMethods,
  type Cassette,
  type CassetteMethod,
  type Interaction,
} from "@/lib/cassette-engine";
import { newInteraction } from "@/lib/cassette-files";
import { useI18n } from "./i18n-provider";

export const button =
  "rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 hover:border-violet-600 disabled:cursor-not-allowed disabled:opacity-40";
export const primary =
  "rounded-lg bg-violet-700 px-3 py-2 text-xs font-bold text-white hover:bg-violet-800 disabled:opacity-40";
export const field =
  "mt-1 block w-full min-w-0 rounded-lg border border-slate-300 bg-white p-2 text-sm font-normal text-slate-900 invalid:border-red-500";
export const code = field + " font-mono text-xs";
export const card = "min-w-0 space-y-3 rounded-xl border border-slate-200 p-3";
export const heading = "cursor-pointer text-sm font-extrabold";
export const hint = "text-xs leading-relaxed text-slate-600";
export const label = "block min-w-0 text-xs font-bold";
export const bar = "flex flex-wrap items-center gap-2";
const check = "flex items-center gap-2 text-xs font-semibold";
export function Method({
  name,
  value,
  change,
}: {
  name: string;
  value: CassetteMethod;
  change: (m: CassetteMethod) => void;
}) {
  return (
    <label className={label}>
      {name}
      <select
        className={field}
        value={value}
        onChange={(e) => change(e.target.value as CassetteMethod)}
      >
        {cassetteMethods.map((m) => (
          <option key={m}>{m}</option>
        ))}
      </select>
    </label>
  );
}
export function CassetteEditor({
  project,
  index,
  counts,
  select,
  edit,
  useRequest,
}: {
  project: Cassette;
  index: number;
  counts?: number[];
  select: (i: number) => void;
  edit: (project: Cassette, index: number) => void;
  useRequest: () => void;
}) {
  const { t } = useI18n();
  const { steps, mode } = project;
  const step = steps[index];
  const full = steps.length >= cassetteLimits.steps;
  function change(patch: Partial<Interaction>) {
    edit(
      {
        ...project,
        steps: steps.map((s, i) => (i === index ? { ...s, ...patch } : s)),
      },
      index,
    );
  }
  function move(to: number) {
    const next = [...steps];
    next.splice(index, 1);
    next.splice(to, 0, step);
    edit({ ...project, steps: next }, to);
  }
  function insert(item: Interaction, to: number) {
    const next = [...steps];
    next.splice(to, 0, item);
    edit({ ...project, steps: next }, to);
  }
  return (
    <section className={card} aria-label={t("tape.steps")}>
      <div className="grid items-center gap-3 sm:grid-cols-2">
        <label className={label}>
          {t("tape.mode")}
          <select
            className={field}
            value={mode}
            onChange={(e) =>
              edit(
                { ...project, mode: e.target.value as Cassette["mode"] },
                index,
              )
            }
          >
            {(["independent", "ordered"] as const).map((k) => (
              <option key={k} value={k}>
                {t(`tape.${k}`)}
              </option>
            ))}
          </select>
        </label>
        {mode === "independent" && (
          <label className={check}>
            <input
              type="checkbox"
              checked={project.repeatLast}
              onChange={(e) =>
                edit({ ...project, repeatLast: e.target.checked }, index)
              }
            />
            {t("tape.repeat")}
          </label>
        )}
      </div>
      <p className={hint}>
        {t(mode === "ordered" ? "tape.orderedHelp" : "tape.matchHelp")}
      </p>
      <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(12rem,1fr)_2fr]">
        <div className="min-w-0 space-y-2">
          <h4 className="text-xs font-extrabold">
            {t("tape.steps")} · {steps.length}
          </h4>
          <ol className="max-h-64 space-y-1 overflow-y-auto pr-1 xl:max-h-[32rem]">
            {steps.map((s, i) => (
              <li key={i}>
                <button
                  type="button"
                  aria-pressed={index === i}
                  className="w-full rounded-lg border border-slate-200 p-2 text-left text-xs hover:bg-slate-50 aria-pressed:border-violet-600 aria-pressed:bg-violet-50"
                  onClick={() => select(i)}
                >
                  <span className="flex items-center justify-between gap-1">
                    <strong>
                      #{i + 1} · {s.method}
                    </strong>
                    <span className="rounded bg-slate-100 px-1 font-mono">
                      {Number.isFinite(s.status) ? s.status : "—"}
                    </span>
                  </span>
                  <code className="my-1 block break-all">{s.path}</code>
                  <span
                    className={
                      s.enabled && counts?.[i]
                        ? "font-semibold text-emerald-800"
                        : "text-slate-500"
                    }
                  >
                    {s.enabled
                      ? t("tape.hits", { n: String(counts?.[i] ?? 0) })
                      : t("tape.disabled")}
                  </span>
                </button>
              </li>
            ))}
          </ol>
          <button
            type="button"
            className={button}
            disabled={full}
            onClick={() => insert(newInteraction(), steps.length)}
          >
            {t("tape.add")}
          </button>
        </div>
        <div className="min-w-0 space-y-3">
          <div className={bar}>
            <h4 className="font-bold">
              {t("tape.step", { n: String(index + 1) })}
            </h4>
            <label className={check}>
              <input
                type="checkbox"
                checked={step.enabled}
                onChange={(e) => change({ enabled: e.target.checked })}
              />
              {t("tape.enabled")}
            </label>
          </div>
          <div className={bar}>
            <button
              type="button"
              className={button}
              disabled={!index}
              onClick={() => move(index - 1)}
            >
              {t("tape.up")}
            </button>
            <button
              type="button"
              className={button}
              disabled={index === steps.length - 1}
              onClick={() => move(index + 1)}
            >
              {t("tape.down")}
            </button>
            <button
              type="button"
              className={button}
              disabled={full}
              onClick={() => insert({ ...step }, index + 1)}
            >
              {t("tape.duplicate")}
            </button>
            <button
              type="button"
              className={button}
              disabled={steps.length === 1}
              onClick={() =>
                edit(
                  { ...project, steps: steps.filter((_, i) => i !== index) },
                  Math.min(index, steps.length - 2),
                )
              }
            >
              {t("tape.remove")}
            </button>
          </div>
          <div className="grid gap-2 sm:grid-cols-[auto_1fr]">
            <Method
              name={t("tape.method")}
              value={step.method}
              change={(method) => change({ method })}
            />
            <label className={label}>
              {t("tape.path")}
              <input
                className={field}
                value={step.path}
                onChange={(e) => change({ path: e.target.value })}
              />
            </label>
          </div>
          <div className={bar}>
            <label className={check}>
              <input
                type="checkbox"
                checked={step.query !== null}
                onChange={(e) =>
                  change({ query: e.target.checked ? "" : null })
                }
              />
              {t("tape.queryCheck")}
            </label>
            <label className={check}>
              <input
                type="checkbox"
                disabled={
                  step.requestBody === null &&
                  ["GET", "HEAD"].includes(step.method)
                }
                checked={step.requestBody !== null}
                onChange={(e) =>
                  change({ requestBody: e.target.checked ? "{}" : null })
                }
              />
              {t("tape.bodyCheck")}
            </label>
          </div>
          {step.query !== null && (
            <label className={label}>
              {t("tape.query")}
              <input
                className={field}
                value={step.query}
                onChange={(e) => change({ query: e.target.value })}
              />
            </label>
          )}
          {step.requestBody !== null && (
            <label className={label}>
              {t("tape.body")}
              <textarea
                className={code}
                rows={3}
                spellCheck={false}
                value={step.requestBody}
                onChange={(e) => change({ requestBody: e.target.value })}
              />
            </label>
          )}
          <div className="grid grid-cols-2 gap-2">
            {(["status", "delayMs"] as const).map((k) => (
              <label key={k} className={label}>
                {t(k === "status" ? "tape.status" : "tape.delay")}
                <input
                  type="number"
                  className={field}
                  min={k === "status" ? 200 : 0}
                  max={k === "status" ? 599 : cassetteLimits.delay}
                  required
                  value={Number.isFinite(step[k]) ? step[k] : ""}
                  onChange={(e) =>
                    change({ [k]: e.currentTarget.valueAsNumber })
                  }
                />
              </label>
            ))}
          </div>
          <label className={label}>
            {t("tape.response")}
            <textarea
              className={code}
              rows={5}
              spellCheck={false}
              value={step.response}
              onChange={(e) => change({ response: e.target.value })}
            />
          </label>
          <label className={check}>
            <input
              type="checkbox"
              checked={step.interpolate}
              onChange={(e) => change({ interpolate: e.target.checked })}
            />
            {t("tape.bind")}
          </label>
          {step.interpolate && <p className={hint}>{t("tape.bindHelp")}</p>}
          <button
            type="button"
            className={button}
            disabled={!counts}
            onClick={useRequest}
          >
            {t("tape.use")}
          </button>
        </div>
      </div>
      <p className={hint}>{t("tape.editHelp")}</p>
    </section>
  );
}
