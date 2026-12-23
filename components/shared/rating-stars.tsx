import { Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatNumber } from "@/lib/format";

export interface RatingStarsProps {
  rating: number;
  count?: number;
  size?: "sm" | "md" | "lg";
  showValue?: boolean;
  className?: string;
}

const SIZES = {
  sm: { star: "h-3.5 w-3.5", text: "text-xs" },
  md: { star: "h-4 w-4", text: "text-sm" },
  lg: { star: "h-5 w-5", text: "text-base" },
};

/** 5-star rating with fractional fill (no external images). */
export function RatingStars({ rating, count, size = "sm", showValue = false, className }: RatingStarsProps) {
  const safeRating = Math.max(0, Math.min(5, Number(rating) || 0));
  const percent = (safeRating / 5) * 100;
  const { star, text } = SIZES[size];

  return (
    <span
      className={cn("inline-flex items-center gap-1.5 align-middle", className)}
      role="img"
      aria-label={`Rated ${safeRating.toFixed(1)} out of 5${count !== undefined ? ` from ${count} reviews` : ""}`}
    >
      <span className="relative inline-flex" aria-hidden="true">
        <span className="flex text-ink/15">
          {Array.from({ length: 5 }).map((_, index) => (
            <Star key={index} className={cn(star, "shrink-0 fill-current")} strokeWidth={0} />
          ))}
        </span>
        <span className="absolute inset-y-0 left-0 flex overflow-hidden text-warning" style={{ width: `${percent}%` }}>
          {Array.from({ length: 5 }).map((_, index) => (
            <Star key={index} className={cn(star, "shrink-0 fill-current")} strokeWidth={0} />
          ))}
        </span>
      </span>
      {showValue ? (
        <span className={cn("font-mono font-semibold text-ink", text)}>{safeRating > 0 ? safeRating.toFixed(1) : "New"}</span>
      ) : null}
      {count !== undefined ? (
        <span className={cn("text-ink-muted", text)}>({formatNumber(count)})</span>
      ) : null}
    </span>
  );
}

export default RatingStars;
