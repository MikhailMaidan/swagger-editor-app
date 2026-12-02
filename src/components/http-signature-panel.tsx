"use client";

import { memo, useEffect, useMemo, useRef, useState } from "react";
import { useI18n } from "./i18n-provider";
import { writeTextToClipboard } from "@/lib/clipboard";
import {
  RFC_ED25519_PRIVATE_KEY,
  RFC_ED25519_PUBLIC_KEY,
  RFC_EXAMPLE_REQUEST,
  RFC_EXAMPLE_TIME,
} from "@/lib/http-signature-example";
import {
  SIGNATURE_ALGORITHMS,
  SignatureError,
  appendHeaders,
  checkContentDigest,
  computeContentDigest,
  generateSignatureKey,
  isSignatureAlgorithm,
  listSignatureLabels,
  parseComponentLines,
  parseFieldTypes,
  parseHttpMessage,
  signHttpMessage,
  verifyHttpMessage,
  withHeader,
  type DigestAlgorithm,
  type DigestCheck,
  type SignatureAlgorithm,
  type SignatureContext,
  type SignatureVerification,
} from "@/lib/http-signatures";
import { encodeBase64 } from "@/lib/structured-fields";
import type { TranslationKey } from "@/lib/translations";

const buttonClass =
  "rounded-lg border border-[color:var(--color-brand-border)] bg-white px-3 py-2 text-xs font-bold text-[color:var(--color-brand-navy)] hover:border-[color:var(--color-brand-purple)] disabled:cursor-not-allowed disabled:opacity-50";
const inputClass =
  "mt-1 w-full min-w-0 rounded-lg border border-[color:var(--color-brand-border)] bg-white p-2 text-xs text-[color:var(--color-brand-navy)]";
const sectionClass = "space-y-2 rounded-lg border border-slate-200 p-3";

const DEFAULT_MESSAGE = RFC_EXAMPLE_REQUEST.split("\n")
  .filter((line) => !line.startsWith("Signature"))
  .join("\n");

type Feedback = {
  key: TranslationKey;
  error: boolean;
  detail?: string;
};
type SignOutput = { base: string; signatureInput: string; signature: string };

class InputError extends Error {}
function seconds(text: string): number | null {
  const value = text.trim();
  if (!value) return null;
  if (!/^\d{1,12}$/.test(value)) throw new InputError();
  return Number(value);
}
const nowSeconds = () => Math.floor(Date.now() / 1000);

