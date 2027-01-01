"use client";

import { memo, useEffect, useId, useMemo, useRef, useState } from "react";
import { useI18n } from "./i18n-provider";
import {
  MAX_TRANSFORM_BYTES,
  TransformError,
  readTransformSource,
  serializeTransformation,
  type TransformSource,
} from "@/lib/api-transform";
import { JsonPathError, MAX_JSONPATH_LENGTH } from "@/lib/jsonpath";
import {
  EXAMPLE_OVERLAY,
  MAX_REPORTED_PATHS,
  OverlayError,
  applyOverlay,
  generateOverlay,
  parseOverlay,
  runOverlayQuery,
  serializeOverlay,
  type OverlayPreview,
} from "@/lib/openapi-overlay";
import { writeTextToClipboard } from "@/lib/clipboard";
import { isComposingKeyboardEvent } from "@/lib/keyboard-shortcut";
import { truncateJsonPreview } from "@/lib/response-data-explorer";
import { downloadTextFile } from "@/lib/schema-download";
import { isJsonText, type SchemaFormat } from "@/lib/openapi";
import type { TranslationKey } from "@/lib/translations";

const buttonClass =
  "rounded-lg border border-[color:var(--color-brand-border)] bg-white px-3 py-2 text-xs font-bold text-[color:var(--color-brand-navy)] hover:border-[color:var(--color-brand-purple)] disabled:cursor-not-allowed disabled:opacity-50";
const pathButtonClass =
  "rounded border border-[color:var(--color-brand-border)] px-1.5 text-[11px] font-bold hover:border-[color:var(--color-brand-purple)] disabled:cursor-not-allowed disabled:opacity-50";
const inputClass =
  "mt-1 w-full min-w-0 rounded-lg border border-[color:var(--color-brand-border)] bg-white p-2 text-xs text-[color:var(--color-brand-navy)]";
const PREVIEW_LIMIT = 50000;

type Feedback = {
  key: TranslationKey;
  error: boolean;
  values?: Record<string, string>;
  action?: number | null;
  detail?: string;
  queryLocation?: OverlayError["queryLocation"];
};
type QueryResult =
  | ({ ok: true } & ReturnType<typeof runOverlayQuery>)
  | { ok: false; error: JsonPathError };

