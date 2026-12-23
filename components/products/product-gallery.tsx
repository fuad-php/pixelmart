"use client";

import { useState } from "react";
import type { ProductImage } from "@/lib/types";
import { categoryTint } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface ProductGalleryProps {
  name: string;
  thumbnail: ProductImage;
  previewImages: ProductImage[];
  fileType: string;
  categoryName: string;
  categorySlug: string;
}

/** Product image gallery: large 4:3 stage + selectable thumbnail strip. */
export function ProductGallery({
  name,
  thumbnail,
  previewImages,
  fileType,
  categoryName,
  categorySlug,
}: ProductGalleryProps) {
  const images = [thumbnail, ...(previewImages || [])].filter((image) => Boolean(image?.url));
  const [active, setActive] = useState(0);
  const current = images[Math.min(active, Math.max(images.length - 1, 0))];

  return (
    <div>
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-ink bg-paper shadow-hard">
        {current?.url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={current.url} alt={`${name} — preview ${active + 1}`} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center font-mono text-xs uppercase tracking-widest text-ink-muted">
            No preview available
          </div>
        )}
        <span
          className={cn(
            "absolute left-4 top-4 inline-flex max-w-[60%] items-center truncate rounded-full border border-ink/10 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider",
            categoryTint(categorySlug),
          )}
        >
          {categoryName}
        </span>
        <span className="absolute right-4 top-4 inline-flex items-center gap-1 rounded-md border border-ink bg-ink px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-paper">
          .{fileType}
        </span>
        {images.length > 1 ? (
          <span className="absolute bottom-4 right-4 rounded-full border border-ink bg-surface px-2.5 py-1 font-mono text-[11px] font-semibold text-ink shadow-hard-sm">
            {active + 1} / {images.length}
          </span>
        ) : null}
      </div>

      {images.length > 1 ? (
        <ul className="mt-4 grid grid-cols-5 gap-3" aria-label="Product images">
          {images.map((image, index) => (
            <li key={`${image.url.slice(0, 48)}-${index}`}>
              <button
                type="button"
                onClick={() => setActive(index)}
                aria-label={`Show image ${index + 1} of ${images.length}`}
                aria-current={index === active ? "true" : undefined}
                className={cn(
                  "relative block aspect-[4/3] w-full overflow-hidden rounded-xl border-2 bg-paper transition-all",
                  index === active
                    ? "border-ink shadow-hard-sm"
                    : "border-transparent opacity-75 hover:border-ink/40 hover:opacity-100",
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={image.url} alt="" className="h-full w-full object-cover" loading="lazy" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export default ProductGallery;
