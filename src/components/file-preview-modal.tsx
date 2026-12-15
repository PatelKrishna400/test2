"use client";

import { Download, FileWarning, X } from "lucide-react";
import Image from "next/image";
import { useEffect, useState } from "react";
import { formatBytes, getPreviewMode } from "@/lib/format";
import type { PublicFileRecord } from "@/lib/types";

interface FilePreviewModalProps {
  file: PublicFileRecord | null;
  onClose: () => void;
}

export function FilePreviewModal({ file, onClose }: FilePreviewModalProps) {
  const [textState, setTextState] = useState<{
    fileId: string;
    content: string | null;
    error: string | null;
  } | null>(null);

  const previewMode = file
    ? getPreviewMode(file.mimeType, file.originalName)
    : null;

  useEffect(() => {
    if (!file) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [file, onClose]);

  useEffect(() => {
    if (!file || previewMode !== "text") return;

    const controller = new AbortController();
    const targetId = file.id;

    fetch(`/api/files/${targetId}/download?mode=inline`, {
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) throw new Error("Unable to load file preview.");
        return res.text();
      })
      .then((text) => {
        setTextState({
          fileId: targetId,
          content: text.slice(0, 100_000),
          error: null,
        });
      })
      .catch((err) => {
        if ((err as Error).name !== "AbortError") {
          setTextState({
            fileId: targetId,
            content: null,
            error: "Failed to load text preview.",
          });
        }
      });

    return () => controller.abort();
  }, [file, previewMode]);

  if (!file) return null;

  const activeTextState = textState?.fileId === file.id ? textState : null;
  const isLoadingText = previewMode === "text" && activeTextState === null;
  const textContent = activeTextState?.content ?? null;
  const textError = activeTextState?.error ?? null;

  const inlineUrl = `/api/files/${file.id}/download?mode=inline`;
  const downloadUrl = `/api/files/${file.id}/download`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="preview-modal-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <span className="shrink-0 rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-1 font-mono text-xs font-semibold text-indigo-700">
              {file.code}
            </span>
            <div className="min-w-0">
              <h3
                id="preview-modal-title"
                className="truncate text-sm font-semibold text-slate-900"
              >
                {file.originalName}
              </h3>
              <p className="font-mono text-xs text-slate-500">
                {formatBytes(file.size)} · {file.mimeType}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={downloadUrl}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" />
              Download
            </a>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
              aria-label="Close preview"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto bg-slate-100 p-4">
          {previewMode === "image" ? (
            <div className="relative h-[65vh] w-full rounded-lg bg-white">
              <Image
                src={inlineUrl}
                alt={file.originalName}
                fill
                unoptimized
                className="object-contain p-2"
              />
            </div>
          ) : previewMode === "pdf" ? (
            <iframe
              src={inlineUrl}
              title={file.originalName}
              className="h-[68vh] w-full rounded-lg border border-slate-200 bg-white"
            />
          ) : previewMode === "text" ? (
            <div className="min-h-[40vh] rounded-lg border border-slate-200 bg-slate-950 p-4 text-slate-100">
              {isLoadingText ? (
                <p className="font-mono text-xs text-slate-400">
                  Loading preview...
                </p>
              ) : textError ? (
                <p className="text-xs text-rose-400">{textError}</p>
              ) : (
                <pre className="overflow-x-auto whitespace-pre-wrap break-words font-mono text-xs leading-relaxed">
                  {textContent}
                </pre>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-lg border border-slate-200 bg-white py-16 text-center">
              <FileWarning className="mb-3 h-8 w-8 text-slate-400" />
              <p className="text-sm font-medium text-slate-700">
                Inline preview is unavailable for this file type.
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Use the Download button above to inspect the file locally.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
