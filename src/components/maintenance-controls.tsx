import { useId } from "react";
import {
  hourMs,
  integer,
  metrics,
  stamp,
  timeOf,
  weekdays,
  type MaintenancePlan,
  type Metric,
} from "@/lib/maintenance-engine";
import { useI18n } from "./i18n-provider";

export const button =
  "rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 hover:border-violet-600 disabled:cursor-not-allowed disabled:opacity-40";
export const primary =
  "rounded-lg bg-violet-700 px-3 py-2 text-xs font-bold text-white hover:bg-violet-800 disabled:opacity-40";
export const field =
  "mt-1 block w-full min-w-0 rounded-lg border border-slate-300 bg-white p-2 text-sm font-normal text-slate-900 invalid:border-red-500";
export const card = "min-w-0 space-y-3 rounded-xl border border-slate-200 p-3";
export const heading = "cursor-pointer text-sm font-extrabold";
export const hint = "text-xs leading-relaxed text-slate-600";
export const label = "min-w-0 text-xs font-bold";
const grid = "grid gap-3 sm:grid-cols-2 xl:grid-cols-3";

function Whole({
  name,
  value,
  min,
  max,
  edit,
}: {
  name: string;
  value: number;
  min: number;
  max: number;
  edit: (v: number) => void;
}) {
  return (
    <label className={label}>
      {name} ({min}–{max})
      <input
        className={field}
        type="number"
        step={1}
        required
        min={min}
        max={max}
        value={Number.isFinite(value) ? value : ""}
        onChange={(e) => edit(e.currentTarget.valueAsNumber)}
      />
    </label>
  );
}
export function MaintenanceControls({
  plan,
  change,
  selected,
}: {
  plan: MaintenancePlan;
  change: (p: MaintenancePlan) => void;
  selected?: number;
}) {
  const { t } = useI18n();
  const zones = useId();
  const { history, freezes } = plan;
  const last = history.hours.at(-1)!.at,
    first = history.hours[0].at;
  function edit(patch: Partial<MaintenancePlan>) {
    change({ ...plan, ...patch });
  }
  function weight(index: number, value: number) {
    edit({
      history: {
        ...history,
        operations: history.operations.map((o, i) =>
          i === index || index === -1 ? { ...o, weight: value } : o,
        ),
      },
    });
  }
  const next = selected ?? timeOf(plan.start, true);
  return (
    <>
      <section className="rounded-xl bg-slate-50 p-3">
        <h3 className="text-xs font-bold">{t("maint.history")}</h3>
        <p className="my-1 font-mono text-xs">
          {stamp(first).replace("T", " ")} → {stamp(last).replace("T", " ")}
        </p>
        <p className={hint}>
          {t("maint.coverage", {
            observed: String(history.hours.length),
            total: String((last - first) / hourMs + 1),
            ops: String(history.operations.length),
            skipped: String(history.skipped),
          })}
        </p>
      </section>
      <fieldset className={card}>
        <legend className="px-1 text-sm font-bold">{t("maint.rules")}</legend>
        <div className={grid}>
          <label className={label}>
            {t("maint.start")}
            <input
              className={field}
              type="date"
              value={plan.start}
              onChange={(e) => edit({ start: e.target.value })}
            />
          </label>
          <Whole
            name={t("maint.days")}
            min={1}
            max={28}
            value={plan.days}
            edit={(days) => edit({ days })}
          />
          <Whole
            name={t("maint.duration")}
            min={1}
            max={12}
            value={plan.duration}
            edit={(duration) => edit({ duration })}
          />
          <Whole
            name={t("maint.minimum")}
            min={1}
            max={26}
            value={plan.minimum}
            edit={(minimum) => edit({ minimum })}
          />
          <label className={label}>
            {t("maint.metric")}
            <select
              className={field}
              value={plan.metric}
              onChange={(e) => edit({ metric: e.target.value as Metric })}
            >
              {metrics.map((m) => (
                <option key={m} value={m}>
                  {t(`maint.${m}`)}
                </option>
              ))}
            </select>
          </label>
          <label className={label}>
            {t("maint.budget")}
            <input
              className={field}
              type="number"
              min={0}
              max={6000000000000}
              step={1}
              value={plan.budget ?? ""}
              onChange={(e) =>
                edit({
                  budget:
                    e.target.value === ""
                      ? null
                      : e.currentTarget.valueAsNumber,
                })
              }
            />
          </label>
        </div>
        <p className={hint}>{t("maint.forecast")}</p>
      </fieldset>
      <details className={card}>
        <summary className={heading}>
          {t("maint.team")} · {plan.zone} · {freezes.length}
        </summary>
        <div className={grid}>
          <label className={label}>
            {t("maint.zone")}
            <input
              className={field}
              list={zones}
              value={plan.zone}
              onChange={(e) => edit({ zone: e.target.value })}
            />
          </label>
          <datalist id={zones}>
            {[
              "UTC",
              "Europe/Belgrade",
              "Europe/London",
              "Asia/Kolkata",
              "Asia/Tokyo",
              "America/New_York",
              "America/Los_Angeles",
              "Australia/Sydney",
            ].map((z) => (
              <option key={z} value={z} />
            ))}
          </datalist>
          {(["from", "until"] as const).map((k) => (
            <label className={label} key={k}>
              {t(`maint.${k}`)}
              <select
                className={field}
                value={plan[k]}
                onChange={(e) => edit({ [k]: Number(e.target.value) })}
              >
                {Array.from({ length: 24 }, (_, i) => (
                  <option key={i} value={i}>
                    {String(i).padStart(2, "0")}:00
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {weekdays.map((day, i) => (
            <label
              key={day}
              className="flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 text-xs font-bold"
            >
              <input
                type="checkbox"
                checked={plan.allowed[i]}
                onChange={() =>
                  edit({
                    allowed: plan.allowed.map((enabled, j) =>
                      j === i ? !enabled : enabled,
                    ),
                  })
                }
              />
              {t(`maint.${day}`)}
            </label>
          ))}
        </div>
        <p className={hint}>{t("maint.teamHelp")}</p>
        {freezes.map((f, i) => {
          const n = String(i + 1);
          return (
            <div
              key={i}
              className="grid items-end gap-2 lg:grid-cols-[1fr_1fr_auto]"
            >
              {(["start", "end"] as const).map((k) => (
                <label key={k} className={label}>
                  {t(k === "start" ? "maint.freezeStart" : "maint.freezeEnd", {
                    n,
                  })}
                  <input
                    type="datetime-local"
                    className={field}
                    value={f[k]}
                    onChange={(e) =>
                      edit({
                        freezes: freezes.map((item, j) =>
                          j === i ? { ...item, [k]: e.target.value } : item,
                        ),
                      })
                    }
                  />
                </label>
              ))}
              <button
                type="button"
                className={button}
                onClick={() =>
                  edit({ freezes: freezes.filter((_, j) => i !== j) })
                }
              >
                {t("maint.remove", { n })}
              </button>
            </div>
          );
        })}
        <button
          type="button"
          className={button}
          disabled={
            freezes.length >= 20 ||
            !Number.isFinite(next) ||
            !integer(plan.duration, 1, 12)
          }
          onClick={() =>
            edit({
              freezes: [
                ...freezes,
                {
                  start: stamp(next),
                  end: stamp(next + plan.duration * hourMs),
                },
              ],
            })
          }
        >
          {t("maint.add")}
        </button>
      </details>
      <details className={card}>
        <summary className={heading}>
          {t("maint.weights")} · {history.operations.length}
        </summary>
        <p className={hint}>{t("maint.weightsHelp")}</p>
        <div className={grid + " break-all"}>
          {history.operations.map((o, i) => (
            <Whole
              key={o.name}
              name={o.name}
              value={o.weight}
              min={0}
              max={100}
              edit={(value) => weight(i, value)}
            />
          ))}
        </div>
        <button type="button" className={button} onClick={() => weight(-1, 1)}>
          {t("maint.equal")}
        </button>
      </details>
    </>
  );
}