export const OverlayStudioPanel = memo(function OverlayStudioPanel({
  getSchemaText,
  onApply,
}: {
  getSchemaText: () => string;
  onApply: (text: string) => void;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("$.paths.*[?@.deprecated == true]");
  const [queryResult, setQueryResult] = useState<QueryResult | null>(null);
  const queryInput = useRef<HTMLTextAreaElement>(null);
  const queryHintId = useId();
  const queryErrorId = useId();
  // Native maxLength can silently turn a pasted query into a different valid query.
  const queryTooLong = query.length > MAX_JSONPATH_LENGTH;
  let queryError = null;
  if (queryTooLong) {
    queryError = t("overlay.queryTooLong", {
      limit: String(MAX_JSONPATH_LENGTH),
    });
  } else if (queryResult?.ok === false) {
    const { error } = queryResult;
    queryError = t(`overlay.queryError.${error.code}`, {
      position: String(error.characterNumber(query)),
    });
    if (error.code !== "limit" && query.includes("\n")) {
      const { line, column } = error.lineAndColumn(query);
      queryError +=
        " " +
        t("overlay.queryLocation", {
          line: String(line),
          column: String(column),
        });
    }
  }
  const [overlayText, setOverlayText] = useState("");
  const [preview, setPreview] = useState<OverlayPreview | null>(null);
  const [format, setFormat] = useState<SchemaFormat>("yaml");
  const [baseline, setBaseline] = useState<TransformSource | null>(null);
  const [undo, setUndo] = useState<{ before: string; after: string } | null>(
    null,
  );
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const feedbackGeneration = useRef(0);
  const importGeneration = useRef(0);
  useEffect(
    () => () => {
      feedbackGeneration.current++;
      importGeneration.current++;
    },
    [],
  );
  const output = useMemo(() => {
    if (!preview) return null;
    try {
      return { text: serializeTransformation(preview, format), error: false };
    } catch {
      return { text: "", error: true };
    }
  }, [preview, format]);

  function resetFeedback() {
    feedbackGeneration.current++;
    setFeedback(null);
  }
  function fail(error: unknown) {
    if (error instanceof OverlayError)
      setFeedback({
        key: `overlay.error.${error.code}`,
        error: true,
        action: error.action,
        detail: error.detail,
        queryLocation: error.queryLocation,
      });
    else if (error instanceof TransformError)
      setFeedback({
        key:
          error.code === "limit"
            ? "overlay.error.limit"
            : error.code === "precision"
              ? "overlay.error.precision"
              : "overlay.error.source",
        error: true,
        detail: error.detail,
      });
    else setFeedback({ key: "overlay.error.structure", error: true });
  }
  function readSource() {
    return readTransformSource(getSchemaText());
  }

  function changeQuery(text: string) {
    setQuery(text);
    setQueryResult(null);
  }

  function runQuery() {
    if (queryTooLong) return;
    resetFeedback();
    try {
      const result = runOverlayQuery(readSource().document, query);
      setQueryResult({ ok: true, ...result });
    } catch (error) {
      if (error instanceof JsonPathError) {
        setQueryResult({ ok: false, error });
        if (error.code !== "limit" && queryInput.current) {
          queryInput.current.focus();
          queryInput.current.setSelectionRange(error.position, error.position);
        }
      } else {
        setQueryResult(null);
        fail(error);
      }
    }
  }

  function changeOverlay(text: string) {
    // Only replacing the overlay or selecting another file supersedes a read.
    importGeneration.current++;
    setLoading(false);
    resetFeedback();
    setOverlayText(text);
    setPreview(null);
  }

  function previewOverlay() {
    resetFeedback();
    setPreview(null);
    try {
      const source = readSource();
      const next = applyOverlay(source, parseOverlay(overlayText));
      setFormat(source.format);
      setPreview(next);
      setFeedback({ key: "overlay.ready", error: false });
    } catch (error) {
      fail(error);
    }
  }

  async function readFile(file: File) {
    resetFeedback();
    const token = ++importGeneration.current;
    setLoading(true);
    let text: string;
    try {
      if (file.size > MAX_TRANSFORM_BYTES) throw new OverlayError("limit");
      text = await file.text();
    } catch (error) {
      if (token !== importGeneration.current) return;
      setLoading(false);
      resetFeedback();
      if (error instanceof OverlayError) fail(error);
      else setFeedback({ key: "overlay.error.read", error: true });
      return;
    }
    if (token !== importGeneration.current) return;
    changeOverlay(text);
    setFeedback({ key: "overlay.imported", error: false });
  }

  async function exportText(
    text: string,
    copy: boolean,
    fileName: string,
    type: string,
  ) {
    resetFeedback();
    const token = feedbackGeneration.current;
    const ok = copy
      ? await writeTextToClipboard(text)
      : downloadTextFile(text, fileName, type);
    if (token === feedbackGeneration.current)
      setFeedback({
        key: ok
          ? copy
            ? "overlay.copied"
            : "overlay.downloaded"
          : copy
            ? "overlay.error.copy"
            : "overlay.error.download",
        error: !ok,
      });
  }

  function downloadOverlay() {
    const extension = isJsonText(overlayText) ? "json" : "yaml";
    void exportText(
      overlayText,
      false,
      `rsswag-overlay.${extension}`,
      `application/${extension}`,
    );
  }

  function apply() {
    resetFeedback();
    if (!preview || !output || output.error) return;
    if (getSchemaText() !== preview.source.text) {
      setFeedback({ key: "overlay.error.stale", error: true });
      return;
    }
    setUndo({ before: preview.source.text, after: output.text });
    onApply(output.text);
    setQueryResult(null);
    setPreview(null);
    setFeedback({ key: "overlay.applied", error: false });
  }

  function restore() {
    resetFeedback();
    if (!undo) return;
    if (getSchemaText() !== undo.after) {
      setFeedback({ key: "overlay.error.undo", error: true });
      return;
    }
    onApply(undo.before);
    setQueryResult(null);
    setPreview(null);
    setUndo(null);
    setFeedback({ key: "overlay.undone", error: false });
  }

  function captureBaseline() {
    resetFeedback();
    try {
      setBaseline(readSource());
      setFeedback({ key: "overlay.baselineCaptured", error: false });
    } catch (error) {
      fail(error);
    }
  }

  function generate() {
    resetFeedback();
    if (!baseline) {
      setFeedback({ key: "overlay.error.baseline", error: true });
      return;
    }
    try {
      const current = readSource();
      const overlay = generateOverlay(
        baseline.document,
        current.document,
        `${current.title} changes`,
      );
      changeOverlay(serializeOverlay(overlay, current.format));
      setFeedback({
        key: "overlay.generated",
        error: false,
        values: { count: String(overlay.actions.length) },
      });
    } catch (error) {
      fail(error);
    }
  }

  return (
    <details
      className="rounded-2xl border border-[color:var(--color-brand-border)] bg-white"
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary className="cursor-pointer px-5 py-4 text-sm font-extrabold text-[color:var(--color-brand-navy)]">
        {t("overlay.title")}
      </summary>
      {open && (
        <div className="space-y-4 border-t border-[color:var(--color-brand-border)] p-5 text-sm text-[color:var(--color-brand-navy)]">
          <p>{t("overlay.description")}</p>
          <p className="text-xs text-slate-600">{t("overlay.help")}</p>
          <p className="text-xs text-slate-600">{t("overlay.limits")}</p>

          <section
            aria-label={t("overlay.queryHeading")}
            className="space-y-2 rounded-lg border border-slate-200 p-3"
          >
            <h3 className="font-bold">{t("overlay.queryHeading")}</h3>
            <label className="block text-xs font-bold">
              {t("overlay.query")}
              <textarea
                ref={queryInput}
                rows={2}
                aria-invalid={queryError !== null}
                aria-describedby={
                  queryError ? `${queryErrorId} ${queryHintId}` : queryHintId
                }
                className={`${inputClass} font-mono`}
                value={query}
                spellCheck={false}
                onChange={(event) => changeQuery(event.target.value)}
                onKeyDown={(event) => {
                  // Enter that confirms an IME composition is not a submit.
                  if (
                    event.key === "Enter" &&
                    !event.shiftKey &&
                    !isComposingKeyboardEvent(event)
                  ) {
                    event.preventDefault();
                    runQuery();
                  }
                }}
              />
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                className={buttonClass}
                onClick={runQuery}
                disabled={queryTooLong}
              >
                {t("overlay.runQuery")}
              </button>
              <span id={queryHintId} className="text-xs text-slate-600">
                {t("overlay.queryKeys")}
              </span>
            </div>
            {queryError && (
              <p
                id={queryErrorId}
                role="alert"
                className="text-xs text-red-700"
              >
                {queryError}
              </p>
            )}
            {queryResult?.ok && (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <p role="status" className="text-xs">
                    {t("overlay.queryCount", {
                      count: String(queryResult.count),
                      shown: String(queryResult.items.length),
                    })}
                  </p>
                  {queryResult.items.length > 1 && (
                    <button
                      type="button"
                      className={buttonClass}
                      onClick={() => {
                        const paths = queryResult.items.map(
                          (item) => item.path,
                        );
                        void exportText(
                          JSON.stringify(paths, null, 2),
                          true,
                          "",
                          "",
                        );
                      }}
                    >
                      {t("overlay.copyShownPaths")}
                    </button>
                  )}
                </div>
                <ul
                  aria-label={t("overlay.queryHeading")}
                  className="max-h-64 space-y-1 overflow-auto"
                >
                  {queryResult.items.map((item, index) => (
                    <li
                      key={`${index}:${item.path}`}
                      className="break-all text-xs"
                    >
                      <code>{item.path}</code>{" "}
                      <span className="text-slate-600">{item.summary}</span>{" "}
                      {/* Normalized paths are queries: paste one as a target. */}
                      <button
                        type="button"
                        className={pathButtonClass}
                        aria-label={t("overlay.copyPath", { path: item.path })}
                        onClick={() => void exportText(item.path, true, "", "")}
                      >
                        {t("overlay.copy")}
                      </button>{" "}
                      {item.pointer !== "" && (
                        <button
                          type="button"
                          className={pathButtonClass}
                          title={item.pointer}
                          aria-label={t("overlay.copyPointerLabel", {
                            pointer: item.pointer,
                          })}
                          onClick={() =>
                            void exportText(item.pointer, true, "", "")
                          }
                        >
                          {t("overlay.copyPointer")}
                        </button>
                      )}{" "}
                      <button
                        type="button"
                        className={pathButtonClass}
                        aria-label={t("overlay.usePathLabel", {
                          path: item.path,
                        })}
                        disabled={item.path.length > MAX_JSONPATH_LENGTH}
                        title={
                          item.path.length > MAX_JSONPATH_LENGTH
                            ? t("overlay.pathTooLong")
                            : undefined
                        }
                        onClick={() => {
                          changeQuery(item.path);
                          queryInput.current?.focus();
                        }}
                      >
                        {t("overlay.usePath")}
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>

          <section
            aria-label={t("overlay.documentHeading")}
            className="space-y-2 rounded-lg border border-slate-200 p-3"
          >
            <h3 className="font-bold">{t("overlay.documentHeading")}</h3>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className={buttonClass}
                onClick={() => {
                  changeOverlay(EXAMPLE_OVERLAY);
                  setFeedback({ key: "overlay.exampleLoaded", error: false });
                }}
              >
                {t("overlay.example")}
              </button>
              {undo && (
                <button type="button" className={buttonClass} onClick={restore}>
                  {t("overlay.undo")}
                </button>
              )}
            </div>
            <label className="block text-xs font-bold">
              {t("overlay.file")}
              <input
                className={inputClass}
                type="file"
                accept=".yaml,.yml,.json,application/json,application/yaml"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (file) void readFile(file);
                }}
              />
            </label>
            {loading && <p role="status">{t("overlay.loading")}</p>}
            <label className="block text-xs font-bold">
              {t("overlay.document")}
              <textarea
                className={`${inputClass} font-mono`}
                rows={10}
                value={overlayText}
                spellCheck={false}
                onChange={(event) => changeOverlay(event.target.value)}
              />
            </label>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className={buttonClass}
                disabled={!overlayText.trim()}
                onClick={previewOverlay}
              >
                {t("overlay.preview")}
              </button>
              <button
                type="button"
                className={buttonClass}
                disabled={!overlayText.trim()}
                onClick={() => void exportText(overlayText, true, "", "")}
              >
                {t("overlay.copyOverlay")}
              </button>
              <button
                type="button"
                className={buttonClass}
                disabled={!overlayText.trim()}
                onClick={downloadOverlay}
              >
                {t("overlay.downloadOverlay")}
              </button>
            </div>
          </section>

          <section
            aria-label={t("overlay.generateHeading")}
            className="space-y-2 rounded-lg border border-slate-200 p-3"
          >
            <h3 className="font-bold">{t("overlay.generateHeading")}</h3>
            <p className="text-xs text-slate-600">
              {t("overlay.generateHelp")}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                className={buttonClass}
                onClick={captureBaseline}
              >
                {t("overlay.captureBaseline")}
              </button>
              <button
                type="button"
                className={buttonClass}
                disabled={!baseline}
                onClick={generate}
              >
                {t("overlay.generate")}
              </button>
              {baseline && (
                <span className="break-all text-xs">
                  {t("overlay.baseline", { title: baseline.title })}
                </span>
              )}
            </div>
          </section>

          {feedback && (
            <p
              role={feedback.error ? "alert" : "status"}
              className={`break-words text-xs ${feedback.error ? "text-red-700" : "text-emerald-700"}`}
            >
              {feedback.action !== null && feedback.action !== undefined
                ? `${t("overlay.actionPrefix", { number: String(feedback.action + 1) })} `
                : null}
              {t(feedback.key, feedback.values)}
              {feedback.queryLocation && (
                <>
                  {" "}
                  {t("overlay.actionQueryLocation", {
                    line: String(feedback.queryLocation.line),
                    column: String(feedback.queryLocation.column),
                  })}
                </>
              )}
              {feedback.detail ? (
                <>
                  {" "}
                  <code
                    className={
                      feedback.queryLocation
                        ? "mt-1 block max-h-40 overflow-auto whitespace-pre-wrap break-all"
                        : "break-all"
                    }
                  >
                    {feedback.detail}
                  </code>
                </>
              ) : null}
            </p>
          )}

          {preview && output && (
            <section
              aria-label={t("overlay.result")}
              className="space-y-3 rounded-lg border border-slate-200 p-3"
            >
              <p className="font-bold">
                {t("overlay.summary", {
                  title: preview.overlay.title,
                  version: preview.overlay.infoVersion,
                  spec: preview.overlay.versionText,
                  actions: String(preview.actions.length),
                  changes: String(preview.changes.length),
                })}
              </p>
              {preview.overlay.extends && (
                <p className="break-all text-xs">
                  {t("overlay.extends", { uri: preview.overlay.extends })}
                </p>
              )}
              <ol
                aria-label={t("overlay.actions")}
                className="max-h-80 space-y-2 overflow-auto text-xs"
              >
                {preview.actions.map((action) => (
                  <li
                    key={action.index}
                    className="break-all rounded bg-slate-50 p-2"
                  >
                    <strong>
                      {t("overlay.action", {
                        number: String(action.index + 1),
                      })}{" "}
                      · {t(`overlay.kind.${action.kind}`)} ·{" "}
                      {t("overlay.matched", { count: String(action.matched) })}
                    </strong>
                    <div>
                      <code>{action.target}</code>
                    </div>
                    {action.description && <div>{action.description}</div>}
                    {action.warning && (
                      <div className="text-amber-700">
                        {t(`overlay.warning.${action.warning}`)}
                      </div>
                    )}
                    {action.paths.length > 0 && (
                      <details>
                        <summary className="cursor-pointer">
                          {t("overlay.morePaths", {
                            shown: String(action.paths.length),
                            count: String(action.matched),
                          })}
                        </summary>
                        <ul>
                          {action.paths.map((path) => (
                            <li key={path}>
                              <code>{path}</code>
                            </li>
                          ))}
                        </ul>
                        {action.matched > MAX_REPORTED_PATHS ? "…" : null}
                      </details>
                    )}
                  </li>
                ))}
              </ol>
              <h4 className="font-bold">{t("overlay.changes")}</h4>
              {preview.changes.length === 0 && (
                <p className="text-xs">{t("overlay.noChanges")}</p>
              )}
              {preview.truncated && (
                <p className="text-xs">{t("overlay.truncated")}</p>
              )}
              <ul
                aria-label={t("overlay.changes")}
                className="max-h-72 space-y-2 overflow-auto text-xs"
              >
                {preview.changes.map((change) => (
                  <li
                    key={change.path}
                    className="break-all rounded bg-slate-50 p-2"
                  >
                    <strong>{t(`overlay.change.${change.kind}`)}</strong>{" "}
                    <code>{change.path || "/"}</code>
                    <div>
                      {change.before !== undefined && (
                        <span>
                          {t("overlay.before")}:{" "}
                          <code>{change.before}</code>{" "}
                        </span>
                      )}
                      {change.after !== undefined && (
                        <span>
                          {t("overlay.after")}: <code>{change.after}</code>
                        </span>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
              <label className="block max-w-xs text-xs font-bold">
                {t("overlay.format")}
                <select
                  className={inputClass}
                  value={format}
                  onChange={(event) => {
                    resetFeedback();
                    setFormat(event.target.value as SchemaFormat);
                  }}
                >
                  <option value="json">JSON</option>
                  <option value="yaml">YAML</option>
                </select>
              </label>
              {output.error ? (
                <p role="alert">{t("overlay.error.limit")}</p>
              ) : (
                <details>
                  <summary className="cursor-pointer text-xs font-bold">
                    {t("overlay.output")}
                  </summary>
                  <pre className="mt-2 max-h-80 overflow-auto whitespace-pre-wrap break-all bg-slate-50 p-2 text-xs">
                    {truncateJsonPreview(output.text, PREVIEW_LIMIT)}
                  </pre>
                  {output.text.length > PREVIEW_LIMIT && (
                    <p className="text-xs">{t("overlay.previewLimit")}</p>
                  )}
                </details>
              )}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className={buttonClass}
                  disabled={output.error}
                  onClick={() => void exportText(output.text, true, "", "")}
                >
                  {t("overlay.copyResult")}
                </button>
                <button
                  type="button"
                  className={buttonClass}
                  disabled={output.error}
                  onClick={() =>
                    void exportText(
                      output.text,
                      false,
                      `rsswag-overlaid-openapi.${format}`,
                      format === "json"
                        ? "application/json"
                        : "application/yaml",
                    )
                  }
                >
                  {t("overlay.downloadResult")}
                </button>
                <button
                  type="button"
                  className={buttonClass}
                  disabled={output.error}
                  onClick={apply}
                >
                  {t("overlay.apply")}
                </button>
              </div>
            </section>
          )}
        </div>
      )}
    </details>
  );
});
