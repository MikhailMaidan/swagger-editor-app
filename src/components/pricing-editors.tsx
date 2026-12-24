import { useState } from "react";
import {
  currencies,
  emptyRate,
  type MeterRate,
  type PricePlan,
  type OperationRule,
} from "@/lib/api-pricing";
import { useI18n } from "./i18n-provider";
import {
  button,
  card,
  Field,
  input,
  NumberField,
  primary,
  replaceAt,
  uniqueName,
  type PricingEditorProps,
} from "./pricing-controls";

export function PlanEditor({ project, change }: PricingEditorProps) {
  const { t } = useI18n();
  const [selected, setSelected] = useState(0);
  const { plans, meters, currency } = project;
  const index = Math.min(selected, plans.length - 1);
  const plan = plans[index];
  function update(patch: Partial<PricePlan>) {
    change({
      ...project,
      plans: replaceAt(plans, index, { ...plan, ...patch }),
    });
  }
  function rateAt(i: number, patch: Partial<MeterRate>) {
    update({ rates: replaceAt(plan.rates, i, { ...plan.rates[i], ...patch }) });
  }
  function copy() {
    const name = uniqueName(
      plans.map((p) => p.name),
      t("pricing.plan"),
    );
    change({ ...project, plans: [...plans, { ...plan, name }] });
    setSelected(plans.length);
  }
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-2">
        <Field label={t("pricing.editPlan")}>
          <select
            className={input}
            value={index}
            onChange={(e) => setSelected(Number(e.target.value))}
          >
            {plans.map((p, i) => (
              <option key={i} value={i}>
                {p.name}
              </option>
            ))}
          </select>
        </Field>
        <button
          className={primary}
          type="button"
          onClick={copy}
          disabled={plans.length >= 6}
        >
          {t("pricing.duplicate")}
        </button>
        <button
          className={button}
          type="button"
          disabled={plans.length === 1}
          onClick={() => {
            change({ ...project, plans: plans.filter((_, i) => i !== index) });
            setSelected(0);
          }}
        >
          {t("pricing.deletePlan")}
        </button>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label={t("pricing.plan")}>
          <input
            className={input}
            maxLength={80}
            value={plan.name}
            onChange={(e) => update({ name: e.target.value })}
          />
        </Field>
        {(["fee", "minimum"] as const).map((k) => (
          <Field key={k} label={t(`pricing.${k}`) + " (" + currency + ")"}>
            <input
              className={input}
              maxLength={10}
              inputMode="decimal"
              value={plan[k]}
              onChange={(e) =>
                update({ [k]: e.target.value.replace(",", ".") })
              }
            />
          </Field>
        ))}
      </div>
      <p className="text-xs leading-5 text-slate-600">
        {t("pricing.tierHelp")}
      </p>
      {plan.rates.map((rate, i) => (
        <fieldset key={i} className={card}>
          <legend className="px-1 font-bold">{meters[i]}</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            <NumberField
              label={t("pricing.allowance")}
              value={rate.included}
              set={(included) => rateAt(i, { included })}
            />
            <Field label={t("pricing.mode")}>
              <select
                className={input}
                value={rate.mode}
                onChange={(e) =>
                  rateAt(i, { mode: e.target.value as MeterRate["mode"] })
                }
              >
                <option value="graduated">{t("pricing.graduated")}</option>
                <option value="volume">{t("pricing.volume")}</option>
              </select>
            </Field>
          </div>
          {rate.tiers.map((tier, j) => {
            const label = t("pricing.tier", { n: String(j + 1) });
            const set = (patch: Partial<typeof tier>) =>
              rateAt(i, {
                tiers: replaceAt(rate.tiers, j, { ...tier, ...patch }),
              });
            return (
              <div
                className="grid items-end gap-2 sm:grid-cols-[1fr_1fr_auto]"
                key={j}
              >
                {tier.through === null ? (
                  <p className="py-2 font-semibold">
                    {label} · {t("pricing.unlimited")}
                  </p>
                ) : (
                  <NumberField
                    label={label + " · " + t("pricing.through")}
                    value={tier.through}
                    min={1}
                    set={(through) => set({ through })}
                  />
                )}
                <Field label={label + " · " + t("pricing.price", { currency })}>
                  <input
                    className={input}
                    maxLength={10}
                    inputMode="decimal"
                    value={tier.perThousand}
                    onChange={(e) =>
                      set({ perThousand: e.target.value.replace(",", ".") })
                    }
                  />
                </Field>
                {tier.through !== null && (
                  <button
                    type="button"
                    className={button}
                    aria-label={t("pricing.remove") + " " + label}
                    onClick={() =>
                      rateAt(i, { tiers: rate.tiers.filter((_, k) => k !== j) })
                    }
                  >
                    {t("pricing.remove")}
                  </button>
                )}
              </div>
            );
          })}
          <button
            type="button"
            className={button}
            disabled={rate.tiers.length >= 8}
            onClick={() => {
              const previous = rate.tiers.slice(0, -1);
              const last = rate.tiers.at(-1)!;
              rateAt(i, {
                tiers: [
                  ...previous,
                  { ...last, through: (previous.at(-1)?.through ?? 0) + 10000 },
                  last,
                ],
              });
            }}
          >
            {t("pricing.addTier")}
          </button>
        </fieldset>
      ))}
    </div>
  );
}

