"use client";

import {
  AlertCircle,
  ArrowRight,
  Download,
  Eye,
  FileSearch,
  KeyRound,
  Search,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { formatBytes, formatUtcTimestamp } from "@/lib/format";
import type { PublicFileRecord } from "@/lib/types";
import { FilePreviewModal } from "./file-preview-modal";
import { FileCategoryBadge, FileTypeIcon } from "./file-type-badge";

interface LookupResult {
  file: PublicFileRecord;
  downloadUrl: string;
  previewUrl: string | null;
}

export function UserPanel() {
  const [codeInput, setCodeInput] = useState("");
  const [result, setResult] = useState<LookupResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [previewFile, setPreviewFile] = useState<PublicFileRecord | null>(null);

  async function handleLookup(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = codeInput.trim();
    if (!trimmed) {
      setError("Please enter a denote code.");
      return;
    }

    setIsSearching(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch(
        `/api/files/code/${encodeURIComponent(trimmed)}`,
        { cache: "no-store" },
      );
      const payload = (await response.json().catch(() => null)) as
        | (LookupResult & { error?: never })
        | { error?: string }
        | null;

      if (!response.ok || !payload || !("file" in payload)) {
        setError(
          (payload && "error" in payload && payload.error) ||
            `No file found for denote code "${trimmed}".`,
        );
        return;
      }

      setResult(payload);
    } catch {
      setError("Network error while looking up the denote code.");
    } finally {
      setIsSearching(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white shadow-xs">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900">
                User File Lookup
              </h1>
              <p className="text-xs text-slate-500">
                Enter an assigned denote code to preview or download your file.
              </p>
            </div>
          </div>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
          >
            Admin Panel
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <form onSubmit={handleLookup} className="space-y-3">
            <label
              htmlFor="user-code-input"
              className="block text-xs font-medium text-slate-700"
            >
              Denote Code
            </label>
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="user-code-input"
                  type="text"
                  value={codeInput}
                  onChange={(e) => {
                    setCodeInput(e.target.value);
                    setError(null);
                  }}
                  placeholder="Enter code (e.g. DOC-2026-01)"
                  maxLength={48}
                  autoComplete="off"
                  className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pr-3 pl-9 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <button
                type="submit"
                disabled={isSearching || !codeInput.trim()}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
              >
                <FileSearch className="h-4 w-4" />
                {isSearching ? "Searching..." : "Find File"}
              </button>
            </div>
          </form>

          {error ? (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          ) : null}
        </section>

        {result ? (
          <section
            aria-label="Matched file details"
            className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex min-w-0 items-start gap-3.5">
                <FileTypeIcon
                  mimeType={result.file.mimeType}
                  filename={result.file.originalName}
                />
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 font-mono text-xs font-semibold text-indigo-700">
                      {result.file.code}
                    </span>
                    <FileCategoryBadge
                      mimeType={result.file.mimeType}
                      filename={result.file.originalName}
                    />
                  </div>

                  <h2 className="break-all text-base font-semibold text-slate-900">
                    {result.file.originalName}
                  </h2>

                  {result.file.description ? (
                    <p className="text-sm text-slate-600">
                      {result.file.description}
                    </p>
                  ) : null}

                  <p className="font-mono text-xs text-slate-500">
                    {formatBytes(result.file.size)} · {result.file.mimeType} ·{" "}
                    {formatUtcTimestamp(result.file.createdAt)}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {result.previewUrl ? (
                  <button
                    type="button"
                    onClick={() => setPreviewFile(result.file)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    <Eye className="h-4 w-4" />
                    Preview
                  </button>
                ) : null}

                <a
                  href={result.downloadUrl}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
                >
                  <Download className="h-4 w-4" />
                  Download
                </a>
              </div>
            </div>
          </section>
        ) : null}
      </main>

      <FilePreviewModal
        file={previewFile}
        onClose={() => setPreviewFile(null)}
      />
    </div>
  );
}
