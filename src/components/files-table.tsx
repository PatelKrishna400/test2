"use client";

import {
  Check,
  Copy,
  Download,
  Eye,
  FolderOpen,
  Pencil,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { useState } from "react";
import {
  formatBytes,
  formatUtcTimestamp,
  getFileCategory,
  getFileExtension,
  getPreviewMode,
  MAX_DESCRIPTION_LENGTH,
  validateCode,
} from "@/lib/format";
import type { FileCategory, PublicFileRecord } from "@/lib/types";
import { FileCategoryBadge, FileTypeIcon } from "./file-type-badge";

interface FilesTableProps {
  files: PublicFileRecord[];
  isRefreshing: boolean;
  onRefresh: () => void;
  onPreview: (file: PublicFileRecord) => void;
  onUpdated: (file: PublicFileRecord) => void;
  onDeleted: (id: string) => void;
}

const FILTER_OPTIONS: { value: "all" | FileCategory; label: string }[] = [
  { value: "all", label: "All" },
  { value: "document", label: "Docs" },
  { value: "pdf", label: "PDFs" },
  { value: "image", label: "Images" },
  { value: "spreadsheet", label: "Sheets" },
  { value: "code", label: "Code" },
  { value: "archive", label: "Archives" },
];

export function FilesTable({
  files,
  isRefreshing,
  onRefresh,
  onPreview,
  onUpdated,
  onDeleted,
}: FilesTableProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<"all" | FileCategory>(
    "all",
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editCode, setEditCode] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editError, setEditError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [tableError, setTableError] = useState<string | null>(null);

  const normalizedSearch = searchQuery.trim().toLowerCase();
  const filteredFiles = files.filter((file) => {
    if (
      categoryFilter !== "all" &&
      getFileCategory(file.mimeType, file.originalName) !== categoryFilter
    ) {
      return false;
    }
    if (!normalizedSearch) return true;
    return (
      file.code.toLowerCase().includes(normalizedSearch) ||
      file.originalName.toLowerCase().includes(normalizedSearch) ||
      file.description.toLowerCase().includes(normalizedSearch)
    );
  });

  async function handleCopyCode(file: PublicFileRecord) {
    try {
      await navigator.clipboard.writeText(file.code);
      setCopiedId(file.id);
      window.setTimeout(() => {
        setCopiedId((current) => (current === file.id ? null : current));
      }, 1500);
    } catch {
      setTableError("Unable to copy code to clipboard.");
    }
  }

  function startEditing(file: PublicFileRecord) {
    setConfirmDeleteId(null);
    setTableError(null);
    setEditError(null);
    setEditingId(file.id);
    setEditCode(file.code);
    setEditDescription(file.description);
  }

  function cancelEditing() {
    setEditingId(null);
    setEditCode("");
    setEditDescription("");
    setEditError(null);
  }

  async function handleSaveEdit(fileId: string) {
    setEditError(null);
    const validation = validateCode(editCode);
    if (!validation.ok) {
      setEditError(validation.error);
      return;
    }

    setSavingId(fileId);
    try {
      const response = await fetch(`/api/files/${fileId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: validation.code,
          description: editDescription.trim(),
        }),
      });
      const payload = (await response.json().catch(() => null)) as {
        file?: PublicFileRecord;
        error?: string;
      } | null;

      if (!response.ok || !payload?.file) {
        setEditError(payload?.error ?? "Unable to save changes.");
        return;
      }

      onUpdated(payload.file);
      cancelEditing();
    } catch {
      setEditError("Network error while updating record.");
    } finally {
      setSavingId(null);
    }
  }

  async function handleConfirmDelete(fileId: string) {
    setTableError(null);
    setDeletingId(fileId);
    try {
      const response = await fetch(`/api/files/${fileId}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        setTableError(payload?.error ?? "Failed to delete file.");
        return;
      }
      setConfirmDeleteId(null);
      if (editingId === fileId) cancelEditing();
      onDeleted(fileId);
    } catch {
      setTableError("Network error while deleting file.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-xs">
      <div className="border-b border-slate-200 p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Denoted Files Registry
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Showing {filteredFiles.length} of {files.length}{" "}
              {files.length === 1 ? "file" : "files"}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-64">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search code, filename, note..."
                aria-label="Search denoted files"
                className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pr-8 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>

            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
              title="Refresh file list"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`}
              />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {FILTER_OPTIONS.map((option) => {
            const active = categoryFilter === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setCategoryFilter(option.value)}
                className={`rounded-full px-2.5 py-1 text-xs font-medium transition ${
                  active
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        {tableError ? (
          <div
            role="alert"
            className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
          >
            {tableError}
          </div>
        ) : null}
      </div>

      {filteredFiles.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-400">
            <FolderOpen className="h-6 w-6" />
          </div>
          <p className="text-sm font-medium text-slate-800">
            {files.length === 0
              ? "No files uploaded yet"
              : "No matching files found"}
          </p>
          <p className="mt-1 max-w-sm text-xs text-slate-500">
            {files.length === 0
              ? "Upload a file on the left and assign a denote code to register it here."
              : "Try adjusting your search term or switching the category filter back to All."}
          </p>
          {files.length > 0 ? (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setCategoryFilter("all");
              }}
              className="mt-3 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Reset filters
            </button>
          ) : null}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                <th className="px-5 py-3">Denote Code</th>
                <th className="px-4 py-3">File &amp; Note</th>
                <th className="px-4 py-3">Size / Type</th>
                <th className="px-4 py-3">Uploaded</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredFiles.map((file) => {
                const isEditing = editingId === file.id;
                const isConfirmingDelete = confirmDeleteId === file.id;
                const canPreview =
                  getPreviewMode(file.mimeType, file.originalName) !== null;
                const ext = getFileExtension(file.originalName);

                return (
                  <tr
                    key={file.id}
                    className={`align-top transition ${
                      isEditing ? "bg-indigo-50/30" : "hover:bg-slate-50/70"
                    }`}
                  >
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      {isEditing ? (
                        <div className="w-44 space-y-1">
                          <input
                            type="text"
                            value={editCode}
                            onChange={(e) => {
                              setEditCode(e.target.value);
                              setEditError(null);
                            }}
                            maxLength={48}
                            aria-label="Edit denote code"
                            className="w-full rounded-md border border-indigo-300 bg-white px-2.5 py-1 font-mono text-xs font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                          />
                          {editError ? (
                            <p className="whitespace-normal text-[11px] text-rose-600">
                              {editError}
                            </p>
                          ) : null}
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1.5">
                          <span className="inline-flex items-center rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-1 font-mono text-xs font-semibold text-indigo-700">
                            {file.code}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopyCode(file)}
                            aria-label={`Copy code ${file.code}`}
                            title="Copy code"
                            className="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                          >
                            {copiedId === file.id ? (
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-3.5">
                      <div className="flex items-start gap-3">
                        <FileTypeIcon
                          mimeType={file.mimeType}
                          filename={file.originalName}
                        />
                        <div className="min-w-0 flex-1">
                          <p
                            className="max-w-[260px] truncate font-medium text-slate-900"
                            title={file.originalName}
                          >
                            {file.originalName}
                          </p>
                          {isEditing ? (
                            <input
                              type="text"
                              value={editDescription}
                              onChange={(e) =>
                                setEditDescription(e.target.value)
                              }
                              maxLength={MAX_DESCRIPTION_LENGTH}
                              placeholder="Optional description..."
                              aria-label="Edit description"
                              className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                            />
                          ) : file.description ? (
                            <p className="mt-0.5 max-w-[300px] text-xs text-slate-500">
                              {file.description}
                            </p>
                          ) : (
                            <p className="mt-0.5 text-xs text-slate-400 italic">
                              No description
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="space-y-1">
                        <p className="font-mono text-xs font-medium text-slate-800">
                          {formatBytes(file.size)}
                        </p>
                        <div className="flex items-center gap-1.5">
                          <FileCategoryBadge
                            mimeType={file.mimeType}
                            filename={file.originalName}
                          />
                          {ext ? (
                            <span className="font-mono text-[11px] uppercase text-slate-400">
                              .{ext}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <time
                        dateTime={file.createdAt}
                        className="font-mono text-xs text-slate-500"
                      >
                        {formatUtcTimestamp(file.createdAt)}
                      </time>
                    </td>

                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      {isEditing ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleSaveEdit(file.id)}
                            disabled={savingId === file.id}
                            className="rounded-md bg-indigo-600 px-2.5 py-1 text-xs font-medium text-white transition hover:bg-indigo-700 disabled:opacity-60"
                          >
                            {savingId === file.id ? "Saving..." : "Save"}
                          </button>
                          <button
                            type="button"
                            onClick={cancelEditing}
                            className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : isConfirmingDelete ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleConfirmDelete(file.id)}
                            disabled={deletingId === file.id}
                            className="rounded-md bg-rose-600 px-2.5 py-1 text-xs font-medium text-white transition hover:bg-rose-700 disabled:opacity-60"
                          >
                            {deletingId === file.id
                              ? "Deleting..."
                              : "Confirm"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1">
                          {canPreview ? (
                            <button
                              type="button"
                              onClick={() => onPreview(file)}
                              title="Preview file"
                              aria-label={`Preview ${file.originalName}`}
                              className="rounded-md p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                          ) : null}

                          <a
                            href={`/api/files/${file.id}/download`}
                            title="Download file"
                            aria-label={`Download ${file.originalName}`}
                            className="rounded-md p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                          >
                            <Download className="h-4 w-4" />
                          </a>

                          <button
                            type="button"
                            onClick={() => startEditing(file)}
                            title="Edit denote code and note"
                            aria-label={`Edit ${file.code}`}
                            className="rounded-md p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-indigo-700"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(null);
                              setConfirmDeleteId(file.id);
                            }}
                            title="Delete file"
                            aria-label={`Delete ${file.originalName}`}
                            className="rounded-md p-1.5 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
