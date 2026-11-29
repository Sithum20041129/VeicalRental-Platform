"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";

const ANGLES = ["Front view", "Side view", "Cabin & interior", "Rear view"];

export function VehicleGallery({
  photos,
  vehicleName,
}: {
  photos: string[];
  vehicleName: string;
}) {
  const safePhotos = photos.length > 0 ? photos : ["/images/car-placeholder.svg"];
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [lightboxOpen, setLightboxOpen] = React.useState(false);

  const prev = () =>
    setActiveIndex((i) => (i - 1 + safePhotos.length) % safePhotos.length);
  const next = () => setActiveIndex((i) => (i + 1) % safePhotos.length);

  return (
    <div className="space-y-3">
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-border bg-slate-100">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={safePhotos[activeIndex]}
          alt={`${vehicleName} — ${ANGLES[activeIndex] ?? `Photo ${activeIndex + 1}`}`}
          className="h-full w-full object-cover"
        />

        {safePhotos.length > 1 && (
          <>
            <button
              type="button"
              onClick={prev}
              aria-label="Previous photo"
              className="absolute left-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink shadow-md hover:bg-white"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Next photo"
              className="absolute right-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink shadow-md hover:bg-white"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}

        <button
          type="button"
          onClick={() => setLightboxOpen(true)}
          aria-label="Open fullscreen gallery"
          className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-xl bg-white/90 px-3 py-2 text-xs font-semibold text-ink shadow-md hover:bg-white"
        >
          <Expand className="h-3.5 w-3.5" />
          <span>
            {activeIndex + 1} / {safePhotos.length}
          </span>
        </button>
      </div>

      {safePhotos.length > 1 && (
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
          {safePhotos.map((src, idx) => (
            <button
              key={`${src}-${idx}`}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={`relative aspect-[4/3] overflow-hidden rounded-xl border-2 transition-all ${
                idx === activeIndex
                  ? "border-primary ring-2 ring-primary/20"
                  : "border-transparent opacity-75 hover:opacity-100"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={src}
                alt={`${vehicleName} thumbnail ${idx + 1}`}
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>
      )}

      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${vehicleName} photo gallery`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4"
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Close gallery"
            className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
          >
            <X className="h-6 w-6" />
          </button>
          <button
            type="button"
            onClick={prev}
            aria-label="Previous photo"
            className="absolute left-4 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={safePhotos[activeIndex]}
            alt={`${vehicleName} enlarged view`}
            className="max-h-[85vh] max-w-[90vw] rounded-xl object-contain"
          />
          <button
            type="button"
            onClick={next}
            aria-label="Next photo"
            className="absolute right-4 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
          >
            <ChevronRight className="h-6 w-6" />
          </button>
        </div>
      )}
    </div>
  );
}
