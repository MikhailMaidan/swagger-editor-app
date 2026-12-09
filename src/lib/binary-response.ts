const TEXT_SUFFIX =
  /[/+](?:json|xml|yaml|x-yaml|javascript|ecmascript|x-www-form-urlencoded|graphql|json-seq|ndjson|x-ndjson|jsonl|csv|sql)$/;

/**
 * Whether a response with this Content-Type carries bytes rather than text.
 * Text wins whenever there is a hint of it: a declared charset, text/*,
 * JSON, XML (including SVG), YAML, JavaScript, form data, or no usable type.
 */
export function isBinaryContentType(contentType: string | null | undefined) {
  const value = contentType?.trim().toLowerCase() ?? "";
  if (!value || /;\s*charset\s*=/.test(value)) return false;
  const essence = value.split(";")[0].trim();
  if (!/^[^/\s]+\/[^/\s]+$/.test(essence)) return false;
  return !(essence.startsWith("text/") || TEXT_SUFFIX.test(essence));
}

/** Decodes base64 to bytes, or returns null for text that is not base64. */
export function decodeBase64Bytes(value: string) {
  try {
    const binary = atob(value);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1)
      bytes[index] = binary.charCodeAt(index);
    return bytes;
  } catch {
    return null;
  }
}
