import crypto from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {
  MAX_DESCRIPTION_LENGTH,
  MAX_FILE_SIZE_BYTES,
  validateCode,
} from "./format";
import type { FileRecord, PublicFileRecord } from "./types";

const DATA_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), "admin-file-registry-data")
  : path.join(process.cwd(), "data");
const UPLOADS_DIR = path.join(DATA_DIR, "uploads");
const METADATA_PATH = path.join(DATA_DIR, "files.json");

export class StoreError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "StoreError";
    this.statusCode = statusCode;
  }
}

const globalForLock = globalThis as typeof globalThis & {
  __adminFileStoreQueue?: Promise<void>;
};

function withWriteLock<T>(task: () => Promise<T>): Promise<T> {
  const previous = globalForLock.__adminFileStoreQueue ?? Promise.resolve();
  let release!: () => void;
  const current = new Promise<void>((resolve) => {
    release = resolve;
  });
  globalForLock.__adminFileStoreQueue = previous.then(() => current);

  return previous.then(task).finally(() => {
    release();
  });
}

async function ensureDirectories(): Promise<void> {
  await fs.mkdir(UPLOADS_DIR, { recursive: true });
}

async function readRecords(): Promise<FileRecord[]> {
  try {
    const raw = await fs.readFile(METADATA_PATH, "utf8");
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as FileRecord[];
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") {
      return [];
    }
    throw err;
  }
}

async function writeRecords(records: FileRecord[]): Promise<void> {
  await ensureDirectories();
  const tempPath = `${METADATA_PATH}.${crypto.randomUUID()}.tmp`;
  await fs.writeFile(tempPath, JSON.stringify(records, null, 2), "utf8");
  await fs.rename(tempPath, METADATA_PATH);
}

function sanitizeFilename(rawName: string): string {
  const base = rawName.split(/[/\\]/).pop() ?? "";
  const cleaned = base
    .replace(/[^A-Za-z0-9._-]/g, "_")
    .replace(/_+/g, "_")
    .replace(/^\.+/, "");
  const limited = cleaned.slice(0, 120);
  return limited || "uploaded-file";
}

function sanitizeDescription(raw?: string): string {
  if (!raw) return "";
  return raw.trim().slice(0, MAX_DESCRIPTION_LENGTH);
}

function resolveStoredFilePath(storedName: string): string {
  if (!storedName || path.basename(storedName) !== storedName) {
    throw new StoreError("Invalid stored file path.", 400);
  }
  const uploadsRoot = path.resolve(UPLOADS_DIR);
  const resolved = path.resolve(uploadsRoot, storedName);
  if (!resolved.startsWith(uploadsRoot + path.sep)) {
    throw new StoreError("Invalid file path resolution.", 400);
  }
  return resolved;
}

