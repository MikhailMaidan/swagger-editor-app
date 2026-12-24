import type { ReactNode } from "react";
import { useI18n } from "./i18n-provider";
import { decimal, type PricingProject } from "@/lib/api-pricing";

export type PricingEditorProps = {
  project: PricingProject;
  change: (next: PricingProject) => void;
};
export const button =
  "rounded-lg border border-slate-300 bg-white px-3 py-2 font-bold text-slate-800 hover:border-violet-500 disabled:cursor-not-allowed disabled:opacity-50";
export const primary =
  "rounded-lg bg-[color:var(--color-brand-purple)] px-3 py-2 font-bold text-white hover:bg-violet-900 disabled:opacity-50";
export const input =
  "w-full min-w-0 rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm font-normal text-slate-900";
export const card =
  "min-w-0 space-y-3 rounded-xl border border-slate-200 bg-white p-4";
export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="flex min-w-0 flex-col gap-1 text-xs font-bold text-slate-700">
      {label}
      {children}
    </label>
  );
}
export function NumberField({
  label,
  value,
  set,
  max = 1e12,
  min = 0,
}: {
  label: string;
  value: number;
  set: (n: number) => void;
  max?: number;
  min?: number;
}) {
  return (
    <Field label={label}>
      <input
        type="number"
        min={min}
        max={max}
        step={1}
        className={input}
        value={Number.isFinite(value) ? value : ""}
        onChange={(e) => set(e.currentTarget.valueAsNumber)}
      />
    </Field>
  );
}
export function useMoney(currency: PricingProject["currency"]) {
  const { language } = useI18n();
  const format = new Intl.NumberFormat(language === "ru" ? "ru-RU" : "en-US", {
    style: "currency",
    currency,
  });
  return (cents: number) => format.format(decimal(cents));
}
export function replaceAt<T>(list: T[], index: number, value: T) {
  return list.map((item, i) => (i === index ? value : item));
}
export function uniqueName(names: string[], base: string) {
  let n = 1;
  const used = new Set(names.map((s) => s.toLowerCase()));
  while (used.has(`${base} ${n}`.toLowerCase())) n++;
  return `${base} ${n}`;
}
