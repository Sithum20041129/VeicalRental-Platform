import { NextRequest, NextResponse } from "next/server";
import path from "path";
import { requireAuth, AuthError } from "@/server/auth/requireRole";
import { readUploadedFile } from "@/lib/storage";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ filename: string }> }
) {
  try {
    const user = await requireAuth();
    const { filename } = await context.params;
    const safeName = path.basename(filename);
    const ownerId = safeName.split("_")[0];

    if (user.role !== "ADMIN" && user.id !== ownerId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const file = await readUploadedFile({
      folder: "licenses",
      filename: safeName,
    });
    if (!file) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    return new NextResponse(Buffer.from(file.data), {
      headers: {
        "Content-Type": file.contentType,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: 401 });
    }
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
}
