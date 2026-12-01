import {
  REQUEST_CODE_FORMATS,
  type RequestCodeFormat,
} from "./request-snippets";

// Every request code format, including the additional snippet languages,
// downloads with its own extension and content type.
export type RequestPreviewFormat = RequestCodeFormat;

const MAX_FILE_NAME_LENGTH = 200;

function slugifyEndpointPart(
  value: string,
  fallback: string,
  maxLength: number,
) {
  return (
    value
      .trim()
      .normalize("NFC")
      .toLowerCase()
      .replace(/[^\p{L}\p{M}0-9]+/gu, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, maxLength)
      .replace(/[\uD800-\uDBFF]$/u, "")
      .replace(/-+$/g, "") || fallback
  );
}

export function getRequestPreviewDownloadMetadata(
  format: RequestPreviewFormat,
  method: string,
  path: string,
) {
  const { contentType, extension } = REQUEST_CODE_FORMATS[format];
  const normalizedMethod = slugifyEndpointPart(method, "request", 32);
  const prefix = `rsswag-${normalizedMethod}-`;
  const suffix = `.${extension}`;
  const normalizedPath = slugifyEndpointPart(
    path,
    "root",
    MAX_FILE_NAME_LENGTH - prefix.length - suffix.length,
  );

  return {
    contentType,
    fileName: `${prefix}${normalizedPath}${suffix}`,
  };
}

export function downloadRequestPreviewFile(
  content: string,
  format: RequestPreviewFormat,
  method: string,
  path: string,
) {
  const { contentType, fileName } = getRequestPreviewDownloadMetadata(
    format,
    method,
    path,
  );
  // Windows PowerShell 5.1 reads a .ps1 without a byte order mark in the ANSI
  // code page, so non-ASCII literals are garbled; under cp1251 a byte of UTF-8
  // Cyrillic even decodes to a quote PowerShell honours, breaking the script.
  const fileContent = format === "powershell" ? `\uFEFF${content}` : content;
  const objectUrl = URL.createObjectURL(
    new Blob([fileContent], { type: contentType }),
  );
  try {
    const link = document.createElement("a");

    link.href = objectUrl;
    link.download = fileName;
    link.click();
  } finally {
    try {
      URL.revokeObjectURL(objectUrl);
    } catch {
      // Cleanup must not mask a download failure or turn success into an error.
    }
  }
}
