import { isScalar, type Document } from "yaml";

/** An unquoted `version: 1.10` is a YAML number, so reading it would turn the
 * API's version into 1.1 (and 2.0 into 2). Keeps it as the text in the file;
 * OpenAPI defines info.version as a string. */
export function keepVersionText(
  document: Pick<Document.Parsed, "errors" | "getIn">,
) {
  if (document.errors.length) return;
  const version = document.getIn(["info", "version"], true);
  if (
    isScalar(version) &&
    typeof version.value === "number" &&
    version.source !== undefined
  )
    version.value = version.source;
}