export function MeterEditor({ project, change }: PricingEditorProps) {
  const { t } = useI18n();
  const { meters, plans, rules, usage } = project;
  const [filter, setFilter] = useState("");
  const [operation, setOperation] = useState("");
  const [page, setPage] = useState(0);
  const matched = rules
    .map((rule, i) => ({ rule, i }))
    .filter(({ rule }) =>
      rule.operation.toLowerCase().includes(filter.toLowerCase()),
    );
  const start =
    Math.min(page, Math.max(0, Math.ceil(matched.length / 15) - 1)) * 15;
  const used = new Set(usage.map((row) => row.operation));
  function removeMeter(i: number) {
    change({
      ...project,
      meters: meters.filter((_, j) => i !== j),
      rules: rules.map((r) => ({
        ...r,
        meter: r.meter > i ? r.meter - 1 : r.meter,
      })),
      plans: plans.map((p) => ({
        ...p,
        rates: p.rates.filter((_, j) => i !== j),
      })),
    });
  }
  function addOperation() {
    change({
      ...project,
      rules: [
        ...rules,
        { operation: operation.trim(), meter: 0, weight: 1, policy: "success" },
      ],
    });
    setOperation("");
    setFilter("");
    setPage(Math.floor(rules.length / 15));
  }
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
        <Field label={t("pricing.name")}>
          <input
            className={input}
            value={project.title}
            maxLength={160}
            onChange={(e) => change({ ...project, title: e.target.value })}
          />
        </Field>
        <Field label={t("pricing.currency")}>
          <select
            className={input}
            value={project.currency}
            onChange={(e) =>
              change({
                ...project,
                currency: e.target.value as typeof project.currency,
              })
            }
          >
            {currencies.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
      </div>
      <div className={card}>
        <p className="text-xs text-slate-600">{t("pricing.meterHelp")}</p>
        {meters.map((meter, i) => (
          <div key={i} className="flex flex-wrap items-end gap-2">
            <Field label={t("pricing.meter") + " " + (i + 1)}>
              <input
                className={input}
                value={meter}
                maxLength={80}
                onChange={(e) =>
                  change({
                    ...project,
                    meters: replaceAt(meters, i, e.target.value),
                  })
                }
              />
            </Field>
            <button
              className={button}
              type="button"
              disabled={meters.length === 1 || rules.some((r) => r.meter === i)}
              onClick={() => removeMeter(i)}
            >
              {t("pricing.remove")}
            </button>
          </div>
        ))}
        <button
          type="button"
          disabled={meters.length >= 8}
          className={button}
          onClick={() =>
            change({
              ...project,
              meters: [...meters, uniqueName(meters, t("pricing.meter"))],
              plans: plans.map((p) => ({
                ...p,
                rates: [...p.rates, emptyRate()],
              })),
            })
          }
        >
          {t("pricing.addMeter")}
        </button>
      </div>
      <Field label={t("pricing.filter")}>
        <input
          type="search"
          className={input}
          value={filter}
          onChange={(e) => {
            setFilter(e.target.value);
            setPage(0);
          }}
        />
      </Field>
      {matched.slice(start, start + 15).map(({ rule, i }) => {
        function update(patch: Partial<OperationRule>) {
          change({
            ...project,
            rules: replaceAt(rules, i, { ...rule, ...patch }),
          });
        }
        return (
          <fieldset key={rule.operation} className={card}>
            <legend className="max-w-full break-all px-1 font-mono font-bold">
              {rule.operation}
            </legend>
            <div className="grid items-end gap-2 sm:grid-cols-[1fr_1fr_1fr_auto]">
              <Field label={t("pricing.meter")}>
                <select
                  className={input}
                  value={rule.meter}
                  onChange={(e) => update({ meter: Number(e.target.value) })}
                >
                  {meters.map((m, j) => (
                    <option key={j} value={j}>
                      {m}
                    </option>
                  ))}
                </select>
              </Field>
              <NumberField
                label={t("pricing.weight")}
                max={100}
                value={rule.weight}
                set={(weight) => update({ weight })}
              />
              <Field label={t("pricing.policy")}>
                <select
                  className={input}
                  value={rule.policy}
                  onChange={(e) =>
                    update({
                      policy: e.target.value as OperationRule["policy"],
                    })
                  }
                >
                  <option value="success">2xx</option>
                  <option value="redirects">2xx + 3xx</option>
                  <option value="all">{t("pricing.all")}</option>
                </select>
              </Field>
              <button
                type="button"
                className={button}
                disabled={used.has(rule.operation) || rules.length === 1}
                onClick={() =>
                  change({ ...project, rules: rules.filter((_, k) => k !== i) })
                }
              >
                {t("pricing.remove")}
              </button>
            </div>
          </fieldset>
        );
      })}
      {matched.length === 0 && <p>{t("pricing.noMatch")}</p>}
      {matched.length > 15 && (
        <div className="flex items-center gap-3">
          <button
            type="button"
            className={button}
            disabled={!start}
            onClick={() => setPage(start / 15 - 1)}
          >
            {t("pricing.previous")}
          </button>
          {start + 1}–{Math.min(matched.length, start + 15)} / {matched.length}
          <button
            type="button"
            className={button}
            disabled={start + 15 >= matched.length}
            onClick={() => setPage(start / 15 + 1)}
          >
            {t("pricing.next")}
          </button>
        </div>
      )}
      <div className="flex flex-wrap items-end gap-2">
        <Field label={t("pricing.operation")}>
          <input
            className={input}
            value={operation}
            placeholder="GET /orders/{id}"
            maxLength={512}
            onChange={(e) => setOperation(e.target.value)}
          />
        </Field>
        <button
          type="button"
          className={primary}
          disabled={
            rules.length >= 200 ||
            !/^[A-Z]{1,16} \/[^\s?#\\]*$/.test(operation.trim()) ||
            rules.some((r) => r.operation === operation.trim())
          }
          onClick={addOperation}
        >
          {t("pricing.addOperation")}
        </button>
      </div>
    </div>
  );
}
