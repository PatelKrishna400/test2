"use client";

import {
  AlertCircle,
  CheckCircle2,
  Sparkles,
  UploadCloud,
  X,
} from "lucide-react";
import { useRef, useState } from "react";
import {
  formatBytes,
  generateSuggestedCode,
  MAX_DESCRIPTION_LENGTH,
  MAX_FILE_SIZE_BYTES,
  validateCode,
} from "@/lib/format";
import type { PublicFileRecord } from "@/lib/types";
import { FileTypeIcon } from "./file-type-badge";

interface UploadPanelProps {
  existingCodes: string[];
  onUploaded: (file: PublicFileRecord) => void;
}

export function UploadPanel({ existingCodes, onUploaded }: UploadPanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const trimmedCode = code.trim();
  const codeValidation = trimmedCode ? validateCode(trimmedCode) : null;
  const isDuplicateCode = Boolean(
    trimmedCode &&
      existingCodes.some(
        (existing) => existing.toLowerCase() === trimmedCode.toLowerCase(),
      ),
  );

  function handleSelectFile(file: File | null) {
    setErrorMessage(null);
    setSuccessMessage(null);
    if (!file) {
      setSelectedFile(null);
      return;
    }
    if (file.size === 0) {
      setErrorMessage("Selected file is empty (0 bytes).");
      return;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setErrorMessage(
        `File "${file.name}" (${formatBytes(file.size)}) exceeds the 50 MB limit.`,
      );
      return;
    }
    setSelectedFile(file);
  }

  function handleClearFile() {
    setSelectedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  function handleGenerateCode() {
    setErrorMessage(null);
    const taken = new Set(existingCodes.map((c) => c.toLowerCase()));
    let candidate = generateSuggestedCode("DOC");
    for (let attempt = 0; attempt < 20; attempt += 1) {
      if (!taken.has(candidate.toLowerCase())) break;
      candidate = generateSuggestedCode("DOC");
    }
    setCode(candidate);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!selectedFile) {
      setErrorMessage("Please select a file to upload.");
      return;
    }

    const validation = validateCode(code);
    if (!validation.ok) {
      setErrorMessage(validation.error);
      return;
    }

    if (isDuplicateCode) {
      setErrorMessage(
        `Code "${validation.code}" is already assigned to another file.`,
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("file", selectedFile);
      formData.append("code", validation.code);
      if (description.trim()) {
        formData.append("description", description.trim());
      }

      const response = await fetch("/api/files", {
        method: "POST",
        body: formData,
      });

      const payload = (await response.json().catch(() => null)) as {
        file?: PublicFileRecord;
        error?: string;
      } | null;

      if (!response.ok || !payload?.file) {
        setErrorMessage(payload?.error ?? "Upload failed. Please try again.");
        return;
      }

      onUploaded(payload.file);
      setSuccessMessage(
        `Uploaded "${payload.file.originalName}" with code ${payload.file.code}.`,
      );
      setCode("");
      setDescription("");
      handleClearFile();
    } catch {
      setErrorMessage("Network error while uploading file.");
    } finally {
      setIsSubmitting(false);
    }
  }

  const canSubmit =
    Boolean(selectedFile) &&
    Boolean(codeValidation?.ok) &&
    !isDuplicateCode &&
    !isSubmitting;

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Upload &amp; Denote File
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Store a file and bind it to a unique identifier code.
          </p>
        </div>
        <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-600">
          Max 50 MB
        </span>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700">
            File *
          </label>
          <input
            ref={fileInputRef}
            id="admin-file-input"
            type="file"
            className="sr-only"
            onChange={(e) => handleSelectFile(e.target.files?.[0] ?? null)}
          />

          {selectedFile ? (
            <div className="flex items-center justify-between gap-3 rounded-lg border border-indigo-200 bg-indigo-50/50 p-3">
              <div className="flex min-w-0 items-center gap-3">
                <FileTypeIcon
                  mimeType={selectedFile.type}
                  filename={selectedFile.name}
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">
                    {selectedFile.name}
                  </p>
                  <p className="font-mono text-xs text-slate-500">
                    {formatBytes(selectedFile.size)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleClearFile}
                className="rounded-md p-1.5 text-slate-500 transition hover:bg-white hover:text-slate-800"
                aria-label="Remove selected file"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <label
              htmlFor="admin-file-input"
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                handleSelectFile(e.dataTransfer.files?.[0] ?? null);
              }}
              className={`flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed px-4 py-7 text-center transition ${
                isDragging
                  ? "border-indigo-500 bg-indigo-50/70"
                  : "border-slate-300 bg-slate-50/70 hover:border-indigo-400 hover:bg-slate-50"
              }`}
            >
              <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-indigo-600 shadow-2xs">
                <UploadCloud className="h-5 w-5" />
              </div>
              <p className="text-sm font-medium text-slate-700">
                Drop file here or{" "}
                <span className="text-indigo-600 underline decoration-indigo-300 underline-offset-2">
                  browse
                </span>
              </p>
              <p className="mt-1 text-xs text-slate-500">
                PDFs, images, spreadsheets, docs, JSON, archives
              </p>
            </label>
          )}
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label
              htmlFor="denote-code-input"
              className="text-xs font-medium text-slate-700"
            >
              Denote Code *
            </label>
            <button
              type="button"
              onClick={handleGenerateCode}
              className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium text-indigo-600 transition hover:bg-indigo-50"
            >
              <Sparkles className="h-3 w-3" />
              Auto-generate
            </button>
          </div>
          <input
            id="denote-code-input"
            type="text"
            value={code}
            onChange={(e) => {
              setCode(e.target.value);
              setErrorMessage(null);
            }}
            placeholder="e.g. DOC-2026-01 or INV_A12"
            maxLength={48}
            autoComplete="off"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
          {codeValidation && !codeValidation.ok ? (
            <p className="mt-1 text-xs text-rose-600">{codeValidation.error}</p>
          ) : isDuplicateCode ? (
            <p className="mt-1 text-xs text-rose-600">
              This code is already assigned to an existing file.
            </p>
          ) : (
            <p className="mt-1 text-[11px] text-slate-500">
              2–48 chars: letters, numbers, hyphens, underscores, dots.
            </p>
          )}
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label
              htmlFor="file-description-input"
              className="text-xs font-medium text-slate-700"
            >
              Description / Note
            </label>
            <span className="font-mono text-[11px] text-slate-400">
              {description.length}/{MAX_DESCRIPTION_LENGTH}
            </span>
          </div>
          <textarea
            id="file-description-input"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={MAX_DESCRIPTION_LENGTH}
            placeholder="Optional label or context for this denoted file..."
            className="w-full resize-none rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        {errorMessage ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <span>{errorMessage}</span>
          </div>
        ) : null}

        {successMessage ? (
          <div
            role="status"
            className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <span>{successMessage}</span>
          </div>
        ) : null}

        <button
          type="submit"
          disabled={!canSubmit}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
        >
          <UploadCloud className="h-4 w-4" />
          {isSubmitting ? "Uploading & Saving..." : "Upload & Assign Code"}
        </button>
      </form>
    </section>
  );
}