export const HttpSignaturePanel = memo(function HttpSignaturePanel() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState(DEFAULT_MESSAGE);
  const [scheme, setScheme] = useState<"https" | "http">("https");
  const [request, setRequest] = useState("");
  const [fieldTypes, setFieldTypes] = useState("");
  const [digests, setDigests] = useState<DigestCheck[] | null>(null);
  const [label, setLabel] = useState("sig1");
  const [components, setComponents] = useState(
    "@method\n@authority\n@path\ncontent-digest\ncontent-type",
  );
  const [includeCreated, setIncludeCreated] = useState(true);
  const [created, setCreated] = useState("");
  const [expiresIn, setExpiresIn] = useState("300");
  const [keyid, setKeyid] = useState("");
  const [nonce, setNonce] = useState("");
  const [tag, setTag] = useState("");
  const [includeAlg, setIncludeAlg] = useState(false);
  const [signAlgorithm, setSignAlgorithm] =
    useState<SignatureAlgorithm>("ed25519");
  const [signKey, setSignKey] = useState("");
  const [publicKey, setPublicKey] = useState("");
  const [signOutput, setSignOutput] = useState<SignOutput | null>(null);
  const [verifyAlgorithm, setVerifyAlgorithm] =
    useState<SignatureAlgorithm>("ed25519");
  const [verifyKey, setVerifyKey] = useState("");
  const [labelChoice, setLabelChoice] = useState("");
  const [required, setRequired] = useState("");
  const [maxAge, setMaxAge] = useState("");
  const [now, setNow] = useState("");
  const [results, setResults] = useState<SignatureVerification[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const generation = useRef(0);
  useEffect(
    () => () => {
      generation.current++;
    },
    [],
  );

  const { labels, isResponse } = useMemo(() => {
    try {
      const parsed = parseHttpMessage(message);
      let found: string[] = [];
      try {
        found = listSignatureLabels(parsed);
      } catch {
        found = [];
      }
      return { labels: found, isResponse: parsed.kind === "response" };
    } catch {
      return { labels: [] as string[], isResponse: false };
    }
  }, [message]);
  // A chosen label that is no longer in the message falls back to "All
  // signatures" in the selector, so verification must use the same value.
  const selectedLabel = labels.includes(labelChoice) ? labelChoice : "";

  function fail(error: unknown) {
    if (error instanceof SignatureError)
      setFeedback({
        key: `sig.error.${error.code}`,
        error: true,
        detail: error.detail,
      });
    else if (error instanceof InputError)
      setFeedback({ key: "sig.error.number", error: true });
    else setFeedback({ key: "sig.error.crypto", error: true });
  }

  /** Runs an action, ignoring its outcome if a newer one started. */
  async function run(action: (isCurrent: () => boolean) => Promise<void>) {
    const token = ++generation.current;
    setBusy(true);
    setFeedback(null);
    const isCurrent = () => token === generation.current;
    try {
      await action(isCurrent);
    } catch (error) {
      if (isCurrent()) fail(error);
    } finally {
      if (isCurrent()) setBusy(false);
    }
  }

  function context(): SignatureContext {
    const target = parseHttpMessage(message);
    return {
      message: target,
      // The related request is only shown, and only meaningful (req), for
      // responses; stale text in the hidden field must not break requests.
      request:
        target.kind === "response" && request.trim()
          ? parseHttpMessage(request)
          : null,
      scheme,
      fieldTypes: parseFieldTypes(fieldTypes),
    };
  }

  function editMessage(text: string) {
    setMessage(text);
    setDigests(null);
    setSignOutput(null);
    setResults(null);
    setFeedback(null);
  }

  function loadExample() {
    generation.current++;
    setBusy(false);
    editMessage(RFC_EXAMPLE_REQUEST);
    setScheme("https");
    setRequest("");
    setSignAlgorithm("ed25519");
    setVerifyAlgorithm("ed25519");
    setSignKey(RFC_ED25519_PRIVATE_KEY);
    setPublicKey(RFC_ED25519_PUBLIC_KEY);
    setVerifyKey(RFC_ED25519_PUBLIC_KEY);
    setLabel("sig1");
    setKeyid("test-key-ed25519");
    setNow(String(RFC_EXAMPLE_TIME));
    setCreated(String(RFC_EXAMPLE_TIME));
    setLabelChoice("");
    setFeedback({ key: "sig.exampleLoaded", error: false });
  }

  const addDigest = (algorithm: DigestAlgorithm) =>
    run(async (isCurrent) => {
      const parsed = parseHttpMessage(message);
      const value = await computeContentDigest(parsed.body, [algorithm]);
      if (!isCurrent()) return;
      editMessage(withHeader(message, "Content-Digest", value));
      setFeedback({ key: "sig.digestAdded", error: false });
    });

  const checkDigest = () =>
    run(async (isCurrent) => {
      const checks = await checkContentDigest(parseHttpMessage(message));
      if (isCurrent()) setDigests(checks);
    });

  const generateKey = () =>
    run(async (isCurrent) => {
      const pair = await generateSignatureKey(signAlgorithm);
      if (!isCurrent()) return;
      setSignKey(pair.privateKey);
      setPublicKey(pair.publicKey);
      setVerifyAlgorithm(signAlgorithm);
      setVerifyKey(pair.publicKey);
      setFeedback({ key: "sig.keyGenerated", error: false });
    });

  const sign = () =>
    run(async (isCurrent) => {
      setSignOutput(null);
      const createdAt = includeCreated
        ? (seconds(created) ?? nowSeconds())
        : null;
      const lifetime = seconds(expiresIn);
      const output = await signHttpMessage(context(), {
        label: label.trim(),
        components: parseComponentLines(components),
        created: createdAt,
        expires:
          lifetime === null ? null : (createdAt ?? nowSeconds()) + lifetime,
        keyid: keyid.trim(),
        nonce: nonce.trim(),
        tag: tag.trim(),
        includeAlgorithm: includeAlg,
        algorithm: signAlgorithm,
        key: signKey,
      });
      if (!isCurrent()) return;
      setSignOutput(output);
      setFeedback({ key: "sig.signed", error: false });
    });

  const verify = () =>
    run(async (isCurrent) => {
      setResults(null);
      const checks = await verifyHttpMessage(context(), {
        algorithm: verifyAlgorithm,
        key: verifyKey,
        label: selectedLabel || null,
        required: parseComponentLines(required),
        maxAge: seconds(maxAge),
        now: seconds(now) ?? nowSeconds(),
      });
      if (isCurrent()) setResults(checks);
    });

  function addSignature() {
    if (!signOutput) return;
    editMessage(
      appendHeaders(message, [
        `Signature-Input: ${signOutput.signatureInput}`,
        `Signature: ${signOutput.signature}`,
      ]),
    );
    setFeedback({ key: "sig.signatureAdded", error: false });
  }

  const copyHeaders = () =>
    run(async (isCurrent) => {
      if (!signOutput) return;
      const ok = await writeTextToClipboard(
        `Signature-Input: ${signOutput.signatureInput}\nSignature: ${signOutput.signature}`,
      );
      if (isCurrent())
        setFeedback(
          ok
            ? { key: "sig.copied", error: false }
            : { key: "sig.error.copy", error: true },
        );
    });

  const algorithmSelect = (
    id: "sign" | "verify",
    value: SignatureAlgorithm,
    onChange: (next: SignatureAlgorithm) => void,
  ) => (
    <label className="block text-xs font-bold">
      {t(id === "sign" ? "sig.algorithm" : "sig.verifyAlgorithm")}
      <select
        className={inputClass}
        value={value}
        onChange={(event) => {
          if (isSignatureAlgorithm(event.target.value))
            onChange(event.target.value);
        }}
      >
        {SIGNATURE_ALGORITHMS.map((algorithm) => (
          <option key={algorithm} value={algorithm}>
            {algorithm}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <details
      className="rounded-2xl border border-[color:var(--color-brand-border)] bg-white"
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary className="cursor-pointer px-5 py-4 text-sm font-extrabold text-[color:var(--color-brand-navy)]">
        {t("sig.title")}
      </summary>
      {open && (
        <div className="space-y-4 border-t border-[color:var(--color-brand-border)] p-5 text-sm text-[color:var(--color-brand-navy)]">
          <p>{t("sig.description")}</p>
          <p className="text-xs text-slate-600">{t("sig.help")}</p>
          <p className="text-xs text-slate-600">{t("sig.keysHelp")}</p>
          <button type="button" className={buttonClass} onClick={loadExample}>
            {t("sig.example")}
          </button>

          <section
            aria-label={t("sig.messageHeading")}
            className={sectionClass}
          >
            <h3 className="font-bold">{t("sig.messageHeading")}</h3>
            <label className="block text-xs font-bold">
              {t("sig.message")}
              <textarea
                className={`${inputClass} font-mono`}
                rows={10}
                value={message}
                spellCheck={false}
                onChange={(event) => editMessage(event.target.value)}
              />
            </label>
            <div className="grid gap-2 sm:grid-cols-2">
              <label className="block text-xs font-bold">
                {t("sig.scheme")}
                <select
                  className={inputClass}
                  value={scheme}
                  onChange={(event) =>
                    setScheme(event.target.value === "http" ? "http" : "https")
                  }
                >
                  <option value="https">https</option>
                  <option value="http">http</option>
                </select>
              </label>
              <label className="block text-xs font-bold">
                {t("sig.fieldTypes")}
                <textarea
                  className={`${inputClass} font-mono`}
                  rows={2}
                  value={fieldTypes}
                  spellCheck={false}
                  onChange={(event) => setFieldTypes(event.target.value)}
                />
              </label>
            </div>
            {isResponse && (
              <label className="block text-xs font-bold">
                {t("sig.request")}
                <textarea
                  className={`${inputClass} font-mono`}
                  rows={6}
                  value={request}
                  spellCheck={false}
                  onChange={(event) => setRequest(event.target.value)}
                />
              </label>
            )}
          </section>

          <section aria-label={t("sig.digestHeading")} className={sectionClass}>
            <h3 className="font-bold">{t("sig.digestHeading")}</h3>
            <div className="flex flex-wrap gap-2">
              {(["sha-256", "sha-512"] as const).map((algorithm) => (
                <button
                  key={algorithm}
                  type="button"
                  className={buttonClass}
                  disabled={busy}
                  onClick={() => void addDigest(algorithm)}
                >
                  {t("sig.addDigest", { algorithm })}
                </button>
              ))}
              <button
                type="button"
                className={buttonClass}
                disabled={busy}
                onClick={() => void checkDigest()}
              >
                {t("sig.checkDigest")}
              </button>
            </div>
            {digests && (
              <ul aria-label={t("sig.checkDigest")} className="text-xs">
                {digests.map((check) => (
                  <li
                    key={check.algorithm}
                    className={
                      check.status === "match"
                        ? "text-emerald-700"
                        : check.status === "mismatch" ||
                            check.status === "malformed"
                          ? "text-red-700"
                          : "text-amber-700"
                    }
                  >
                    {t(`sig.digest.${check.status}`, {
                      algorithm: check.algorithm,
                    })}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-label={t("sig.signHeading")} className={sectionClass}>
            <h3 className="font-bold">{t("sig.signHeading")}</h3>
            <div className="grid gap-2 sm:grid-cols-2">
              <label className="block text-xs font-bold">
                {t("sig.label")}
                <input
                  className={`${inputClass} font-mono`}
                  value={label}
                  onChange={(event) => setLabel(event.target.value)}
                />
              </label>
              {algorithmSelect("sign", signAlgorithm, (next) => {
                setSignAlgorithm(next);
                setSignOutput(null);
              })}
            </div>
            <label className="block text-xs font-bold">
              {t("sig.components")}
              <textarea
                className={`${inputClass} font-mono`}
                rows={5}
                value={components}
                spellCheck={false}
                onChange={(event) => setComponents(event.target.value)}
              />
            </label>
            <div className="grid gap-2 sm:grid-cols-2">
              <label className="flex items-center gap-2 text-xs font-bold">
                <input
                  type="checkbox"
                  checked={includeCreated}
                  onChange={(event) => setIncludeCreated(event.target.checked)}
                />
                {t("sig.created")}
              </label>
              <label className="flex items-center gap-2 text-xs font-bold">
                <input
                  type="checkbox"
                  checked={includeAlg}
                  onChange={(event) => setIncludeAlg(event.target.checked)}
                />
                {t("sig.includeAlg")}
              </label>
              <label className="block text-xs font-bold">
                {t("sig.createdValue")}
                <input
                  className={inputClass}
                  inputMode="numeric"
                  value={created}
                  disabled={!includeCreated}
                  onChange={(event) => setCreated(event.target.value)}
                />
              </label>
              <label className="block text-xs font-bold">
                {t("sig.expiresIn")}
                <input
                  className={inputClass}
                  inputMode="numeric"
                  value={expiresIn}
                  onChange={(event) => setExpiresIn(event.target.value)}
                />
              </label>
              <label className="block text-xs font-bold">
                {t("sig.keyid")}
                <input
                  className={inputClass}
                  value={keyid}
                  onChange={(event) => setKeyid(event.target.value)}
                />
              </label>
              <label className="block text-xs font-bold">
                {t("sig.tag")}
                <input
                  className={inputClass}
                  value={tag}
                  onChange={(event) => setTag(event.target.value)}
                />
              </label>
              <label className="block text-xs font-bold">
                {t("sig.nonce")}
                <input
                  className={inputClass}
                  value={nonce}
                  onChange={(event) => setNonce(event.target.value)}
                />
              </label>
              <div className="flex items-end">
                <button
                  type="button"
                  className={buttonClass}
                  onClick={() =>
                    setNonce(
                      encodeBase64(
                        globalThis.crypto.getRandomValues(new Uint8Array(18)),
                      ),
                    )
                  }
                >
                  {t("sig.generateNonce")}
                </button>
              </div>
            </div>
            <label className="block text-xs font-bold">
              {t("sig.signKey")}
              <textarea
                className={`${inputClass} font-mono`}
                rows={4}
                value={signKey}
                spellCheck={false}
                autoComplete="off"
                onChange={(event) => setSignKey(event.target.value)}
              />
            </label>
            {publicKey && (
              <label className="block text-xs font-bold">
                {t("sig.publicKey")}
                <textarea
                  className={`${inputClass} font-mono`}
                  rows={3}
                  value={publicKey}
                  readOnly
                />
              </label>
            )}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className={buttonClass}
                disabled={busy}
                onClick={() => void generateKey()}
              >
                {t("sig.generateKey")}
              </button>
              <button
                type="button"
                className={buttonClass}
                disabled={busy || !signKey.trim()}
                onClick={() => void sign()}
              >
                {t("sig.sign")}
              </button>
            </div>
            {signOutput && (
              <div className="space-y-2">
                <h4 className="text-xs font-bold">{t("sig.base")}</h4>
                <pre
                  aria-label={t("sig.base")}
                  className="max-h-60 overflow-auto whitespace-pre-wrap break-all bg-slate-50 p-2 text-xs"
                >
                  {signOutput.base}
                </pre>
                <h4 className="text-xs font-bold">{t("sig.headers")}</h4>
                <pre
                  aria-label={t("sig.headers")}
                  className="overflow-auto whitespace-pre-wrap break-all bg-slate-50 p-2 text-xs"
                >
                  {`Signature-Input: ${signOutput.signatureInput}\nSignature: ${signOutput.signature}`}
                </pre>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className={buttonClass}
                    onClick={addSignature}
                  >
                    {t("sig.addSignature")}
                  </button>
                  <button
                    type="button"
                    className={buttonClass}
                    onClick={() => void copyHeaders()}
                  >
                    {t("sig.copyHeaders")}
                  </button>
                </div>
              </div>
            )}
          </section>

          <section aria-label={t("sig.verifyHeading")} className={sectionClass}>
            <h3 className="font-bold">{t("sig.verifyHeading")}</h3>
            <div className="grid gap-2 sm:grid-cols-2">
              {algorithmSelect("verify", verifyAlgorithm, (next) => {
                setVerifyAlgorithm(next);
                setResults(null);
              })}
              <label className="block text-xs font-bold">
                {t("sig.labelChoice")}
                <select
                  className={inputClass}
                  value={selectedLabel}
                  onChange={(event) => setLabelChoice(event.target.value)}
                >
                  <option value="">{t("sig.allLabels")}</option>
                  {labels.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-xs font-bold">
                {t("sig.maxAge")}
                <input
                  className={inputClass}
                  inputMode="numeric"
                  value={maxAge}
                  onChange={(event) => setMaxAge(event.target.value)}
                />
              </label>
              <label className="block text-xs font-bold">
                {t("sig.now")}
                <input
                  className={inputClass}
                  inputMode="numeric"
                  value={now}
                  onChange={(event) => setNow(event.target.value)}
                />
              </label>
            </div>
            <label className="block text-xs font-bold">
              {t("sig.required")}
              <textarea
                className={`${inputClass} font-mono`}
                rows={2}
                value={required}
                spellCheck={false}
                onChange={(event) => setRequired(event.target.value)}
              />
            </label>
            <label className="block text-xs font-bold">
              {t("sig.verifyKey")}
              <textarea
                className={`${inputClass} font-mono`}
                rows={4}
                value={verifyKey}
                spellCheck={false}
                autoComplete="off"
                onChange={(event) => setVerifyKey(event.target.value)}
              />
            </label>
            <button
              type="button"
              className={buttonClass}
              disabled={busy || !verifyKey.trim()}
              onClick={() => void verify()}
            >
              {t("sig.verify")}
            </button>
            {results && (
              <ul aria-label={t("sig.results")} className="space-y-2 text-xs">
                {results.map((result) => (
                  <li
                    key={result.label}
                    className={`break-all rounded p-2 ${result.valid ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-800"}`}
                  >
                    <strong>
                      {result.valid
                        ? t("sig.valid", { label: result.label })
                        : t("sig.failed", { label: result.label })}
                    </strong>
                    {!result.valid && result.error && (
                      <>
                        {" "}
                        {t(`sig.error.${result.error}`)}
                        {result.detail ? (
                          <>
                            {" "}
                            <code>{result.detail}</code>
                          </>
                        ) : null}
                      </>
                    )}
                    <div>
                      {t("sig.parameters", {
                        details: [
                          result.created !== null &&
                            `created=${result.created}`,
                          result.expires !== null &&
                            `expires=${result.expires}`,
                          result.keyid && `keyid=${result.keyid}`,
                          result.alg && `alg=${result.alg}`,
                          result.nonce && `nonce=${result.nonce}`,
                          result.tag && `tag=${result.tag}`,
                        ]
                          .filter(Boolean)
                          .join("; "),
                      })}
                    </div>
                    {result.base && (
                      <details>
                        <summary className="cursor-pointer">
                          {t("sig.base")}
                        </summary>
                        <pre className="whitespace-pre-wrap break-all">
                          {result.base}
                        </pre>
                      </details>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {busy && <p role="status">{t("sig.working")}</p>}
          {feedback && (
            <p
              role={feedback.error ? "alert" : "status"}
              className={`break-words text-xs ${feedback.error ? "text-red-700" : "text-emerald-700"}`}
            >
              {t(feedback.key)}
              {feedback.detail ? (
                <>
                  {" "}
                  <code className="break-all">{feedback.detail}</code>
                </>
              ) : null}
            </p>
          )}
        </div>
      )}
    </details>
  );
});
