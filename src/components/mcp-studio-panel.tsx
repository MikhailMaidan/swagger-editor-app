"use client";

import { memo, useState } from "react";
import { useI18n } from "./i18n-provider";
import { readTransformSource } from "@/lib/api-transform";
import { writeTextToClipboard } from "@/lib/clipboard";
import {
  MCP_SERVER_FILE,
  createMcpClientConfig,
  createMcpServerSource,
  listCredentialVariables,
} from "@/lib/mcp-export";
import {
  authEnvNames,
  buildHttpRequest,
  validateArguments,
  type McpCatalog,
  type McpTool,
} from "@/lib/mcp-runtime";
import {
  MAX_MCP_TOOLS,
  compileMcpTools,
  type McpCompilation,
} from "@/lib/mcp-tools";
import { downloadTextFile } from "@/lib/schema-download";
import type { TranslationKey } from "@/lib/translations";

const buttonClass =
  "rounded-lg border border-[color:var(--color-brand-border)] bg-white px-3 py-2 text-xs font-bold text-[color:var(--color-brand-navy)] hover:border-[color:var(--color-brand-purple)] disabled:cursor-not-allowed disabled:opacity-50";
const inputClass =
  "mt-1 w-full min-w-0 rounded-lg border border-[color:var(--color-brand-border)] bg-white p-2 text-xs text-[color:var(--color-brand-navy)]";
const sectionClass =
  "rounded-xl border border-[color:var(--color-brand-border)] p-4";
const preClass =
  "mt-2 max-h-72 overflow-auto rounded-lg bg-slate-50 p-3 font-mono text-xs break-all whitespace-pre-wrap";
const MANY_TOOLS = 40;

type Feedback = { key: TranslationKey; error: boolean };

function isHttpUrl(value: string) {
  try {
    return /^https?:$/.test(new URL(value).protocol);
  } catch {
    return false;
  }
}

