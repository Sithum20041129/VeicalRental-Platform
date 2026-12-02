import { NextRequest, NextResponse } from "next/server";
import path from "path";
import { readUploadedFile } from "@/lib/storage";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ filename: string }> }
) {
  const { filename } = await context.params;
  const safeName = path.basename(filename);

  const file = await readUploadedFile({
    folder: "uploads",
    filename: safeName,
  });
  if (!file) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return new NextResponse(Buffer.from(file.data), {
    headers: {
      "Content-Type": file.contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
