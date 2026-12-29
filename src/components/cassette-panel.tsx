"use client";

import { memo, useMemo, useRef, useState } from "react";
import {
  cassetteLimits,
  cassetteJson,
  createReplay,
  CassetteError,
  parseProbe,
  readReplayScript,
  type Cassette,
  type CassetteMethod,
  type ReplayProbe,
  type ReplayDecision,
} from "@/lib/cassette-engine";
import {
  cassetteDemo,
  cassetteFromEditor,
  cassetteFromHar,
  exampleProbe,
  newCassette,
  readCassette,
  recordScript,
} from "@/lib/cassette-files";
import { exportCassette } from "@/lib/cassette-export";
import { MAX_HAR_BYTES } from "@/lib/har-inspector";
import { downloadTextFile } from "@/lib/schema-download";
import type { TranslationKey } from "@/lib/translations";
import { useI18n } from "./i18n-provider";
import {
  CassetteEditor,
  Method,
  bar,
  button,
  card,
  code,
  field,
  heading,
  hint,
  label,
  primary,
} from "./cassette-editor";
import { SessionResults } from "./cassette-session";

type Notice = {
  key: TranslationKey;
  params?: Record<string, string>;
  error?: boolean;
};
type Source = "har" | "templates" | "project";
type Snapshot = { project: Cassette; index: number };
type Draft = { method: CassetteMethod; url: string; body: string };
function draft(probe: ReplayProbe): Draft {
  return {
    method: probe.method,
    url: probe.url,
    body: probe.body === undefined ? "" : JSON.stringify(probe.body),
  };
}
function failure(e: unknown): Notice {
  const error = e instanceof CassetteError ? e : new CassetteError("file");
  return {
    key: `tape.error.${error.code}`,
    params: { row: String(error.row || 1) },
    error: true,
  };
}
function Feedback({ notice }: { notice: Notice | null }) {
  const { t } = useI18n();
  return notice ? (
    <p
      role={notice.error ? "alert" : "status"}
      className={notice.error ? "text-sm font-bold text-red-800" : hint}
    >
      {t(notice.key, notice.params)}
    </p>
  ) : null;
}
function evaluate(project: Cassette, probes: ReplayProbe[], index: number) {
  try {
    const player = createReplay(project);
    let decision: ReplayDecision | null = null;
    for (let i = 0; i < probes.length; i++) {
      const result = player.play(probes[i]);
      if (i === index) decision = result;
    }
    return { decision, report: player.report() };
  } catch (e) {
    return { error: failure(e) };
  }
}
const files = {
  save: "recording.json",
  sdk: "replay.mjs",
  cli: "replay-ci.mjs",
  report: "replay-report.json",
  saveScript: "requests.json",
};
const initial: Draft = { method: "GET", url: "/items", body: "" };

