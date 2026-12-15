"use client";

import {
  ArrowRight,
  Database,
  Files,
  HardDrive,
  Hash,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { formatBytes, formatUtcTimestamp } from "@/lib/format";
import type { PublicFileRecord } from "@/lib/types";
import { FilePreviewModal } from "./file-preview-modal";
import { FilesTable } from "./files-table";
import { UploadPanel } from "./upload-panel";

interface AdminDashboardProps {
  initialFiles: PublicFileRecord[];
}

export function AdminDashboard({ initialFiles }: AdminDashboardProps) {
  const [files, setFiles] = useState<PublicFileRecord[]>(initialFiles);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [previewFile, setPreviewFile] = useState<PublicFileRecord | null>(null);

  const totalBytes = files.reduce((sum, item) => sum + item.size, 0);
  const latestUpload = files[0]?.createdAt
    ? formatUtcTimestamp(files[0].createdAt)
    : "No uploads yet";
  const existingCodes = files.map((item) => item.code);

  async function handleRefresh() {
    setIsRefreshing(true);
    try {
      const response = await fetch("/api/files", { cache: "no-store" });
      if (!response.ok) return;
      const payload = (await response.json().catch(() => null)) as {
        files?: PublicFileRecord[];
      } | null;
      if (payload?.files) {
        setFiles(payload.files);
      }
    } finally {
      setIsRefreshing(false);
    }
  }

  function handleUploaded(created: PublicFileRecord) {
    setFiles((prev) => [created, ...prev]);
  }

  function handleUpdated(updated: PublicFileRecord) {
    setFiles((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item)),
    );
  }

  function handleDeleted(id: string) {
    setFiles((prev) => prev.filter((item) => item.id !== id));
    setPreviewFile((current) => (current?.id === id ? null : current));
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight text-slate-900">
                  Admin File Registry
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                  <ShieldCheck className="h-3 w-3" />
                  Admin Dashboard
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Upload files, assign unique denote codes, and manage stored
                records in one place.
              </p>
            </div>
          </div>

          <Link
            href="/user"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
          >
            User Panel
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <section
          aria-label="Registry metrics"
          className="grid grid-cols-1 gap-4 sm:grid-cols-3"
        >
          <div className="flex items-center gap-3.5 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <Files className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Total Files</p>
              <p className="font-mono text-xl font-bold text-slate-900">
                {files.length}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3.5 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
              <Hash className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">
                Denote Codes Assigned
              </p>
              <p className="font-mono text-xl font-bold text-slate-900">
                {existingCodes.length}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3.5 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <HardDrive className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500">
                Storage Used · Latest
              </p>
              <p className="truncate font-mono text-sm font-bold text-slate-900">
                {formatBytes(totalBytes)}
              </p>
              <p className="truncate font-mono text-[11px] text-slate-400">
                {latestUpload}
              </p>
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <UploadPanel
              existingCodes={existingCodes}
              onUploaded={handleUploaded}
            />
          </div>

          <div className="lg:col-span-8">
            <FilesTable
              files={files}
              isRefreshing={isRefreshing}
              onRefresh={handleRefresh}
              onPreview={setPreviewFile}
              onUpdated={handleUpdated}
              onDeleted={handleDeleted}
            />
          </div>
        </div>
      </main>

      <FilePreviewModal
        file={previewFile}
        onClose={() => setPreviewFile(null)}
      />
    </div>
  );
}
