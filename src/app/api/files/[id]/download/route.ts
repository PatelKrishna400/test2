import { NextRequest, NextResponse } from "next/server";
import { getFileById, readStoredFile } from "@/lib/file-store";
import { getPreviewMode } from "@/lib/format";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

function buildContentDisposition(
  disposition: "inline" | "attachment",
  filename: string,
): string {
  const safeAscii = filename.replace(/["\\]/g, "_");
  const encoded = encodeURIComponent(filename);
  return `${disposition}; filename="${safeAscii}"; filename*=UTF-8''${encoded}`;
}

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const record = await getFileById(id);

    if (!record) {
      return NextResponse.json({ error: "File not found." }, { status: 404 });
    }

    let buffer: Buffer;
    try {
      buffer = await readStoredFile(record);
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === "ENOENT") {
        return NextResponse.json(
          { error: "Stored file is missing from disk." },
          { status: 404 },
        );
      }
      throw err;
    }

    const mode = request.nextUrl.searchParams.get("mode");
    const previewMode = mode === "inline"
      ? getPreviewMode(record.mimeType, record.originalName)
      : null;

    let contentType = record.mimeType || "application/octet-stream";
    let disposition: "inline" | "attachment" = "attachment";

    if (previewMode === "text") {
      contentType = "text/plain; charset=utf-8";
      disposition = "inline";
    } else if (previewMode === "image") {
      disposition = "inline";
    } else if (previewMode === "pdf") {
      contentType = "application/pdf";
      disposition = "inline";
    }

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(buffer.byteLength),
        "Content-Disposition": buildContentDisposition(
          disposition,
          record.originalName,
        ),
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Failed to download file:", error);
    return NextResponse.json(
      { error: "Unable to read file." },
      { status: 500 },
    );
  }
}
