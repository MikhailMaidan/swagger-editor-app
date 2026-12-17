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

// Some tools read source files in the system's code page instead of UTF-8, so
// text such as Cyrillic is garbled unless the file itself rules that out.
function encodeForFile(content: string, format: RequestPreviewFormat) {
  // Windows PowerShell 5.1 needs a byte order mark. Under cp1251 a byte of UTF-8
  // Cyrillic even decodes to a quote it honours, breaking the script.
  if (format === "powershell") {
    return `\uFEFF${content}`;
  }

  // Java before 18 does the same but rejects a byte order mark. Java source may
  // spell any character as a Unicode escape instead.
  if (format === "java") {
    return content.replace(
      /[^\x00-\x7f]/g,
      (unit) => `\\u${unit.charCodeAt(0).toString(16).padStart(4, "0")}`,
    );
  }

  return content;
}

export function downloadRequestPreviewFile(
  content: string,
  format: RequestPreviewFormat,
  method: string,
  path: string,
) {
  let objectUrl = "";

  try {
    if (
      typeof document === "undefined" ||
      typeof URL === "undefined" ||
      typeof URL.createObjectURL !== "function"
    ) {
      return false;
    }

    const { contentType, fileName } = getRequestPreviewDownloadMetadata(
      format,
      method,
      path,
    );
    const fileContent = encodeForFile(content, format);
    objectUrl = URL.createObjectURL(
      new Blob([fileContent], { type: contentType }),
    );
    const link = document.createElement("a");

    link.href = objectUrl;
    link.download = fileName;
    link.click();
    return true;
  } catch {
    return false;
  } finally {
    if (objectUrl) {
      try {
        URL.revokeObjectURL(objectUrl);
      } catch {
        // Cleanup must not mask a download failure or turn success into an error.
      }
    }
  }
}
