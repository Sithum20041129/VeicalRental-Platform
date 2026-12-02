import fs from "fs/promises";
import path from "path";
import { getCloudflareContext } from "@opennextjs/cloudflare";

interface R2ObjectLike {
  arrayBuffer(): Promise<ArrayBuffer>;
  httpMetadata?: {
    contentType?: string;
  };
}

interface R2BucketLike {
  put(
    key: string,
    value: ArrayBuffer | ArrayBufferView | ReadableStream | string,
    options?: {
      httpMetadata?: {
        contentType?: string;
        cacheControl?: string;
      };
    }
  ): Promise<unknown>;
  get(key: string): Promise<R2ObjectLike | null>;
}

export function inferImageContentType(filename: string): string {
  const ext = path.extname(filename).toLowerCase();
  if (ext === ".png") return "image/png";
  if (ext === ".webp") return "image/webp";
  return "image/jpeg";
}

async function getR2Bucket(): Promise<R2BucketLike | null> {
  try {
    const ctx = await getCloudflareContext({ async: true });
    const bucket = (ctx?.env as { UPLOADS_BUCKET?: R2BucketLike } | undefined)
      ?.UPLOADS_BUCKET;
    return bucket ?? null;
  } catch {
    return null;
  }
}

export async function saveUploadedFile(params: {
  folder: "uploads" | "licenses";
  filename: string;
  buffer: Buffer;
  contentType: string;
}): Promise<string> {
  const { folder, filename, buffer, contentType } = params;
  const bucket = await getR2Bucket();

  if (bucket) {
    const key = `${folder}/${filename}`;
    await bucket.put(key, buffer, {
      httpMetadata: {
        contentType,
        cacheControl:
          folder === "licenses"
            ? "private, no-store"
            : "public, max-age=31536000, immutable",
      },
    });

    if (folder === "licenses") {
      return `/api/files/license/${filename}`;
    }

    const r2PublicUrl = process.env.R2_PUBLIC_URL?.trim();
    if (r2PublicUrl) {
      return `${r2PublicUrl.replace(/\/+$/, "")}/${key}`;
    }
    return `/api/files/uploads/${filename}`;
  }

  // Local filesystem fallback for local Node.js development
  if (folder === "licenses") {
    const privateDir = path.join(process.cwd(), "storage", "licenses");
    await fs.mkdir(privateDir, { recursive: true });
    await fs.writeFile(path.join(privateDir, filename), buffer);
    return `/api/files/license/${filename}`;
  }

  const publicDir = path.join(process.cwd(), "public", "uploads");
  await fs.mkdir(publicDir, { recursive: true });
  await fs.writeFile(path.join(publicDir, filename), buffer);
  return `/uploads/${filename}`;
}

export async function readUploadedFile(params: {
  folder: "uploads" | "licenses";
  filename: string;
}): Promise<{ data: Uint8Array; contentType: string } | null> {
  const { folder, filename } = params;
  const safeName = path.basename(filename);
  const bucket = await getR2Bucket();

  if (bucket) {
    const obj = await bucket.get(`${folder}/${safeName}`);
    if (!obj) return null;
    const ab = await obj.arrayBuffer();
    return {
      data: new Uint8Array(ab),
      contentType:
        obj.httpMetadata?.contentType ?? inferImageContentType(safeName),
    };
  }

  // Local filesystem fallback
  try {
    const filePath =
      folder === "licenses"
        ? path.join(process.cwd(), "storage", "licenses", safeName)
        : path.join(process.cwd(), "public", "uploads", safeName);
    const buf = await fs.readFile(filePath);
    return {
      data: new Uint8Array(buf),
      contentType: inferImageContentType(safeName),
    };
  } catch {
    return null;
  }
}
