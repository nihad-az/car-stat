"use client";

import { useState } from "react";
import { cx } from "@/lib/cx";
import { CarIcon, ChevronLeftIcon, ChevronRightIcon } from "../ui/icons";

type Props = {
  photos: string[];
  alt: string;
  className?: string;
  /** Show previous / next controls when there is more than one photo. */
  browsable?: boolean;
};

/** Model photo with a graceful fallback; photos are hot-linked from the source site. */
export function CarPhoto({ photos, alt, className, browsable = false }: Props) {
  const [index, setIndex] = useState(0);
  const [failed, setFailed] = useState<Set<number>>(() => new Set());

  const usable = photos.filter((_, i) => !failed.has(i));
  const src = photos[index];
  const showFallback = !src || failed.has(index);
  const step = (delta: number) => setIndex((i) => (i + delta + photos.length) % photos.length);

  return (
    <div className={cx("relative overflow-hidden bg-surface-2", className)}>
      {showFallback ? (
        <div className="flex h-full w-full items-center justify-center text-muted/60">
          <CarIcon size={48} strokeWidth={1.25} />
        </div>
      ) : (
        // External, unoptimised images: next/image would need every CDN host whitelisted.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={src}
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed((prev) => new Set(prev).add(index))}
          className="h-full w-full object-cover animate-fade"
        />
      )}

      {browsable && photos.length > 1 && usable.length > 0 && (
        <>
          <button
            type="button"
            aria-label="Previous photo"
            onClick={() => step(-1)}
            className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-black/45 p-1.5 text-white opacity-0 backdrop-blur transition group-hover:opacity-100 focus-visible:opacity-100"
          >
            <ChevronLeftIcon size={16} />
          </button>
          <button
            type="button"
            aria-label="Next photo"
            onClick={() => step(1)}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-black/45 p-1.5 text-white opacity-0 backdrop-blur transition group-hover:opacity-100 focus-visible:opacity-100"
          >
            <ChevronRightIcon size={16} />
          </button>
          <span className="absolute bottom-2 right-2 rounded-full bg-black/50 px-2 py-0.5 text-[11px] font-medium tabular-nums text-white backdrop-blur">
            {index + 1} / {photos.length}
          </span>
        </>
      )}
    </div>
  );
}