/** The request a call would make, with credentials replaced by their names. */
function describeRequest(tool: McpTool, args: unknown, baseUrl: string) {
  const errors = validateArguments(tool.inputSchema, args);
  if (errors.length) return errors.join("\n");
  const env = Object.fromEntries(
    tool.security
      .flat()
      .flatMap(authEnvNames)
      // Plain letters and digits survive URL encoding unchanged.
      .map((name) => [name, name]),
  );
  try {
    const request = buildHttpRequest(
      tool,
      args as Record<string, unknown>,
      baseUrl,
      env,
    );
    return [
      `${request.method} ${request.url}`,
      ...Object.entries(request.headers).map(([k, v]) => `${k}: ${v}`),
      ...(request.body === undefined ? [] : ["", request.body]),
    ].join("\n");
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
}

export const McpStudioPanel = memo(function McpStudioPanel({
  getSchemaText,
}: {
  getSchemaText: () => string;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [compiled, setCompiled] = useState<McpCompilation | null>(null);
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [baseUrl, setBaseUrl] = useState("");
  const [filter, setFilter] = useState("");
  const [toolId, setToolId] = useState("");
  const [argumentsText, setArgumentsText] = useState("{}");
  const [requestText, setRequestText] = useState("");
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const candidates = compiled?.candidates ?? [];
  const chosen = candidates.filter((item) => selected.has(item.id));
  const needle = filter.trim().toLowerCase();
  const visible = needle
    ? candidates.filter((item) =>
        `${item.id} ${item.tool.name}`.toLowerCase().includes(needle),
      )
    : candidates;
  const active = chosen.find((item) => item.id === toolId) ?? chosen[0];
  const validBase = isHttpUrl(baseUrl);
  const catalog: McpCatalog | null = compiled
    ? {
        title: compiled.title,
        version: compiled.version,
        baseUrl,
        tools: chosen.map((item) => item.tool),
      }
    : null;
  const variables = catalog ? listCredentialVariables(catalog.tools) : [];

  function select(ids: string[]) {
    setSelected(new Set(ids));
    setRequestText("");
    setFeedback(null);
  }
  const readOnlyIds = (items: McpCompilation["candidates"]) =>
    items
      .filter((item) => item.usable && item.tool.readOnly)
      .map((item) => item.id);

  function analyze() {
    setCompiled(null);
    setRequestText("");
    setFeedback(null);
    try {
      const next = compileMcpTools(
        readTransformSource(getSchemaText(), { readOnly: true }).document,
      );
      if (!next.candidates.length) {
        setFeedback({ key: "mcp.error.empty", error: true });
        return;
      }
      setCompiled(next);
      setBaseUrl(next.baseUrl);
      setSelected(new Set(readOnlyIds(next.candidates)));
      setFilter("");
      setToolId("");
      setArgumentsText("{}");
    } catch {
      setFeedback({ key: "mcp.error.source", error: true });
    }
  }

  function preview() {
    if (!active) return;
    let args: unknown;
    try {
      args = JSON.parse(argumentsText);
    } catch {
      args = null;
    }
    setRequestText(
      typeof args === "object" && args !== null && !Array.isArray(args)
        ? describeRequest(active.tool, args, baseUrl)
        : t("mcp.invalidJson"),
    );
  }

  function download(text: string, fileName: string, type: string) {
    const ok = downloadTextFile(text, fileName, type);
    setFeedback({
      key: ok ? "mcp.downloaded" : "mcp.exportError",
      error: !ok,
    });
  }

  async function copyConfig() {
    if (!catalog) return;
    const ok = await writeTextToClipboard(createMcpClientConfig(catalog));
    setFeedback({ key: ok ? "mcp.copied" : "mcp.exportError", error: !ok });
  }

  return (
    <details
      className="rounded-2xl border border-[color:var(--color-brand-border)] bg-white"
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary className="cursor-pointer px-5 py-4 text-sm font-extrabold text-[color:var(--color-brand-navy)]">
        {t("mcp.title")}
      </summary>
      {open && (
        <div className="space-y-4 px-5 pb-5 text-xs text-[color:var(--color-brand-navy)]">
          <p className="text-[color:var(--color-brand-muted)]">
            {t("mcp.description")}
          </p>
          <button className={buttonClass} type="button" onClick={analyze}>
            {t("mcp.analyze")}
          </button>
          {feedback && (
            <p
              className={feedback.error ? "text-red-700" : "text-green-700"}
              role={feedback.error ? "alert" : "status"}
            >
              {t(feedback.key)}
            </p>
          )}
          {compiled && catalog && (
            <>
              <section className={sectionClass}>
                <h3 className="font-bold">{t("mcp.tools")}</h3>
                <label className="mt-2 block font-bold">
                  {t("mcp.filter")}
                  <input
                    className={inputClass}
                    value={filter}
                    onChange={(event) => setFilter(event.target.value)}
                  />
                </label>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button
                    className={buttonClass}
                    type="button"
                    onClick={() => select(readOnlyIds(candidates))}
                  >
                    {t("mcp.selectReadOnly")}
                  </button>
                  <button
                    className={buttonClass}
                    type="button"
                    onClick={() =>
                      select(
                        candidates
                          .filter((item) => item.usable)
                          .map((item) => item.id),
                      )
                    }
                  >
                    {t("mcp.selectAll")}
                  </button>
                  <button
                    className={buttonClass}
                    type="button"
                    onClick={() => select([])}
                  >
                    {t("mcp.selectNone")}
                  </button>
                </div>
                <p className="mt-2 font-bold" aria-live="polite">
                  {t("mcp.summary", {
                    selected: String(chosen.length),
                    total: String(candidates.length),
                    tokens: String(
                      chosen.reduce((sum, item) => sum + item.tokens, 0),
                    ),
                  })}
                </p>
                {chosen.length > MANY_TOOLS && (
                  <p className="mt-1 text-amber-700">
                    {t("mcp.manyTools", { count: String(MANY_TOOLS) })}
                  </p>
                )}
                {compiled.truncated && (
                  <p className="mt-1 text-amber-700">
                    {t("mcp.truncated", { count: String(MAX_MCP_TOOLS) })}
                  </p>
                )}
                <ul className="mt-2 max-h-96 space-y-2 overflow-auto">
                  {visible.map((item) => (
                    <li key={item.id}>
                      <label className="flex items-start gap-2">
                        <input
                          checked={selected.has(item.id)}
                          disabled={!item.usable}
                          type="checkbox"
                          onChange={(event) => {
                            const next = new Set(selected);
                            if (event.target.checked) next.add(item.id);
                            else next.delete(item.id);
                            select([...next]);
                          }}
                        />
                        <span className="min-w-0 break-all">
                          <strong>{item.tool.name}</strong> — {item.id} ·{" "}
                          {t(item.tool.readOnly ? "mcp.read" : "mcp.write")} ·{" "}
                          {t("mcp.tokens", { count: String(item.tokens) })}
                        </span>
                      </label>
                      {(item.issues.length > 0 || !item.usable) && (
                        <ul className="ml-6 text-amber-700">
                          {!item.usable && <li>{t("mcp.unusable")}</li>}
                          {item.issues.map((issue) => (
                            <li key={issue}>{t(`mcp.issue.${issue}`)}</li>
                          ))}
                        </ul>
                      )}
                    </li>
                  ))}
                </ul>
              </section>

              <label className="block font-bold">
                {t("mcp.baseUrl")}
                <input
                  className={inputClass}
                  value={baseUrl}
                  onChange={(event) => {
                    setBaseUrl(event.target.value);
                    setRequestText("");
                    setFeedback(null);
                  }}
                />
              </label>
              {!validBase && (
                <p className="text-red-700">{t("mcp.error.baseUrl")}</p>
              )}

              {active && (
                <section className={sectionClass}>
                  <h3 className="font-bold">{t("mcp.dryRun")}</h3>
                  <label className="mt-2 block font-bold">
                    {t("mcp.dryRunTool")}
                    <select
                      className={inputClass}
                      value={active.id}
                      onChange={(event) => {
                        setToolId(event.target.value);
                        setArgumentsText("{}");
                        setRequestText("");
                      }}
                    >
                      {chosen.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.tool.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <details className="mt-2">
                    <summary className="cursor-pointer font-bold">
                      {t("mcp.schema")}
                    </summary>
                    <pre className={preClass}>
                      {JSON.stringify(active.tool.inputSchema, null, 2)}
                    </pre>
                  </details>
                  <label className="mt-2 block font-bold">
                    {t("mcp.arguments")}
                    <textarea
                      className={`${inputClass} h-28 font-mono`}
                      spellCheck={false}
                      value={argumentsText}
                      onChange={(event) => {
                        setArgumentsText(event.target.value);
                        setRequestText("");
                      }}
                    />
                  </label>
                  <button
                    className={`${buttonClass} mt-2`}
                    disabled={!validBase}
                    type="button"
                    onClick={preview}
                  >
                    {t("mcp.preview")}
                  </button>
                  {requestText && (
                    <>
                      <p className="mt-2 text-[color:var(--color-brand-muted)]">
                        {t("mcp.dryRunNote")}
                      </p>
                      <pre aria-label={t("mcp.request")} className={preClass}>
                        {requestText}
                      </pre>
                    </>
                  )}
                </section>
              )}

              <section className={sectionClass}>
                <h3 className="font-bold">{t("mcp.export")}</h3>
                <p className="mt-1">{t("mcp.exportNote")}</p>
                {variables.length > 0 && (
                  <p className="mt-1 break-all">
                    {t("mcp.variables")}: <code>{variables.join(", ")}</code>
                  </p>
                )}
                <div className="mt-2 flex flex-wrap gap-2">
                  <button
                    className={buttonClass}
                    disabled={!chosen.length || !validBase}
                    type="button"
                    onClick={() =>
                      download(
                        createMcpServerSource(catalog),
                        MCP_SERVER_FILE,
                        "text/javascript",
                      )
                    }
                  >
                    {t("mcp.downloadServer")}
                  </button>
                  <button
                    className={buttonClass}
                    disabled={!chosen.length || !validBase}
                    type="button"
                    onClick={() =>
                      download(
                        createMcpClientConfig(catalog),
                        "mcp-client-config.json",
                        "application/json",
                      )
                    }
                  >
                    {t("mcp.downloadConfig")}
                  </button>
                  <button
                    className={buttonClass}
                    disabled={!chosen.length || !validBase}
                    type="button"
                    onClick={() => void copyConfig()}
                  >
                    {t("mcp.copyConfig")}
                  </button>
                </div>
              </section>
            </>
          )}
        </div>
      )}
    </details>
  );
});
