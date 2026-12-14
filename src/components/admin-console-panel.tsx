"use client";

import { memo, useState } from "react";
import { useI18n } from "./i18n-provider";
import { readTransformSource } from "@/lib/api-transform";
import {
  CONSOLE_HTML_FILE,
  CONSOLE_SERVER_FILE,
  createConsoleHtml,
  createConsoleServer,
} from "@/lib/console-export";
import {
  buildConsoleModel,
  createConsoleConfig,
  type ConsoleModel,
} from "@/lib/console-model";
import { downloadTextFile } from "@/lib/schema-download";

const buttonClass =
  "rounded-lg border border-[color:var(--color-brand-border)] bg-white px-3 py-2 text-xs font-bold text-[color:var(--color-brand-navy)] hover:border-[color:var(--color-brand-purple)] disabled:cursor-not-allowed disabled:opacity-50";

function isHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return (
      (url.protocol === "http:" || url.protocol === "https:") &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

export const AdminConsolePanel = memo(function AdminConsolePanel({
  getSchemaText,
}: {
  getSchemaText: () => string;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [model, setModel] = useState<ConsoleModel | null>(null);
  const [invalid, setInvalid] = useState(false);
  const [baseUrl, setBaseUrl] = useState("");
  const [readOnly, setReadOnly] = useState(true);
  const [excluded, setExcluded] = useState<ReadonlySet<string>>(new Set());

  function build() {
    try {
      const source = readTransformSource(getSchemaText(), { readOnly: true });
      const next = buildConsoleModel(source.document);
      setModel(next);
      setBaseUrl(next.baseUrl);
      setExcluded(new Set());
      setInvalid(false);
    } catch {
      setModel(null);
      setInvalid(true);
    }
  }

  const url = baseUrl.trim();
  const validUrl = isHttpUrl(url);
  const config = model
    ? createConsoleConfig(model, { baseUrl: url, readOnly, excluded })
    : null;
  const ready = Boolean(
    validUrl && config && (config.resources.length || config.actions.length),
  );

  return (
    <details
      className="min-w-0 rounded-2xl border border-[color:var(--color-brand-border)] bg-white p-4 text-xs"
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary className="cursor-pointer text-sm font-bold text-[color:var(--color-brand-navy)]">
        {t("console.title")}
      </summary>
      {open && (
        <div className="mt-3 space-y-3">
          <p>{t("console.description")}</p>
          <button className={buttonClass} type="button" onClick={build}>
            {t("console.build")}
          </button>
          {invalid && (
            <p className="text-red-700" role="alert">
              {t("console.invalid")}
            </p>
          )}
          {model && !model.resources.length && !model.actions.length && (
            <p>{t("console.empty")}</p>
          )}
          {model &&
            (model.resources.length > 0 || model.actions.length > 0) && (
              <>
                {model.resources.length > 0 && (
                  <fieldset>
                    <legend className="font-bold">
                      {t("console.resources")}
                    </legend>
                    <ul className="mt-1 max-h-72 overflow-auto">
                      {model.resources.map((resource) => (
                        <li key={resource.path}>
                          <label className="flex items-start gap-2 py-1">
                            <input
                              checked={!excluded.has(resource.path)}
                              type="checkbox"
                              onChange={(event) => {
                                const next = new Set(excluded);
                                if (event.target.checked)
                                  next.delete(resource.path);
                                else next.add(resource.path);
                                setExcluded(next);
                              }}
                            />
                            <span className="min-w-0 break-all">
                              <strong>{resource.title}</strong>{" "}
                              <code>{resource.path}</code>
                              <span className="ml-1 text-slate-500">
                                {[
                                  resource.list,
                                  resource.create,
                                  resource.read,
                                  resource.update,
                                  resource.remove,
                                ]
                                  .flatMap((tool) =>
                                    tool && (!readOnly || tool.readOnly)
                                      ? [tool.method]
                                      : [],
                                  )
                                  .join(" ")}
                              </span>
                            </span>
                          </label>
                        </li>
                      ))}
                    </ul>
                  </fieldset>
                )}
                {config && config.actions.length > 0 && (
                  <p>
                    {t("console.actions", {
                      count: String(config.actions.length),
                    })}
                  </p>
                )}
                {model.skipped.length > 0 && (
                  <p className="break-all text-amber-700">
                    {t("console.skipped", {
                      operations: model.skipped.join(", "),
                    })}
                  </p>
                )}
                <label className="block font-bold">
                  {t("console.baseUrl")}
                  <input
                    className="mt-1 w-full min-w-0 rounded-lg border border-[color:var(--color-brand-border)] bg-white p-2 text-xs"
                    value={baseUrl}
                    onChange={(event) => setBaseUrl(event.target.value)}
                  />
                </label>
                {!validUrl && (
                  <p className="text-amber-700">{t("console.badUrl")}</p>
                )}
                <label className="flex items-center gap-2">
                  <input
                    checked={readOnly}
                    type="checkbox"
                    onChange={(event) => setReadOnly(event.target.checked)}
                  />
                  {t("console.readOnly")}
                </label>
                <div className="flex flex-wrap gap-2">
                  <button
                    className={buttonClass}
                    disabled={!ready}
                    type="button"
                    onClick={() =>
                      downloadTextFile(
                        createConsoleHtml(config!),
                        CONSOLE_HTML_FILE,
                        "text/html",
                      )
                    }
                  >
                    {t("console.download")}
                  </button>
                  <button
                    className={buttonClass}
                    disabled={!ready}
                    type="button"
                    onClick={() =>
                      downloadTextFile(
                        createConsoleServer(config!, url),
                        CONSOLE_SERVER_FILE,
                        "text/javascript",
                      )
                    }
                  >
                    {t("console.downloadServer")}
                  </button>
                </div>
                <p className="text-slate-500">{t("console.help")}</p>
              </>
            )}
        </div>
      )}
    </details>
  );
});
