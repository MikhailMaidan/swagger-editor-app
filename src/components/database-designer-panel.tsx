"use client";

import { memo, useMemo, useRef, useState } from "react";
import { writeTextToClipboard } from "@/lib/clipboard";
import {
  compileDesign,
  DesignError,
  MAX_PROJECT_BYTES,
  parseDesignProject,
  serializeDesignProject,
  type DatabaseDialect,
  type DesignProject,
} from "@/lib/relational-design";
import {
  DESIGN_EXAMPLE,
  importRelationalDesign,
} from "@/lib/relational-import";
import { planMigration, schemaSql } from "@/lib/relational-sql";
import { downloadTextFile } from "@/lib/schema-download";
import type { TranslationKey } from "@/lib/translations";
import { DatabaseDiagram } from "./database-diagram";
import { DatabaseTableEditor } from "./database-table-editor";
import { useI18n } from "./i18n-provider";

const button =
  "rounded-lg border border-[color:var(--color-brand-border)] bg-white px-3 py-2 font-bold text-[color:var(--color-brand-navy)] hover:border-violet-500 disabled:cursor-not-allowed disabled:opacity-50";
const primary =
  "rounded-lg bg-[color:var(--color-brand-purple)] px-3 py-2 font-bold text-white hover:bg-violet-900 disabled:opacity-50";
const views = ["tables", "diagram", "sql", "migration"] as const;
type View = (typeof views)[number];
type Feedback = { key: TranslationKey; error: boolean };
type History = {
  past: DesignProject[];
  current: DesignProject | null;
  future: DesignProject[];
};

function inspect(project: DesignProject) {
  try {
    const { design, baseline, dialect } = project;
    const tables = compileDesign(design);
    const columns = tables.flatMap((table) => table.columns);
    return {
      tables,
      columns: columns.length,
      links: columns.filter((col) => col.reference).length,
      sql: schemaSql(design, dialect),
      plan: baseline ? planMigration(baseline, design, dialect) : null,
    };
  } catch (error) {
    return {
      error: error instanceof DesignError ? error : new DesignError("project"),
    };
  }
}

