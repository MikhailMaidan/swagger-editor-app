import { normalizeCassette, type Cassette } from "./cassette-engine";
import { CASSETTE_RUNTIME } from "./cassette-runtime-source";

export function exportCassette(project: Cassette, cli = false) {
  const normalized = normalizeCassette(project);
  const data = JSON.stringify(JSON.stringify(normalized)).replaceAll(
    "<",
    "\\u003c",
  );
  const sdk = `// RSSwag offline replay. Review embedded fixtures before sharing.
${CASSETTE_RUNTIME}
const fixture = JSON.parse(${data});
export const openCassette = () => createReplay(fixture);
export const createClient = (options = {}) => createReplayClient(fixture, options.delays === true);
`;
  if (!cli) return sdk;
  return (
    sdk +
    `
import {readFileSync, statSync} from "node:fs";
try {
  const [, , file, flag] = process.argv;
  if (!file || (flag && flag !== "--all") || process.argv.length > 4) throw new Error("usage");
  const stat = statSync(file);
  if (!stat.isFile() || stat.size > cassetteLimits.project) throw new CassetteError("limit");
  const probes = readReplayScript(readFileSync(file,"utf8"));
  const player = openCassette();
  for (const probe of probes) player.play(probe);
  const report = player.report();
  console.log(JSON.stringify(report));
  process.exitCode = (flag === "--all" ? report.complete : report.passed) ? 0 : 1;
} catch(error) {
  console.error(error instanceof CassetteError ? error.code + (error.row ? " at row " + error.row : "") : "Usage: node replay-ci.mjs requests.json [--all]");
  process.exitCode = 2;
}
`
  );
}
