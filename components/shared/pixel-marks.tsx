import { cn } from "@/lib/utils";

/** Small two-square pixel motif used next to section labels and card corners. */
export function PixelMarks({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex gap-0.5", className)} aria-hidden="true">
      <span className="h-1.5 w-1.5 bg-ink" />
      <span className="h-1.5 w-1.5 bg-primary" />
    </span>
  );
}

export default PixelMarks;
