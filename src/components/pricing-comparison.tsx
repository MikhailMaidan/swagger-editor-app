import { useState } from "react";
import {
  estimate,
  type PricingProject,
  type PricingReport,
} from "@/lib/api-pricing";
import { useI18n } from "./i18n-provider";
import {
  button,
  card,
  Field,
  input,
  primary,
  useMoney,
} from "./pricing-controls";

const colors = [
  "#6d28d9",
  "#0369a1",
  "#047857",
  "#b45309",
  "#be123c",
  "#475569",
];
type Props = {
  project: PricingProject;
  report: PricingReport;
  showUsage: () => void;
};

function costCurve(plans: PricingProject["plans"], units: number[]) {
  try {
    const samples = plans.map((plan) =>
      Array.from({ length: 51 }, (_, i) => estimate(plan, units, i * 10)),
    );
    const points = samples.map((series) => series.map((q) => q.totalCents));
    const max = Math.max(1, ...points.flat());
    return { points, max, samples };
  } catch {
    // The higher multipliers can overflow even when actual usage is in range.
    return null;
  }
}

export function PricingComparison({ project, report, showUsage }: Props) {
  const { t, language } = useI18n();
  const money = useMoney(project.currency);
  const number = new Intl.NumberFormat(language === "ru" ? "ru-RU" : "en-US");
  const [key, setKey] = useState("");
  const [percent, setPercent] = useState(100);
  const [selected, setSelected] = useState(0);
  const [month, setMonth] = useState("");
  const months = Array.from(new Set(report.statements.map((s) => s.month)));
  const activeMonth = months.includes(month) ? month : "";
  const list = report.statements.filter(
    (s) => !activeMonth || s.month === activeMonth,
  );
  const statement = list.find((s) => s.key === key) ?? list[0];
  const plans = project.plans;
  const totals = plans.map((_, i) =>
    list.reduce((sum, s) => sum + s.quotes[i].totalCents, 0),
  );
  const lowest = Math.min(...totals);
  if (!statement)
    return (
      <div className={card}>
        <p className="font-bold">{t("pricing.empty")}</p>
        <p>{t("pricing.emptyHelp")}</p>
        <button type="button" className={primary} onClick={showUsage}>
          {t("pricing.addRow")}
        </button>
      </div>
    );
  const index = Math.min(selected, plans.length - 1);
  const curve = costCurve(plans, statement.units);
  const quotes = curve
    ? curve.samples.map((series) => series[percent / 10])
    : statement.quotes;
  const quote = quotes[index];
  const cheapest = Math.min(...quotes.map((q) => q.totalCents));
  return (
    <div className="min-w-0 space-y-4 tabular-nums">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h3 className="text-base font-bold">
          {t("pricing.totals", { n: String(list.length) })}
        </h3>
        <Field label={t("pricing.month")}>
          <select
            className={input}
            value={activeMonth}
            onChange={(e) => {
              setMonth(e.target.value);
              setKey("");
              setPercent(100);
            }}
          >
            <option value="">{t("pricing.anyMonth")}</option>
            {months.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </Field>
      </div>
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {plans.map((p, i) => (
          <div
            key={p.name}
            className="min-w-0 rounded-xl border border-slate-200 bg-slate-50 p-3"
          >
            <p className="break-words font-bold" style={{ color: colors[i] }}>
              {p.name}
            </p>
            <p className="my-1 break-all text-xl font-extrabold">
              {money(totals[i])}
            </p>
            <div className="my-2 h-1.5 rounded-full bg-slate-200">
              <div
                className="h-full rounded-full"
                style={{
                  width: (100 * totals[i]) / Math.max(1, ...totals) + "%",
                  background: colors[i],
                }}
              />
            </div>
            <p className="text-xs text-slate-600">
              {totals[i] === lowest
                ? t("pricing.lowest")
                : t("pricing.above", { amount: money(totals[i] - lowest) })}
            </p>
          </div>
        ))}
      </div>
      <div className="max-h-64 overflow-auto rounded-lg border border-slate-200">
        <table className="w-full text-left text-xs">
          <caption className="p-2 text-left text-slate-600">
            {t("pricing.pick")}
          </caption>
          <thead className="sticky top-0 bg-slate-100">
            <tr>
              <th className="p-2">{t("pricing.account")}</th>
              <th className="p-2">{t("pricing.month")}</th>
              <th className="p-2">{t("pricing.requests")}</th>
              {plans.map((p) => (
                <th className="p-2 text-right" key={p.name}>
                  {p.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {list.map((s) => {
              const min = Math.min(...s.quotes.map((q) => q.totalCents));
              return (
                <tr
                  key={s.key}
                  className={
                    statement.key === s.key
                      ? "bg-violet-50"
                      : "border-t border-slate-200"
                  }
                >
                  <td className="p-2">
                    <button
                      type="button"
                      aria-pressed={statement.key === s.key}
                      className="max-w-48 break-words text-left font-bold text-violet-800 underline"
                      aria-label={s.account + " · " + s.month}
                      onClick={() => {
                        setKey(s.key);
                        setPercent(100);
                      }}
                    >
                      {s.account}
                    </button>
                  </td>
                  <td className="whitespace-nowrap p-2">{s.month}</td>
                  <td className="p-2">{number.format(s.requests)}</td>
                  {s.quotes.map((q) => (
                    <td
                      className="whitespace-nowrap p-2 text-right"
                      key={q.plan}
                    >
                      {q.totalCents === min ? (
                        <strong className="text-emerald-800">
                          {money(q.totalCents)}
                          <span className="sr-only">
                            {" "}
                            {t("pricing.lowest")}
                          </span>
                        </strong>
                      ) : (
                        money(q.totalCents)
                      )}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <section className={card} aria-label={t("pricing.breakdown")}>
        <h3 className="break-words text-base font-bold">
          {statement.account} · {statement.month}
        </h3>
        <p className="text-xs text-slate-600">
          {t("pricing.counts", {
            n: number.format(statement.requests),
            excluded: number.format(statement.excluded),
          })}
        </p>
        {curve ? (
          <div className="space-y-2 rounded-xl bg-slate-50 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong>
                {t("pricing.scenario")} · {percent}%
              </strong>
              <button
                type="button"
                className={button}
                onClick={() => setPercent(100)}
              >
                {t("pricing.reset")}
              </button>
            </div>
            <p className="text-xs text-slate-600">{t("pricing.scaleHelp")}</p>
            <div className="flex gap-2">
              <div className="flex flex-col justify-between text-xs text-slate-600">
                <span>{money(curve.max)}</span>
                <span>0</span>
              </div>
              <div className="min-w-0 flex-1">
                <svg
                  role="img"
                  aria-label={t("pricing.graph")}
                  viewBox="0 0 500 150"
                  preserveAspectRatio="none"
                  className="h-40 w-full overflow-visible"
                >
                  {[0, 50, 100, 150].map((y) => (
                    <line
                      key={y}
                      x1="0"
                      x2="500"
                      y1={y}
                      y2={y}
                      stroke="#cbd5e1"
                    />
                  ))}
                  {curve.points.map((points, i) => (
                    <polyline
                      key={i}
                      fill="none"
                      stroke={colors[i]}
                      strokeWidth="2.5"
                      vectorEffect="non-scaling-stroke"
                      points={points
                        .map(
                          (n, j) => `${j * 10},${150 - (150 * n) / curve.max}`,
                        )
                        .join(" ")}
                    />
                  ))}
                  <line
                    x1={percent}
                    x2={percent}
                    y1="0"
                    y2="150"
                    stroke="#0f172a"
                    strokeDasharray="4 3"
                  />
                </svg>
                <input
                  aria-label={t("pricing.scenario")}
                  className="mt-1 w-full accent-violet-700"
                  type="range"
                  min="0"
                  max="500"
                  step="10"
                  value={percent}
                  onChange={(e) => setPercent(e.target.valueAsNumber)}
                />
                <div className="flex justify-between text-xs">
                  {[0, 100, 200, 300, 400, 500].map((n) => (
                    <span key={n}>{n}%</span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <p role="alert">{t("pricing.error.overflow")}</p>
        )}
        <div className="flex flex-wrap gap-2" aria-live="polite">
          {quotes.map((q, i) => (
            <button
              type="button"
              key={q.plan}
              className={
                button +
                " max-w-full break-words text-left aria-pressed:ring-2 aria-pressed:ring-slate-500"
              }
              aria-pressed={i === index}
              onClick={() => setSelected(i)}
            >
              <span style={{ color: colors[i] }}>{q.plan}</span> ·{" "}
              {money(q.totalCents)}{" "}
              {q.totalCents === cheapest && (
                <span className="text-xs text-emerald-800">
                  ({t("pricing.lowest")})
                </span>
              )}
            </button>
          ))}
        </div>
        <h4 className="break-words font-bold">
          {t("pricing.breakdown")} · {quote.plan} · {curve ? percent : 100}%
        </h4>
        <div className="flex flex-wrap justify-between gap-2">
          <span>{t("pricing.fee")}</span>
          <span>{money(quote.feeCents)}</span>
        </div>
        {quote.lines.map((line, i) => (
          <div key={i} className="border-t border-slate-200 pt-2">
            <div className="flex flex-wrap justify-between gap-2 font-semibold">
              <span className="break-words">
                {project.meters[i]} ·{" "}
                {t(`pricing.${plans[index].rates[i].mode}`)}
              </span>
              <span>{money(line.chargeCents)}</span>
            </div>
            <p className="text-xs text-slate-600">
              {t("pricing.line", {
                units: number.format(line.units),
                included: number.format(line.included),
                billable: number.format(line.billable),
              })}
            </p>
            {line.slices.map((s) => (
              <p key={s.tier} className="mt-1 text-xs">
                {t("pricing.tier", { n: String(s.tier) })} ·{" "}
                {number.format(s.quantity)} × {money(s.rateCents)} /{" "}
                {number.format(1000)}
              </p>
            ))}
          </div>
        ))}
        <div className="flex flex-wrap justify-between gap-2">
          <span>{t("pricing.topUp")}</span>
          <span>{money(quote.minimumCents)}</span>
        </div>
        <div className="flex flex-wrap justify-between gap-2 border-t border-slate-300 pt-3 text-base font-bold">
          <span>{t("pricing.total")}</span>
          <span>{money(quote.totalCents)}</span>
        </div>
      </section>
    </div>
  );
}
