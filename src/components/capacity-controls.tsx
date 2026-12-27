import { useId } from "react";
import { useI18n } from "./i18n-provider";
import {
  capacityDefaults,
  capacityLimits,
  policyBounds,
  phaseBounds,
  sharedBounds,
  type CapacityProject,
  type TrafficPhase,
} from "@/lib/capacity-model";

export const action =
  "rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 hover:border-violet-600 disabled:cursor-not-allowed disabled:opacity-40";
export const primary =
  "rounded-lg bg-violet-700 px-3 py-2 text-xs font-bold text-white hover:bg-violet-800 disabled:opacity-40";
export const field =
  "mt-1 block w-full min-w-0 rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm font-normal text-slate-900 invalid:border-red-500";
export const card = "min-w-0 space-y-3 rounded-xl border border-slate-200 p-3";
export const heading = "cursor-pointer text-sm font-extrabold";
export const hint = "text-xs leading-relaxed text-slate-600";
export const plans = ["A", "B"] as const;
export function keys<T extends object>(obj: T) {
  return Object.keys(obj) as Array<keyof T>;
}

function NumberInput({
  label,
  bounds,
  value,
  change,
}: {
  label: string;
  bounds: readonly [number, number];
  value: number;
  change: (v: number) => void;
}) {
  const [min, max] = bounds;
  return (
    <label className="min-w-0 text-xs font-semibold">
      {label}
      <input
        className={field}
        type="number"
        required
        min={min}
        max={max}
        step={1}
        title={min + " – " + max}
        value={Number.isFinite(value) ? value : ""}
        onChange={(e) => change(e.currentTarget.valueAsNumber)}
      />
    </label>
  );
}
type Props = { project: CapacityProject; change: (p: CapacityProject) => void };

export function CapacityControls({
  project,
  change,
  operations,
}: { operations: string[] } & Props) {
  const { t } = useI18n();
  const list = useId();
  const { phases, policies } = project;
  function edit(i: number, patch: Partial<TrafficPhase>) {
    change({
      ...project,
      phases: phases.map((p, j) => (j === i ? { ...p, ...patch } : p)),
    });
  }
  return (
    <>
      <details className={card}>
        <summary className={heading}>
          {t("cap.workload", {
            n: String(phases.length),
            count: String(project.trace.length),
          })}
        </summary>
        <p className={hint}>{t("cap.workHelp")}</p>
        <datalist id={list}>
          {operations.map((o) => (
            <option key={o} value={o} />
          ))}
        </datalist>
        {phases.map((phase, i) => {
          const n = String(i + 1);
          return (
            <fieldset className="min-w-0 rounded-lg bg-slate-50 p-3" key={i}>
              <legend className="text-xs font-bold text-violet-900">
                {t("cap.phase", { n })}
              </legend>
              <div className="flex flex-wrap items-end gap-2">
                <label className="min-w-0 flex-1 basis-48 text-xs font-semibold">
                  {t("cap.operation")}
                  <input
                    className={field + " font-mono"}
                    list={list}
                    required
                    maxLength={256}
                    value={phase.operation}
                    onChange={(e) => edit(i, { operation: e.target.value })}
                  />
                </label>
                <button
                  className={action}
                  type="button"
                  onClick={() =>
                    change({
                      ...project,
                      phases: phases.filter((_, j) => i !== j),
                    })
                  }
                >
                  {t("cap.remove", { n })}
                </button>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
                {keys(phaseBounds).map((k) => (
                  <NumberInput
                    key={k}
                    label={t(`cap.${k}`)}
                    bounds={phaseBounds[k]}
                    value={phase[k]}
                    change={(v) => edit(i, { [k]: v })}
                  />
                ))}
              </div>
            </fieldset>
          );
        })}
        <div className="flex flex-wrap gap-2">
          <button
            className={action}
            type="button"
            disabled={phases.length >= capacityLimits.phases}
            onClick={() => {
              const last = phases.at(-1);
              const end = last ? last.startSec + last.seconds : 0;
              const next = {
                operation:
                  operations.find(
                    (o) => !phases.some((p) => p.operation === o),
                  ) ??
                  last?.operation ??
                  "GET /items",
                seconds: 15,
                fromRps: 10,
                toRps: 10,
                serviceMs: 100,
                startSec: end <= 885 ? end : 0,
              };
              change({ ...project, phases: [...phases, next] });
            }}
          >
            {t("cap.add")}
          </button>
          {project.trace.length > 0 && (
            <button
              type="button"
              className={action}
              onClick={() => change({ ...project, trace: [] })}
            >
              {t("cap.clearTrace")}
            </button>
          )}
        </div>
      </details>
      <details className={card}>
        <summary className={heading}>{t("cap.settings")}</summary>
        <p className={hint}>{t("cap.settingsHelp")}</p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {keys(sharedBounds).map((k) => (
            <NumberInput
              key={k}
              value={project[k]}
              bounds={sharedBounds[k]}
              label={t(`cap.${k}`)}
              change={(v) => change({ ...project, [k]: v })}
            />
          ))}
        </div>
      </details>
      <div className="grid min-w-0 gap-3 md:grid-cols-2">
        {plans.map((plan, i) => {
          const policy = policies[i];
          function update(patch: Partial<typeof policy>) {
            const next: CapacityProject["policies"] = [...policies];
            next[i] = { ...policy, ...patch };
            // A hidden, unfinished adaptive input must not block a fixed run.
            if (patch.mode === "fixed") {
              const defaults = capacityDefaults().policies[i];
              for (const key of keys(policyBounds)) {
                if (key === "replicas") continue;
                const [min, max] = policyBounds[key];
                const v = policy[key];
                if (!Number.isInteger(v) || v < min || v > max)
                  next[i][key] = defaults[key];
              }
            }
            change({ ...project, policies: next });
          }
          return (
            <fieldset className={card} key={plan}>
              <legend
                className={
                  "rounded-full px-3 py-1 text-xs font-extrabold text-white " +
                  (i ? "bg-teal-700" : "bg-violet-700")
                }
              >
                {t("cap.plan", { plan })}
              </legend>
              <div className="grid grid-cols-2 gap-2">
                <label className="min-w-0 text-xs font-semibold">
                  {t("cap.mode")}
                  <select
                    className={field}
                    value={policy.mode}
                    onChange={(e) =>
                      update({ mode: e.target.value as typeof policy.mode })
                    }
                  >
                    <option value="fixed">{t("cap.fixed")}</option>
                    <option value="adaptive">{t("cap.adaptive")}</option>
                  </select>
                </label>
                {keys(policyBounds).map((k) =>
                  k === "replicas" || policy.mode === "adaptive" ? (
                    <NumberInput
                      key={k}
                      bounds={policyBounds[k]}
                      label={t(
                        k === "replicas" && policy.mode === "adaptive"
                          ? "cap.minimum"
                          : `cap.${k}`,
                      )}
                      value={policy[k]}
                      change={(v) => update({ [k]: v })}
                    />
                  ) : null,
                )}
              </div>
              <p className={hint}>
                {t(policy.mode === "fixed" ? "cap.fixedHelp" : "cap.autoHelp")}
              </p>
            </fieldset>
          );
        })}
      </div>
    </>
  );
}
