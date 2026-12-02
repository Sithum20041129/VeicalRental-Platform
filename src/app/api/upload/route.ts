import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { requireAuth, AuthError } from "@/server/auth/requireRole";
import { checkRateLimit } from "@/lib/rate-limit";
import { inferImageContentType, saveUploadedFile } from "@/lib/storage";

const MAX_BYTES = 8 * 1024 * 1024; // 8 MB

function detectImageType(buf: Buffer): "jpg" | "png" | "webp" | null {
  if (buf.length < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpg";
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  ) {
    return "png";
  }
  // WebP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "webp";
  }
  return null;
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth();
    const rl = checkRateLimit(`upload:${user.id}`, 30, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many uploads. Please wait a moment." },
        { status: 429 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");
    const kind = String(formData.get("kind") ?? "vehicle");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file provided." }, { status: 400 });
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "File exceeds the 8 MB maximum size." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const ext = detectImageType(buffer);

    if (!ext) {
      return NextResponse.json(
        { error: "Only JPEG, PNG, and WebP images are allowed." },
        { status: 400 }
      );
    }

    const baseFilename = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}.${ext}`;
    const contentType = inferImageContentType(baseFilename);

    if (kind === "license") {
      const storedName = `${user.id}_${baseFilename}`;
      const url = await saveUploadedFile({
        folder: "licenses",
        filename: storedName,
        buffer,
        contentType,
      });
      return NextResponse.json({ url });
    }

    const url = await saveUploadedFile({
      folder: "uploads",
      filename: baseFilename,
      buffer,
      contentType,
    });

    return NextResponse.json({ url });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: 401 });
    }
    return NextResponse.json({ error: "Upload failed." }, { status: 500 });
  }
}
