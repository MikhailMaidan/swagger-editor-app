import { DRIFT_RUNTIME_SOURCE } from "./drift-runtime-source";
import { type DriftProject } from "./drift-engine";

export function driftRunner({ baseline, policy, ignored }: DriftProject) {
  if (!baseline) throw new Error("Missing baseline");
  const data = JSON.stringify(
    JSON.stringify({ baseline, policy, ignored }),
  ).replaceAll("<", "\\u003c");
  return `// RSSwag response drift checker. Contains baseline aggregate statistics and policy.
import { readFileSync, statSync } from "node:fs";
${DRIFT_RUNTIME_SOURCE}
const saved = JSON.parse(${data});
try {
  const [, , format, file] = process.argv;
  if (!["json","ndjson","grouped"].includes(format) || !file) {
    throw new Error("usage");
  }
  const info = statSync(file);
  if (!info.isFile() || info.size > driftBytes) throw new DriftError("limit");
  const candidate = batchProfile(readFileSync(file, "utf8"), format);
  const result = compareDrift(saved.baseline, candidate, saved.policy, saved.ignored);
  console.log(JSON.stringify(result));
  process.exitCode = result.verdict === "pass" ? 0 : 1;
} catch (error) {
  console.error(error instanceof DriftError ? error.code + (error.line ? " at line " + error.line : "") : "Check the input file. Usage: node drift.mjs json|ndjson|grouped candidate-file");
  process.exitCode = 2;
}
`;
}
