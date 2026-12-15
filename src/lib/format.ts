import type { FileCategory } from "./types";

export const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB
export const MAX_DESCRIPTION_LENGTH = 240;
export const CODE_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{1,47}$/;

export function validateCode(
  raw: string,
): { ok: true; code: string } | { ok: false; error: string } {
  const code = raw.trim();
  if (!code) {
    return { ok: false, error: "Denote code is required." };
  }
  if (code.length < 2 || code.length > 48) {
    return {
      ok: false,
      error: "Code must be between 2 and 48 characters.",
    };
  }
  if (!CODE_PATTERN.test(code)) {
    return {
      ok: false,
      error:
        "Code must start with a letter or number and contain only letters, numbers, '.', '_', or '-'.",
    };
  }
  return { ok: true, code };
}

export function generateSuggestedCode(prefix = "DOC"): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let i = 0; i < 6; i += 1) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${prefix}-${suffix}`;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const idx = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1,
  );
  const value = bytes / 1024 ** idx;
  return `${value >= 10 || idx === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[idx]}`;
}

export function getFileExtension(filename: string): string {
  const base = filename.split(/[/\\]/).pop() ?? "";
  const dotIdx = base.lastIndexOf(".");
  if (dotIdx <= 0 || dotIdx === base.length - 1) return "";
  return base.slice(dotIdx + 1).toLowerCase();
}

export function getFileCategory(
  mimeType: string,
  filename: string,
): FileCategory {
  const mime = mimeType.toLowerCase();
  const ext = getFileExtension(filename);

  if (mime.startsWith("image/")) return "image";
  if (mime === "application/pdf" || ext === "pdf") return "pdf";

  if (
    mime.includes("spreadsheet") ||
    mime.includes("excel") ||
    mime === "text/csv" ||
    ["csv", "tsv", "xls", "xlsx", "ods"].includes(ext)
  ) {
    return "spreadsheet";
  }

  if (
    mime.includes("zip") ||
    mime.includes("tar") ||
    mime.includes("gzip") ||
    mime.includes("compressed") ||
    ["zip", "tar", "gz", "tgz", "rar", "7z"].includes(ext)
  ) {
    return "archive";
  }

  if (
    mime === "application/json" ||
    mime === "application/javascript" ||
    mime === "text/html" ||
    mime === "text/css" ||
    mime === "text/markdown" ||
    ["js", "ts", "tsx", "jsx", "json", "md", "yaml", "yml", "xml", "sql", "py", "sh"].includes(
      ext,
    )
  ) {
    return "code";
  }

  if (
    mime.startsWith("text/") ||
    mime.includes("wordprocessing") ||
    mime.includes("msword") ||
    ["txt", "doc", "docx", "rtf", "odt"].includes(ext)
  ) {
    return "document";
  }

  return "other";
}

export function getPreviewMode(
  mimeType: string,
  filename: string,
): "image" | "pdf" | "text" | null {
  const mime = mimeType.toLowerCase();
  const ext = getFileExtension(filename);

  if (
    ["image/png", "image/jpeg", "image/jpg", "image/webp", "image/gif"].includes(
      mime,
    )
  ) {
    return "image";
  }
  if (mime === "application/pdf" || ext === "pdf") {
    return "pdf";
  }
  if (
    mime.startsWith("text/") ||
    mime === "application/json" ||
    ["txt", "csv", "tsv", "json", "md", "log", "yaml", "yml", "xml", "sql", "ts", "tsx", "js", "jsx", "py", "css"].includes(
      ext,
    )
  ) {
    return "text";
  }
  return null;
}

const UTC_DATE_FORMATTER = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "UTC",
});

export function formatUtcTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return `${UTC_DATE_FORMATTER.format(date)} UTC`;
}
