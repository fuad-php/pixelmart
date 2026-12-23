"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Meta } from "@/lib/types";
import { cn } from "@/lib/utils";

export interface PaginationProps {
  meta: Meta | null | undefined;
  onPageChange: (page: number) => void;
  className?: string;
}

/** Returns a compact list of page numbers with `"…"` gaps. */
const pageWindow = (current: number, total: number): (number | "…")[] => {
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1);
  const pages = new Set<number>([1, total, current - 1, current, current + 1]);
  if (current <= 3) [2, 3, 4].forEach((page) => pages.add(page));
  if (current >= total - 2) [total - 3, total - 2, total - 1].forEach((page) => pages.add(page));
  const sorted = [...pages].filter((page) => page >= 1 && page <= total).sort((a, b) => a - b);
  const result: (number | "…")[] = [];
  let previous = 0;
  for (const page of sorted) {
    if (previous && page - previous > 1) result.push("…");
    result.push(page);
    previous = page;
  }
  return result;
};

export function Pagination({ meta, onPageChange, className }: PaginationProps) {
  if (!meta || meta.totalPages <= 1) return null;
  const { page, totalPages, total } = meta;
  const pages = pageWindow(page, totalPages);

  const buttonBase =
    "inline-flex h-9 min-w-9 items-center justify-center rounded-[10px] border px-3 font-mono text-sm font-semibold transition-colors disabled:pointer-events-none disabled:opacity-40";

  return (
    <nav aria-label="Pagination" className={cn("flex flex-wrap items-center justify-between gap-3 pt-2", className)}>
      <p className="text-sm text-ink-muted">
        Page <span className="font-mono font-semibold text-ink">{page}</span> of{" "}
        <span className="font-mono font-semibold text-ink">{totalPages}</span> · {total} result{total === 1 ? "" : "s"}
      </p>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={!meta.hasPrev}
          aria-label="Previous page"
          className={cn(buttonBase, "border-ink/20 bg-surface text-ink hover:border-ink")}
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          <span className="sr-only sm:not-sr-only">Prev</span>
        </button>
        {pages.map((entry, index) =>
          entry === "…" ? (
            <span key={`gap-${index}`} className="px-1 font-mono text-sm text-ink-muted" aria-hidden="true">
              …
            </span>
          ) : (
            <button
              key={entry}
              type="button"
              onClick={() => onPageChange(entry)}
              aria-current={entry === page ? "page" : undefined}
              aria-label={`Page ${entry}`}
              className={cn(
                buttonBase,
                entry === page
                  ? "border-ink bg-ink text-paper"
                  : "border-ink/20 bg-surface text-ink hover:border-ink",
              )}
            >
              {entry}
            </button>
          ),
        )}
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={!meta.hasNext}
          aria-label="Next page"
          className={cn(buttonBase, "border-ink/20 bg-surface text-ink hover:border-ink")}
        >
          <span className="sr-only sm:not-sr-only">Next</span>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}

export default Pagination;
