import {
  File,
  FileArchive,
  FileCode2,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
} from "lucide-react";
import { getFileCategory } from "@/lib/format";
import type { FileCategory } from "@/lib/types";

const CATEGORY_META: Record<
  FileCategory,
  {
    label: string;
    icon: typeof File;
    badgeClass: string;
    iconClass: string;
  }
> = {
  image: {
    label: "Image",
    icon: ImageIcon,
    badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
    iconClass: "bg-sky-50 text-sky-600 border-sky-200",
  },
  pdf: {
    label: "PDF",
    icon: FileText,
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
    iconClass: "bg-rose-50 text-rose-600 border-rose-200",
  },
  spreadsheet: {
    label: "Spreadsheet",
    icon: FileSpreadsheet,
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
    iconClass: "bg-emerald-50 text-emerald-600 border-emerald-200",
  },
  document: {
    label: "Document",
    icon: FileText,
    badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200",
    iconClass: "bg-indigo-50 text-indigo-600 border-indigo-200",
  },
  code: {
    label: "Code / Data",
    icon: FileCode2,
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
    iconClass: "bg-amber-50 text-amber-700 border-amber-200",
  },
  archive: {
    label: "Archive",
    icon: FileArchive,
    badgeClass: "bg-purple-50 text-purple-700 border-purple-200",
    iconClass: "bg-purple-50 text-purple-600 border-purple-200",
  },
  other: {
    label: "File",
    icon: File,
    badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
    iconClass: "bg-slate-100 text-slate-600 border-slate-200",
  },
};

export function FileTypeIcon({
  mimeType,
  filename,
}: {
  mimeType: string;
  filename: string;
}) {
  const category = getFileCategory(mimeType, filename);
  const meta = CATEGORY_META[category];
  const Icon = meta.icon;

  return (
    <div
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${meta.iconClass}`}
      aria-hidden="true"
    >
      <Icon className="h-4 w-4" />
    </div>
  );
}

export function FileCategoryBadge({
  mimeType,
  filename,
}: {
  mimeType: string;
  filename: string;
}) {
  const category = getFileCategory(mimeType, filename);
  const meta = CATEGORY_META[category];

  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium ${meta.badgeClass}`}
    >
      {meta.label}
    </span>
  );
}
