import crypto from "crypto";

export function slugifyPart(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function generateVehicleSlug(params: {
  year: number;
  make: string;
  model: string;
  city: string;
  shortId?: string;
}): string {
  const shortId =
    params.shortId ?? crypto.randomBytes(3).toString("hex").toLowerCase();
  const parts = [
    String(params.year),
    slugifyPart(params.make),
    slugifyPart(params.model),
    slugifyPart(params.city),
    shortId,
  ].filter(Boolean);
  return parts.join("-");
}
