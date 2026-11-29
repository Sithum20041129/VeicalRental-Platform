"use client";

import * as React from "react";
import { ArrowLeft, ArrowRight, ImagePlus, Trash2, Upload } from "lucide-react";
import { Button } from "./button";

export function ImageUploader({
  value,
  onChange,
  kind = "vehicle",
  maxFiles = 12,
  single = false,
  label = "Upload photos",
  hint,
}: {
  value: string[];
  onChange: (urls: string[]) => void;
  kind?: "vehicle" | "profile" | "license";
  maxFiles?: number;
  single?: boolean;
  label?: string;
  hint?: string;
}) {
  const [uploading, setUploading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setError(null);
    setUploading(true);

    try {
      const nextUrls = single ? [] : [...value];
      const limit = single ? 1 : maxFiles - nextUrls.length;
      const toUpload = Array.from(files).slice(0, Math.max(0, limit));

      for (const file of toUpload) {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("kind", kind);
        const res = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });
        const json = (await res.json()) as { url?: string; error?: string };
        if (!res.ok || !json.url) {
          throw new Error(json.error ?? "Upload failed");
        }
        nextUrls.push(json.url);
      }

      onChange(nextUrls);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not upload image");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function move(index: number, delta: number) {
    const target = index + delta;
    if (target < 0 || target >= value.length) return;
    const copy = [...value];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item);
    onChange(copy);
  }

  function remove(index: number) {
    onChange(value.filter((_, i) => i !== index));
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-ink">{label}</p>
          {hint && <p className="text-xs text-slate-500">{hint}</p>}
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={uploading || (!single && value.length >= maxFiles)}
          onClick={() => inputRef.current?.click()}
        >
          {uploading ? (
            <>Uploading...</>
          ) : (
            <>
              <Upload className="h-4 w-4" aria-hidden="true" />
              {single ? "Choose photo" : "Add photos"}
            </>
          )}
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple={!single}
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
      </div>

      {error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-danger">
          {error}
        </p>
      )}

      {value.length === 0 ? (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-border bg-slate-50 py-8 text-center hover:border-primary/50 hover:bg-blue-50/40"
        >
          <ImagePlus className="h-8 w-8 text-slate-400" aria-hidden="true" />
          <span className="mt-2 text-sm font-medium text-slate-700">
            Click to upload JPEG, PNG, or WebP (max 8 MB)
          </span>
        </button>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {value.map((url, idx) => (
            <div
              key={`${url}-${idx}`}
              className="group relative overflow-hidden rounded-xl border border-border bg-slate-50"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={url}
                alt={`Uploaded preview ${idx + 1}`}
                className="aspect-[4/3] w-full object-cover"
              />
              {!single && idx === 0 && (
                <span className="absolute left-2 top-2 rounded-md bg-primary px-2 py-0.5 text-[11px] font-semibold text-white">
                  Cover
                </span>
              )}
              <div className="flex items-center justify-between border-t border-border bg-white px-2 py-1">
                {!single ? (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => move(idx, -1)}
                      disabled={idx === 0}
                      aria-label="Move photo left"
                      className="rounded p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => move(idx, 1)}
                      disabled={idx === value.length - 1}
                      aria-label="Move photo right"
                      className="rounded p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                    >
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <span className="text-[11px] text-slate-500">Uploaded</span>
                )}
                <button
                  type="button"
                  onClick={() => remove(idx)}
                  aria-label="Remove photo"
                  className="rounded p-1 text-danger hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
