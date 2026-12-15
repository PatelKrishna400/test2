import { NextRequest, NextResponse } from "next/server";
import { createFile, listFiles, StoreError } from "@/lib/file-store";
import { MAX_FILE_SIZE_BYTES } from "@/lib/format";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const q = request.nextUrl.searchParams.get("q") ?? undefined;
    const files = await listFiles(q);
    return NextResponse.json({ files });
  } catch (error) {
    console.error("Failed to list files:", error);
    return NextResponse.json(
      { error: "Unable to load files." },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const code = formData.get("code");
    const description = formData.get("description");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please choose a file to upload." },
        { status: 400 },
      );
    }

    if (typeof code !== "string") {
      return NextResponse.json(
        { error: "Denote code is required." },
        { status: 400 },
      );
    }

    if (file.size === 0) {
      return NextResponse.json(
        { error: "Uploaded file is empty." },
        { status: 400 },
      );
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { error: "File exceeds the 50 MB size limit." },
        { status: 413 },
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const record = await createFile({
      buffer,
      originalName: file.name,
      mimeType: file.type || "application/octet-stream",
      code,
      description: typeof description === "string" ? description : "",
    });

    return NextResponse.json({ file: record }, { status: 201 });
  } catch (error) {
    if (error instanceof StoreError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    }
    console.error("Failed to upload file:", error);
    return NextResponse.json(
      { error: "Unexpected error while uploading file." },
      { status: 500 },
    );
  }
}
