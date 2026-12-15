export interface FileRecord {
  id: string;
  code: string;
  description: string;
  originalName: string;
  storedName: string;
  mimeType: string;
  size: number;
  createdAt: string;
  updatedAt: string;
}

export type PublicFileRecord = Omit<FileRecord, "storedName">;

export type FileCategory =
  | "image"
  | "pdf"
  | "spreadsheet"
  | "document"
  | "code"
  | "archive"
  | "other";
