import { NextRequest, NextResponse } from "next/server";
import { getFileByCode } from "@/lib/file-store";
import { getPreviewMode } from "@/lib/format";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ code: string }>;
}

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const { code } = await context.params;
    let decodedCode: string;
    try {
      decodedCode = decodeURIComponent(code);
    } catch {
      return NextResponse.json(
        { error: "Invalid denote code encoding." },
        { status: 400 },
      );
    }
    const file = await getFileByCode(decodedCode);

    if (!file) {
      return NextResponse.json(
        { error: `No file found for denote code "${decodedCode}".` },
        { status: 404 },
      );
    }

    const previewMode = getPreviewMode(file.mimeType, file.originalName);

    return NextResponse.json({
      file,
      downloadUrl: `/api/files/${file.id}/download`,
      previewUrl: previewMode
        ? `/api/files/${file.id}/download?mode=inline`
        : null,
    });
  } catch (error) {
    console.error("Failed to look up file by code:", error);
    return NextResponse.json(
      { error: "Unable to look up file code." },
      { status: 500 },
    );
  }
}
