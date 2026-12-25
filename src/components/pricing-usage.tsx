import { useRef, useState } from "react";
import {
  checkPricing,
  MAX_PRICING_BYTES,
  PricingError,
  type UsageRecord,
} from "@/lib/api-pricing";
import { MAX_HAR_BYTES } from "@/lib/har-inspector";
import { mergeUsage, readPricingHar, readUsage } from "@/lib/pricing-files";
import { useI18n } from "./i18n-provider";
import {
  button,
  card,
  Field,
  input,
  NumberField,
  primary,
  type PricingEditorProps,
} from "./pricing-controls";

function nextId(rows: UsageRecord[]) {
  const ids = new Set(rows.map((row) => row.id));
  let n = rows.length + 1;
  while (ids.has("row-" + n)) n++;
  return "row-" + n;
}

export function PricingUsage({ project, change }: PricingEditorProps) {
  const { t } = useI18n();
  const { usage, rules } = project;
  const [mode, setMode] = useState<"manual" | "rows" | "har">("manual");
  const [row, setRow] = useState<UsageRecord>(() => ({
    id: nextId(usage),
    account: usage[0]?.account ?? "Customer A",
    month: usage[0]?.month ?? new Date().toISOString().slice(0, 7),
    operation: rules[0].operation,
    status: 200,
    count: 1000,
  }));
  const [editing, setEditing] = useState<string | null>(null);
  const [source, setSource] = useState("");
  const [batch, setBatch] = useState("capture-1");
  const [prefix, setPrefix] = useState("");
  const [origin, setOrigin] = useState("");
  const [origins, setOrigins] = useState<string[]>([]);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<
    | (ReturnType<typeof mergeUsage> & { skipped: number; ambiguous: number })
    | null
  >(null);
  const [page, setPage] = useState(0);
  const [filter, setFilter] = useState("");
  const token = useRef(0);
  const file = useRef<HTMLInputElement>(null);
  const rows = usage.filter((r) =>
    (r.account + " " + r.month + " " + r.operation + " " + r.id)
      .toLowerCase()
      .includes(filter.toLowerCase()),
  );
  const start =
    Math.min(page, Math.max(0, Math.ceil(rows.length / 20) - 1)) * 20;
  function reset() {
    token.current++;
    setError("");
    setNotice("");
    setPreview(null);
  }
  function fail(reason: unknown) {
    setError(
      reason instanceof PricingError
        ? t(`pricing.error.${reason.code}`) + " " + reason.detail
        : t("pricing.error.usage"),
    );
  }
  function patch(fields: Partial<UsageRecord>) {
    reset();
    setRow({ ...row, ...fields });
  }
  function manual() {
    reset();
    try {
      const next = editing
        ? { ...project, usage: usage.map((r) => (r.id === editing ? row : r)) }
        : mergeUsage(project, [row]).next;
      if (editing) checkPricing(next);
      if (next.usage.length === usage.length && !editing)
        throw new PricingError("conflict", row.id);
      change(next);
      setEditing(null);
      setRow({ ...row, id: nextId(next.usage) });
      setNotice(t("pricing.savedRow"));
      if (!editing) {
        setFilter("");
        setPage(Math.floor((next.usage.length - 1) / 20));
      }
    } catch (reason) {
      fail(reason);
    }
  }
  async function load(file: File) {
    reset();
    const current = token.current;
    if (file.size > (mode === "har" ? MAX_HAR_BYTES : MAX_PRICING_BYTES))
      return fail(new PricingError("limit"));
    try {
      const raw = await file.text();
      if (current !== token.current) return;
      setSource(raw);
      setOrigin("");
      setOrigins([]);
    } catch {
      if (current === token.current) setError(t("pricing.error.file"));
    }
  }
  function prepare() {
    reset();
    try {
      let incoming: UsageRecord[],
        skipped = 0,
        ambiguous = 0;
      if (mode === "har") {
        const capture = readPricingHar(source, project, {
          account: row.account,
          month: row.month,
          batch,
          prefix,
          origin,
        });
        setOrigins(capture.origins);
        setOrigin(capture.origin);
        incoming = capture.rows;
        skipped = capture.skipped;
        ambiguous = capture.ambiguous;
      } else incoming = readUsage(source);
      setPreview({ ...mergeUsage(project, incoming), skipped, ambiguous });
    } catch (reason) {
      fail(reason);
    }
  }
  const identity = (
    <>
      <Field label={t("pricing.account")}>
        <input
          className={input}
          value={row.account}
          maxLength={80}
          onChange={(e) => patch({ account: e.target.value })}
        />
      </Field>
      <Field label={t("pricing.month")}>
        <input
          type="month"
          className={input}
          value={row.month}
          onChange={(e) => patch({ month: e.target.value })}
        />
      </Field>
    </>
  );
  return (
    <div className="space-y-4">
      <div className={card}>
        <div className="flex flex-wrap gap-2">
          {(["manual", "rows", "har"] as const).map((m) => (
            <button
              type="button"
              key={m}
              aria-pressed={mode === m}
              className={mode === m ? primary : button}
              onClick={() => {
                if (mode === m) return;
                reset();
                setMode(m);
                setSource("");
                setOrigins([]);
                setOrigin("");
                setEditing(null);
                setRow({ ...row, id: nextId(usage) });
              }}
            >
              {t(`pricing.${m}`)}
            </button>
          ))}
        </div>
        {mode === "manual" ? (
          <>
            <p className="text-xs text-slate-600">{t("pricing.rowHelp")}</p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {identity}
              <Field label={t("pricing.rowId")}>
                <input
                  className={input}
                  maxLength={160}
                  readOnly={Boolean(editing)}
                  value={row.id}
                  onChange={(e) => patch({ id: e.target.value })}
                />
              </Field>
              <Field label={t("pricing.operation")}>
                <select
                  className={input}
                  value={row.operation}
                  onChange={(e) => patch({ operation: e.target.value })}
                >
                  {rules.map((r) => (
                    <option key={r.operation}>{r.operation}</option>
                  ))}
                </select>
              </Field>
              <NumberField
                label={t("pricing.status")}
                value={row.status}
                set={(status) => patch({ status })}
                min={100}
                max={599}
              />
              <NumberField
                label={t("pricing.requests")}
                value={row.count}
                set={(count) => patch({ count })}
                max={100_000_000}
              />
            </div>
            <button type="button" className={primary} onClick={manual}>
              {t(editing ? "pricing.updateRow" : "pricing.addRow")}
            </button>
            {editing && (
              <button
                type="button"
                className={button}
                onClick={() => {
                  reset();
                  setEditing(null);
                  setRow({ ...row, id: nextId(usage) });
                }}
              >
                {t("pricing.cancel")}
              </button>
            )}
          </>
        ) : (
          <>
            <p className="text-xs leading-5 text-slate-600">
              {t(mode === "har" ? "pricing.harHelp" : "pricing.rowsHelp")}
            </p>
            {mode === "har" ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {identity}
                <Field label={t("pricing.batch")}>
                  <input
                    className={input}
                    value={batch}
                    maxLength={64}
                    onChange={(e) => {
                      reset();
                      setBatch(e.target.value);
                    }}
                  />
                </Field>
                <Field label={t("pricing.prefix")}>
                  <input
                    className={input}
                    value={prefix}
                    placeholder="/api/v1"
                    onChange={(e) => {
                      reset();
                      setPrefix(e.target.value);
                    }}
                  />
                </Field>
                {origins.length > 0 && (
                  <Field label={t("pricing.origin")}>
                    <select
                      className={input}
                      value={origin}
                      onChange={(e) => {
                        reset();
                        setOrigin(e.target.value);
                      }}
                    >
                      {origins.map((o) => (
                        <option key={o}>{o}</option>
                      ))}
                    </select>
                  </Field>
                )}
              </div>
            ) : (
              <pre className="overflow-auto rounded-lg bg-slate-100 p-2 text-xs">
                {JSON.stringify(row)}
              </pre>
            )}
            <input
              type="file"
              ref={file}
              hidden
              accept={mode === "har" ? ".har,.json" : ".json,.ndjson,.jsonl"}
              onChange={(e) => {
                const selected = e.target.files?.[0];
                e.target.value = "";
                if (selected) void load(selected);
              }}
            />
            <button
              type="button"
              className={button}
              onClick={() => file.current?.click()}
            >
              {t("pricing.file")}
            </button>
            <Field label={t("pricing.paste")}>
              <textarea
                className={input + " font-mono"}
                rows={4}
                spellCheck={false}
                value={source}
                onChange={(e) => {
                  reset();
                  setSource(e.target.value);
                  setOrigins([]);
                  setOrigin("");
                }}
              />
            </Field>
            <button
              type="button"
              className={button}
              disabled={!source.trim()}
              onClick={prepare}
            >
              {t("pricing.preview")}
            </button>
            {preview && (
              <div className="space-y-2 rounded-lg bg-violet-50 p-3">
                <p>
                  {t("pricing.previewInfo", {
                    added: String(preview.added),
                    duplicates: String(preview.duplicates),
                    skipped: String(preview.skipped),
                    ambiguous: String(preview.ambiguous),
                  })}
                </p>
                {preview.next.usage
                  .slice(usage.length, usage.length + 3)
                  .map((r) => (
                    <p className="break-all font-mono text-xs" key={r.id}>
                      {r.month} · {r.account} · {r.operation} · {r.status} ×{" "}
                      {r.count}
                    </p>
                  ))}
                <button
                  type="button"
                  className={primary}
                  disabled={!preview.added}
                  onClick={() => {
                    change(preview.next);
                    reset();
                    setSource("");
                    setOrigins([]);
                    setOrigin("");
                    setRow({ ...row, id: nextId(preview.next.usage) });
                    setNotice(
                      t("pricing.imported", { n: String(preview.added) }),
                    );
                    setFilter("");
                    setPage(Math.floor(usage.length / 20));
                  }}
                >
                  {t("pricing.append")}
                </button>
              </div>
            )}
          </>
        )}
        {error && (
          <p role="alert" className="break-words text-red-700">
            {error}
          </p>
        )}
        {notice && (
          <p role="status" className="text-emerald-800">
            {notice}
          </p>
        )}
      </div>
      {usage.length > 0 && (
        <>
          <div className="flex flex-wrap items-end justify-between gap-2">
            <Field label={t("pricing.searchRows")}>
              <input
                className={input}
                type="search"
                value={filter}
                onChange={(e) => {
                  setFilter(e.target.value);
                  setPage(0);
                }}
              />
            </Field>
            <button
              type="button"
              className={button}
              onClick={() => {
                reset();
                change({ ...project, usage: [] });
                setEditing(null);
                setRow({ ...row, id: "row-1" });
              }}
            >
              {t("pricing.clear")}
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr>
                  {(
                    [
                      "account",
                      "month",
                      "operation",
                      "status",
                      "requests",
                      "rowId",
                      "actions",
                    ] as const
                  ).map((k) => (
                    <th className="p-2" key={k}>
                      {t(`pricing.${k}`)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.slice(start, start + 20).map((r) => (
                  <tr key={r.id} className="border-t border-slate-200">
                    {[
                      r.account,
                      r.month,
                      r.operation,
                      r.status,
                      r.count,
                      r.id,
                    ].map((v, i) => (
                      <td className="max-w-48 break-words p-2" key={i}>
                        {v}
                      </td>
                    ))}
                    <td className="flex gap-2 p-2">
                      <button
                        type="button"
                        className={button}
                        onClick={() => {
                          reset();
                          setMode("manual");
                          setRow(r);
                          setEditing(r.id);
                        }}
                      >
                        {t("pricing.edit")}
                      </button>
                      <button
                        type="button"
                        className={button}
                        onClick={() => {
                          reset();
                          change({
                            ...project,
                            usage: usage.filter((other) => other.id !== r.id),
                          });
                          if (r.id === editing) {
                            setRow({ ...row, id: nextId(usage) });
                            setEditing(null);
                          }
                        }}
                      >
                        {t("pricing.remove")}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!rows.length && <p>{t("pricing.noMatch")}</p>}
          {rows.length > 20 && (
            <div className="flex items-center gap-3">
              <button
                type="button"
                className={button}
                disabled={!start}
                onClick={() => setPage(start / 20 - 1)}
              >
                {t("pricing.previous")}
              </button>
              {start + 1}–{Math.min(start + 20, rows.length)} / {rows.length}
              <button
                type="button"
                className={button}
                disabled={start + 20 >= rows.length}
                onClick={() => setPage(start / 20 + 1)}
              >
                {t("pricing.next")}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
