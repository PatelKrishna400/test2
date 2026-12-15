import { NextRequest, NextResponse } from "next/server";
import { deleteFile, StoreError, updateFile } from "@/lib/file-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const body = (await request.json().catch(() => null)) as {
      code?: unknown;
      description?: unknown;
    } | null;

    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Invalid JSON payload." },
        { status: 400 },
      );
    }

    const patch: { code?: string; description?: string } = {};
    if (typeof body.code === "string") {
      patch.code = body.code;
    }
    if (typeof body.description === "string") {
      patch.description = body.description;
    }

    if (patch.code === undefined && patch.description === undefined) {
      return NextResponse.json(
        { error: "Provide a code or description to update." },
        { status: 400 },
      );
    }

    const updated = await updateFile(id, patch);
    if (!updated) {
      return NextResponse.json({ error: "File not found." }, { status: 404 });
    }

    return NextResponse.json({ file: updated });
  } catch (error) {
    if (error instanceof StoreError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    }
    console.error("Failed to update file:", error);
    return NextResponse.json(
      { error: "Unable to update file." },
      { status: 500 },
    );
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const removed = await deleteFile(id);
    if (!removed) {
      return NextResponse.json({ error: "File not found." }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof StoreError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    }
    console.error("Failed to delete file:", error);
    return NextResponse.json(
      { error: "Unable to delete file." },
      { status: 500 },
    );
  }
}