export const DatabaseDesignerPanel = memo(function DatabaseDesignerPanel({
  getSchemaText,
}: {
  getSchemaText: () => string;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [history, setHistory] = useState<History>({
    past: [],
    current: null,
    future: [],
  });
  const [selected, setSelected] = useState("");
  const [view, setView] = useState<View>("tables");
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const generation = useRef(0);
  const file = useRef<HTMLInputElement>(null);
  const baselineFile = useRef<HTMLInputElement>(null);
  const { current: project, past, future } = history;
  const result = useMemo(() => (project ? inspect(project) : null), [project]);
  const entity =
    project?.design.entities.find((e) => e.source === selected) ??
    project?.design.entities[0];

  function resetFeedback() {
    generation.current++;
    setFeedback(null);
  }
  function switchView(next: View) {
    resetFeedback();
    setView(next);
  }
  function commit(next: DesignProject) {
    resetFeedback();
    setHistory({
      past: project ? [...past.slice(-19), project] : [],
      current: next,
      future: [],
    });
  }
  function load(next: DesignProject) {
    commit(next);
    setView("tables");
    setSelected(next.design.entities[0].source);
  }
  function read(text: string) {
    resetFeedback();
    try {
      load({
        design: importRelationalDesign(text),
        dialect: project?.dialect ?? "sqlite",
        baseline: project?.baseline ?? null,
      });
    } catch (error) {
      const code = error instanceof DesignError ? error.code : "source";
      setFeedback({ error: true, key: `db.error.${code}` });
    }
  }
  async function openProject(input: File, asBaseline = false) {
    resetFeedback();
    const token = generation.current;
    if (input.size > MAX_PROJECT_BYTES)
      return setFeedback({ key: "db.error.limit", error: true });
    try {
      const text = await input.text();
      if (generation.current !== token) return;
      const saved = parseDesignProject(text);
      if (asBaseline && project) commit({ ...project, baseline: saved.design });
      else load(saved);
    } catch {
      if (generation.current === token)
        setFeedback({ key: "db.error.project", error: true });
    }
  }
  function download(content: string, name: string, mime: string) {
    resetFeedback();
    const ok = downloadTextFile(content, name, mime);
    setFeedback({
      key: ok ? "db.downloaded" : "db.error.download",
      error: !ok,
    });
  }
  function save() {
    if (!project) return;
    try {
      download(
        serializeDesignProject(project),
        "database-design.json",
        "application/json",
      );
    } catch {
      setFeedback({ key: "db.error.limit", error: true });
    }
  }
  async function copy(sql: string) {
    resetFeedback();
    const token = generation.current;
    const ok = await writeTextToClipboard(sql);
    if (token === generation.current)
      setFeedback({ key: ok ? "db.copied" : "db.error.copy", error: !ok });
  }
  function sqlPreview(sql: string, migration = false) {
    const label = migration ? "db.migration" : "db.sql";
    return (
      <div className="space-y-2">
        <div className="flex flex-wrap gap-2">
          <button
            className={primary}
            type="button"
            onClick={() =>
              download(
                sql,
                (migration ? "migration-" : "schema-") +
                  project?.dialect +
                  ".sql",
                "application/sql",
              )
            }
          >
            {t(migration ? "db.delta" : "db.download")}
          </button>
          <button
            className={button}
            type="button"
            onClick={() => void copy(sql)}
          >
            {t("db.copy")}
          </button>
        </div>
        <textarea
          className="h-80 w-full rounded-xl bg-[#1d1935] p-4 font-mono text-xs leading-5 text-violet-50"
          spellCheck={false}
          wrap="off"
          readOnly
          aria-label={t(label)}
          value={sql}
        />
      </div>
    );
  }
  return (
    <details
      className="min-w-0 rounded-2xl border border-[color:var(--color-brand-border)] bg-white text-[color:var(--color-brand-navy)]"
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary className="cursor-pointer px-5 py-4 text-sm font-extrabold">
        {t("db.title")}
      </summary>
      {open && (
        <div className="min-w-0 space-y-4 px-4 pb-5 text-xs">
          <p className="text-sm leading-5">{t("db.description")}</p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className={primary}
              onClick={() => read(getSchemaText())}
            >
              {t("db.read")}
            </button>
            <button
              type="button"
              className={button}
              onClick={() =>
                load({
                  dialect: project?.dialect ?? "sqlite",
                  baseline: project?.baseline ?? null,
                  design: {
                    title: t("db.untitled"),
                    notices: [],
                    entities: [
                      {
                        source: "new_table",
                        name: "new_table",
                        included: true,
                        key: null,
                        fields: [],
                      },
                    ],
                  },
                })
              }
            >
              {t("db.blank")}
            </button>
            <button
              type="button"
              className={button}
              onClick={() => read(DESIGN_EXAMPLE)}
            >
              {t("db.example")}
            </button>
            <button
              type="button"
              className={button}
              onClick={() => file.current?.click()}
            >
              {t("db.open")}
            </button>
            <input
              ref={file}
              hidden
              type="file"
              accept=".json,application/json"
              aria-label={t("db.open")}
              onChange={(e) => {
                const input = e.target.files?.[0];
                e.target.value = "";
                if (input) void openProject(input);
              }}
            />
            {project && (
              <button
                type="button"
                className={button}
                disabled={!!result?.error}
                onClick={save}
              >
                {t("db.save")}
              </button>
            )}
          </div>
          <p className="text-[11px] leading-4 text-slate-600">
            {t("db.local")}
          </p>
          {feedback && (
            <p
              role={feedback.error ? "alert" : "status"}
              className={feedback.error ? "text-red-800" : "text-emerald-800"}
            >
              {t(feedback.key)}
            </p>
          )}
          {project && result && entity && (
            <>
              <div className="space-y-3 rounded-xl border border-violet-100 bg-gradient-to-r from-[#f4f1ff] to-[#f6fbff] p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <input
                      className="w-full min-w-0 rounded border border-transparent bg-transparent px-1 py-1 text-sm font-extrabold hover:border-violet-300 focus:bg-white"
                      value={project.design.title}
                      maxLength={512}
                      aria-label={t("db.projectTitle")}
                      onChange={(e) =>
                        commit({
                          ...project,
                          design: { ...project.design, title: e.target.value },
                        })
                      }
                    />
                    {result.tables && (
                      <p className="mt-1 text-violet-900">
                        {t("db.summary", {
                          tables: String(result.tables.length),
                          columns: String(result.columns),
                          links: String(result.links),
                        })}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-1">
                    <select
                      aria-label={t("db.dialect")}
                      className={button}
                      value={project.dialect}
                      onChange={(e) =>
                        commit({
                          ...project,
                          dialect: e.target.value as DatabaseDialect,
                        })
                      }
                    >
                      <option value="sqlite">SQLite</option>
                      <option value="postgres">PostgreSQL</option>
                    </select>
                    <button
                      type="button"
                      title={t("db.undo")}
                      aria-label={t("db.undo")}
                      className={button}
                      disabled={!past.length}
                      onClick={() => {
                        resetFeedback();
                        setHistory({
                          past: past.slice(0, -1),
                          current: past[past.length - 1],
                          future: [project, ...future],
                        });
                      }}
                    >
                      ↶
                    </button>
                    <button
                      type="button"
                      title={t("db.redo")}
                      aria-label={t("db.redo")}
                      className={button}
                      disabled={!future.length}
                      onClick={() => {
                        resetFeedback();
                        setHistory({
                          past: [...past, project],
                          current: future[0],
                          future: future.slice(1),
                        });
                      }}
                    >
                      ↷
                    </button>
                  </div>
                </div>
                {!!project.design.notices.length && (
                  <details>
                    <summary className="cursor-pointer font-bold text-violet-800">
                      {t("db.notes", {
                        count: String(project.design.notices.length),
                      })}
                    </summary>
                    <ul className="mt-1 max-h-32 space-y-1 overflow-auto">
                      {project.design.notices.map((note, i) => (
                        <li key={i} className="break-all">
                          <code>{note.path}</code> · {t(`db.note.${note.code}`)}
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </div>
              <div className="flex flex-wrap gap-1 border-b border-violet-100 pb-2">
                {views.map((v) => (
                  <button
                    key={v}
                    type="button"
                    className={v === view ? primary : button}
                    aria-pressed={v === view}
                    onClick={() => switchView(v)}
                  >
                    {t(`db.${v}`)}
                    {v === "migration" && result.plan
                      ? " (" + result.plan.changes.length + ")"
                      : ""}
                  </button>
                ))}
              </div>
              {result.error && (
                <p
                  role="alert"
                  className="break-words rounded-lg bg-red-50 p-3 text-red-800"
                >
                  {t(`db.error.${result.error.code}`)}{" "}
                  <strong>{result.error.detail}</strong>
                </p>
              )}
              {view === "tables" && (
                <DatabaseTableEditor
                  design={project.design}
                  entity={entity}
                  select={setSelected}
                  update={(design) => commit({ ...project, design })}
                />
              )}
              {view === "diagram" && result.tables && (
                <DatabaseDiagram
                  tables={result.tables}
                  initial={entity.name}
                  edit={(source) => {
                    setSelected(source);
                    switchView("tables");
                  }}
                  download={(svg) =>
                    download(svg, "database-diagram.svg", "image/svg+xml")
                  }
                />
              )}
              {view === "sql" && result.sql && (
                <>
                  <p>{t("db.review")}</p>
                  {sqlPreview(result.sql)}
                </>
              )}
              {view === "migration" && (
                <>
                  <p>{t("db.pinHelp")}</p>
                  <button
                    className={button}
                    type="button"
                    onClick={() => baselineFile.current?.click()}
                  >
                    {t("db.compare")}
                  </button>
                  <input
                    ref={baselineFile}
                    hidden
                    type="file"
                    accept=".json,application/json"
                    aria-label={t("db.compare")}
                    onChange={(e) => {
                      const input = e.target.files?.[0];
                      e.target.value = "";
                      if (input) void openProject(input, true);
                    }}
                  />
                  {project.baseline ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <strong className="break-all">
                        {t("db.baseline", { title: project.baseline.title })}
                      </strong>
                      <button
                        type="button"
                        className={button}
                        onClick={() => commit({ ...project, baseline: null })}
                      >
                        {t("db.clear")}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className={primary}
                      disabled={!!result.error}
                      onClick={() =>
                        commit({ ...project, baseline: project.design })
                      }
                    >
                      {t("db.pin")}
                    </button>
                  )}
                  {result.plan &&
                    (!result.plan.changes.length ? (
                      <p>{t("db.same")}</p>
                    ) : (
                      <>
                        <p
                          className={
                            result.plan.sql === null
                              ? "rounded-lg bg-amber-50 p-3 text-amber-900"
                              : "text-emerald-800"
                          }
                        >
                          {t(
                            result.plan.sql === null ? "db.manual" : "db.ready",
                          )}
                        </p>
                        <ul className="max-h-60 divide-y divide-slate-100 overflow-auto">
                          {result.plan.changes.map((change, i) => (
                            <li
                              className={
                                "flex flex-wrap justify-between gap-2 py-2 " +
                                (change.manual
                                  ? "font-bold text-amber-900"
                                  : "")
                              }
                              key={i}
                            >
                              <code className="break-all">{change.path}</code>
                              <span>{t(`db.change.${change.kind}`)}</span>
                            </li>
                          ))}
                        </ul>
                        {result.plan.sql && sqlPreview(result.plan.sql, true)}
                      </>
                    ))}
                </>
              )}
            </>
          )}
        </div>
      )}
    </details>
  );
});