export const CassettePanel = memo(function CassettePanel({
  getSchemaText,
}: {
  getSchemaText: () => string;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [project, setProject] = useState<Cassette | null>(null);
  const [index, select] = useState(0);
  const [past, setPast] = useState<Snapshot[]>([]);
  const [future, setFuture] = useState<Snapshot[]>([]);
  const [source, setSource] = useState<Source>("har");
  const [personal, setPersonal] = useState(true);
  const [prefix, setPrefix] = useState("");
  const [origin, setOrigin] = useState("");
  const [paste, setPaste] = useState("");
  const [request, setRequest] = useState(initial);
  const [script, setScript] = useState("");
  const [probes, setProbes] = useState<ReplayProbe[]>([]);
  const [call, inspect] = useState(0);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [feedback, setFeedback] = useState<Notice | null>(null);
  const [reading, setReading] = useState(false);
  const token = useRef(0);
  const result = useMemo(
    () => (project ? evaluate(project, probes, call) : null),
    [project, probes, call],
  );
  const report = result?.report;
  function cancel() {
    token.current++;
    setReading(false);
    setNotice(null);
    setFeedback(null);
  }
  function session(next: ReplayProbe[]) {
    cancel();
    setProbes(next);
    inspect(Math.max(0, next.length - 1));
  }
  function show(next: Cassette, i: number) {
    session([]);
    setProject(next);
    select(i);
  }
  function edit(next: Cassette, i: number) {
    if (project) setPast([...past.slice(-7), { project, index }]);
    setFuture([]);
    show(next, i);
  }
  function history(back: boolean) {
    if (!project) return;
    const next = back ? past.at(-1) : future[0];
    if (!next) return;
    const current = { project, index };
    setPast(back ? past.slice(0, -1) : [...past, current]);
    setFuture(back ? [current, ...future] : future.slice(1));
    show(next.project, next.index);
  }
  function replace(next: Cassette) {
    const first = Math.max(
      0,
      next.steps.findIndex((s) => s.enabled),
    );
    edit(next, first);
    setRequest(draft(exampleProbe(next.steps[first])));
  }
  function clear() {
    session([]);
    setProject(null);
    select(0);
    setPast([]);
    setFuture([]);
    setScript("");
    setRequest(initial);
    setPaste("");
    setOrigin("");
    setPrefix("");
    setSource("har");
    setPersonal(true);
  }
  function load(kind: Source | "editor", text = "", pasted = false) {
    cancel();
    try {
      if (kind === "project") {
        replace(readCassette(text));
        setNotice({ key: "tape.restored" });
      } else {
        const loaded =
          kind === "editor"
            ? cassetteFromEditor(getSchemaText(), personal)
            : cassetteFromHar(text, {
                schema: kind === "templates" ? getSchemaText() : undefined,
                origin: origin.trim(),
                prefix,
                personal,
              });
        replace(loaded.project);
        setNotice({
          key: "tape.loaded",
          params: {
            steps: String(loaded.project.steps.length),
            masked: String(loaded.masked),
            skipped: String(loaded.skipped),
          },
        });
      }
      if (pasted) setPaste("");
    } catch (e) {
      setNotice(failure(e));
    }
  }
  async function read(file: File, asScript = false) {
    cancel();
    const id = token.current;
    setReading(true);
    try {
      if (
        file.size >
        (asScript || source === "project"
          ? cassetteLimits.project
          : MAX_HAR_BYTES)
      )
        throw new CassetteError("limit");
      const text = await file.text();
      if (id !== token.current) return;
      if (asScript) {
        readReplayScript(text);
        setScript(text);
      } else load(source, text);
    } catch (e) {
      if (id === token.current)
        (asScript ? setFeedback : setNotice)(failure(e));
    } finally {
      if (id === token.current) setReading(false);
    }
  }
  function play() {
    try {
      const probe: ReplayProbe = { method: request.method, url: request.url };
      if (request.body.trim()) probe.body = cassetteJson(request.body);
      session([...probes, parseProbe(probe, probes.length + 1).probe]);
    } catch {
      setFeedback(failure(new CassetteError("probe", probes.length + 1)));
    }
  }
  function testAll() {
    if (!project) return;
    try {
      const checks = project.steps.flatMap((step, i) =>
        step.enabled
          ? [{ ...exampleProbe(step), step: i + 1, expect: step.status }]
          : [],
      );
      session(checks.map((probe, i) => parseProbe(probe, i + 1).probe));
    } catch (e) {
      setFeedback(failure(e));
    }
  }
  function scriptAction(record: boolean) {
    if (!report) return;
    cancel();
    try {
      if (record) setScript(recordScript(probes, report.calls));
      else session(readReplayScript(script));
    } catch (e) {
      setFeedback(failure(e));
    }
  }
  function save(kind: keyof typeof files) {
    if (!project || !report) return;
    cancel();
    try {
      let text: string;
      if (kind === "save") text = JSON.stringify(project);
      else if (kind === "report") text = JSON.stringify(report, null, 2);
      else if (kind === "saveScript") {
        readReplayScript(script);
        text = script;
      } else text = exportCassette(project, kind === "cli");
      if (
        !downloadTextFile(
          text,
          files[kind],
          kind === "sdk" || kind === "cli"
            ? "text/javascript;charset=utf-8"
            : "application/json",
        )
      )
        throw new CassetteError("download");
      setFeedback({ key: "tape.downloaded" });
    } catch (e) {
      setFeedback(failure(e));
    }
  }
  return (
    <details
      className="min-w-0 rounded-2xl border border-[color:var(--color-brand-border)] bg-white"
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary className="cursor-pointer px-5 py-4 text-sm font-extrabold text-[color:var(--color-brand-navy)]">
        {t("tape.title")}
      </summary>
      {open && (
        <div className="min-w-0 space-y-4 border-t border-slate-200 p-4 text-sm text-[color:var(--color-brand-navy)]">
          <p>{t("tape.intro")}</p>
          <div className={bar}>
            <button
              type="button"
              className={primary}
              onClick={() => replace(cassetteDemo())}
            >
              {t("tape.demo")}
            </button>
            <button
              type="button"
              className={button}
              onClick={() => replace(newCassette())}
            >
              {t("tape.blank")}
            </button>
            <button
              type="button"
              className={button}
              onClick={() => load("editor")}
            >
              {t("tape.editor")}
            </button>
            <button
              type="button"
              className={button}
              onClick={() => history(true)}
              disabled={!past.length}
            >
              {t("tape.undo")}
            </button>
            <button
              type="button"
              className={button}
              onClick={() => history(false)}
              disabled={!future.length}
            >
              {t("tape.redo")}
            </button>
            <button type="button" className={button} onClick={clear}>
              {t("tape.clear")}
            </button>
          </div>
          <label className={bar + " text-xs font-bold"}>
            <input
              type="checkbox"
              checked={personal}
              onChange={(e) => {
                cancel();
                setPersonal(e.target.checked);
              }}
            />
            {t("tape.mask")}
          </label>
          <p className={hint}>{t("tape.maskHelp")}</p>
          <details className={card} open={!project}>
            <summary className={heading}>{t("tape.import")}</summary>
            <div className="grid gap-3 lg:grid-cols-3">
              <label className={label}>
                {t("tape.source")}
                <select
                  className={field}
                  value={source}
                  onChange={(e) => {
                    cancel();
                    setSource(e.target.value as Source);
                  }}
                >
                  {(["har", "templates", "project"] as const).map((k) => (
                    <option key={k} value={k}>
                      {t(`tape.${k}`)}
                    </option>
                  ))}
                </select>
              </label>
              {source !== "project" && (
                <>
                  <label className={label}>
                    {t("tape.origin")}
                    <input
                      className={field}
                      value={origin}
                      placeholder="https://api.example.com"
                      onChange={(e) => {
                        cancel();
                        setOrigin(e.target.value);
                      }}
                    />
                  </label>
                  <label className={label}>
                    {t("tape.prefix")}
                    <input
                      className={field}
                      value={prefix}
                      placeholder="/api"
                      onChange={(e) => {
                        cancel();
                        setPrefix(e.target.value);
                      }}
                    />
                  </label>
                </>
              )}
            </div>
            {source !== "project" && (
              <p className={hint}>{t("tape.captureHelp")}</p>
            )}
            <label className={label}>
              {t("tape.paste")}
              <textarea
                className={code}
                rows={4}
                spellCheck={false}
                value={paste}
                onChange={(e) => {
                  cancel();
                  setPaste(e.target.value);
                }}
              />
            </label>
            <div className={bar}>
              <button
                type="button"
                className={primary}
                disabled={!paste.trim()}
                onClick={() => load(source, paste, true)}
              >
                {t("tape.load")}
              </button>
              <label className={label}>
                {t("tape.file")}
                <input
                  type="file"
                  className={field}
                  accept=".har,.json"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (file) void read(file);
                  }}
                />
              </label>
            </div>
          </details>
          {reading && <p role="status">{t("tape.reading")}</p>}
          <Feedback notice={notice} />
          {project && (
            <CassetteEditor
              project={project}
              index={index}
              counts={report?.counts}
              select={select}
              edit={edit}
              useRequest={() => {
                setFeedback(null);
                setRequest(draft(exampleProbe(project.steps[index])));
              }}
            />
          )}
          <Feedback notice={result?.error ?? null} />
          {project && report && (
            <>
              <section className={card} aria-label={t("tape.playground")}>
                <h3 className="font-extrabold">{t("tape.playground")}</h3>
                <div className="grid gap-2 sm:grid-cols-[auto_1fr]">
                  <Method
                    name={t("tape.probeMethod")}
                    value={request.method}
                    change={(method) => setRequest({ ...request, method })}
                  />
                  <label className={label}>
                    {t("tape.url")}
                    <input
                      className={field}
                      value={request.url}
                      onChange={(e) =>
                        setRequest({ ...request, url: e.target.value })
                      }
                    />
                  </label>
                </div>
                <label className={label}>
                  {t("tape.probeBody")}
                  <textarea
                    className={code}
                    rows={2}
                    spellCheck={false}
                    value={request.body}
                    onChange={(e) =>
                      setRequest({ ...request, body: e.target.value })
                    }
                  />
                </label>
                <div className={bar}>
                  <button
                    type="button"
                    className={primary}
                    disabled={probes.length >= cassetteLimits.calls}
                    onClick={play}
                  >
                    {t("tape.run")}
                  </button>
                  <button
                    type="button"
                    className={button}
                    disabled={!probes.length}
                    onClick={() => session(probes.slice(0, -1))}
                  >
                    {t("tape.rewind")}
                  </button>
                  <button
                    type="button"
                    className={button}
                    disabled={!probes.length}
                    onClick={() => session([])}
                  >
                    {t("tape.reset")}
                  </button>
                  <button
                    type="button"
                    className={button}
                    disabled={!project.steps.some((s) => s.enabled)}
                    onClick={testAll}
                  >
                    {t("tape.playAll")}
                  </button>
                </div>
                <p className={hint}>{t("tape.runHelp")}</p>
              </section>
              <details className={card}>
                <summary className={heading}>{t("tape.batch")}</summary>
                <p className={hint}>{t("tape.scriptHelp")}</p>
                <label className={label}>
                  {t("tape.script")}
                  <textarea
                    rows={6}
                    spellCheck={false}
                    className={code}
                    value={script}
                    placeholder='[{"method":"GET","url":"/orders/42","expect":503}]'
                    onChange={(e) => {
                      cancel();
                      setScript(e.target.value);
                    }}
                  />
                </label>
                <div className={bar}>
                  <button
                    type="button"
                    className={primary}
                    disabled={!script.trim()}
                    onClick={() => scriptAction(false)}
                  >
                    {t("tape.batchRun")}
                  </button>
                  <button
                    type="button"
                    className={button}
                    disabled={!probes.length}
                    onClick={() => scriptAction(true)}
                  >
                    {t("tape.record")}
                  </button>
                  <button
                    type="button"
                    className={button}
                    disabled={!script.trim()}
                    onClick={() => save("saveScript")}
                  >
                    {t("tape.saveScript")}
                  </button>
                  <label className={label}>
                    {t("tape.scriptFile")}
                    <input
                      type="file"
                      className={field}
                      accept=".json"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        if (file) void read(file, true);
                      }}
                    />
                  </label>
                </div>
              </details>
              <Feedback notice={feedback} />
              <SessionResults
                project={project}
                report={report}
                probes={probes}
                selected={call}
                inspect={inspect}
                decision={result.decision}
                load={(probe) => setRequest(draft(probe))}
                choose={select}
              />
              <div className={bar}>
                {(["save", "report", "sdk", "cli"] as const).map((k) => (
                  <button
                    type="button"
                    className={button}
                    key={k}
                    disabled={k === "report" && !probes.length}
                    onClick={() => save(k)}
                  >
                    {t(`tape.${k}`)}
                  </button>
                ))}
              </div>
              <p className={hint}>{t("tape.exportHelp")}</p>
              <code className="block break-all rounded-lg bg-slate-100 p-2 text-xs">
                node replay-ci.mjs requests.json --all
              </code>
            </>
          )}
          <p className={hint}>{t("tape.privacy")}</p>
        </div>
      )}
    </details>
  );
});