export function toPublicRecord(record: FileRecord): PublicFileRecord {
  return {
    id: record.id,
    code: record.code,
    description: record.description,
    originalName: record.originalName,
    mimeType: record.mimeType,
    size: record.size,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

export async function listFiles(query?: string): Promise<PublicFileRecord[]> {
  const records = await readRecords();
  const sorted = [...records].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
  const needle = query?.trim().toLowerCase();
  const filtered = needle
    ? sorted.filter(
        (item) =>
          item.code.toLowerCase().includes(needle) ||
          item.originalName.toLowerCase().includes(needle) ||
          item.description.toLowerCase().includes(needle),
      )
    : sorted;
  return filtered.map(toPublicRecord);
}

export async function getFileById(id: string): Promise<FileRecord | null> {
  const records = await readRecords();
  return records.find((item) => item.id === id) ?? null;
}

export async function getFileByCode(
  rawCode: string,
): Promise<PublicFileRecord | null> {
  const needle = rawCode.trim().toLowerCase();
  if (!needle) return null;
  const records = await readRecords();
  const match = records.find((item) => item.code.toLowerCase() === needle);
  return match ? toPublicRecord(match) : null;
}

export async function createFile(input: {
  buffer: Buffer;
  originalName: string;
  mimeType: string;
  code: string;
  description?: string;
}): Promise<PublicFileRecord> {
  if (input.buffer.byteLength === 0) {
    throw new StoreError("Uploaded file is empty.", 400);
  }
  if (input.buffer.byteLength > MAX_FILE_SIZE_BYTES) {
    throw new StoreError("File exceeds the 50 MB size limit.", 413);
  }

  const codeResult = validateCode(input.code);
  if (!codeResult.ok) {
    throw new StoreError(codeResult.error, 400);
  }
  const normalizedCode = codeResult.code;
  const safeOriginalName = sanitizeFilename(input.originalName);
  const description = sanitizeDescription(input.description);

  return withWriteLock(async () => {
    const records = await readRecords();
    const duplicate = records.find(
      (item) => item.code.toLowerCase() === normalizedCode.toLowerCase(),
    );
    if (duplicate) {
      throw new StoreError(
        `Code "${normalizedCode}" is already assigned to "${duplicate.originalName}".`,
        409,
      );
    }

    const id = crypto.randomUUID();
    const storedName = `${id}-${safeOriginalName}`;
    const storedPath = resolveStoredFilePath(storedName);
    const now = new Date().toISOString();

    const newRecord: FileRecord = {
      id,
      code: normalizedCode,
      description,
      originalName: safeOriginalName,
      storedName,
      mimeType: input.mimeType || "application/octet-stream",
      size: input.buffer.byteLength,
      createdAt: now,
      updatedAt: now,
    };

    await ensureDirectories();
    await fs.writeFile(storedPath, input.buffer);

    try {
      records.push(newRecord);
      await writeRecords(records);
    } catch (err) {
      await fs.unlink(storedPath).catch(() => undefined);
      throw err;
    }

    return toPublicRecord(newRecord);
  });
}

export async function updateFile(
  id: string,
  patch: { code?: string; description?: string },
): Promise<PublicFileRecord | null> {
  return withWriteLock(async () => {
    const records = await readRecords();
    const index = records.findIndex((item) => item.id === id);
    if (index === -1) {
      return null;
    }

    const existing = records[index];
    let nextCode = existing.code;

    if (typeof patch.code === "string") {
      const codeResult = validateCode(patch.code);
      if (!codeResult.ok) {
        throw new StoreError(codeResult.error, 400);
      }
      const duplicate = records.find(
        (item) =>
          item.id !== id &&
          item.code.toLowerCase() === codeResult.code.toLowerCase(),
      );
      if (duplicate) {
        throw new StoreError(
          `Code "${codeResult.code}" is already assigned to "${duplicate.originalName}".`,
          409,
        );
      }
      nextCode = codeResult.code;
    }

    const nextDescription =
      typeof patch.description === "string"
        ? sanitizeDescription(patch.description)
        : existing.description;

    const updated: FileRecord = {
      ...existing,
      code: nextCode,
      description: nextDescription,
      updatedAt: new Date().toISOString(),
    };

    records[index] = updated;
    await writeRecords(records);
    return toPublicRecord(updated);
  });
}

export async function deleteFile(id: string): Promise<boolean> {
  return withWriteLock(async () => {
    const records = await readRecords();
    const target = records.find((item) => item.id === id);
    if (!target) {
      return false;
    }

    const remaining = records.filter((item) => item.id !== id);
    await writeRecords(remaining);

    try {
      const storedPath = resolveStoredFilePath(target.storedName);
      await fs.unlink(storedPath);
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== "ENOENT") {
        console.error("Failed to remove stored file on disk:", err);
      }
    }

    return true;
  });
}

export async function readStoredFile(record: FileRecord): Promise<Buffer> {
  const storedPath = resolveStoredFilePath(record.storedName);
  return fs.readFile(storedPath);
}
